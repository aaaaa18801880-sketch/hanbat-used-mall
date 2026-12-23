// 파일 경로: components/admin/admin-telegram-inbox-tab.tsx
"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import toast from "react-hot-toast";
import { getAdminAuthHeaders } from "../../lib/supabase";
import { ICON, Icon } from "../../lib/icons";
import { SafeImg } from "../../lib/ui";
import {
  PRODUCT_CATEGORIES,
  PRODUCT_STATUS,
  normalizeProductCategory,
  splitImages,
} from "../../lib/site";
import {
  buildInboxGroups,
  canCommitInboxGroup,
  chunkTelegramItems,
  isGroupOrderCustomized,
  mergeInboxGroupWithPrevious,
  pairInboxPhotosByFixedSize,
  removePhotosFromInboxGroups,
  rePairInboxFromPhoto,
  sanitizeManualRotationMap,
  splitInboxGroupBeforePhoto,
  stepQuarterTurnDegrees,
  swapInboxGroupPhotos,
  TELEGRAM_MAX_PHOTOS_PER_PRODUCT,
  TELEGRAM_RECOMMENDED_PHOTOS_PER_PRODUCT,
  type QuarterTurnDegrees,
  type TelegramCommitTargetStatus,
  type TelegramGroupUpdateItem,
  type TelegramInboxDraft,
  type TelegramInboxGroup,
  type TelegramInboxPhoto,
} from "../../lib/telegram-inbox";
import {
  createTelegramThumbStore,
  TelegramFullPreviewModal,
  TelegramThumbTile,
} from "./telegram-inbox-media";
import { TelegramDirectRegisterDrawer } from "./telegram-direct-register-drawer";
import type { AdminProductRow } from "./admin-types";

interface TelegramEnvStatus {
  botConfigured: boolean;
  ingestChatConfigured: boolean;
  webhookSecretConfigured: boolean;
}

interface CleanupSummary {
  productCount: number;
  photoCount: number;
}

interface AdminTelegramInboxTabProps {
  onPendingCountChange?: (count: number) => void;
  onCleanupSummaryChange?: (summary: CleanupSummary) => void;
  onProductsChanged?: () => Promise<void> | void;
  onProductCreated?: (product: AdminProductRow) => void;
  onJumpToPendingReview?: () => void;
  pendingReviewProducts?: AdminProductRow[];
  busyActionId?: string | null;
  onPublishPendingProduct?: (
    productId: string,
    price: string
  ) => Promise<void> | void;
  onBulkPublishPendingProducts?: (
    items: ReadonlyArray<{ id: string; price: string }>
  ) => Promise<boolean | void> | boolean | void;
  onEditExistingProduct?: (product: AdminProductRow) => void;
  onRotateProductImage?: (
    product: AdminProductRow,
    imageIndex: number
  ) => Promise<void> | void;
  onDeleteExistingProduct?: (product: AdminProductRow) => void;
}

function createEmptyDraft(
  targetStatus: TelegramCommitTargetStatus
): TelegramInboxDraft {
  return {
    title: "",
    category: PRODUCT_CATEGORIES[0],
    modelNumber: "",
    price: "",
    description: "",
    targetStatus,
    photoObserved: [],
    needsReview: [],
    imageRotations: [],
    imageCrops: [],
  };
}

const AI_GROUP_CHUNK_SIZE = 16;
const GROUPS_PER_PAGE = 20;
const MANUAL_ROTATIONS_STORAGE_KEY = "hanbat_tg_manual_rotations_v1";

function loadStoredManualRotations(): Record<string, QuarterTurnDegrees> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(MANUAL_ROTATIONS_STORAGE_KEY);
    if (!raw) return {};
    return sanitizeManualRotationMap(JSON.parse(raw));
  } catch {
    return {};
  }
}

function saveStoredManualRotations(
  map: Record<string, QuarterTurnDegrees>
): void {
  if (typeof window === "undefined") return;
  try {
    if (Object.keys(map).length === 0) {
      window.localStorage.removeItem(MANUAL_ROTATIONS_STORAGE_KEY);
    } else {
      window.localStorage.setItem(
        MANUAL_ROTATIONS_STORAGE_KEY,
        JSON.stringify(map)
      );
    }
  } catch {
    // private mode 등 스토리지 제한 무시
  }
}

function formatGroupTimeRange(group: TelegramInboxGroup): string {
  const formatOne = (iso: string) => {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "-";
    return d.toLocaleTimeString("ko-KR", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });
  };
  const from = formatOne(group.takenFrom);
  const to = formatOne(group.takenTo);
  return from === to ? from : `${from} ~ ${to}`;
}

/**
 * 텔레그램 사진 수집함 관리자 탭
 * - 경량 320px 썸네일 프록시 + AI 제품 묶음 + 클릭 1번 [나누기/합치기/제외] + 순차 일괄 등록 큐
 */
export function AdminTelegramInboxTab({
  onPendingCountChange,
  onCleanupSummaryChange,
  onProductsChanged,
  onProductCreated,
  onJumpToPendingReview,
  pendingReviewProducts = [],
  busyActionId = null,
  onPublishPendingProduct,
  onBulkPublishPendingProducts,
  onEditExistingProduct,
  onRotateProductImage,
  onDeleteExistingProduct,
}: AdminTelegramInboxTabProps) {
  const [photos, setPhotos] = useState<TelegramInboxPhoto[]>([]);
  const [stuckProcessingCount, setStuckProcessingCount] = useState(0);
  const [recoveringStuck, setRecoveringStuck] = useState(false);
  const [envStatus, setEnvStatus] = useState<TelegramEnvStatus | null>(null);
  const [cleanupSummary, setCleanupSummary] = useState<CleanupSummary>({
    productCount: 0,
    photoCount: 0,
  });
  const [migrationRequired, setMigrationRequired] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [loading, setLoading] = useState(true);
  const [persistingOp, setPersistingOp] = useState(false);
  const [runningCleanup, setRunningCleanup] = useState(false);
  const [checkingSetup, setCheckingSetup] = useState(false);
  const [registeringWebhook, setRegisteringWebhook] = useState(false);
  const [setupInfo, setSetupInfo] = useState<{
    webhookUrl: string | null;
    expectedWebhookUrl?: string;
    pendingUpdateCount: number;
    lastErrorMessage: string | null;
    recentChats: Array<{ chatId: string; title: string; type: string }>;
  } | null>(null);

  const [subView, setSubView] = useState<"inbox" | "pending">("inbox");
  const [pendingPriceDrafts, setPendingPriceDrafts] = useState<
    Record<string, string>
  >({});

  const [deselectedKeys, setDeselectedKeys] = useState<Set<string>>(
    () => new Set()
  );
  const [failedByGroup, setFailedByGroup] = useState<Record<string, string>>({});
  const [draftsByGroup, setDraftsByGroup] = useState<
    Record<string, TelegramInboxDraft>
  >({});
  const [analyzingGroupKeys, setAnalyzingGroupKeys] = useState<Set<string>>(
    () => new Set()
  );
  const [committingGroupKeys, setCommittingGroupKeys] = useState<Set<string>>(
    () => new Set()
  );
  const [defaultTargetStatus, setDefaultTargetStatus] =
    useState<TelegramCommitTargetStatus>(PRODUCT_STATUS.SELLING);
  const [drawerGroupKey, setDrawerGroupKey] = useState<string | null>(null);
  const [committedSummary, setCommittedSummary] = useState<{
    sellingCount: number;
    pendingCount: number;
  }>({ sellingCount: 0, pendingCount: 0 });
  const [inspectingPhoto, setInspectingPhoto] =
    useState<TelegramInboxPhoto | null>(null);
  const [manualRotations, setManualRotations] = useState<
    Record<string, QuarterTurnDegrees>
  >(() => loadStoredManualRotations());
  const [currentPage, setCurrentPage] = useState(1);
  const [showAllGroups, setShowAllGroups] = useState(false);
  const [reorderedGroupKeys, setReorderedGroupKeys] = useState<Set<string>>(
    () => new Set()
  );
  const [reorderStatusText, setReorderStatusText] = useState("");
  const [thumbStore] = useState(() => createTelegramThumbStore());

  const handleRotatePhoto = useCallback(
    (photoId: string, delta: 90 | -90) => {
      setManualRotations((prev) => {
        const nextDeg = stepQuarterTurnDegrees(prev[photoId] ?? 0, delta);
        const next = { ...prev };
        if (nextDeg === 0) {
          delete next[photoId];
        } else {
          next[photoId] = nextDeg;
        }
        saveStoredManualRotations(next);
        return next;
      });
    },
    []
  );

  const handleResetPhotoRotation = useCallback((photoId: string) => {
    setManualRotations((prev) => {
      if (!prev[photoId]) return prev;
      const next = { ...prev };
      delete next[photoId];
      saveStoredManualRotations(next);
      return next;
    });
  }, []);

  const pruneManualRotations = useCallback((removeIds: readonly string[]) => {
    if (removeIds.length === 0) return;
    setManualRotations((prev) => {
      let changed = false;
      const next = { ...prev };
      for (const id of removeIds) {
        if (id in next) {
          delete next[id];
          changed = true;
        }
      }
      if (changed) {
        saveStoredManualRotations(next);
        return next;
      }
      return prev;
    });
  }, []);

  const handleResetAllRotations = useCallback(() => {
    setManualRotations({});
    saveStoredManualRotations({});
    toast.success("수동 회전 설정을 모두 초기화했습니다.");
  }, []);

  useEffect(() => {
    thumbStore.revive();
    return () => {
      thumbStore.revokeAll();
    };
  }, [thumbStore]);

  const [groupingProgress, setGroupingProgress] = useState({
    active: false,
    done: 0,
    total: 0,
    note: "",
  });

  const [analyzeProgress, setAnalyzeProgress] = useState({
    active: false,
    done: 0,
    total: 0,
    success: 0,
    currentLabel: "",
  });

  const [commitProgress, setCommitProgress] = useState({
    active: false,
    done: 0,
    total: 0,
    success: 0,
    currentLabel: "",
  });

  const abortAnalyzeRef = useRef(false);
  const abortCommitRef = useRef(false);

  const fetchInbox = useCallback(async () => {
    const headers = await getAdminAuthHeaders();
    const res = await fetch("/api/admin/telegram-inbox", {
      headers,
      cache: "no-store",
    });
    const json = (await res.json().catch(() => ({}))) as {
      photos?: TelegramInboxPhoto[];
      stuckProcessingCount?: number;
      envStatus?: TelegramEnvStatus;
      cleanupSummary?: CleanupSummary;
      migrationRequired?: boolean;
      error?: string;
    };

    if (!res.ok) {
      throw new Error(json.error || "수집함을 불러오지 못했습니다.");
    }

    const nextPhotos = Array.isArray(json.photos) ? json.photos : [];
    const nextCleanup = json.cleanupSummary ?? {
      productCount: 0,
      photoCount: 0,
    };

    setPhotos(nextPhotos);
    setStuckProcessingCount(
      typeof json.stuckProcessingCount === "number"
        ? json.stuckProcessingCount
        : 0
    );
    setEnvStatus(json.envStatus ?? null);
    setCleanupSummary(nextCleanup);
    setMigrationRequired(Boolean(json.migrationRequired));
    setLoadError(json.error || "");
    onPendingCountChange?.(nextPhotos.length);
    onCleanupSummaryChange?.(nextCleanup);
  }, [onCleanupSummaryChange, onPendingCountChange]);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        await fetchInbox();
      } catch (err: unknown) {
        if (!active) return;
        setLoadError(
          err instanceof Error
            ? err.message
            : "수집함을 불러오는 중 오류가 발생했습니다."
        );
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [fetchInbox]);

  const handleManualRefresh = async () => {
    setLoading(true);
    setLoadError("");
    try {
      await fetchInbox();
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : "수집함 새로고침에 실패했습니다.";
      setLoadError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const groups = useMemo(() => buildInboxGroups(photos), [photos]);

  const eligibleGroups = useMemo(
    () => groups.filter((g) => canCommitInboxGroup(g).allowed),
    [groups]
  );

  const oversizedGroups = useMemo(
    () => groups.filter((g) => !canCommitInboxGroup(g).allowed),
    [groups]
  );

  const selectedGroups = useMemo(
    () => eligibleGroups.filter((g) => !deselectedKeys.has(g.groupKey)),
    [deselectedKeys, eligibleGroups]
  );

  const badNotePhotos = useMemo(
    () => photos.filter((p) => Boolean(p.ai_note)),
    [photos]
  );

  const activeRotatedCount = useMemo(
    () =>
      photos.reduce(
        (count, p) => count + (manualRotations[p.id] ? 1 : 0),
        0
      ),
    [manualRotations, photos]
  );

  const totalPages = showAllGroups
    ? 1
    : Math.max(1, Math.ceil(groups.length / GROUPS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);
  const pageStartIdx = showAllGroups ? 0 : (safePage - 1) * GROUPS_PER_PAGE;
  const visibleGroups = useMemo(
    () =>
      showAllGroups
        ? groups
        : groups.slice(pageStartIdx, pageStartIdx + GROUPS_PER_PAGE),
    [groups, pageStartIdx, showAllGroups]
  );

  const visibleSelectedGroups = useMemo(
    () =>
      visibleGroups.filter(
        (g) => canCommitInboxGroup(g).allowed && !deselectedKeys.has(g.groupKey)
      ),
    [deselectedKeys, visibleGroups]
  );

  const visiblePhotoIdsKey = useMemo(
    () => visibleGroups.flatMap((g) => g.photos.map((p) => p.id)).join(","),
    [visibleGroups]
  );

  useEffect(() => {
    if (!visiblePhotoIdsKey) return;
    const ids = visiblePhotoIdsKey.split(",").filter(Boolean);
    void thumbStore.prefetchIds(ids);
  }, [thumbStore, visiblePhotoIdsKey]);

  const isBusy =
    loading ||
    persistingOp ||
    recoveringStuck ||
    groupingProgress.active ||
    analyzeProgress.active ||
    commitProgress.active;

  const toolbarTopRef = useRef<HTMLDivElement | null>(null);

  const scrollToInboxTop = useCallback(() => {
    if (typeof window === "undefined") return;
    const anchorEl = toolbarTopRef.current;
    if (!anchorEl) {
      window.scrollTo({ top: 0, behavior: "auto" });
      return;
    }
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    const stickyHeader = anchorEl
      .closest("div.min-h-screen")
      ?.querySelector("header");
    const headerHeight = stickyHeader
      ? stickyHeader.getBoundingClientRect().height
      : 0;
    const targetTop = Math.max(
      0,
      anchorEl.getBoundingClientRect().top + window.scrollY - headerHeight - 16
    );
    if (window.scrollY > targetTop) {
      window.scrollTo({
        top: targetTop,
        behavior: prefersReducedMotion ? "auto" : "smooth",
      });
    }
  }, []);

  const handleStepPage = useCallback(
    (delta: -1 | 1) => {
      setCurrentPage((prev) =>
        Math.max(1, Math.min(totalPages, Math.min(prev, totalPages) + delta))
      );
      scrollToInboxTop();
    },
    [scrollToInboxTop, totalPages]
  );

  const renderPageNavButtons = () => (
    <>
      <button
        type="button"
        disabled={safePage <= 1}
        onClick={() => handleStepPage(-1)}
        className="rounded border border-[#CBD2DC] bg-white px-2.5 py-1 font-bold hover:border-[#141A23] disabled:opacity-40 cursor-pointer"
      >
        이전 20개
      </button>
      <button
        type="button"
        disabled={safePage >= totalPages}
        onClick={() => handleStepPage(1)}
        className="rounded border border-[#CBD2DC] bg-white px-2.5 py-1 font-bold hover:border-[#141A23] disabled:opacity-40 cursor-pointer"
      >
        다음 20개
      </button>
    </>
  );

  const persistUpdates = async (
    updates: readonly TelegramGroupUpdateItem[]
  ) => {
    if (updates.length === 0) return;
    for (const slice of chunkTelegramItems(updates)) {
      const headers = await thumbStore.getAuthHeaders();
      const res = await fetch("/api/admin/telegram-inbox", {
        method: "PATCH",
        headers: {
          ...headers,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ updates: slice }),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        throw new Error(json.error || "묶음 변경 저장에 실패했습니다.");
      }
    }
  };

  const handleSwapGroupPhotos = async (
    groupKey: string,
    indexA: number,
    indexB: number,
    groupNumberLabel?: string
  ) => {
    if (isBusy) return;
    const res = swapInboxGroupPhotos(groups, groupKey, indexA, indexB);
    if (!res.changed) return;

    const prevPhotos = photos;
    const prevReorderedKeys = reorderedGroupKeys;
    const persistedKey = res.changedUpdates[0]?.group_key || groupKey;

    setPhotos(res.photos);
    setReorderedGroupKeys((prev) => {
      const next = new Set(prev);
      next.add(groupKey);
      next.add(persistedKey);
      return next;
    });
    setReorderStatusText(
      `묶음 ${groupNumberLabel ? `#${groupNumberLabel}` : ""}의 ${
        indexA + 1
      }번과 ${indexB + 1}번 사진 순서를 서로 교환했습니다.`
    );
    setPersistingOp(true);
    try {
      await persistUpdates(res.changedUpdates);
      toast.success(
        `${indexA + 1}번 ↔ ${indexB + 1}번 사진 순서를 서로 교환했습니다.`
      );
    } catch (err: unknown) {
      setPhotos(prevPhotos);
      setReorderedGroupKeys(prevReorderedKeys);
      toast.error(
        err instanceof Error ? err.message : "사진 순서 교환 저장에 실패했습니다."
      );
    } finally {
      setPersistingOp(false);
    }
  };

  const handlePairFixedTwo = async () => {
    if (isBusy || photos.length === 0) return;
    const prevPhotos = photos;
    const paired = pairInboxPhotosByFixedSize(
      photos,
      TELEGRAM_RECOMMENDED_PHOTOS_PER_PRODUCT
    );
    setPhotos(paired.photos);
    setDeselectedKeys(new Set());
    setCurrentPage(1);
    setPersistingOp(true);
    try {
      await persistUpdates(paired.updates);
      toast.success(
        `${photos.length}장을 2장씩 ${paired.groupCount}개 묶음으로 즉시 나눴습니다 (AI 비용 0원).`
      );
    } catch (err: unknown) {
      setPhotos(prevPhotos);
      toast.error(
        err instanceof Error
          ? err.message
          : "2장씩 즉시 묶기 저장에 실패했습니다."
      );
    } finally {
      setPersistingOp(false);
    }
  };

  const handleSplitBefore = async (photoId: string) => {
    if (isBusy) return;
    const res = splitInboxGroupBeforePhoto(groups, photoId);
    if (!res.changed) return;

    const prevPhotos = photos;
    setPhotos(res.groups.flatMap((g) => g.photos));
    setPersistingOp(true);
    try {
      await persistUpdates(res.changedUpdates);
      toast.success("제품 묶음을 분리했습니다.");
    } catch (err: unknown) {
      setPhotos(prevPhotos);
      toast.error(
        err instanceof Error ? err.message : "묶음 분리에 실패했습니다."
      );
    } finally {
      setPersistingOp(false);
    }
  };

  const handleRePairFromPhoto = async (photoId: string) => {
    if (isBusy) return;
    const res = rePairInboxFromPhoto(
      groups,
      photoId,
      TELEGRAM_RECOMMENDED_PHOTOS_PER_PRODUCT
    );
    if (!res.changed) return;

    const prevPhotos = photos;
    setPhotos(res.photos);
    setDeselectedKeys(new Set());
    setPersistingOp(true);
    try {
      await persistUpdates(res.changedUpdates);
      toast.success(
        `선택한 사진부터 뒤쪽 ${res.repaintedGroupCount}개 묶음을 2장씩 재정렬했습니다.`
      );
    } catch (err: unknown) {
      setPhotos(prevPhotos);
      toast.error(
        err instanceof Error
          ? err.message
          : "뒤쪽 2장씩 재정렬 저장에 실패했습니다."
      );
    } finally {
      setPersistingOp(false);
    }
  };

  const handleMergeWithPrevious = async (groupIndex: number) => {
    if (isBusy) return;
    const res = mergeInboxGroupWithPrevious(groups, groupIndex);
    if (!res.changed) return;

    const prevPhotos = photos;
    setPhotos(res.groups.flatMap((g) => g.photos));
    setPersistingOp(true);
    try {
      await persistUpdates(res.changedUpdates);
      toast.success("앞 묶음과 합쳤습니다.");
    } catch (err: unknown) {
      setPhotos(prevPhotos);
      toast.error(
        err instanceof Error ? err.message : "묶음 합치기에 실패했습니다."
      );
    } finally {
      setPersistingOp(false);
    }
  };

  const handleDiscardPhotos = async (ids: string[], confirmMsg?: string) => {
    if (isBusy || ids.length === 0) return;
    if (confirmMsg && !confirm(confirmMsg)) return;

    const prevPhotos = photos;
    const nextGroups = removePhotosFromInboxGroups(groups, ids);
    const nextPhotos = nextGroups.flatMap((g) => g.photos);
    setPhotos(nextPhotos);
    onPendingCountChange?.(nextPhotos.length);
    setPersistingOp(true);

    try {
      for (const slice of chunkTelegramItems(ids)) {
        const headers = await thumbStore.getAuthHeaders();
        const res = await fetch("/api/admin/telegram-inbox", {
          method: "DELETE",
          headers: {
            ...headers,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ ids: slice }),
        });
        const json = (await res.json().catch(() => ({}))) as { error?: string };
        if (!res.ok) {
          throw new Error(json.error || "사진 제외 처리에 실패했습니다.");
        }
      }
      for (const id of ids) {
        thumbStore.revoke(id);
      }
      pruneManualRotations(ids);
      toast.success(
        ids.length === 1
          ? "선택한 사진을 수집함에서 제외했습니다."
          : `${ids.length}장을 수집함에서 제외했습니다.`
      );
    } catch (err: unknown) {
      setPhotos(prevPhotos);
      onPendingCountChange?.(prevPhotos.length);
      toast.error(
        err instanceof Error ? err.message : "사진 제외에 실패했습니다."
      );
    } finally {
      setPersistingOp(false);
    }
  };

  const handleDiscardSelectedGroups = async () => {
    if (isBusy || selectedGroups.length === 0) return;
    const targetIds = selectedGroups.flatMap((g) => g.photos.map((p) => p.id));
    if (targetIds.length === 0) return;

    const confirmMsg =
      selectedGroups.length === eligibleGroups.length && eligibleGroups.length > 1
        ? `현재 등록 가능 묶음 전체(${selectedGroups.length}개, 사진 ${targetIds.length}장)가 선택되어 있습니다.\n모두 수집함에서 제외할까요?\n\n일부만 제외하려면 [취소] 후 [전체 선택 해제]를 눌러 지울 묶음만 체크하세요.`
        : `선택한 ${selectedGroups.length}개 묶음(사진 ${targetIds.length}장)을 수집함에서 제외할까요?`;

    await handleDiscardPhotos(targetIds, confirmMsg);
  };

  const handleClearAllInbox = async () => {
    if (isBusy || photos.length === 0) return;
    const confirmed = confirm(
      `수집함에 대기 중인 사진 ${photos.length}장(${groups.length}개 묶음)을 한 번에 모두 비울까요?\n\n- 쇼핑몰에 이미 등록된 상품과 사진은 안전하게 유지됩니다.\n- 다시 받으려면 텔레그램 방에 올릴 사진만 새로 전송해 주세요.`
    );
    if (!confirmed) return;

    const prevPhotos = photos;
    const prevRotations = manualRotations;
    const prevDeselected = deselectedKeys;
    const prevReordered = reorderedGroupKeys;
    const prevFailed = failedByGroup;

    setPhotos([]);
    onPendingCountChange?.(0);
    setDeselectedKeys(new Set());
    setReorderedGroupKeys(new Set());
    setFailedByGroup({});
    setManualRotations({});
    saveStoredManualRotations({});
    setCurrentPage(1);
    setPersistingOp(true);

    try {
      const headers = await thumbStore.getAuthHeaders();
      const res = await fetch("/api/admin/telegram-inbox", {
        method: "DELETE",
        headers: {
          ...headers,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ clearAll: true }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        error?: string;
        discardedCount?: number;
      };
      if (!res.ok) {
        throw new Error(json.error || "수집함 전체 비우기에 실패했습니다.");
      }

      for (const p of prevPhotos) {
        thumbStore.revoke(p.id);
      }
      toast.success(
        `수집함 대기 사진 ${json.discardedCount ?? prevPhotos.length}장을 모두 비웠습니다.`
      );
    } catch (err: unknown) {
      setPhotos(prevPhotos);
      onPendingCountChange?.(prevPhotos.length);
      setManualRotations(prevRotations);
      saveStoredManualRotations(prevRotations);
      setDeselectedKeys(prevDeselected);
      setReorderedGroupKeys(prevReordered);
      setFailedByGroup(prevFailed);
      toast.error(
        err instanceof Error ? err.message : "수집함 비우기에 실패했습니다."
      );
    } finally {
      setPersistingOp(false);
    }
  };

  const handleRunAiGrouping = async () => {
    if (isBusy || photos.length === 0) return;
    const totalBatches = Math.max(1, Math.ceil(photos.length / AI_GROUP_CHUNK_SIZE));

    setGroupingProgress({
      active: true,
      done: 0,
      total: totalBatches,
      note: `총 ${photos.length}장을 기본 ${TELEGRAM_RECOMMENDED_PHOTOS_PER_PRODUCT}장(최대 ${TELEGRAM_MAX_PHOTOS_PER_PRODUCT}장) 단위로 분석 중입니다...`,
    });

    try {
      let cursor = 0;
      let carryIds: string[] = [];
      let batchIdx = 0;

      while (cursor < photos.length) {
        const nextSlice = photos.slice(cursor, cursor + AI_GROUP_CHUNK_SIZE);
        cursor += nextSlice.length;

        const batchPhotoIds = Array.from(
          new Set([...carryIds, ...nextSlice.map((p) => p.id)])
        );

        const headers = await thumbStore.getAuthHeaders();
        const res = await fetch("/api/admin/telegram-inbox/group", {
          method: "POST",
          headers: {
            ...headers,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ photoIds: batchPhotoIds }),
        });
        const json = (await res.json().catch(() => ({}))) as {
          error?: string;
          lastGroupPhotoIds?: string[];
        };
        if (!res.ok) {
          throw new Error(
            json.error || `AI 자동 묶음 ${batchIdx + 1}번째 배치 실패`
          );
        }

        const tailIds = Array.isArray(json.lastGroupPhotoIds)
          ? json.lastGroupPhotoIds
          : [];
        carryIds =
          cursor < photos.length && tailIds.length >= 1 && tailIds.length <= 2
            ? tailIds
            : [];

        batchIdx++;
        setGroupingProgress({
          active: true,
          done: Math.min(batchIdx, totalBatches),
          total: totalBatches,
          note: `AI 묶음 배치 ${batchIdx}/${totalBatches} 완료`,
        });
      }

      await fetchInbox();
      setDeselectedKeys(new Set());
      toast.success(
        `AI 자동 묶음이 완료되었습니다 (기본 ${TELEGRAM_RECOMMENDED_PHOTOS_PER_PRODUCT}장 · 최대 ${TELEGRAM_MAX_PHOTOS_PER_PRODUCT}장 단위).`
      );
    } catch (err: unknown) {
      toast.error(
        err instanceof Error
          ? err.message
          : "AI 자동 묶음 중 오류가 발생했습니다."
      );
    } finally {
      setGroupingProgress({ active: false, done: 0, total: 0, note: "" });
    }
  };

  const handleRecoverStuckProcessing = async () => {
    if (recoveringStuck) return;
    setRecoveringStuck(true);
    try {
      const headers = await thumbStore.getAuthHeaders();
      const res = await fetch("/api/admin/telegram-inbox", {
        method: "PATCH",
        headers: {
          ...headers,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ recoverStuckProcessing: true }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        error?: string;
        recoveredCount?: number;
      };
      if (!res.ok) {
        throw new Error(json.error || "멈춘 사진 복구에 실패했습니다.");
      }
      toast.success(
        `멈춰 있던 사진 ${json.recoveredCount ?? stuckProcessingCount}장을 대기 상태로 복구했습니다.`
      );
      await fetchInbox();
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : "멈춘 사진 복구에 실패했습니다."
      );
    } finally {
      setRecoveringStuck(false);
    }
  };

  const updateGroupDraft = useCallback(
    (groupKey: string, patch: Partial<TelegramInboxDraft>) => {
      setDraftsByGroup((prev) => {
        const base = prev[groupKey] ?? createEmptyDraft(defaultTargetStatus);
        return {
          ...prev,
          [groupKey]: {
            ...base,
            ...patch,
          },
        };
      });
    },
    [defaultTargetStatus]
  );

  const requestGroupAnalyze = useCallback(
    async (
      grp: TelegramInboxGroup,
      options?: { silentToast?: boolean }
    ): Promise<{ ok: true; draft: TelegramInboxDraft } | { ok: false; status: number; error: string }> => {
      const photoIds = grp.photos.map((p) => p.id);
      const groupManualRotations: Record<string, QuarterTurnDegrees> = {};
      for (const id of photoIds) {
        const deg = manualRotations[id];
        if (deg) groupManualRotations[id] = deg;
      }

      setAnalyzingGroupKeys((prev) => {
        const next = new Set(prev);
        next.add(grp.groupKey);
        return next;
      });

      try {
        const headers = await thumbStore.getAuthHeaders();
        const res = await fetch("/api/admin/telegram-inbox/analyze", {
          method: "POST",
          headers: {
            ...headers,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            photoIds,
            manualRotations: groupManualRotations,
          }),
        });
        const json = (await res.json().catch(() => ({}))) as {
          error?: string;
          draft?: TelegramInboxDraft;
        };

        if (!res.ok || !json.draft) {
          const msg = json.error || `AI 초안 생성 실패 (${res.status})`;
          setDraftsByGroup((prev) => {
            const base = prev[grp.groupKey] ?? createEmptyDraft(defaultTargetStatus);
            return {
              ...prev,
              [grp.groupKey]: {
                ...base,
                aiError: msg,
              },
            };
          });
          if (!options?.silentToast) {
            toast.error(`${msg} (직접 입력해 바로 등록할 수 있습니다)`);
          }
          return { ok: false, status: res.status, error: msg };
        }

        const aiDraft = json.draft;
        let mergedDraft: TelegramInboxDraft = {
          ...aiDraft,
          targetStatus: defaultTargetStatus,
          aiError: undefined,
        };
        setDraftsByGroup((prev) => {
          const existing = prev[grp.groupKey];
          mergedDraft = {
            ...aiDraft,
            price: existing?.price || aiDraft.price || "",
            targetStatus: existing?.targetStatus ?? defaultTargetStatus,
            aiError: undefined,
          };
          return {
            ...prev,
            [grp.groupKey]: mergedDraft,
          };
        });
        setFailedByGroup((prev) => {
          if (!(grp.groupKey in prev)) return prev;
          const next = { ...prev };
          delete next[grp.groupKey];
          return next;
        });
        if (!options?.silentToast) {
          toast.success("AI 초안이 준비되었습니다. 확인 후 바로 등록하세요.");
        }
        return { ok: true, draft: mergedDraft };
      } catch (err: unknown) {
        const msg =
          err instanceof Error
            ? err.message
            : "AI 초안 생성 중 네트워크 오류가 발생했습니다.";
        setDraftsByGroup((prev) => {
          const base = prev[grp.groupKey] ?? createEmptyDraft(defaultTargetStatus);
          return {
            ...prev,
            [grp.groupKey]: {
              ...base,
              aiError: msg,
            },
          };
        });
        if (!options?.silentToast) {
          toast.error(`${msg} (직접 입력해 바로 등록할 수 있습니다)`);
        }
        return { ok: false, status: 500, error: msg };
      } finally {
        setAnalyzingGroupKeys((prev) => {
          if (!prev.has(grp.groupKey)) return prev;
          const next = new Set(prev);
          next.delete(grp.groupKey);
          return next;
        });
      }
    },
    [defaultTargetStatus, manualRotations, thumbStore]
  );

  const handleRunBulkAnalyze = async (
    targetGroups: readonly TelegramInboxGroup[]
  ) => {
    const validTargets = targetGroups.filter((g) => canCommitInboxGroup(g).allowed);
    if (isBusy || validTargets.length === 0) return;

    const ANALYZE_CONCURRENCY = 2;
    const workerCount = Math.min(ANALYZE_CONCURRENCY, validTargets.length);

    abortAnalyzeRef.current = false;
    setAnalyzeProgress({
      active: true,
      done: 0,
      total: validTargets.length,
      success: 0,
      currentLabel: `AI 초안 생성 중 (0/${validTargets.length}건)...`,
    });

    let done = 0;
    let success = 0;
    let nextIdx = 0;
    let rateLimited = false;

    const worker = async () => {
      while (true) {
        if (abortAnalyzeRef.current) return;
        const idx = nextIdx++;
        if (idx >= validTargets.length) return;
        const grp = validTargets[idx];
        const res = await requestGroupAnalyze(grp, { silentToast: true });
        if (res.ok) {
          success++;
        } else if (res.status === 429) {
          abortAnalyzeRef.current = true;
          if (!rateLimited) {
            rateLimited = true;
            toast.error(
              res.error ||
                "Gemini 호출 한도(429)에 도달해 나머지 초안 생성을 중단했습니다."
            );
          }
        }
        done++;
        setAnalyzeProgress({
          active: true,
          done,
          total: validTargets.length,
          success,
          currentLabel: `AI 초안 생성 중 (${done}/${validTargets.length}건 · 성공 ${success}건)`,
        });
      }
    };

    await Promise.all(Array.from({ length: workerCount }, () => worker()));

    setAnalyzeProgress({
      active: false,
      done: 0,
      total: 0,
      success: 0,
      currentLabel: "",
    });

    if (success > 0 && success === validTargets.length) {
      toast.success(
        `${success}개 묶음의 AI 초안이 카드에 채워졌습니다. 확인 후 바로 판매중으로 등록하세요.`
      );
    } else if (success > 0) {
      toast(
        `${success}/${validTargets.length}건 초안 완료 (실패 건은 직접 입력 후 바로 등록 가능)`
      );
    } else if (!rateLimited) {
      toast.error(
        "AI 초안 생성에 실패했습니다. 각 카드에서 [확인·바로 등록]으로 직접 입력해 등록할 수 있습니다."
      );
    }
  };

  const commitSingleGroupDirect = useCallback(
    async (
      grp: TelegramInboxGroup,
      draftOverride?: TelegramInboxDraft | null,
      explicitStatus?: TelegramCommitTargetStatus
    ): Promise<
      | { ok: true; product: AdminProductRow; committedIds: string[]; status: TelegramCommitTargetStatus }
      | { ok: false; statusCode: number; error: string }
    > => {
      const commitIds = grp.photos.map((p) => p.id);
      const groupManualRotations: Record<string, QuarterTurnDegrees> = {};
      for (const id of commitIds) {
        const deg = manualRotations[id];
        if (deg) groupManualRotations[id] = deg;
      }

      const activeDraft =
        draftOverride !== undefined ? draftOverride : draftsByGroup[grp.groupKey];
      const hasValidDraft = Boolean(activeDraft && activeDraft.title.trim());
      const resolvedStatus: TelegramCommitTargetStatus =
        explicitStatus ??
        activeDraft?.targetStatus ??
        defaultTargetStatus;

      setCommittingGroupKeys((prev) => {
        const next = new Set(prev);
        next.add(grp.groupKey);
        return next;
      });

      try {
        const headers = await thumbStore.getAuthHeaders();
        const res = await fetch("/api/admin/telegram-inbox/commit", {
          method: "POST",
          headers: {
            ...headers,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            photoIds: commitIds,
            manualRotations: groupManualRotations,
            preserveOrder:
              reorderedGroupKeys.has(grp.groupKey) ||
              isGroupOrderCustomized(grp.photos),
            targetStatus: resolvedStatus,
            ...(hasValidDraft && activeDraft
              ? {
                  draft: {
                    title: activeDraft.title,
                    category: activeDraft.category,
                    modelNumber: activeDraft.modelNumber,
                    price: activeDraft.price,
                    description: activeDraft.description,
                    imageRotations: activeDraft.imageRotations,
                    imageCrops: activeDraft.imageCrops,
                  },
                }
              : {}),
          }),
        });

        const json = (await res.json().catch(() => ({}))) as {
          error?: string;
          product?: AdminProductRow;
          committedPhotoIds?: string[];
          markCommittedFailed?: boolean;
        };

        if (!res.ok || !json.product) {
          return {
            ok: false,
            statusCode: res.status,
            error: json.error || `등록 실패 (${res.status})`,
          };
        }

        if (json.markCommittedFailed) {
          toast.error(
            `'${json.product.title}' 상품은 등록되었지만 수집함 상태 업데이트에 실패했습니다. 중복 등록되지 않도록 새로고침 후 확인해 주세요.`,
            { duration: 6000 }
          );
        }

        const committedArr = json.committedPhotoIds ?? commitIds;
        const committedLocalSet = new Set(committedArr);
        for (const cid of committedArr) {
          thumbStore.revoke(cid);
        }
        setPhotos((prev) => {
          const next = prev.filter((p) => !committedLocalSet.has(p.id));
          onPendingCountChange?.(next.length);
          return next;
        });
        pruneManualRotations(committedArr);
        setDraftsByGroup((prev) => {
          if (!(grp.groupKey in prev)) return prev;
          const next = { ...prev };
          delete next[grp.groupKey];
          return next;
        });
        setFailedByGroup((prev) => {
          if (!(grp.groupKey in prev)) return prev;
          const next = { ...prev };
          delete next[grp.groupKey];
          return next;
        });
        setCommittedSummary((prev) => ({
          sellingCount:
            prev.sellingCount +
            (resolvedStatus === PRODUCT_STATUS.SELLING ? 1 : 0),
          pendingCount:
            prev.pendingCount +
            (resolvedStatus === PRODUCT_STATUS.PENDING_REVIEW ? 1 : 0),
        }));
        onProductCreated?.(json.product);
        return {
          ok: true,
          product: json.product,
          committedIds: committedArr,
          status: resolvedStatus,
        };
      } catch (err: unknown) {
        return {
          ok: false,
          statusCode: 500,
          error:
            err instanceof Error
              ? err.message
              : "등록 처리 중 알 수 없는 오류",
        };
      } finally {
        setCommittingGroupKeys((prev) => {
          if (!prev.has(grp.groupKey)) return prev;
          const next = new Set(prev);
          next.delete(grp.groupKey);
          return next;
        });
      }
    },
    [
      defaultTargetStatus,
      draftsByGroup,
      manualRotations,
      onPendingCountChange,
      onProductCreated,
      pruneManualRotations,
      reorderedGroupKeys,
      thumbStore,
    ]
  );

  const handleOpenRegisterDrawer = useCallback(
    (grp: TelegramInboxGroup) => {
      const existing = draftsByGroup[grp.groupKey];
      if (!existing) {
        setDraftsByGroup((prev) => ({
          ...prev,
          [grp.groupKey]: createEmptyDraft(defaultTargetStatus),
        }));
      }
      setDrawerGroupKey(grp.groupKey);
      if (
        !existing?.analyzedAt &&
        !existing?.title.trim() &&
        !analyzingGroupKeys.has(grp.groupKey)
      ) {
        void requestGroupAnalyze(grp, { silentToast: true });
      }
    },
    [analyzingGroupKeys, defaultTargetStatus, draftsByGroup, requestGroupAnalyze]
  );

  const handleQuickCommitCard = async (grp: TelegramInboxGroup) => {
    if (committingGroupKeys.has(grp.groupKey)) return;
    const draft = draftsByGroup[grp.groupKey];
    if (!draft || !draft.title.trim()) {
      handleOpenRegisterDrawer(grp);
      return;
    }

    const res = await commitSingleGroupDirect(grp, draft, draft.targetStatus);
    if (!res.ok) {
      setFailedByGroup((prev) => ({ ...prev, [grp.groupKey]: res.error }));
      toast.error(res.error);
      return;
    }

    if (drawerGroupKey === grp.groupKey) {
      setDrawerGroupKey(null);
    }
    toast.success(
      res.status === PRODUCT_STATUS.SELLING
        ? `'${res.product.title}' 상품이 판매중으로 즉시 공개되었습니다.`
        : `'${res.product.title}' 상품이 검수대기로 저장되었습니다.`
    );
  };

  const runCommitQueue = async (targetGroups: readonly TelegramInboxGroup[]) => {
    const validTargets = targetGroups.filter((g) => canCommitInboxGroup(g).allowed);
    if (isBusy || validTargets.length === 0) return;

    const COMMIT_CONCURRENCY = 2;
    const workerCount = Math.min(COMMIT_CONCURRENCY, validTargets.length);

    abortCommitRef.current = false;
    setCommitProgress({
      active: true,
      done: 0,
      total: validTargets.length,
      success: 0,
      currentLabel:
        workerCount > 1
          ? `동시 ${workerCount}건 고속 등록을 준비 중입니다...`
          : "등록을 준비 중입니다...",
    });

    const nextFailures: Record<string, string> = { ...failedByGroup };
    let successCount = 0;
    let completedCount = 0;
    let nextIdx = 0;
    let abortNotified = false;

    const runWorker = async () => {
      while (true) {
        if (abortCommitRef.current) {
          if (!abortNotified) {
            abortNotified = true;
            toast("나머지 일괄 등록이 중단되었습니다.");
          }
          return;
        }

        const currentIdx = nextIdx++;
        if (currentIdx >= validTargets.length) return;

        const grp = validTargets[currentIdx];
        let activeDraft: TelegramInboxDraft | null =
          draftsByGroup[grp.groupKey] ?? null;

        // 초안이 아직 없는 묶음은 먼저 경량 analyze(DB 잠금 없음)를 실행해 60초 타임아웃을 원천 방지
        if (!activeDraft || !activeDraft.title.trim()) {
          const analyzeRes = await requestGroupAnalyze(grp, { silentToast: true });
          if (!analyzeRes.ok) {
            if (analyzeRes.status === 429) {
              abortCommitRef.current = true;
              if (!abortNotified) {
                abortNotified = true;
                toast.error(
                  analyzeRes.error ||
                    "Gemini 호출 한도(429)에 도달해 나머지 일괄 등록을 자동 중단했습니다."
                );
              }
            }
            nextFailures[grp.groupKey] = analyzeRes.error;
            completedCount++;
            setCommitProgress({
              active: true,
              done: completedCount,
              total: validTargets.length,
              success: successCount,
              currentLabel: `고속 등록 중 · ${completedCount}/${validTargets.length}건 완료`,
            });
            continue;
          }
          activeDraft = analyzeRes.draft;
        }

        const commitRes = await commitSingleGroupDirect(
          grp,
          activeDraft,
          activeDraft.targetStatus ?? defaultTargetStatus
        );
        if (!commitRes.ok) {
          if (commitRes.statusCode === 429) {
            abortCommitRef.current = true;
            if (!abortNotified) {
              abortNotified = true;
              toast.error(
                commitRes.error ||
                  "호출 한도(429)에 도달해 나머지 일괄 등록을 중단했습니다."
              );
            }
          }
          nextFailures[grp.groupKey] = commitRes.error;
        } else {
          delete nextFailures[grp.groupKey];
          successCount++;
        }

        completedCount++;
        setCommitProgress({
          active: true,
          done: completedCount,
          total: validTargets.length,
          success: successCount,
          currentLabel:
            workerCount > 1
              ? `동시 ${workerCount}건 고속 등록 중 · ${completedCount}/${validTargets.length}건 완료`
              : `${completedCount}/${validTargets.length}건 처리 완료`,
        });
      }
    };

    await Promise.all(
      Array.from({ length: workerCount }, () => runWorker())
    );

    setFailedByGroup(nextFailures);

    if (successCount > 0) {
      await onProductsChanged?.();
    }

    const failedTargetGroups = validTargets.filter((g) =>
      Boolean(nextFailures[g.groupKey])
    );
    const failedCount = failedTargetGroups.length;
    const firstErrMsg = failedTargetGroups
      .map((g) => nextFailures[g.groupKey])
      .find(Boolean);

    if (successCount > 0 && failedCount === 0) {
      toast.success(
        defaultTargetStatus === PRODUCT_STATUS.SELLING
          ? `${successCount}건이 판매중으로 즉시 공개되었습니다.`
          : `${successCount}건이 검수대기로 저장되었습니다.`
      );
    } else if (successCount > 0) {
      toast.error(
        `${successCount}건 등록, ${failedCount}건 실패${
          firstErrMsg ? `: ${firstErrMsg}` : ""
        }`
      );
    } else if (failedCount > 0 && !abortNotified) {
      toast.error(
        firstErrMsg
          ? `일괄 등록 실패: ${firstErrMsg}`
          : "일괄 등록에 실패했습니다."
      );
    }

    setCommitProgress({
      active: false,
      done: 0,
      total: 0,
      success: 0,
      currentLabel: "",
    });
  };

  const handleRunSoldCleanup = async () => {
    if (runningCleanup || cleanupSummary.photoCount === 0) return;
    if (
      !confirm(
        `판매완료 후 90일이 지난 ${cleanupSummary.productCount}개 매물의 보조사진 ${cleanupSummary.photoCount}장을 정리할까요?\n(대표 1번 사진은 보존됩니다)`
      )
    ) {
      return;
    }

    setRunningCleanup(true);
    try {
      const headers = await getAdminAuthHeaders();
      const res = await fetch("/api/admin/cleanup-sold-photos", {
        method: "POST",
        headers: {
          ...headers,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          dryRun: false,
          confirmDelete: true,
          minAgeDays: 90,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        error?: string;
        cleanedProductCount?: number;
        deletedFileCount?: number;
        storageErrorCount?: number;
      };
      if (!res.ok) {
        throw new Error(json.error || "보조사진 정리에 실패했습니다.");
      }

      const storageErrCount = json.storageErrorCount ?? 0;
      if (storageErrCount > 0) {
        toast.error(
          `${json.cleanedProductCount ?? 0}건 DB 정리 완료, Storage 파일 ${storageErrCount}건 삭제가 보류되었습니다.`
        );
      } else {
        toast.success(
          `${json.cleanedProductCount ?? 0}건의 오래된 판매완료 보조사진(${json.deletedFileCount ?? 0}장)을 정리했습니다.`
        );
      }
      await fetchInbox();
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : "보조사진 정리에 실패했습니다."
      );
    } finally {
      setRunningCleanup(false);
    }
  };

  const handleInspectSetup = async () => {
    if (checkingSetup) return;
    setCheckingSetup(true);
    try {
      const headers = await getAdminAuthHeaders();
      const res = await fetch("/api/admin/telegram-inbox/setup", {
        headers,
        cache: "no-store",
      });
      const json = (await res.json().catch(() => ({}))) as {
        error?: string;
        webhookUrl?: string | null;
        expectedWebhookUrl?: string;
        pendingUpdateCount?: number;
        lastErrorMessage?: string | null;
        recentChats?: Array<{ chatId: string; title: string; type: string }>;
      };
      if (!res.ok) {
        throw new Error(json.error || "텔레그램 연동 상태 확인에 실패했습니다.");
      }
      setSetupInfo({
        webhookUrl: json.webhookUrl ?? null,
        expectedWebhookUrl: json.expectedWebhookUrl,
        pendingUpdateCount: json.pendingUpdateCount ?? 0,
        lastErrorMessage: json.lastErrorMessage ?? null,
        recentChats: Array.isArray(json.recentChats) ? json.recentChats : [],
      });
    } catch (err: unknown) {
      toast.error(
        err instanceof Error
          ? err.message
          : "텔레그램 연동 상태 조회 중 오류가 발생했습니다."
      );
    } finally {
      setCheckingSetup(false);
    }
  };

  const handleRegisterWebhook = async () => {
    if (registeringWebhook) return;
    setRegisteringWebhook(true);
    try {
      const headers = await getAdminAuthHeaders();
      const res = await fetch("/api/admin/telegram-inbox/setup", {
        method: "POST",
        headers: {
          ...headers,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ action: "register_webhook" }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        error?: string;
        webhookUrl?: string;
        message?: string;
      };
      if (!res.ok) {
        throw new Error(json.error || "웹훅 자동 등록에 실패했습니다.");
      }
      toast.success(json.message || "텔레그램 웹훅이 등록되었습니다.");
      await handleInspectSetup();
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : "웹훅 등록에 실패했습니다."
      );
    } finally {
      setRegisteringWebhook(false);
    }
  };

  const envIncomplete =
    envStatus &&
    (!envStatus.botConfigured ||
      !envStatus.ingestChatConfigured ||
      !envStatus.webhookSecretConfigured);

  const failedGroups = groups.filter((g) => Boolean(failedByGroup[g.groupKey]));
  const firstFailureMessage = failedGroups
    .map((g) => failedByGroup[g.groupKey])
    .find(Boolean);

  return (
    <section
      aria-label="텔레그램 사진 수집함"
      className="space-y-5"
    >
      {/* 환경/DB 설정 안내 배너 */}
      {(migrationRequired || envIncomplete || loadError) && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 space-y-2 text-hb-xs text-amber-950">
          <p className="font-bold text-hb-sm">
            텔레그램 수집함 초기 연동 점검 필요
          </p>
          {loadError && <p className="text-red-700 font-semibold">{loadError}</p>}
          {envStatus && (
            <div className="flex flex-wrap gap-2">
              <span
                className={`rounded-full px-2.5 py-1 font-bold border ${
                  envStatus.botConfigured
                    ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                    : "border-red-300 bg-white text-red-700"
                }`}
              >
                TELEGRAM_BOT_TOKEN {envStatus.botConfigured ? "연결됨" : "미설정"}
              </span>
              <span
                className={`rounded-full px-2.5 py-1 font-bold border ${
                  envStatus.ingestChatConfigured
                    ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                    : "border-red-300 bg-white text-red-700"
                }`}
              >
                TELEGRAM_INGEST_CHAT_ID{" "}
                {envStatus.ingestChatConfigured ? "연결됨" : "미설정"}
              </span>
              <span
                className={`rounded-full px-2.5 py-1 font-bold border ${
                  envStatus.webhookSecretConfigured
                    ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                    : "border-red-300 bg-white text-red-700"
                }`}
              >
                TELEGRAM_WEBHOOK_SECRET{" "}
                {envStatus.webhookSecretConfigured ? "연결됨" : "미설정"}
              </span>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              disabled={checkingSetup || !envStatus?.botConfigured}
              onClick={handleInspectSetup}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#141A23] bg-white px-3 py-1.5 text-hb-xs font-bold text-[#141A23] hover:bg-[#141A23] hover:text-white disabled:opacity-40 cursor-pointer"
            >
              <Icon d={ICON.search} className="w-3.5 h-3.5" />
              <span>
                {checkingSetup
                  ? "조회 중..."
                  : "전용방 ID 찾기 · 웹훅 상태 조회"}
              </span>
            </button>

            <button
              type="button"
              disabled={
                registeringWebhook ||
                !envStatus?.botConfigured ||
                !envStatus?.webhookSecretConfigured
              }
              onClick={handleRegisterWebhook}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#E8521A] px-3 py-1.5 text-hb-xs font-bold text-white hover:bg-[#D9531E] disabled:opacity-40 cursor-pointer"
            >
              <Icon d={ICON.link} className="w-3.5 h-3.5" />
              <span>
                {registeringWebhook ? "등록 중..." : "웹훅 원클릭 자동 등록"}
              </span>
            </button>
          </div>
        </div>
      )}

      {setupInfo && (
        <div className="rounded-xl border border-[#CBD2DC] bg-white p-4 space-y-2.5 text-hb-xs text-[#141A23] shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-bold text-hb-sm">텔레그램 웹훅 · 방 ID 진단 결과</p>
            <button
              type="button"
              onClick={() => setSetupInfo(null)}
              className="text-hb-xs font-semibold text-[#6B7280] hover:text-[#141A23] cursor-pointer"
            >
              닫기
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <p>
              현재 웹훅 URL:{" "}
              <strong className="break-all">
                {setupInfo.webhookUrl || "미등록"}
              </strong>{" "}
              {setupInfo.pendingUpdateCount > 0 &&
                `(대기 업데이트 ${setupInfo.pendingUpdateCount}건)`}
            </p>
            <button
              type="button"
              disabled={
                registeringWebhook ||
                !envStatus?.botConfigured ||
                !envStatus?.webhookSecretConfigured
              }
              onClick={handleRegisterWebhook}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#E8521A] px-3 py-1.5 text-hb-xs font-bold text-white hover:bg-[#D9531E] disabled:opacity-40 cursor-pointer"
            >
              <Icon d={ICON.link} className="w-3.5 h-3.5" />
              <span>
                {registeringWebhook
                  ? "등록 중..."
                  : setupInfo.webhookUrl
                  ? "웹훅 다시 등록"
                  : "웹훅 원클릭 자동 등록"}
              </span>
            </button>
          </div>

          {setupInfo.lastErrorMessage && (
            <p className="text-red-700 font-semibold">
              최근 텔레그램 전송 오류: {setupInfo.lastErrorMessage}
            </p>
          )}

          {setupInfo.recentChats.length > 0 ? (
            <div className="space-y-1.5 pt-1">
              <p className="font-bold text-[#374151]">
                최근 감지된 텔레그램 방/채널 (Chat ID 복사 가능):
              </p>
              <ul className="divide-y divide-[#E2E6EC] rounded-lg border border-[#E2E6EC] bg-[#F9FAFB]">
                {setupInfo.recentChats.map((chat) => (
                  <li
                    key={chat.chatId}
                    className="flex flex-wrap items-center justify-between gap-2 px-3 py-2"
                  >
                    <span>
                      <strong>{chat.title}</strong> ({chat.type}) · ID:{" "}
                      <code className="rounded bg-white px-1.5 py-0.5 border border-[#E2E6EC]">
                        {chat.chatId}
                      </code>
                    </span>
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await navigator.clipboard.writeText(chat.chatId);
                          toast.success(`Chat ID (${chat.chatId}) 복사 완료`);
                        } catch {
                          toast.error("복사에 실패했습니다.");
                        }
                      }}
                      className="inline-flex items-center gap-1 rounded border border-[#CBD2DC] bg-white px-2.5 py-1 text-hb-xs font-bold hover:border-[#141A23] cursor-pointer"
                    >
                      <Icon d={ICON.copy} className="w-3.5 h-3.5" />
                      <span>ID 복사</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            !setupInfo.webhookUrl && (
              <p className="text-[#6B7280]">
                감지된 최근 채팅이 없습니다. 전용 채널에 봇을 [관리자]로 추가한 뒤 사진 또는 메시지 1개를 올리고 다시 조회하세요.
              </p>
            )
          )}
        </div>
      )}

      {/* 멈춘(processing) 사진 자동 복구 배너 */}
      {stuckProcessingCount > 0 && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-hb-xs text-amber-950"
        >
          <div className="space-y-0.5">
            <p className="font-bold text-hb-sm">
              이전 등록 도중 멈춘 사진 {stuckProcessingCount}장이 감지되었습니다.
            </p>
            <p className="text-amber-900">
              네트워크 끊김이나 시간 초과로 잠긴 사진입니다. 아래 버튼으로 즉시 대기 목록에 되돌릴 수 있습니다.
            </p>
          </div>
          <button
            type="button"
            disabled={recoveringStuck}
            onClick={handleRecoverStuckProcessing}
            className="rounded-lg bg-amber-700 px-3.5 py-2 text-hb-xs font-bold text-white hover:bg-amber-800 disabled:opacity-40 cursor-pointer shrink-0"
          >
            {recoveringStuck
              ? "복구 중..."
              : `멈춘 사진 ${stuckProcessingCount}장 복구`}
          </button>
        </div>
      )}

      {/* 상단 툴바 */}
      <div
        ref={toolbarTopRef}
        className="rounded-xl border border-[#E2E6EC] bg-white p-4 sm:p-5 space-y-3.5 scroll-mt-36"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-hb-lg font-extrabold text-[#141A23]">
                텔레그램 원스톱 등록 스튜디오
              </h2>
              <span className="rounded-full bg-[#F5F2EC] px-2.5 py-0.5 text-hb-xs font-bold text-[#4B5260] tabular-nums">
                대기 {photos.length}장 · 묶음 {groups.length}개
              </span>
              {pendingReviewProducts.length > 0 && (
                <div
                  role="group"
                  aria-label="수집함 보기 전환"
                  className="inline-flex rounded-lg border border-[#E2DDD3] bg-[#FAF9F6] p-0.5 text-hb-xs font-bold"
                >
                  <button
                    type="button"
                    aria-pressed={subView === "inbox"}
                    onClick={() => setSubView("inbox")}
                    className={`rounded-md px-2.5 py-1 transition-colors cursor-pointer ${
                      subView === "inbox"
                        ? "bg-[#141A23] text-white"
                        : "text-[#4B5260] hover:text-[#141A23]"
                    }`}
                  >
                    대기 사진 ({groups.length})
                  </button>
                  <button
                    type="button"
                    aria-pressed={subView === "pending"}
                    onClick={() => setSubView("pending")}
                    className={`rounded-md px-2.5 py-1 transition-colors cursor-pointer ${
                      subView === "pending"
                        ? "bg-sky-700 text-white"
                        : "text-sky-800 hover:bg-sky-50"
                    }`}
                  >
                    검수대기 상품 ({pendingReviewProducts.length})
                  </button>
                </div>
              )}
            </div>
            <p className="mt-1 text-hb-xs text-[#6B7280]">
              다른 탭으로 이동할 필요 없이, 사진 묶기 → AI 초안 확인·가격 입력 → <strong>바로 판매중 공개</strong>까지 이 화면에서 한 번에 끝냅니다.
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={checkingSetup || !envStatus?.botConfigured}
              onClick={handleInspectSetup}
              className="rounded-lg border border-[#D1D5DB] bg-white px-3 py-1.5 text-hb-xs font-semibold text-[#374151] hover:border-[#141A23] hover:text-[#141A23] disabled:opacity-40 cursor-pointer transition-colors"
            >
              연동 점검
            </button>
            <button
              type="button"
              disabled={isBusy}
              onClick={handleManualRefresh}
              className="rounded-lg border border-[#D1D5DB] bg-white px-3 py-1.5 text-hb-xs font-semibold text-[#374151] hover:border-[#141A23] hover:text-[#141A23] disabled:opacity-40 cursor-pointer transition-colors"
            >
              새로고침
            </button>
          </div>
        </div>

        {subView === "inbox" && (
          <div className="flex flex-wrap items-center gap-2 border-t border-[#E2E6EC] pt-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                disabled={isBusy || photos.length === 0}
                onClick={handlePairFixedTwo}
                className={`rounded-lg px-3 py-2 text-hb-xs font-semibold disabled:opacity-40 transition-colors cursor-pointer ${
                  oversizedGroups.length > 0
                    ? "bg-[#E8521A] text-white hover:bg-[#D9531E]"
                    : "border border-[#D1D5DB] bg-white text-[#141A23] hover:border-[#141A23]"
                }`}
              >
                2장씩 묶기
              </button>

              <button
                type="button"
                disabled={isBusy || photos.length === 0}
                onClick={handleRunAiGrouping}
                className="rounded-lg border border-[#D1D5DB] bg-white px-3 py-2 text-hb-xs font-semibold text-[#141A23] hover:border-[#141A23] disabled:opacity-40 transition-colors cursor-pointer"
              >
                AI 자동 묶음
              </button>

              {eligibleGroups.length > 0 && (
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => {
                    if (selectedGroups.length === eligibleGroups.length) {
                      setDeselectedKeys(
                        new Set(eligibleGroups.map((g) => g.groupKey))
                      );
                    } else {
                      setDeselectedKeys(new Set());
                    }
                  }}
                  className="rounded-lg border border-[#D1D5DB] bg-[#F9FAFB] px-3 py-2 text-hb-xs font-semibold text-[#374151] hover:border-[#141A23] hover:text-[#141A23] disabled:opacity-40 cursor-pointer transition-colors"
                >
                  {selectedGroups.length === eligibleGroups.length
                    ? "선택 해제"
                    : `전체 선택 (${eligibleGroups.length})`}
                </button>
              )}
            </div>

            {eligibleGroups.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 sm:pl-2 sm:border-l sm:border-[#E2E6EC]">
                <button
                  type="button"
                  disabled={isBusy || selectedGroups.length === 0}
                  onClick={() => handleRunBulkAnalyze(selectedGroups)}
                  className="rounded-lg border border-[#141A23] bg-white px-3 py-2 text-hb-xs font-bold text-[#141A23] hover:bg-[#141A23] hover:text-white disabled:opacity-40 transition-colors cursor-pointer tabular-nums"
                >
                  선택 AI 초안 생성 ({selectedGroups.length})
                </button>

                <select
                  aria-label="일괄 등록 시 기본 공개 상태"
                  value={defaultTargetStatus}
                  disabled={isBusy}
                  onChange={(e) => {
                    const next =
                      e.target.value === PRODUCT_STATUS.PENDING_REVIEW
                        ? PRODUCT_STATUS.PENDING_REVIEW
                        : PRODUCT_STATUS.SELLING;
                    setDefaultTargetStatus(next);
                  }}
                  className="h-9 rounded-lg border border-[#D1D5DB] bg-[#FAF9F6] px-2.5 text-hb-xs font-bold text-[#141A23]"
                >
                  <option value={PRODUCT_STATUS.SELLING}>
                    등록 시: 판매중(즉시 공개)
                  </option>
                  <option value={PRODUCT_STATUS.PENDING_REVIEW}>
                    등록 시: 검수대기(비공개)
                  </option>
                </select>

                <button
                  type="button"
                  disabled={isBusy || selectedGroups.length === 0}
                  onClick={() => runCommitQueue(selectedGroups)}
                  className={`rounded-lg px-4 py-2 text-hb-xs font-bold text-white disabled:opacity-40 transition-colors cursor-pointer tabular-nums ${
                    oversizedGroups.length > 0
                      ? "bg-[#141A23] hover:bg-[#374151]"
                      : defaultTargetStatus === PRODUCT_STATUS.SELLING
                      ? "bg-[#E8521A] hover:bg-[#C84312]"
                      : "bg-[#141A23] hover:bg-[#2A3342]"
                  }`}
                >
                  {defaultTargetStatus === PRODUCT_STATUS.SELLING
                    ? `선택 바로 판매중 등록 (${selectedGroups.length})`
                    : `선택 검수대기 저장 (${selectedGroups.length})`}
                </button>

                {totalPages > 1 && visibleSelectedGroups.length > 0 && (
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => runCommitQueue(visibleSelectedGroups)}
                    className="rounded-lg border border-[#E8521A]/50 bg-white px-3 py-2 text-hb-xs font-semibold text-[#C84312] hover:bg-[#FFF4EE] disabled:opacity-40 transition-colors cursor-pointer tabular-nums"
                  >
                    현재 페이지 등록 ({visibleSelectedGroups.length})
                  </button>
                )}
              </div>
            )}

            {badNotePhotos.length > 0 && (
              <button
                type="button"
                disabled={isBusy}
                onClick={() =>
                  handleDiscardPhotos(
                    badNotePhotos.map((p) => p.id),
                    `AI가 식별 불가로 표시한 ${badNotePhotos.length}장을 수집함에서 제외할까요?`
                  )
                }
                className="rounded-lg border border-red-200 bg-white px-3 py-2 text-hb-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-40 cursor-pointer"
              >
                불량컷 제외 ({badNotePhotos.length})
              </button>
            )}

            {activeRotatedCount > 0 && (
              <button
                type="button"
                disabled={isBusy}
                onClick={handleResetAllRotations}
                className="rounded-lg border border-[#D1D5DB] bg-white px-3 py-2 text-hb-xs font-semibold text-[#374151] hover:border-[#141A23] disabled:opacity-40 cursor-pointer"
              >
                회전 초기화 ({activeRotatedCount})
              </button>
            )}

            {photos.length > 0 && (
              <div className="sm:ml-auto flex flex-wrap items-center gap-1.5">
                {eligibleGroups.length > 0 && (
                  <button
                    type="button"
                    disabled={isBusy || selectedGroups.length === 0}
                    onClick={handleDiscardSelectedGroups}
                    className="rounded-lg border border-[#E2E6EC] bg-white px-3 py-2 text-hb-xs font-semibold text-[#6B7280] hover:border-red-300 hover:text-red-700 disabled:opacity-40 cursor-pointer transition-colors"
                  >
                    선택 제외
                  </button>
                )}

                <button
                  type="button"
                  disabled={isBusy}
                  onClick={handleClearAllInbox}
                  className="rounded-lg border border-red-200 bg-white px-3 py-2 text-hb-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-40 transition-colors cursor-pointer"
                >
                  전체 비우기
                </button>
              </div>
            )}
          </div>
        )}

        {/* 일괄 등록 실패 요약 배너 (다른 페이지 카드 실패도 즉시 표시) */}
        {subView === "inbox" && failedGroups.length > 0 && !commitProgress.active && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-hb-xs text-red-900"
          >
            <div className="space-y-0.5 min-w-0">
              <p className="font-bold">
                {failedGroups.length}개 묶음 처리 실패 (개별 카드의 [확인·바로 등록]으로 직접 입력 등록 가능)
              </p>
              {firstFailureMessage && (
                <p className="text-red-800 break-words">{firstFailureMessage}</p>
              )}
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                disabled={isBusy}
                onClick={() => runCommitQueue(failedGroups)}
                className="rounded-lg bg-red-700 px-3 py-1.5 text-hb-xs font-semibold text-white hover:bg-red-800 disabled:opacity-40 cursor-pointer"
              >
                실패 묶음 재시도 ({failedGroups.length})
              </button>
              <button
                type="button"
                onClick={() => setFailedByGroup({})}
                className="rounded-lg border border-red-200 bg-white px-2.5 py-1.5 text-hb-xs font-semibold text-red-800 hover:bg-red-100 cursor-pointer"
              >
                닫기
              </button>
            </div>
          </div>
        )}

        {subView === "inbox" && oversizedGroups.length > 0 && (
          <div className="rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-hb-xs text-amber-950">
            <strong>
              {TELEGRAM_MAX_PHOTOS_PER_PRODUCT}장 초과 묶음이{" "}
              {oversizedGroups.length}개 있습니다.
            </strong>{" "}
            상단 <strong>2장씩 묶기</strong> 또는 카드 내 <strong>뒤 2장씩</strong>으로{" "}
            {TELEGRAM_RECOMMENDED_PHOTOS_PER_PRODUCT}~{TELEGRAM_MAX_PHOTOS_PER_PRODUCT}장 단위로 나눈 뒤 등록해 주세요.
          </div>
        )}

        {/* AI 자동 묶음 진행률 바 */}
        {groupingProgress.active && (
          <div
            role="status"
            aria-live="polite"
            className="rounded-lg border border-[#E2E6EC] bg-[#F9FAFB] p-3 space-y-2"
          >
            <div className="flex items-center justify-between text-hb-xs font-semibold text-[#141A23]">
              <span>{groupingProgress.note}</span>
              <span className="tabular-nums">
                {groupingProgress.done} / {groupingProgress.total}
              </span>
            </div>
            <progress
              value={groupingProgress.done}
              max={Math.max(1, groupingProgress.total)}
              className="w-full h-2 accent-[#141A23]"
            />
          </div>
        )}

        {/* AI 초안 일괄 생성 진행률 바 */}
        {analyzeProgress.active && (
          <div
            role="status"
            aria-live="polite"
            className="rounded-lg border border-[#CBD2DC] bg-[#F9FAFB] p-3.5 space-y-2"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 text-hb-xs font-semibold text-[#141A23]">
              <span>{analyzeProgress.currentLabel}</span>
              <div className="flex items-center gap-2">
                <span className="tabular-nums font-bold">
                  {analyzeProgress.done}/{analyzeProgress.total} (성공{" "}
                  {analyzeProgress.success})
                </span>
                <button
                  type="button"
                  onClick={() => {
                    abortAnalyzeRef.current = true;
                  }}
                  className="rounded border border-red-300 bg-white px-2.5 py-1 text-hb-xs font-semibold text-red-700 hover:bg-red-50 cursor-pointer"
                >
                  중단
                </button>
              </div>
            </div>
            <progress
              value={analyzeProgress.done}
              max={Math.max(1, analyzeProgress.total)}
              className="w-full h-2 accent-[#141A23]"
            />
          </div>
        )}

        {/* 고속 등록 진행률 바 */}
        {commitProgress.active && (
          <div
            role="status"
            aria-live="polite"
            className="rounded-lg border border-[#FADCD0] bg-[#FFF4EE] p-3.5 space-y-2"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 text-hb-xs font-semibold text-[#141A23]">
              <span>{commitProgress.currentLabel}</span>
              <div className="flex items-center gap-2">
                <span className="tabular-nums text-[#E8521A] font-bold">
                  {commitProgress.done}/{commitProgress.total} (성공{" "}
                  {commitProgress.success})
                </span>
                <button
                  type="button"
                  onClick={() => {
                    abortCommitRef.current = true;
                  }}
                  className="rounded border border-red-300 bg-white px-2.5 py-1 text-hb-xs font-semibold text-red-700 hover:bg-red-50 cursor-pointer"
                >
                  중단
                </button>
              </div>
            </div>
            <progress
              value={commitProgress.done}
              max={Math.max(1, commitProgress.total)}
              className="w-full h-2 accent-[#E8521A]"
            />
          </div>
        )}

        {/* 등록 완료 안내 */}
        {(committedSummary.sellingCount > 0 || committedSummary.pendingCount > 0) &&
          !commitProgress.active && (
            <div
              role="status"
              aria-live="polite"
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-hb-xs text-emerald-950"
            >
              <span className="font-semibold">
                이번 세션에서{" "}
                {committedSummary.sellingCount > 0 && (
                  <strong>판매중 {committedSummary.sellingCount}건 즉시 공개</strong>
                )}
                {committedSummary.sellingCount > 0 &&
                  committedSummary.pendingCount > 0 &&
                  " · "}
                {committedSummary.pendingCount > 0 && (
                  <strong>검수대기 {committedSummary.pendingCount}건 저장</strong>
                )}
                되었습니다.
              </span>
              <div className="flex items-center gap-1.5">
                {committedSummary.pendingCount > 0 && pendingReviewProducts.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setSubView("pending")}
                    className="rounded-lg bg-emerald-700 px-3 py-1.5 text-hb-xs font-semibold text-white hover:bg-emerald-800 cursor-pointer"
                  >
                    검수대기 바로 확인
                  </button>
                )}
                {onJumpToPendingReview && committedSummary.sellingCount > 0 && (
                  <button
                    type="button"
                    onClick={onJumpToPendingReview}
                    className="rounded-lg border border-emerald-300 bg-white px-3 py-1.5 text-hb-xs font-semibold text-emerald-900 hover:bg-emerald-100 cursor-pointer"
                  >
                    재고 목록 보기
                  </button>
                )}
              </div>
            </div>
          )}

        {/* 90일+ 판매완료 보조사진 정리 배너 */}
        {cleanupSummary.photoCount > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#E2E6EC] bg-[#F9FAFB] px-3.5 py-2.5 text-hb-xs text-[#141A23]">
            <div>
              판매완료 90일 경과 매물 {cleanupSummary.productCount}건의 보조사진{" "}
              <strong className="text-[#E8521A] tabular-nums">
                {cleanupSummary.photoCount}장
              </strong>
              을 정리할 수 있습니다. (대표 사진 유지)
            </div>
            <button
              type="button"
              disabled={runningCleanup}
              onClick={handleRunSoldCleanup}
              className="rounded-lg border border-[#D1D5DB] bg-white px-3 py-1.5 text-hb-xs font-semibold text-[#141A23] hover:border-[#141A23] disabled:opacity-40 cursor-pointer"
            >
              {runningCleanup
                ? "정리 중..."
                : `보조사진 정리 (${cleanupSummary.photoCount}장)`}
            </button>
          </div>
        )}
      </div>

      {/* 기존 검수대기(비공개) 인라인 검수 뷰 */}
      {subView === "pending" ? (
        <div className="rounded-xl border border-sky-200 bg-white p-4 sm:p-5 space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EAE5DC] pb-3">
            <div>
              <h3 className="text-hb-base font-bold text-[#141A23]">
                기존 검수대기 상품 ({pendingReviewProducts.length}건 · 고객 비노출)
              </h3>
              <p className="text-hb-xs text-[#6B7280]">
                가격 입력 또는 사진 회전 후 탭 이동 없이 바로 판매중으로 공개할 수 있습니다.
              </p>
            </div>
            <div className="flex items-center gap-2">
              {pendingReviewProducts.length > 0 && onBulkPublishPendingProducts && (
                <button
                  type="button"
                  disabled={Boolean(busyActionId)}
                  onClick={async () => {
                    const items = pendingReviewProducts.map((p) => ({
                      id: p.id,
                      price:
                        pendingPriceDrafts[p.id] ??
                        (p.price && p.price > 0 ? String(p.price) : ""),
                    }));
                    if (
                      !confirm(
                        `검수대기 ${items.length}건을 모두 [판매중]으로 즉시 공개할까요?`
                      )
                    ) {
                      return;
                    }
                    await onBulkPublishPendingProducts(items);
                  }}
                  className="rounded-lg bg-[#E8521A] px-3.5 py-2 text-hb-xs font-bold text-white hover:bg-[#C84312] disabled:opacity-40 cursor-pointer"
                >
                  전체 {pendingReviewProducts.length}건 판매중 일괄 공개
                </button>
              )}
              <button
                type="button"
                onClick={() => setSubView("inbox")}
                className="rounded-lg border border-[#D1D5DB] bg-white px-3 py-2 text-hb-xs font-semibold text-[#374151] hover:border-[#141A23] cursor-pointer"
              >
                대기 사진으로 돌아가기
              </button>
            </div>
          </div>

          {pendingReviewProducts.length === 0 ? (
            <p className="py-8 text-center text-hb-sm text-[#6B7280]">
              남아 있는 검수대기 상품이 없습니다.
            </p>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
              {pendingReviewProducts.map((prod) => {
                const imgs = splitImages(prod.image_url);
                const draftPrice =
                  pendingPriceDrafts[prod.id] ??
                  (prod.price && prod.price > 0 ? String(prod.price) : "");
                return (
                  <div
                    key={prod.id}
                    className="rounded-xl border border-sky-200 bg-sky-50/30 p-3.5 space-y-3"
                  >
                    <div className="flex items-start gap-3">
                      <div className="flex gap-1.5 shrink-0">
                        {imgs.slice(0, 3).map((url, idx) => (
                          <div
                            key={`${prod.id}-img-${idx}`}
                            className="relative h-16 w-16 overflow-hidden rounded-lg border border-[#E2DDD3] bg-[#F5F2EC]"
                          >
                            <SafeImg
                              src={url}
                              alt={prod.title}
                              className="h-full w-full object-cover"
                            />
                            {onRotateProductImage && (
                              <button
                                type="button"
                                disabled={Boolean(busyActionId)}
                                onClick={() => onRotateProductImage(prod, idx)}
                                title="시계방향 90도 회전"
                                aria-label={`${prod.title} ${idx + 1}번 사진 회전`}
                                className="absolute bottom-0.5 right-0.5 rounded bg-[#141A23]/80 px-1 py-0.5 text-hb-xs font-bold text-white hover:bg-[#E8521A] disabled:opacity-40 cursor-pointer leading-none"
                              >
                                90°
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                      <div className="min-w-0 flex-1">
                        <span className="text-hb-xs font-bold text-sky-900">
                          {normalizeProductCategory(prod.category)}
                        </span>
                        <h4 className="truncate text-hb-sm font-bold text-[#141A23]">
                          {prod.title}
                        </h4>
                        <div className="mt-2 flex flex-wrap items-center gap-1.5">
                          <input
                            type="text"
                            inputMode="numeric"
                            aria-label={`${prod.title} 판매가 입력`}
                            value={draftPrice}
                            onChange={(e) =>
                              setPendingPriceDrafts((prev) => ({
                                ...prev,
                                [prod.id]: e.target.value.replace(/[^0-9]/g, ""),
                              }))
                            }
                            placeholder="판매가(원, 비우면 가격문의)"
                            className="h-8 flex-1 min-w-[140px] rounded-md border border-[#CBD2DC] bg-white px-2.5 text-hb-xs"
                          />
                          {onPublishPendingProduct && (
                            <button
                              type="button"
                              disabled={busyActionId === `prod-publish-${prod.id}`}
                              onClick={() =>
                                onPublishPendingProduct(prod.id, draftPrice)
                              }
                              className="h-8 rounded-md bg-[#E8521A] px-3 text-hb-xs font-bold text-white hover:bg-[#C84312] disabled:opacity-40 cursor-pointer"
                            >
                              판매중 공개
                            </button>
                          )}
                          {onEditExistingProduct && (
                            <button
                              type="button"
                              onClick={() => onEditExistingProduct(prod)}
                              className="h-8 rounded-md border border-[#D1D5DB] bg-white px-2.5 text-hb-xs font-bold text-[#141A23] hover:border-[#141A23] cursor-pointer"
                            >
                              상세 편집
                            </button>
                          )}
                          {onDeleteExistingProduct && (
                            <button
                              type="button"
                              disabled={busyActionId === `prod-del-${prod.id}`}
                              onClick={() => onDeleteExistingProduct(prod)}
                              className="h-8 rounded-md border border-red-200 bg-red-50 px-2.5 text-hb-xs font-bold text-red-600 hover:bg-red-100 cursor-pointer"
                            >
                              삭제
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : loading ? (
        <div className="rounded-xl border border-[#E2E6EC] bg-white p-10 text-center text-hb-sm font-medium text-[#6B7280]">
          텔레그램 수집함 사진 목록을 불러오는 중입니다...
        </div>
      ) : groups.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#CBD2DC] bg-white p-10 text-center space-y-1.5">
          <p className="text-hb-base font-bold text-[#141A23]">
            대기 중인 사진이 없습니다.
          </p>
          <p className="text-hb-xs text-[#6B7280]">
            전용 텔레그램 방에 제품 사진을 보내면 이곳에 순서대로 수집됩니다.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {groups.length > GROUPS_PER_PAGE && (
            <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-hb-xs text-[#374151]">
              <span className="font-semibold tabular-nums">
                {showAllGroups
                  ? `전체 ${groups.length}개 묶음`
                  : `${pageStartIdx + 1}~${Math.min(
                      pageStartIdx + GROUPS_PER_PAGE,
                      groups.length
                    )}번 · ${safePage}/${totalPages}페이지 (총 ${groups.length}개)`}
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                {!showAllGroups && renderPageNavButtons()}
                <button
                  type="button"
                  onClick={() => setShowAllGroups((v) => !v)}
                  className="rounded-lg border border-[#D1D5DB] bg-white px-2.5 py-1 font-semibold text-[#374151] hover:border-[#141A23] hover:text-[#141A23] cursor-pointer"
                >
                  {showAllGroups ? "20개씩 보기" : "전체 보기"}
                </button>
              </div>
            </div>
          )}

          <p role="status" className="sr-only">
            {reorderStatusText}
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
            {visibleGroups.map((group, localIdx) => {
              const groupIdx = pageStartIdx + localIdx;
              const checkboxId = `tg-group-select-${groupIdx}`;
              const commitCheck = canCommitInboxGroup(group);
              const isSelected =
                commitCheck.allowed && !deselectedKeys.has(group.groupKey);
              const groupFailure = failedByGroup[group.groupKey];
              const groupDraft = draftsByGroup[group.groupKey];
              const isAnalyzingThis = analyzingGroupKeys.has(group.groupKey);
              const isCommittingThis = committingGroupKeys.has(group.groupKey);
              const hasDraftReady = Boolean(groupDraft?.title.trim());

              return (
                <article
                  key={group.groupKey}
                  className={`rounded-xl border bg-white p-3.5 space-y-3 transition-colors ${
                    !commitCheck.allowed ? "md:col-span-2 xl:col-span-3" : ""
                  } ${
                    groupFailure
                      ? "border-red-300"
                      : !commitCheck.allowed
                      ? "border-amber-300 bg-amber-50/20"
                      : hasDraftReady
                      ? "border-[#E8521A]/50 shadow-2xs"
                      : isSelected
                      ? "border-[#CBD2DC]"
                      : "border-[#E2E6EC] opacity-80"
                  }`}
                >
                  <header className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#F0F2F5]">
                    <div className="flex items-center gap-2 min-w-0">
                      <input
                        id={checkboxId}
                        type="checkbox"
                        checked={isSelected}
                        disabled={isBusy || !commitCheck.allowed}
                        onChange={(e) => {
                          if (!commitCheck.allowed) return;
                          setDeselectedKeys((prev) => {
                            const next = new Set(prev);
                            if (e.target.checked) next.delete(group.groupKey);
                            else next.add(group.groupKey);
                            return next;
                          });
                        }}
                        className="h-4 w-4 accent-[#E8521A] cursor-pointer disabled:cursor-not-allowed shrink-0"
                      />
                      <label
                        htmlFor={checkboxId}
                        className="cursor-pointer flex flex-wrap items-baseline gap-1.5 min-w-0"
                      >
                        <span className="text-hb-sm font-bold text-[#141A23]">
                          #{groupIdx + 1}
                        </span>
                        <span className="text-hb-xs text-[#6B7280] tabular-nums">
                          {group.photos.length}장 · {formatGroupTimeRange(group)}
                        </span>
                      </label>

                      {!commitCheck.allowed && (
                        <span className="text-hb-xs font-semibold text-amber-800">
                          4장 이상 분리 필요
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-1">
                      {group.photos.length >= 2 && (
                        <button
                          type="button"
                          disabled={isBusy || isCommittingThis}
                          onClick={() =>
                            handleSwapGroupPhotos(
                              group.groupKey,
                              0,
                              1,
                              String(groupIdx + 1)
                            )
                          }
                          title="1번과 2번 사진 순서를 바꿉니다"
                          aria-label={`묶음 #${groupIdx + 1} 1번과 2번 사진 순서 교환`}
                          className="rounded-md border border-[#E2E6EC] bg-white px-2 py-1 text-hb-xs font-medium text-[#374151] hover:border-[#141A23] hover:text-[#141A23] disabled:opacity-40 cursor-pointer transition-colors"
                        >
                          순서 교환
                        </button>
                      )}

                      {groupIdx > 0 && (
                        <button
                          type="button"
                          disabled={isBusy || isCommittingThis}
                          onClick={() => handleMergeWithPrevious(groupIdx)}
                          className="rounded-md border border-[#E2E6EC] bg-white px-2 py-1 text-hb-xs font-medium text-[#374151] hover:border-[#141A23] hover:text-[#141A23] disabled:opacity-40 cursor-pointer transition-colors"
                        >
                          앞과 합치기
                        </button>
                      )}

                      <button
                        type="button"
                        disabled={!commitCheck.allowed || isCommittingThis}
                        onClick={() => handleOpenRegisterDrawer(group)}
                        className="rounded-md bg-[#FFF4EE] px-2.5 py-1 text-hb-xs font-bold text-[#C84312] hover:bg-[#E8521A] hover:text-white disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                      >
                        {!commitCheck.allowed
                          ? `${TELEGRAM_MAX_PHOTOS_PER_PRODUCT}장 이하`
                          : hasDraftReady
                          ? "상세 편집"
                          : "확인 · 바로 등록"}
                      </button>
                    </div>
                  </header>

                  {groupFailure && (
                    <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-hb-xs font-medium text-red-700 break-words">
                      {groupFailure}
                    </p>
                  )}

                  <div
                    className={`grid gap-2.5 ${
                      !commitCheck.allowed
                        ? "grid-cols-2 sm:grid-cols-4 lg:grid-cols-6"
                        : group.photos.length === 3
                        ? "grid-cols-3"
                        : "grid-cols-2"
                    }`}
                  >
                    {group.photos.map((photo, photoIdx) => (
                      <TelegramThumbTile
                        key={photo.id}
                        photo={photo}
                        indexInGroup={photoIdx}
                        disabled={isBusy || isCommittingThis}
                        rotationDeg={manualRotations[photo.id] ?? 0}
                        canMakePrimary={
                          group.photos.length >= 3 && photoIdx >= 2
                        }
                        thumbStore={thumbStore}
                        onInspectFull={setInspectingPhoto}
                        onRotatePhoto={handleRotatePhoto}
                        onMakePrimary={() =>
                          handleSwapGroupPhotos(
                            group.groupKey,
                            0,
                            photoIdx,
                            String(groupIdx + 1)
                          )
                        }
                        onSplitBefore={handleSplitBefore}
                        onRePairFromPhoto={handleRePairFromPhoto}
                        onDiscard={(id) => handleDiscardPhotos([id])}
                      />
                    ))}
                  </div>

                  {/* 카드 하단 원스톱 인라인 초안 & 즉시 등록 바 */}
                  {commitCheck.allowed && (
                    <div className="border-t border-[#F0F2F5] pt-2.5 space-y-2">
                      {groupDraft ? (
                        <>
                          {groupDraft.aiError && (
                            <p className="text-hb-xs font-semibold text-amber-800">
                              AI 판독 실패 — 아래에 직접 입력해 바로 등록하세요.
                            </p>
                          )}
                          <input
                            type="text"
                            aria-label={`묶음 #${groupIdx + 1} 상품명`}
                            disabled={isCommittingThis}
                            value={groupDraft.title}
                            onChange={(e) =>
                              updateGroupDraft(group.groupKey, {
                                title: e.target.value,
                              })
                            }
                            placeholder="상품명 입력 (필수)"
                            className="h-8 w-full rounded-md border border-[#D1D5DB] bg-[#FAF9F6] px-2.5 text-hb-xs font-bold text-[#141A23] focus:bg-white"
                          />
                          <div className="grid grid-cols-2 gap-1.5">
                            <select
                              aria-label={`묶음 #${groupIdx + 1} 카테고리`}
                              disabled={isCommittingThis}
                              value={groupDraft.category}
                              onChange={(e) =>
                                updateGroupDraft(group.groupKey, {
                                  category: e.target.value,
                                })
                              }
                              className="h-8 rounded-md border border-[#D1D5DB] bg-white px-2 text-hb-xs font-semibold text-[#141A23]"
                            >
                              {PRODUCT_CATEGORIES.map((c) => (
                                <option key={c} value={c}>
                                  {c}
                                </option>
                              ))}
                            </select>
                            <input
                              type="text"
                              inputMode="numeric"
                              aria-label={`묶음 #${groupIdx + 1} 판매가`}
                              disabled={isCommittingThis}
                              value={groupDraft.price}
                              onChange={(e) =>
                                updateGroupDraft(group.groupKey, {
                                  price: e.target.value.replace(/[^0-9]/g, ""),
                                })
                              }
                              placeholder="판매가(원 · 공란=문의)"
                              className="h-8 rounded-md border border-[#D1D5DB] bg-white px-2 text-hb-xs text-[#141A23]"
                            />
                          </div>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={isCommittingThis || !groupDraft.title.trim()}
                              onClick={() => void handleQuickCommitCard(group)}
                              className="h-8 flex-1 rounded-md bg-[#E8521A] px-3 text-hb-xs font-bold text-white hover:bg-[#C84312] disabled:opacity-40 transition-colors cursor-pointer"
                            >
                              {isCommittingThis
                                ? "등록 중..."
                                : groupDraft.targetStatus === PRODUCT_STATUS.SELLING
                                ? "바로 판매중 등록"
                                : "검수대기 저장"}
                            </button>
                            <button
                              type="button"
                              disabled={isCommittingThis}
                              onClick={() => handleOpenRegisterDrawer(group)}
                              className="h-8 rounded-md border border-[#D1D5DB] bg-white px-2.5 text-hb-xs font-semibold text-[#374151] hover:border-[#141A23] cursor-pointer"
                            >
                              상세
                            </button>
                          </div>
                        </>
                      ) : (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={isBusy || isAnalyzingThis || isCommittingThis}
                            onClick={() => void requestGroupAnalyze(group)}
                            className="h-8 flex-1 rounded-md border border-[#D1D5DB] bg-white px-2.5 text-hb-xs font-bold text-[#141A23] hover:border-[#141A23] disabled:opacity-40 transition-colors cursor-pointer"
                          >
                            {isAnalyzingThis ? "AI 초안 작성 중..." : "AI 초안 채우기"}
                          </button>
                          <button
                            type="button"
                            disabled={isCommittingThis}
                            onClick={() => handleOpenRegisterDrawer(group)}
                            className="h-8 flex-1 rounded-md bg-[#141A23] px-2.5 text-hb-xs font-bold text-white hover:bg-[#E8521A] disabled:opacity-40 transition-colors cursor-pointer"
                          >
                            확인 · 바로 등록
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </article>
              );
            })}
          </div>

          {groups.length > GROUPS_PER_PAGE && !showAllGroups && (
            <div className="flex items-center justify-between gap-2 px-1 pt-1 text-hb-xs text-[#6B7280]">
              <span className="font-semibold tabular-nums">
                {safePage} / {totalPages}페이지
              </span>
              <div className="flex items-center gap-1.5">
                {renderPageNavButtons()}
              </div>
            </div>
          )}
        </div>
      )}

      {(() => {
        const drawerGroupIndex = drawerGroupKey
          ? groups.findIndex((g) => g.groupKey === drawerGroupKey)
          : -1;
        const drawerGroup =
          drawerGroupIndex >= 0 ? groups[drawerGroupIndex] : null;
        const drawerDraft = drawerGroup
          ? draftsByGroup[drawerGroup.groupKey] ??
            createEmptyDraft(defaultTargetStatus)
          : null;
        return (
          <TelegramDirectRegisterDrawer
            group={drawerGroup}
            groupLabel={
              drawerGroupIndex >= 0 ? `묶음 #${drawerGroupIndex + 1}` : "상품 묶음"
            }
            draft={drawerDraft}
            analyzing={
              drawerGroup ? analyzingGroupKeys.has(drawerGroup.groupKey) : false
            }
            submitting={
              drawerGroup ? committingGroupKeys.has(drawerGroup.groupKey) : false
            }
            manualRotations={manualRotations}
            thumbStore={thumbStore}
            onClose={() => setDrawerGroupKey(null)}
            onChangeDraft={(patch) => {
              if (!drawerGroup) return;
              updateGroupDraft(drawerGroup.groupKey, patch);
            }}
            onRunAnalyze={() => {
              if (!drawerGroup) return;
              void requestGroupAnalyze(drawerGroup);
            }}
            onRotatePhoto={handleRotatePhoto}
            onSwapFirstTwo={() => {
              if (!drawerGroup) return;
              void handleSwapGroupPhotos(
                drawerGroup.groupKey,
                0,
                1,
                String(drawerGroupIndex + 1)
              );
            }}
            onSubmit={() => {
              if (!drawerGroup) return;
              void handleQuickCommitCard(drawerGroup);
            }}
          />
        );
      })()}

      <TelegramFullPreviewModal
        photo={inspectingPhoto}
        rotationDeg={inspectingPhoto ? manualRotations[inspectingPhoto.id] ?? 0 : 0}
        onRotatePhoto={handleRotatePhoto}
        onResetRotation={handleResetPhotoRotation}
        onClose={() => setInspectingPhoto(null)}
      />
    </section>
  );
}
