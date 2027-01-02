"use client";

import React, { useState, useEffect, useMemo, useCallback, useRef } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import toast from "react-hot-toast";
import { useIsAdminSession } from "../../lib/use-admin-session";
import {
  STORE,
  telHref,
  maskName,
  formatKstBoardDate,
  isSellInquiry,
  isBuyInquiry,
  isBulkBizInquiry,
  getInquiryTypeLabel,
  trackEvent,
  type InquiryTypeValue,
} from "../../lib/site";
import {
  INQUIRY_BOARD_TABS,
  buildPageWindow,
  countInquiriesByTab,
  filterRegularInquiries,
  formatInquiryBoardTitle,
  getVisibleInquiryTabs,
  parseInquiryQueryParams,
  summarizeInquiryBoardMetrics,
  type BoardInquiryItem,
  type InquiryBoardTab,
} from "../../lib/inquiry-board";
import {
  Icon,
  ICON,
  Modal,
  SiteHeader,
  SiteFooter,
  MobileCtaBar,
} from "../../lib/ui";
import type { LinkedProductContext } from "./unified-inquiry-form";
import {
  InquiryDetailModal,
  InquiryEditModal,
  InquiryImageLightbox,
  InquiryPasswordModal,
} from "./inquiry-detail-modal";

const AdminLoginModal = dynamic(
  () =>
    import("../layout/admin-login-modal").then((m) => m.AdminLoginModal),
  { ssr: false }
);

const UnifiedInquiryForm = dynamic(
  () =>
    import("./unified-inquiry-form").then((m) => m.UnifiedInquiryForm),
  {
    ssr: false,
    loading: () => (
      <div className="py-12 text-center text-hb-sm text-hb-text-muted">
        문의 양식을 불러오는 중입니다...
      </div>
    ),
  }
);

const V2InquirySectionWithWizard = dynamic(
  () =>
    import("./v2-wizard-quick-inquiry").then(
      (m) => m.V2InquirySectionWithWizard
    ),
  {
    ssr: false,
    loading: () => (
      <div className="py-12 text-center text-hb-sm text-hb-text-muted">
        문의 양식을 불러오는 중입니다...
      </div>
    ),
  }
);

export type Inquiry = BoardInquiryItem;

const ITEMS_PER_PAGE = 10;

const MOBILE_TAB_LABELS: Partial<Record<InquiryBoardTab, string>> = {
  "대량·업소용 상담": "대량·업소",
};

const typeTextStyle = (t?: string | null) =>
  isSellInquiry(t)
    ? "text-hb-brand-text"
    : isBulkBizInquiry(t)
      ? "text-hb-warning"
      : isBuyInquiry(t)
        ? "text-hb-ink"
        : "text-hb-text-secondary";

const formatDate = (dateStr?: string | null) =>
  formatKstBoardDate(dateStr ?? undefined);

function hasStoredSupabaseSession(): boolean {
  if (typeof window === "undefined") return false;
  try {
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const key = window.localStorage.key(i);
      if (key && key.startsWith("sb-") && key.endsWith("-auth-token")) {
        return Boolean(window.localStorage.getItem(key));
      }
    }
  } catch {
    return false;
  }
  return false;
}

function StatusText({
  status,
  notice,
}: {
  status: string | null;
  notice?: boolean;
}) {
  if (notice) return <span className="text-hb-xs text-hb-text-muted">-</span>;
  const label = status || "접수";
  if (label.includes("완료")) {
    return (
      <span className="inline-flex items-center gap-1 text-hb-xs font-semibold text-hb-trust whitespace-nowrap">
        <Icon d={ICON.check} className="w-3.5 h-3.5 shrink-0" strokeWidth={2.2} />
        <span>{label}</span>
      </span>
    );
  }
  const toneClass =
    label.includes("상담") || label.includes("진행")
      ? "text-hb-brand-text font-semibold"
      : "text-hb-text-muted font-medium";

  return (
    <span className={`text-hb-xs whitespace-nowrap ${toneClass}`}>
      {label}
    </span>
  );
}

const QUICK_INQUIRY_CARDS: ReadonlyArray<{
  type: InquiryTypeValue;
  title: string;
  desc: string;
  icon: string;
  iconWrapClass: string;
}> = [
  {
    type: "구매 문의",
    title: "구매 · 재고 문의",
    desc: "실매물 재고·배송·설치 견적 확인",
    icon: ICON.bag,
    iconWrapClass: "bg-hb-canvas text-hb-ink",
  },
  {
    type: "내 물건 팔기",
    title: "내 가전 팔기",
    desc: "사진 첨부로 방문 매입·수거 견적 요청",
    icon: ICON.camera,
    iconWrapClass: "bg-hb-orange-subtle text-hb-brand-text",
  },
  {
    type: "대량·업소용 상담",
    title: "대량 · 업소용 상담",
    desc: "식당·카페 창업 세트 및 폐업 일괄 정리",
    icon: ICON.building,
    iconWrapClass: "bg-hb-trust-soft text-hb-trust",
  },
];

function getTabDomId(tab: InquiryBoardTab): string {
  return `inquiry-board-tab-${INQUIRY_BOARD_TABS.indexOf(tab)}`;
}

export function InquiryBoardClient({
  initialInquiries = [],
  initialLoaded = false,
}: {
  initialInquiries?: Inquiry[];
  initialLoaded?: boolean;
}) {
  const [inquiries, setInquiries] = useState<Inquiry[]>(initialInquiries);
  const [isLoading, setIsLoading] = useState(!initialLoaded);
  const [loadError, setLoadError] = useState(false);
  const [activeTab, setActiveTab] = useState<InquiryBoardTab>("전체");
  const [keyword, setKeyword] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const isAdmin = useIsAdminSession();

  /* 글쓰기 모달 및 상품 연동 프리필 상태 */
  const [isWriteOpen, setIsWriteOpen] = useState(false);
  const [isNoticeWriteMode, setIsNoticeWriteMode] = useState(false);
  const [writeDefaultType, setWriteDefaultType] =
    useState<InquiryTypeValue>("구매 문의");
  const [linkedProduct, setLinkedProduct] =
    useState<LinkedProductContext | null>(null);

  /* 상세 / 비밀번호 검증 / 수정 */
  const [selectedItem, setSelectedItem] = useState<Inquiry | null>(null);
  const [verifiedPassword, setVerifiedPassword] = useState("");
  const [isPwModalOpen, setIsPwModalOpen] = useState(false);
  const [isVerifyingPw, setIsVerifyingPw] = useState(false);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [inputPw, setInputPw] = useState("");
  const [showVerifyPassword, setShowVerifyPassword] = useState(false);
  const [enlargedImage, setEnlargedImage] = useState<string | null>(null);

  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editTitle, setEditTitle] = useState("");
  const [editContent, setEditContent] = useState("");
  const [editInquiryType, setEditInquiryType] = useState("");
  const [editUpdating, setEditUpdating] = useState(false);

  /* 관리자 */
  const [isAdminAuthModalOpen, setIsAdminAuthModalOpen] = useState(false);
  const [replyContent, setReplyContent] = useState("");
  const [isReplying, setIsReplying] = useState(false);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const getOptionalAdminHeaders = useCallback(
    async (): Promise<Record<string, string>> => {
      if (!isAdmin && !hasStoredSupabaseSession()) {
        return {};
      }
      const { getAdminAuthHeaders } = await import("../../lib/supabase");
      return getAdminAuthHeaders();
    },
    [isAdmin]
  );

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setLoadError(false);
    try {
      const headers = await getOptionalAdminHeaders();
      const res = await fetch("/api/inquiries", { headers });
      if (!res.ok) throw new Error("목록 조회 실패");
      const json = await res.json();
      setInquiries((json.inquiries || []) as Inquiry[]);
    } catch (error) {
      console.error(error);
      setLoadError(true);
    } finally {
      setIsLoading(false);
    }
  }, [getOptionalAdminHeaders]);

  const wasAdminRef = useRef(isAdmin);

  useEffect(() => {
    const adminChanged = wasAdminRef.current !== isAdmin;
    wasAdminRef.current = isAdmin;
    if (!adminChanged && initialLoaded && !isAdmin) return;
    let active = true;
    void (async () => {
      try {
        const headers = await getOptionalAdminHeaders();
        const res = await fetch("/api/inquiries", { headers });
        if (!res.ok) throw new Error("목록 조회 실패");
        const json = await res.json();
        if (active) {
          setInquiries((json.inquiries || []) as Inquiry[]);
          setLoadError(false);
        }
      } catch (error) {
        console.error(error);
        if (active) setLoadError(true);
      } finally {
        if (active) setIsLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [isAdmin, initialLoaded, getOptionalAdminHeaders]);

  /* 상품 상세(/gallery, /[id]) 또는 견적함(/quote)에서 넘어온 쿼리 프리필 */
  useEffect(() => {
    const parsed = parseInquiryQueryParams(window.location.search);
    if (!parsed.shouldOpenWrite) return;

    queueMicrotask(() => {
      setWriteDefaultType(parsed.defaultType);
      setLinkedProduct(parsed.linkedProduct);
      setIsWriteOpen(true);
    });
  }, []);

  const noticeList = useMemo(
    () => inquiries.filter((i) => i.is_notice),
    [inquiries]
  );
  const regularList = useMemo(
    () => inquiries.filter((i) => !i.is_notice),
    [inquiries]
  );

  const tabCounts = useMemo(
    () => countInquiriesByTab(regularList),
    [regularList]
  );

  const metrics = useMemo(
    () => summarizeInquiryBoardMetrics(regularList),
    [regularList]
  );

  const visibleTabs = useMemo(
    () => getVisibleInquiryTabs(tabCounts, activeTab),
    [tabCounts, activeTab]
  );

  const filteredList = useMemo(
    () => filterRegularInquiries(regularList, activeTab, keyword),
    [regularList, activeTab, keyword]
  );

  const totalPages = Math.max(
    1,
    Math.ceil(filteredList.length / ITEMS_PER_PAGE)
  );
  const safePage = Math.min(currentPage, totalPages);
  const currentItems = filteredList.slice(
    (safePage - 1) * ITEMS_PER_PAGE,
    safePage * ITEMS_PER_PAGE
  );
  const showNotices =
    noticeList.length > 0 && !keyword.trim() && activeTab === "전체";
  const hasActiveFilter = activeTab !== "전체" || keyword.trim() !== "";

  const goPage = (p: number) => {
    setCurrentPage(p);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSelectTab = (tab: InquiryBoardTab) => {
    setActiveTab(tab);
    setCurrentPage(1);
  };

  const handleResetFilters = () => {
    setActiveTab("전체");
    setKeyword("");
    setCurrentPage(1);
  };

  const handleTabKeyDown = (
    e: React.KeyboardEvent<HTMLButtonElement>,
    index: number
  ) => {
    if (visibleTabs.length === 0) return;
    let nextIndex: number | null = null;
    if (e.key === "ArrowRight") {
      nextIndex = (index + 1) % visibleTabs.length;
    } else if (e.key === "ArrowLeft") {
      nextIndex = (index - 1 + visibleTabs.length) % visibleTabs.length;
    } else if (e.key === "Home") {
      nextIndex = 0;
    } else if (e.key === "End") {
      nextIndex = visibleTabs.length - 1;
    }
    if (nextIndex === null) return;
    e.preventDefault();
    const nextTab = visibleTabs[nextIndex];
    handleSelectTab(nextTab);
    const nextButton = tabRefs.current[nextIndex];
    nextButton?.focus();
    nextButton?.scrollIntoView({ block: "nearest", inline: "nearest" });
  };

  const handleOpenWriteWithType = (type?: InquiryTypeValue) => {
    setLinkedProduct(null);
    setWriteDefaultType(type ?? "구매 문의");
    setIsNoticeWriteMode(false);
    setIsWriteOpen(true);
  };

  const handleOpenNoticeWrite = () => {
    setLinkedProduct(null);
    setIsNoticeWriteMode(true);
    setIsWriteOpen(true);
  };

  const handleOpenWrite = () => {
    const nextDefaultType: InquiryTypeValue =
      activeTab === "구매 문의" ||
      activeTab === "내 물건 팔기" ||
      activeTab === "대량·업소용 상담" ||
      activeTab === "기타 문의"
        ? activeTab
        : "구매 문의";
    handleOpenWriteWithType(nextDefaultType);
  };

  const handleItemClick = async (item: Inquiry) => {
    setSelectedItem(item);
    setInputPw("");
    setVerifiedPassword("");
    setShowVerifyPassword(false);

    if (item.is_notice) {
      setReplyContent(item.admin_reply || "");
      setIsDetailOpen(true);
      return;
    }

    if (isAdmin) {
      try {
        const headers = await getOptionalAdminHeaders();
        const res = await fetch(`/api/inquiries/${item.id}`, {
          method: "POST",
          headers: { ...headers, "Content-Type": "application/json" },
          body: JSON.stringify({}),
        });
        if (res.ok) {
          const json = await res.json();
          setSelectedItem(json.inquiry);
          setReplyContent(json.inquiry.admin_reply || "");
          setIsDetailOpen(true);
          return;
        }
      } catch {
        // 관리자 조회 실패 시 비밀번호 입력 폴백
      }
    }

    setIsPwModalOpen(true);
  };

  const handleVerifyPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedItem) return;
    setIsVerifyingPw(true);
    try {
      const res = await fetch(`/api/inquiries/${selectedItem.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: inputPw.trim() }),
      });
      const json = await res.json();
      if (!res.ok || !json.inquiry) {
        toast.error(json.error || "비밀번호가 일치하지 않습니다.");
        return;
      }
      setSelectedItem(json.inquiry);
      setVerifiedPassword(inputPw.trim());
      setReplyContent(json.inquiry.admin_reply || "");
      setIsPwModalOpen(false);
      setIsDetailOpen(true);
    } catch {
      toast.error("비밀번호 확인 중 오류가 발생했습니다.");
    } finally {
      setIsVerifyingPw(false);
    }
  };

  const handleReplySubmit = async (
    replyTextOverride?: string
  ): Promise<boolean> => {
    if (!selectedItem) return false;
    const finalReply = (replyTextOverride ?? replyContent).trim();
    if (!finalReply) {
      toast.error("답변 내용을 입력해 주세요.");
      return false;
    }
    setIsReplying(true);
    try {
      const headers = await getOptionalAdminHeaders();
      const res = await fetch(`/api/inquiries/${selectedItem.id}`, {
        method: "PATCH",
        headers: { ...headers, "Content-Type": "application/json" },
        body: JSON.stringify({
          status: "답변완료",
          admin_reply: finalReply,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "답변 등록 실패");

      toast.success("답변이 등록되었습니다.");
      setReplyContent(finalReply);
      setSelectedItem({
        ...selectedItem,
        status: "답변완료",
        admin_reply: finalReply,
      });
      await loadData();
      return true;
    } catch (error: unknown) {
      toast.error(
        "답변 등록 실패: " +
          (error instanceof Error ? error.message : "알 수 없는 오류")
      );
      return false;
    } finally {
      setIsReplying(false);
    }
  };

  const handleStatusUpdate = async (id: string, newStatus: string) => {
    try {
      const headers = await getOptionalAdminHeaders();
      const res = await fetch(`/api/inquiries/${id}`, {
        method: "PATCH",
        headers: { ...headers, "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "상태 변경 실패");

      setInquiries((prev) =>
        prev.map((i) => (i.id === id ? { ...i, status: newStatus } : i))
      );
      setSelectedItem((prev) =>
        prev ? { ...prev, status: newStatus } : prev
      );
      toast.success(`상태가 '${newStatus}'(으)로 변경되었습니다.`);
    } catch (err: unknown) {
      toast.error(
        "상태 변경 실패: " +
          (err instanceof Error ? err.message : "알 수 없는 오류")
      );
    }
  };

  const handleAdminLogout = async () => {
    if (confirm("관리자 모드를 종료하시겠습니까?")) {
      const { supabase } = await import("../../lib/supabase");
      await supabase.auth.signOut();
      const { notifyAdminAuthChanged } = await import("../../lib/admin-auth");
      notifyAdminAuthChanged();
      toast.success("관리자 모드가 종료되었습니다.");
    }
  };

  const handleOpenEdit = () => {
    if (!selectedItem) return;
    setEditTitle(selectedItem.category || "");
    setEditContent(selectedItem.description || "");
    setEditInquiryType(selectedItem.inquiry_type || "내 물건 팔기");
    setIsEditOpen(true);
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedItem) return;
    setEditUpdating(true);
    const nextType = selectedItem.is_notice ? "공지사항" : editInquiryType;

    try {
      const headers = await getOptionalAdminHeaders();
      const res = await fetch(`/api/inquiries/${selectedItem.id}`, {
        method: "PATCH",
        headers: { ...headers, "Content-Type": "application/json" },
        body: JSON.stringify({
          password: verifiedPassword,
          category: editTitle.trim(),
          description: editContent.trim(),
          inquiry_type: nextType,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "수정 실패");

      toast.success("수정되었습니다.");
      setSelectedItem({
        ...selectedItem,
        category: editTitle.trim(),
        description: editContent.trim(),
        inquiry_type: nextType,
      });
      setIsEditOpen(false);
      await loadData();
    } catch (err: unknown) {
      toast.error(
        "수정 실패: " +
          (err instanceof Error ? err.message : "알 수 없는 오류")
      );
    } finally {
      setEditUpdating(false);
    }
  };

  const handleDelete = async () => {
    if (!selectedItem) return;
    if (!confirm("이 글을 삭제하시겠습니까? 삭제 후 복구할 수 없습니다.")) {
      return;
    }
    const id = selectedItem.id;
    try {
      const headers = await getOptionalAdminHeaders();
      const res = await fetch(`/api/inquiries/${id}`, {
        method: "DELETE",
        headers: { ...headers, "Content-Type": "application/json" },
        body: JSON.stringify({ password: verifiedPassword }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "삭제 실패");

      setInquiries((prev) => prev.filter((i) => i.id !== id));
      setIsDetailOpen(false);
      toast.success("삭제했습니다.");
    } catch (err: unknown) {
      toast.error(
        (err instanceof Error && err.message) || "삭제하지 못했습니다."
      );
      await loadData();
    }
  };

  const canManage = Boolean(selectedItem && (isAdmin || !selectedItem.is_notice));
  const rowTitle = (item: Inquiry) =>
    item.is_notice
      ? item.category || "공지사항"
      : formatInquiryBoardTitle(item.category, item.inquiry_type);
  const hasImages = (item: Inquiry) =>
    Boolean(item.has_images || (item.images && item.images.length > 0));
  const isEmpty = !isLoading && !loadError && currentItems.length === 0;

  return (
    <div className="min-h-screen bg-white text-hb-ink font-sans flex flex-col">
      <SiteHeader>
        {isAdmin && (
          <Link
            href="/admin"
            className="hidden sm:inline-flex items-center rounded-lg border border-hb-border bg-hb-canvas px-3.5 h-9 text-hb-sm font-semibold text-hb-ink hover:border-hb-ink whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation]"
          >
            관리자 대시보드
          </Link>
        )}
      </SiteHeader>

      {/* 상단 컴팩트 상담 허브 밴드 */}
      <section className="bg-hb-canvas border-b border-hb-border pt-4 pb-4 sm:pt-5 sm:pb-5">
        <div className="hb-container">
          <nav
            aria-label="페이지 경로"
            className="flex items-center gap-1.5 text-hb-xs text-hb-text-muted mb-1.5"
          >
            <Link
              href="/"
              className="hover:text-hb-ink transition-colors rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink"
            >
              홈
            </Link>
            <span aria-hidden="true">/</span>
            <span className="font-medium text-hb-text-secondary">문의 게시판</span>
          </nav>

          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div className="min-w-0 max-w-2xl">
              <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                <h1 className="text-hb-xl sm:text-hb-2xl font-semibold text-hb-ink tracking-tight leading-[1.2] break-keep [text-wrap:balance]">
                  문의 게시판
                </h1>
                {!isLoading && !loadError && metrics.totalCount > 0 && (
                  <span className="text-hb-xs sm:text-hb-sm text-hb-text-muted tabular-nums">
                    누적 {metrics.totalCount}건 · 답변 완료 {metrics.answeredCount}건
                  </span>
                )}
              </div>
              <p className="mt-1 text-hb-xs sm:text-hb-sm text-hb-text-secondary leading-relaxed break-keep [text-wrap:pretty]">
                구매·매입·업소용 문의를 남겨주시면 확인 후 답변드립니다. 작성 글은 비밀번호로 보호됩니다.
              </p>
            </div>

            <div className="hidden sm:flex items-center gap-2 shrink-0">
              {isAdmin && (
                <button
                  type="button"
                  onClick={handleOpenNoticeWrite}
                  className="hb-btn-outline h-10 px-4 text-hb-sm whitespace-nowrap [touch-action:manipulation]"
                >
                  공지 작성
                </button>
              )}
              <button
                type="button"
                onClick={handleOpenWrite}
                className="hb-btn-accent inline-flex h-10 px-5 text-hb-sm whitespace-nowrap [touch-action:manipulation]"
              >
                <Icon d={ICON.plus} className="w-4 h-4" />
                <span>문의하기</span>
              </button>
            </div>
          </div>

          {/* 슬림 3열 원클릭 상담 시작 카드 */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 sm:gap-3 mt-3.5">
            {QUICK_INQUIRY_CARDS.map((card) => (
              <button
                key={card.type}
                type="button"
                onClick={() => handleOpenWriteWithType(card.type)}
                className="hb-card-elevated rounded-xl px-3.5 py-2.5 sm:px-4 sm:py-3 text-left group flex items-center justify-between gap-3 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink focus-visible:ring-offset-2 focus-visible:ring-offset-hb-canvas [touch-action:manipulation]"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg ${card.iconWrapClass}`}
                  >
                    <Icon d={card.icon} className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-hb-sm font-semibold text-hb-ink leading-snug break-keep">
                      {card.title}
                    </p>
                    <p className="text-hb-xs text-hb-text-muted leading-snug truncate">
                      {card.desc}
                    </p>
                  </div>
                </div>
                <Icon
                  d={ICON.right}
                  className="w-4 h-4 text-hb-text-muted group-hover:text-hb-ink group-hover:translate-x-0.5 transition-[color,transform] shrink-0"
                />
              </button>
            ))}
          </div>
        </div>
      </section>

      <main
        id="main-content"
        tabIndex={-1}
        className="hb-container py-5 sm:py-6 pb-16 sm:pb-20 flex-1 w-full focus:outline-none"
      >
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_320px] xl:grid-cols-[minmax(0,1fr)_340px] gap-6 xl:gap-8 items-start">
          {/* 좌측 메인 칼럼: 고정 공지 + 단일 탭·검색 툴바 + 통합 반응형 문의 피드 */}
          <div className="min-w-0">
            <h2 className="sr-only">최근 문의 현황</h2>

            {/* 전용 고정 공지 배너 */}
            {!isLoading && !loadError && showNotices && (
              <section
                aria-label="고정 공지사항"
                className="rounded-2xl border border-hb-orange-border/80 bg-hb-orange-subtle/45 overflow-hidden divide-y divide-hb-orange-border/60 mb-3.5"
              >
                {noticeList.map((notice) => (
                  <button
                    key={notice.id}
                    type="button"
                    onClick={() => void handleItemClick(notice)}
                    className="w-full min-h-[44px] px-4 sm:px-5 py-3 text-left flex items-center justify-between gap-3 hover:bg-hb-orange-subtle/80 transition-colors cursor-pointer group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-hb-ink [touch-action:manipulation]"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="inline-flex items-center gap-1.5 text-hb-xs font-semibold text-hb-brand-text whitespace-nowrap shrink-0">
                        <Icon d={ICON.bell} className="w-4 h-4 shrink-0" />
                        <span>공지</span>
                      </span>
                      <span className="text-hb-sm sm:text-hb-base font-semibold text-hb-ink group-hover:text-hb-brand-text transition-colors truncate">
                        {rowTitle(notice)}
                      </span>
                      {hasImages(notice) && (
                        <Icon
                          d={ICON.image}
                          className="w-4 h-4 text-hb-brand-text shrink-0"
                        />
                      )}
                    </div>
                    <div className="flex items-center gap-2.5 shrink-0 text-hb-xs text-hb-text-muted">
                      <span className="hidden sm:inline font-medium text-hb-text-secondary">
                        {notice.name}
                      </span>
                      <span className="tabular-nums whitespace-nowrap">
                        {formatDate(notice.created_at)}
                      </span>
                      <Icon
                        d={ICON.right}
                        className="w-4 h-4 text-hb-brand-text transition-transform duration-150 group-hover:translate-x-0.5 shrink-0"
                      />
                    </div>
                  </button>
                ))}
              </section>
            )}

            {/* 탭 + 검색 단일 툴바 (문의 현황 목록 상단 집중 배치) */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-2.5 md:gap-4 md:border-b md:border-hb-border mb-3">
              <div
                className="flex flex-wrap sm:flex-nowrap items-center gap-x-0.5 sm:gap-1 min-w-0 border-b border-hb-border md:border-b-0"
                role="tablist"
                aria-label="문의 구분 필터"
              >
                {visibleTabs.map((tab, index) => {
                  const active = activeTab === tab;
                  const mobileLabel = MOBILE_TAB_LABELS[tab];
                  return (
                    <button
                      key={tab}
                      type="button"
                      id={getTabDomId(tab)}
                      role="tab"
                      aria-selected={active}
                      tabIndex={active ? 0 : -1}
                      ref={(el) => {
                        tabRefs.current[index] = el;
                      }}
                      onClick={() => {
                        handleSelectTab(tab);
                      }}
                      onKeyDown={(e) => handleTabKeyDown(e, index)}
                      className={`hb-tab-indicator h-10 px-2 sm:px-3.5 inline-flex items-center gap-1 sm:gap-1.5 text-hb-xs sm:text-hb-sm font-semibold whitespace-nowrap transition-colors duration-150 shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-hb-ink [touch-action:manipulation] ${
                        active
                          ? "text-hb-ink"
                          : "text-hb-text-muted hover:text-hb-ink"
                      }`}
                    >
                      {mobileLabel ? (
                        <>
                          <span className="sm:hidden">{mobileLabel}</span>
                          <span className="hidden sm:inline">{tab}</span>
                        </>
                      ) : (
                        <span>{tab}</span>
                      )}
                      {!isLoading && !loadError && (
                        <span
                          className={`text-hb-xs tabular-nums ${
                            active ? "text-hb-brand-text" : "text-hb-text-muted"
                          }`}
                        >
                          {tabCounts[tab] || 0}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2 pb-1 md:pb-1.5 shrink-0">
                {hasActiveFilter && (
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="shrink-0 h-8 px-2.5 rounded-lg text-hb-xs font-medium text-hb-text-secondary hover:bg-hb-canvas hover:text-hb-ink whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation]"
                  >
                    초기화
                  </button>
                )}
                <div className="relative w-full md:w-[240px] shrink-0">
                  <label htmlFor="inquiry-board-search" className="sr-only">
                    제목·품목 검색
                  </label>
                  <input
                    id="inquiry-board-search"
                    type="search"
                    value={keyword}
                    onChange={(e) => {
                      setKeyword(e.target.value);
                      setCurrentPage(1);
                    }}
                    placeholder="제목·품목 검색"
                    className="hb-search-input h-9 w-full rounded-lg border border-hb-border bg-hb-canvas/70 pl-9 pr-8 text-hb-sm text-hb-ink placeholder:text-hb-text-muted focus:border-hb-ink focus:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink/15 transition-colors"
                  />
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-hb-text-muted pointer-events-none">
                    <Icon d={ICON.search} className="w-4 h-4" />
                  </span>
                  {keyword.trim() !== "" && (
                    <button
                      type="button"
                      onClick={() => {
                        setKeyword("");
                        setCurrentPage(1);
                      }}
                      aria-label="검색어 지우기"
                      className="absolute right-1 top-1/2 -translate-y-1/2 grid h-7 w-7 place-items-center rounded-lg text-hb-text-muted hover:bg-hb-warm hover:text-hb-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation]"
                    >
                      <Icon d={ICON.close} className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* 통합 반응형 문의 피드 */}
            <div
              role="tabpanel"
              id="inquiry-board-panel"
              aria-labelledby={getTabDomId(activeTab)}
            >
              {isLoading && (
                <ul
                  aria-label="문의 목록 불러오는 중"
                  className="overflow-hidden rounded-2xl border border-hb-border bg-white shadow-card divide-y divide-hb-border"
                >
                  {Array.from({ length: 5 }).map((_, i) => (
                    <li
                      key={`sk-${i}`}
                      className="px-4 sm:px-6 py-3.5 animate-pulse flex items-center justify-between gap-4"
                    >
                      <div className="space-y-2 min-w-0 flex-1">
                        <div className="h-3.5 w-32 bg-hb-warm rounded" />
                        <div className="h-4 w-2/3 bg-hb-warm rounded" />
                      </div>
                      <div className="h-4 w-16 bg-hb-warm rounded shrink-0" />
                    </li>
                  ))}
                </ul>
              )}

              {!isLoading && !loadError && currentItems.length > 0 && (
                <ul
                  role="list"
                  className="overflow-hidden rounded-2xl border border-hb-border bg-white shadow-card divide-y divide-hb-border"
                >
                  {currentItems.map((item) => (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => void handleItemClick(item)}
                        className="w-full min-h-[44px] px-4 sm:px-6 py-3.5 text-left flex items-center justify-between gap-4 hover:bg-hb-canvas/65 transition-colors cursor-pointer group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-hb-ink [touch-action:manipulation]"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-hb-xs">
                            <span
                              className={`font-semibold whitespace-nowrap ${typeTextStyle(
                                item.inquiry_type
                              )}`}
                            >
                              {getInquiryTypeLabel(item.inquiry_type)}
                            </span>
                            <span
                              className="text-hb-border-strong"
                              aria-hidden="true"
                            >
                              ·
                            </span>
                            <span className="text-hb-text-muted whitespace-nowrap">
                              {item.masked_name || maskName(item.name)}
                            </span>
                            <span
                              className="text-hb-border-strong"
                              aria-hidden="true"
                            >
                              ·
                            </span>
                            <span className="text-hb-text-muted tabular-nums whitespace-nowrap">
                              {formatDate(item.created_at)}
                            </span>
                          </div>
                          <p className="mt-1.5 flex items-center gap-1.5 text-hb-sm sm:text-hb-base font-medium text-hb-ink group-hover:text-hb-brand-text transition-colors min-w-0">
                            {!isAdmin && (
                              <Icon
                                d={ICON.lock}
                                className="w-3.5 h-3.5 text-hb-text-muted shrink-0"
                              />
                            )}
                            <span className="truncate">{rowTitle(item)}</span>
                            {hasImages(item) && (
                              <span
                                className="inline-flex items-center text-hb-text-muted shrink-0"
                                title="사진 첨부됨"
                              >
                                <Icon
                                  d={ICON.image}
                                  className="w-4 h-4 shrink-0"
                                />
                                <span className="sr-only">사진 첨부됨</span>
                              </span>
                            )}
                          </p>
                        </div>

                        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                          <StatusText status={item.status} />
                          <Icon
                            d={ICON.right}
                            className="w-4 h-4 text-hb-text-muted group-hover:text-hb-ink transition-transform duration-150 group-hover:translate-x-0.5 shrink-0"
                          />
                        </div>
                      </button>
                    </li>
                  ))}
                </ul>
              )}

              {/* 오류 상태 */}
              {!isLoading && loadError && (
                <div className="py-14 text-center bg-white rounded-2xl border border-hb-border shadow-2xs px-4">
                  <p className="text-hb-ink font-semibold mb-1.5">
                    문의 목록을 불러오지 못했습니다.
                  </p>
                  <p className="text-hb-sm text-hb-text-muted mb-5">
                    잠시 후 다시 시도하시거나 새 문의를 바로 접수해 주세요.
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        void loadData();
                      }}
                      className="hb-btn-primary h-10 px-5 text-hb-sm [touch-action:manipulation]"
                    >
                      다시 시도
                    </button>
                    <button
                      type="button"
                      onClick={handleOpenWrite}
                      className="hb-btn-outline h-10 px-5 text-hb-sm [touch-action:manipulation]"
                    >
                      문의하기
                    </button>
                  </div>
                </div>
              )}

              {/* 빈 목록 상태 */}
              {isEmpty && (
                <div className="py-16 text-center bg-white rounded-2xl border border-hb-border shadow-2xs px-4">
                  <p className="text-hb-ink font-semibold text-hb-base">
                    {keyword.trim()
                      ? "검색 결과가 없습니다."
                      : "등록된 문의가 없습니다."}
                  </p>
                  <p className="mt-1 text-hb-sm text-hb-text-muted">
                    {keyword.trim()
                      ? "다른 검색어로 찾아보시거나 필터를 초기화해 주세요."
                      : "궁금한 점이나 매입 문의를 남겨주시면 확인 후 답변드립니다."}
                  </p>
                  <div className="mt-5 flex flex-wrap justify-center gap-2">
                    {hasActiveFilter ? (
                      <button
                        type="button"
                        onClick={handleResetFilters}
                        className="hb-btn-outline h-10 px-5 text-hb-sm [touch-action:manipulation]"
                      >
                        필터 초기화
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={handleOpenWrite}
                        className="hb-btn-primary h-10 px-5 text-hb-sm [touch-action:manipulation]"
                      >
                        문의하기
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* 페이지네이션 */}
            {totalPages > 1 && !isLoading && !loadError && (
              <nav
                className="flex justify-center items-center gap-1.5 mt-8"
                aria-label="페이지 이동"
              >
                <button
                  type="button"
                  onClick={() => goPage(Math.max(safePage - 1, 1))}
                  disabled={safePage === 1}
                  aria-label="이전 페이지"
                  className="w-9 h-9 flex items-center justify-center rounded-lg border border-hb-border bg-white text-hb-text-secondary hover:border-hb-ink hover:text-hb-ink disabled:opacity-30 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink focus-visible:ring-offset-1 [touch-action:manipulation]"
                >
                  <Icon d={ICON.left} className="w-4 h-4" />
                </button>
                {buildPageWindow(safePage, totalPages).map((p, i) =>
                  p === "…" ? (
                    <span
                      key={`e${i}`}
                      className="w-6 text-center text-hb-text-muted"
                    >
                      …
                    </span>
                  ) : (
                    <button
                      key={p}
                      type="button"
                      onClick={() => goPage(p)}
                      aria-current={safePage === p ? "page" : undefined}
                      className={`w-9 h-9 rounded-lg text-hb-sm font-semibold tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink focus-visible:ring-offset-1 [touch-action:manipulation] ${
                        safePage === p
                          ? "bg-hb-ink text-white"
                          : "border border-hb-border bg-white text-hb-text-secondary hover:border-hb-ink hover:text-hb-ink"
                      }`}
                    >
                      {p}
                    </button>
                  )
                )}
                <button
                  type="button"
                  onClick={() => goPage(Math.min(safePage + 1, totalPages))}
                  disabled={safePage === totalPages}
                  aria-label="다음 페이지"
                  className="w-9 h-9 flex items-center justify-center rounded-lg border border-hb-border bg-white text-hb-text-secondary hover:border-hb-ink hover:text-hb-ink disabled:opacity-30 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink focus-visible:ring-offset-1 [touch-action:manipulation]"
                >
                  <Icon d={ICON.right} className="w-4 h-4" />
                </button>
              </nav>
            )}
          </div>

          {/* 우측 Sticky 빠른 상담 · 이용 안내 레일 */}
          <aside
            aria-label="빠른 상담 및 이용 안내"
            className="lg:sticky lg:top-20 space-y-3.5"
          >
            <section className="bg-hb-canvas/75 rounded-2xl border border-hb-border p-4 sm:p-5">
              <h2 className="text-hb-base font-semibold text-hb-ink tracking-tight">
                빠른 전화 · 카톡 상담
              </h2>
              <p className="mt-1 text-hb-xs text-hb-text-muted tabular-nums">
                {STORE.hours} · {STORE.closed}
              </p>

              <div className="mt-3 divide-y divide-hb-border border-y border-hb-border">
                <a
                  href={telHref(STORE.tel)}
                  onClick={() =>
                    trackEvent("click_tel_consult", {
                      location: "inquiry_board_sidebar",
                    })
                  }
                  className="py-2.5 flex items-center justify-between gap-3 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink rounded"
                >
                  <span className="inline-flex items-center gap-2 text-hb-xs font-medium text-hb-text-secondary">
                    <Icon d={ICON.phone} className="w-4 h-4 text-hb-text-muted" />
                    <span>매장 대표전화</span>
                  </span>
                  <span className="text-hb-sm font-semibold text-hb-ink tabular-nums group-hover:text-hb-brand-text transition-colors">
                    {STORE.tel}
                  </span>
                </a>
                <a
                  href={telHref(STORE.mobile)}
                  onClick={() =>
                    trackEvent("click_tel_consult", {
                      location: "inquiry_board_sidebar_mobile",
                    })
                  }
                  className="py-2.5 flex items-center justify-between gap-3 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink rounded"
                >
                  <span className="inline-flex items-center gap-2 text-hb-xs font-medium text-hb-text-secondary">
                    <Icon d={ICON.phone} className="w-4 h-4 text-hb-brand-text" />
                    <span>방문 매입 직통</span>
                  </span>
                  <span className="text-hb-sm font-semibold text-hb-ink tabular-nums group-hover:text-hb-brand-text transition-colors">
                    {STORE.mobile}
                  </span>
                </a>
              </div>

              <a
                href={STORE.kakaoChat}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() =>
                  trackEvent("click_kakao_consult", {
                    location: "inquiry_board_sidebar",
                  })
                }
                className="hb-btn-kakao w-full h-10 mt-3 text-hb-sm [touch-action:manipulation]"
              >
                <Icon d={ICON.chat} className="w-4 h-4" />
                <span>카카오톡 1:1 상담</span>
              </a>
            </section>

            <section className="bg-white rounded-2xl border border-hb-border p-4 sm:p-5">
              <h2 className="text-hb-base font-semibold text-hb-ink tracking-tight">
                문의 이용 안내
              </h2>
              <ul className="mt-3 space-y-2.5 text-hb-xs sm:text-hb-sm text-hb-text-secondary leading-relaxed">
                <li className="flex items-start gap-2.5">
                  <Icon
                    d={ICON.lock}
                    className="w-4 h-4 mt-0.5 text-hb-text-muted shrink-0"
                  />
                  <span className="break-keep">
                    작성하신 문의는 설정한 비밀번호로 보호되어 작성자와 매장
                    담당자만 열람할 수 있습니다.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Icon
                    d={ICON.camera}
                    className="w-4 h-4 mt-0.5 text-hb-brand-text shrink-0"
                  />
                  <span className="break-keep">
                    제품 외관과 모델명 라벨 사진을 함께 올려주시면 더욱 정확한
                    매입·설치 견적을 안내해 드립니다.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Icon
                    d={ICON.shieldCheck}
                    className="w-4 h-4 mt-0.5 text-hb-trust shrink-0"
                  />
                  <span className="break-keep">
                    실매물 상태와 작동 여부는 직영 전시장 방문 또는 유선 상담을
                    통해 직접 확인하실 수 있습니다.
                  </span>
                </li>
              </ul>

              <div className="mt-4 pt-3 border-t border-hb-border flex flex-col gap-1.5">
                <Link
                  href="/gallery"
                  className="inline-flex items-center justify-between text-hb-sm font-medium text-hb-ink hover:text-hb-brand-text transition-colors py-1 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink"
                >
                  <span>판매 제품 둘러보기</span>
                  <Icon d={ICON.right} className="w-4 h-4 text-hb-text-muted" />
                </Link>
                <Link
                  href="/purchase"
                  className="inline-flex items-center justify-between text-hb-sm font-medium text-hb-ink hover:text-hb-brand-text transition-colors py-1 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink"
                >
                  <span>가전 매입 안내 보기</span>
                  <Icon d={ICON.right} className="w-4 h-4 text-hb-text-muted" />
                </Link>
              </div>
            </section>
          </aside>
        </div>
      </main>

      <SiteFooter
        isAdmin={isAdmin}
        onAdminClick={() =>
          isAdmin ? handleAdminLogout() : setIsAdminAuthModalOpen(true)
        }
      />
      <MobileCtaBar
        onInquiryClick={handleOpenWrite}
        primaryActionLabel="문의하기"
        accentPrimary
      />

      {/* 문의 / 공지 작성 모달 */}
      {isWriteOpen && (
        <Modal
          label={isNoticeWriteMode && isAdmin ? "공지 작성" : "문의 작성"}
          onClose={() => {
            setIsWriteOpen(false);
            setIsNoticeWriteMode(false);
          }}
          panelClassName="max-w-2xl"
          closeOnOverlayClick={false}
          closeOnEsc={false}
        >
          <div className="bg-white max-h-[92vh] overflow-y-auto rounded-2xl border border-hb-border w-full">
            {isNoticeWriteMode && isAdmin ? (
              <>
                <div className="flex items-center justify-between px-6 py-4 border-b border-hb-border sticky top-0 bg-white z-10">
                  <h2 className="text-hb-lg font-semibold text-hb-ink">
                    공지 작성
                  </h2>
                  <button
                    type="button"
                    onClick={() => {
                      setIsWriteOpen(false);
                      setIsNoticeWriteMode(false);
                    }}
                    className="grid h-9 w-9 -mr-1.5 place-items-center rounded-lg text-hb-text-muted hover:bg-hb-canvas hover:text-hb-ink transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation]"
                    aria-label="작성 창 닫기"
                  >
                    <Icon d={ICON.close} className="h-5 w-5" />
                  </button>
                </div>
                <div className="p-5 sm:p-6">
                  <UnifiedInquiryForm
                    defaultType={writeDefaultType}
                    linkedProduct={linkedProduct}
                    isAdmin={isAdmin}
                    allowNoticeToggle={isAdmin}
                    defaultIsNotice
                    onSuccess={() => {
                      void loadData();
                    }}
                    onCancel={() => {
                      setIsWriteOpen(false);
                      setIsNoticeWriteMode(false);
                    }}
                  />
                </div>
              </>
            ) : (
              <div className="p-5 sm:p-6">
                <V2InquirySectionWithWizard
                  defaultType={writeDefaultType}
                  linkedProduct={linkedProduct}
                  variant="embedded"
                  onClose={() => {
                    setIsWriteOpen(false);
                    setIsNoticeWriteMode(false);
                  }}
                  onSuccess={() => {
                    void loadData();
                  }}
                />
              </div>
            )}
          </div>
        </Modal>
      )}

      <InquiryPasswordModal
        open={isPwModalOpen}
        inputPw={inputPw}
        showPassword={showVerifyPassword}
        isVerifying={isVerifyingPw}
        onChangePw={setInputPw}
        onToggleShowPassword={setShowVerifyPassword}
        onSubmit={handleVerifyPassword}
        onClose={() => setIsPwModalOpen(false)}
      />

      <InquiryDetailModal
        item={selectedItem}
        open={isDetailOpen}
        isAdmin={isAdmin}
        canManage={canManage}
        enlargedImage={enlargedImage}
        replyContent={replyContent}
        isReplying={isReplying}
        onChangeReply={setReplyContent}
        onReplySubmit={handleReplySubmit}
        onStatusUpdate={handleStatusUpdate}
        onOpenEdit={handleOpenEdit}
        onDelete={handleDelete}
        onEnlargeImage={setEnlargedImage}
        onClose={() => setIsDetailOpen(false)}
      />

      <InquiryEditModal
        open={isEditOpen}
        title={editTitle}
        content={editContent}
        updating={editUpdating}
        onChangeTitle={setEditTitle}
        onChangeContent={setEditContent}
        onSubmit={handleEditSubmit}
        onClose={() => setIsEditOpen(false)}
      />

      <InquiryImageLightbox
        imageUrl={enlargedImage}
        onClose={() => setEnlargedImage(null)}
      />

      <AdminLoginModal
        open={isAdminAuthModalOpen}
        onClose={() => setIsAdminAuthModalOpen(false)}
        onSuccess={() => {
          void loadData();
        }}
      />
    </div>
  );
}
