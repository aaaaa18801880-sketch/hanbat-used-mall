"use client";

import React, { useState, useEffect, useMemo, useCallback, useRef } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import toast from "react-hot-toast";
import { useIsAdminSession } from "../../lib/use-admin-session";
import {
  maskName,
  formatKstBoardDate,
  isSellInquiry,
  isBuyInquiry,
  isBulkBizInquiry,
  getInquiryTypeLabel,
  type InquiryTypeValue,
} from "../../lib/site";
import {
  INQUIRY_BOARD_TABS,
  buildPageWindow,
  countInquiriesByTab,
  filterRegularInquiries,
  parseInquiryQueryParams,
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
  if (notice) return <span className="text-hb-text-muted">-</span>;
  const label = status || "접수";
  const badgeClass = label.includes("완료")
    ? "bg-hb-trust-soft text-hb-trust"
    : label.includes("상담") || label.includes("진행")
      ? "bg-hb-orange-subtle text-hb-brand-text"
      : "bg-hb-warm text-hb-text-secondary";

  return (
    <span
      className={`inline-flex items-center rounded px-2 py-0.5 text-hb-xs font-semibold whitespace-nowrap ${badgeClass}`}
    >
      {label}
    </span>
  );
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

  const goPage = (p: number) => {
    setCurrentPage(p);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleOpenWrite = () => {
    const nextDefaultType: InquiryTypeValue =
      activeTab === "구매 문의" ||
      activeTab === "내 물건 팔기" ||
      activeTab === "대량·업소용 상담" ||
      activeTab === "기타 문의"
        ? activeTab
        : "구매 문의";
    setLinkedProduct(null);
    setWriteDefaultType(nextDefaultType);
    setIsWriteOpen(true);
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
  const rowTitle = (item: Inquiry) => item.category || "문의드립니다.";
  const hasImages = (item: Inquiry) =>
    Boolean(item.has_images || (item.images && item.images.length > 0));
  const isEmpty =
    !isLoading &&
    !loadError &&
    currentItems.length === 0 &&
    (!showNotices || noticeList.length === 0);

  return (
    <div className="min-h-screen bg-white text-hb-ink font-sans flex flex-col">
      <SiteHeader>
        {isAdmin && (
          <Link
            href="/admin"
            className="hidden sm:inline-flex items-center rounded border border-hb-border bg-hb-canvas px-3.5 h-9 text-hb-sm font-bold text-hb-ink hover:border-hb-ink whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation]"
          >
            관리자 대시보드
          </Link>
        )}
      </SiteHeader>

      {/* 상단 에디토리얼 헤더 밴드 (갤러리·셀프견적과 톤 통일) */}
      <section className="bg-hb-canvas border-b border-hb-border pt-7 pb-7 sm:pt-10 sm:pb-9">
        <div className="hb-container">
          <nav
            aria-label="페이지 경로"
            className="flex items-center gap-1.5 text-hb-xs text-hb-text-muted mb-3"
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

          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="min-w-0 max-w-2xl">
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <h1 className="text-hb-2xl sm:text-hb-3xl font-bold text-hb-ink tracking-tight leading-[1.2] break-keep [text-wrap:balance]">
                  문의 게시판
                </h1>
                <span className="text-hb-sm text-hb-text-muted tabular-nums">
                  전체 {regularList.length}건
                </span>
              </div>
              <p className="mt-1.5 text-hb-sm sm:text-hb-base text-hb-text-secondary leading-relaxed break-keep">
                구매·매입·업소용 문의를 남겨주시면 확인 후 답변드립니다. 작성 글은 비밀번호로 보호됩니다.
              </p>
            </div>

            <button
              type="button"
              onClick={handleOpenWrite}
              className="hb-btn-accent rounded h-11 px-6 text-hb-sm font-bold shrink-0 whitespace-nowrap self-start sm:self-auto [touch-action:manipulation]"
            >
              <Icon d={ICON.plus} className="w-4 h-4" />
              <span>문의하기</span>
            </button>
          </div>
        </div>
      </section>

      <main
        id="main-content"
        tabIndex={-1}
        className="hb-container py-7 sm:py-10 pb-16 sm:pb-20 flex-1 w-full focus:outline-none"
      >
        {/* 필 카테고리 탭 + 필 검색 바 */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3.5 mb-6">
          <div
            className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto pb-1 md:pb-0 scrollbar-none"
            role="tablist"
            aria-label="문의 구분 필터"
          >
            {INQUIRY_BOARD_TABS.map((tab) => {
              const active = activeTab === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setActiveTab(tab);
                    setCurrentPage(1);
                  }}
                  className={`inline-flex h-10 items-center gap-1.5 rounded border px-3.5 text-hb-xs sm:text-hb-sm whitespace-nowrap transition-colors duration-150 shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation] ${
                    active
                      ? "border-hb-ink bg-hb-ink text-white font-semibold"
                      : "border-hb-border bg-white text-hb-text-secondary font-medium hover:border-hb-ink/35 hover:text-hb-ink"
                  }`}
                >
                  <span>{tab}</span>
                  <span
                    className={`font-mono text-hb-xs tabular-nums ${
                      active ? "text-white/75" : "text-hb-text-muted"
                    }`}
                  >
                    {tabCounts[tab] || 0}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="relative w-full md:w-[260px] shrink-0">
            <input
              type="search"
              value={keyword}
              onChange={(e) => {
                setKeyword(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="제목·품목 검색"
              aria-label="제목 검색"
              className="h-10 w-full rounded border border-hb-border bg-hb-canvas/70 pl-10 pr-9 text-hb-sm text-hb-ink placeholder:text-hb-text-muted focus:border-hb-ink focus:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink/15 transition-colors"
            />
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-hb-text-muted pointer-events-none">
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
                className="absolute right-2 top-1/2 -translate-y-1/2 grid h-7 w-7 place-items-center rounded text-hb-text-muted hover:bg-hb-warm hover:text-hb-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation]"
              >
                <Icon d={ICON.close} className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* 데스크톱 게시판 목록 */}
        {!loadError && !isEmpty && (
          <div className="hidden md:block overflow-hidden rounded-md border border-hb-border bg-white shadow-card">
            <table className="w-full text-hb-sm text-center text-hb-ink">
              <thead className="bg-hb-canvas/80 text-hb-text-muted text-hb-xs font-semibold border-b border-hb-border">
                <tr className="h-12">
                  <th scope="col" className="w-36 px-4">
                    구분
                  </th>
                  <th scope="col" className="text-left px-5">
                    제목
                  </th>
                  <th scope="col" className="w-28">
                    상태
                  </th>
                  <th scope="col" className="w-28">
                    작성자
                  </th>
                  <th scope="col" className="w-28 pr-5">
                    등록일
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hb-border-warm">
                {isLoading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <tr key={`sk-${i}`} className="h-[60px] animate-pulse">
                      <td colSpan={5} className="px-5">
                        <div className="h-4 bg-hb-warm rounded w-full" />
                      </td>
                    </tr>
                  ))
                ) : (
                  <>
                    {showNotices &&
                      noticeList.map((notice) => (
                        <tr
                          key={notice.id}
                          onClick={() => handleItemClick(notice)}
                          className="bg-hb-orange-subtle/45 hover:bg-hb-orange-subtle/75 transition-colors h-[60px] cursor-pointer"
                        >
                          <td className="px-4">
                            <span className="inline-flex items-center rounded bg-hb-orange-subtle border border-hb-orange-border px-2 py-0.5 text-hb-xs font-bold text-hb-brand-text whitespace-nowrap">
                              공지
                            </span>
                          </td>
                          <td className="px-5 text-left">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                void handleItemClick(notice);
                              }}
                              className="flex items-center gap-2 font-bold text-hb-ink hover:text-hb-brand-text transition-colors text-left max-w-full rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink"
                            >
                              <span className="truncate">
                                {rowTitle(notice)}
                              </span>
                              {hasImages(notice) && (
                                <Icon
                                  d={ICON.image}
                                  className="w-4 h-4 text-hb-brand-text shrink-0"
                                />
                              )}
                            </button>
                          </td>
                          <td>
                            <StatusText status={null} notice />
                          </td>
                          <td className="font-semibold text-hb-brand-text whitespace-nowrap">
                            {notice.name}
                          </td>
                          <td className="pr-5 text-hb-text-muted text-hb-xs tabular-nums whitespace-nowrap">
                            {formatDate(notice.created_at)}
                          </td>
                        </tr>
                      ))}
                    {currentItems.map((item) => (
                      <tr
                        key={item.id}
                        onClick={() => handleItemClick(item)}
                        className="hover:bg-hb-canvas/70 transition-colors h-[60px] cursor-pointer"
                      >
                        <td className="px-4">
                          <span
                            className={`text-hb-xs font-semibold whitespace-nowrap ${typeTextStyle(
                              item.inquiry_type
                            )}`}
                          >
                            {getInquiryTypeLabel(item.inquiry_type)}
                          </span>
                        </td>
                        <td className="px-5 text-left">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              void handleItemClick(item);
                            }}
                            className="flex items-center gap-2 font-semibold text-hb-ink hover:text-hb-brand-text transition-colors text-left max-w-full rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink"
                          >
                            {!isAdmin && (
                              <Icon
                                d={ICON.lock}
                                className="w-3.5 h-3.5 text-hb-text-muted shrink-0"
                              />
                            )}
                            <span className="truncate">{rowTitle(item)}</span>
                            {hasImages(item) && (
                              <Icon
                                d={ICON.image}
                                className="w-4 h-4 text-hb-text-muted shrink-0"
                              />
                            )}
                          </button>
                        </td>
                        <td>
                          <StatusText status={item.status} />
                        </td>
                        <td className="text-hb-text-secondary whitespace-nowrap">
                          {item.masked_name || maskName(item.name)}
                        </td>
                        <td className="pr-5 text-hb-text-muted text-hb-xs tabular-nums whitespace-nowrap">
                          {formatDate(item.created_at)}
                        </td>
                      </tr>
                    ))}
                  </>
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* 모바일 게시판 목록 (단일 컨테이너 헤어라인 분할) */}
        {!loadError && !isEmpty && (
          <ul className="md:hidden overflow-hidden rounded-md border border-hb-border bg-white shadow-2xs divide-y divide-hb-border">
            {isLoading ? (
              Array.from({ length: 4 }).map((_, i) => (
                <li key={`msk-${i}`} className="p-4 animate-pulse space-y-2">
                  <div className="h-3.5 w-24 bg-hb-warm rounded" />
                  <div className="h-4 w-3/4 bg-hb-warm rounded" />
                </li>
              ))
            ) : (
              <>
                {showNotices &&
                  noticeList.map((notice) => (
                    <li key={notice.id}>
                      <button
                        type="button"
                        onClick={() => handleItemClick(notice)}
                        className="w-full min-h-[44px] text-left bg-hb-orange/5 hover:bg-hb-orange/10 px-4 py-3.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-hb-ink [touch-action:manipulation]"
                      >
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span className="text-hb-xs font-bold text-hb-brand-text">
                            공지
                          </span>
                          <span className="text-hb-xs text-hb-text-muted tabular-nums">
                            {formatDate(notice.created_at)}
                          </span>
                        </div>
                        <p className="font-bold text-hb-ink text-hb-sm sm:text-hb-base line-clamp-2 break-keep">
                          {rowTitle(notice)}
                        </p>
                      </button>
                    </li>
                  ))}
                {currentItems.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => handleItemClick(item)}
                      className="w-full min-h-[44px] text-left bg-white hover:bg-hb-canvas px-4 py-3.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-hb-ink [touch-action:manipulation]"
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span
                          className={`text-hb-xs font-semibold ${typeTextStyle(
                            item.inquiry_type
                          )}`}
                        >
                          {getInquiryTypeLabel(item.inquiry_type)}
                        </span>
                        <StatusText status={item.status} />
                      </div>
                      <p className="font-semibold text-hb-ink text-hb-sm sm:text-hb-base line-clamp-2 flex items-center gap-1.5 break-keep">
                        {!isAdmin && (
                          <Icon
                            d={ICON.lock}
                            className="w-3.5 h-3.5 text-hb-text-muted shrink-0"
                          />
                        )}
                        <span className="truncate">{rowTitle(item)}</span>
                        {hasImages(item) && (
                          <Icon
                            d={ICON.image}
                            className="w-3.5 h-3.5 text-hb-text-muted shrink-0"
                          />
                        )}
                      </p>
                      <div className="mt-1.5 flex items-center gap-1.5 text-hb-xs text-hb-text-muted">
                        <span>{item.masked_name || maskName(item.name)}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">
                          {formatDate(item.created_at)}
                        </span>
                      </div>
                    </button>
                  </li>
                ))}
              </>
            )}
          </ul>
        )}

        {/* 오류 상태 */}
        {!isLoading && loadError && (
          <div className="py-14 text-center bg-white rounded-md border border-hb-border shadow-2xs px-4">
            <p className="text-hb-ink font-bold mb-1.5">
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
          <div className="py-16 text-center bg-white rounded-md border border-hb-border shadow-2xs px-4">
            <p className="text-hb-ink font-bold text-hb-base">
              {keyword.trim()
                ? "검색 결과가 없습니다."
                : "등록된 문의가 없습니다."}
            </p>
            <p className="mt-1 text-hb-sm text-hb-text-muted">
              {keyword.trim()
                ? "다른 검색어로 찾아보시거나 검색어를 지워주세요."
                : "궁금한 점이나 매입 문의를 남겨주시면 확인 후 답변드립니다."}
            </p>
            <div className="mt-5 flex justify-center gap-2">
              {keyword.trim() ? (
                <button
                  type="button"
                  onClick={() => {
                    setKeyword("");
                    setCurrentPage(1);
                  }}
                  className="hb-btn-outline h-10 px-5 text-hb-sm [touch-action:manipulation]"
                >
                  검색 초기화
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
              className="w-9 h-9 flex items-center justify-center rounded border border-hb-border bg-white text-hb-text-secondary hover:border-hb-ink hover:text-hb-ink disabled:opacity-30 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink focus-visible:ring-offset-1 [touch-action:manipulation]"
            >
              <Icon d={ICON.left} className="w-4 h-4" />
            </button>
            {buildPageWindow(safePage, totalPages).map((p, i) =>
              p === "…" ? (
                <span key={`e${i}`} className="w-6 text-center text-hb-text-muted">
                  …
                </span>
              ) : (
                <button
                  key={p}
                  type="button"
                  onClick={() => goPage(p)}
                  aria-current={safePage === p ? "page" : undefined}
                  className={`w-9 h-9 rounded text-hb-sm font-semibold tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink focus-visible:ring-offset-1 [touch-action:manipulation] ${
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
              className="w-9 h-9 flex items-center justify-center rounded border border-hb-border bg-white text-hb-text-secondary hover:border-hb-ink hover:text-hb-ink disabled:opacity-30 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink focus-visible:ring-offset-1 [touch-action:manipulation]"
            >
              <Icon d={ICON.right} className="w-4 h-4" />
            </button>
          </nav>
        )}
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

      {/* 문의 작성 모달 */}
      {isWriteOpen && (
        <Modal
          label="문의 작성"
          onClose={() => setIsWriteOpen(false)}
          panelClassName="max-w-2xl"
          closeOnOverlayClick={false}
          closeOnEsc={false}
        >
          <div className="bg-white max-h-[92vh] overflow-y-auto rounded-lg shadow-floating border border-hb-border w-full">
            <div className="flex items-center justify-between px-6 py-4 border-b border-hb-border sticky top-0 bg-white z-10">
              <h2 className="text-hb-lg font-bold text-hb-ink">문의 작성</h2>
              <button
                type="button"
                onClick={() => setIsWriteOpen(false)}
                className="grid h-9 w-9 -mr-1.5 place-items-center rounded text-hb-text-muted hover:bg-hb-canvas hover:text-hb-ink transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation]"
                aria-label="작성 창 닫기"
              >
                <Icon d={ICON.close} className="h-5 w-5" />
              </button>
            </div>
            <div className="p-5 sm:p-6">
              {!isAdmin && writeDefaultType !== "대량·업소용 상담" ? (
                <V2InquirySectionWithWizard
                  defaultType={writeDefaultType}
                  linkedProduct={linkedProduct}
                  variant="embedded"
                  onSuccess={() => {
                    void loadData();
                  }}
                />
              ) : (
                <UnifiedInquiryForm
                  defaultType={writeDefaultType}
                  linkedProduct={linkedProduct}
                  isAdmin={isAdmin}
                  allowNoticeToggle={isAdmin}
                  onSuccess={() => {
                    void loadData();
                  }}
                  onCancel={() => setIsWriteOpen(false)}
                />
              )}
            </div>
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
