"use client";

/**
 * 실시간 판매 제품 갤러리 (지연 로딩 아키텍처):
 * - 상세 모달(`ProductDetailModal`)은 `ProductStructuredDescription` 및 `lib/product-ops.ts` 수정 로직을 지연 로딩합니다.
 * - 관리자 업로드(`GalleryAdminUploadController`)는 `compressAndUploadProductImages` 기반 등록을 지연 로딩합니다.
 * - 삭제·일괄 변경은 `lib/product-ops.ts` (`removeProductImagesFromStorage` 포함) 통합 CRUD를 사용합니다.
 */
import React, {
  Suspense,
  useState,
  useEffect,
  useMemo,
  useCallback,
  useRef,
} from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import dynamic from "next/dynamic";
import toast from "react-hot-toast";
import {
  getOptionalAdminAuthHeaders,
  notifyAdminAuthChanged,
} from "../../lib/admin-auth";
import { useIsAdminSession } from "../../lib/use-admin-session";
import {
  STORE,
  telHref,
  smsHref,
  splitImages,
  isProductPendingReview,
  isProductSold,
  PRODUCT_STATUS,
  normalizeProductStatus,
  normalizeProductCategory,
  hasProductPrice,
  extractModelName,
  trackEvent,
  addRecentViewedProduct,
} from "../../lib/site";
import {
  buildActiveGalleryFilterChips,
  buildGalleryQueryUrl,
  CATEGORIES_WITH_ALL,
  computeCategoryCounts,
  computeSituationPresetCounts,
  computeStatusFacetCounts,
  computeSubTypeFacetCounts,
  computeVoltageFacetCounts,
  filterAndSortGalleryProducts,
  getApplianceSubTypeLabel,
  PAGE_STEP,
  parseGalleryQueryParams,
  PRICE_RANGE_OPTIONS,
  SITUATION_PRESETS,
  SORT_OPTION_LABELS,
  VOLTAGE_FILTER_OPTIONS,
  type ActiveGalleryFilterChipKey,
  type GalleryViewMode,
  type PriceRangeOption,
  type SortOption,
  type StatusFilter,
  type VoltageFilter,
} from "../../lib/gallery-filter";
import {
  Icon,
  ICON,
  Modal,
  SiteHeader,
  SiteFooter,
  MobileCtaBar,
} from "../../lib/ui";
import {
  ProductCard,
  type ProductItem,
} from "../../components/products/product-card";
import { RecentViewedStrip } from "../../components/products/recent-viewed-strip";
import { CategoryNoticeGuideBanner } from "../../components/products/notice-guide-banner";
import { useGalleryInitialProducts } from "../../components/gallery/gallery-initial-data";
import { ApplianceCategoryTiles } from "../../components/gallery/appliance-category-tiles";

const GallerySpecTable = dynamic(
  () =>
    import("../../components/products/gallery-spec-table").then(
      (m) => m.GallerySpecTable
    ),
  { ssr: false }
);

const AdminLoginModal = dynamic(
  () =>
    import("../../components/layout/admin-login-modal").then(
      (m) => m.AdminLoginModal
    ),
  { ssr: false }
);

const ProductDetailModal = dynamic(
  () =>
    import("../../components/gallery/product-detail-modal").then(
      (m) => m.ProductDetailModal
    ),
  { ssr: false }
);

const GalleryAdminUploadController = dynamic(
  () =>
    import("../../components/gallery/gallery-admin-upload-controller").then(
      (m) => m.GalleryAdminUploadController
    ),
  { ssr: false }
);

const GalleryBulkActionBar = dynamic(
  () =>
    import("../../components/gallery/gallery-bulk-action-bar").then(
      (m) => m.GalleryBulkActionBar
    ),
  { ssr: false }
);

/* ════════════════════════════════════════════════════════════
   메인 갤러리 페이지 컴포넌트
   ════════════════════════════════════════════════════════════ */
async function queryGalleryProducts(): Promise<ProductItem[]> {
  const { supabase } = await import("../../lib/supabase");
  const { data, error } = await supabase
    .from("products")
    .select(
      "id, title, category, description, image_url, price, status, condition_grade, views, created_at"
    )
    .neq("category", "배송인증")
    .neq("status", PRODUCT_STATUS.PENDING_REVIEW)
    .order("created_at", { ascending: false })
    .limit(400);
  if (error) throw error;
  return ((data ?? []) as ProductItem[]).filter(
    (p) => !isProductPendingReview(p.status)
  );
}

function GalleryPageContent() {
  const searchParams = useSearchParams();
  const rawQueryKey = searchParams.toString();
  const initialParsed = useMemo(
    () => parseGalleryQueryParams(new URLSearchParams(rawQueryKey)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );
  const initialProducts = useGalleryInitialProducts();
  const [products, setProducts] = useState<ProductItem[]>(
    () => initialProducts ?? []
  );
  const [isLoading, setIsLoading] = useState(() => initialProducts === null);
  const [loadError, setLoadError] = useState(false);
  const isAdmin = useIsAdminSession();

  /* 검색·필터·정렬·페이지네이션 상태 */
  const [activeCategory, setActiveCategory] = useState<string>(
    () => initialParsed.activeCategory ?? "전체"
  );
  const [subTypeFilter, setSubTypeFilter] = useState<string>(
    () => initialParsed.subType ?? "all"
  );
  const [search, setSearch] = useState(() => initialParsed.search ?? "");
  const lastTrackedSearchRef = useRef("");
  const catalogTopRef = useRef<HTMLDivElement | null>(null);

  const commitSearchTracking = useCallback(
    (rawQuery: string, category: string) => {
      const trimmed = rawQuery.trim();
      if (trimmed.length < 2) return;
      const trackKey = `${category}::${trimmed}`;
      if (lastTrackedSearchRef.current === trackKey) return;
      lastTrackedSearchRef.current = trackKey;
      trackEvent("search_products", {
        query_length: trimmed.length,
        category,
      });
    },
    []
  );
  const [sort, setSort] = useState<SortOption>(
    () => initialParsed.sort ?? "latest"
  );
  const [statusFilter, setStatusFilter] = useState<StatusFilter>(
    () => initialParsed.statusFilter ?? "all"
  );
  const [voltageFilter, setVoltageFilter] = useState<VoltageFilter>(
    () => initialParsed.voltageFilter ?? "all"
  );
  const [priceRange, setPriceRange] = useState<PriceRangeOption>(
    () => initialParsed.priceRange ?? "all"
  );
  const [viewMode, setViewMode] = useState<GalleryViewMode>(
    () => initialParsed.viewMode ?? "card"
  );
  const [sortStatusMessage, setSortStatusMessage] = useState("");
  const [prevRawQueryKey, setPrevRawQueryKey] = useState(rawQueryKey);
  if (prevRawQueryKey !== rawQueryKey) {
    setPrevRawQueryKey(rawQueryKey);
    const nextParsed = parseGalleryQueryParams(
      new URLSearchParams(rawQueryKey)
    );
    setActiveCategory(nextParsed.activeCategory ?? "전체");
    setSubTypeFilter(nextParsed.subType ?? "all");
    const nextSearch = nextParsed.search ?? "";
    setSearch((prev) => (prev.trim() === nextSearch.trim() ? prev : nextSearch));
    setSort(nextParsed.sort ?? "latest");
    setStatusFilter(nextParsed.statusFilter ?? "all");
    setVoltageFilter(nextParsed.voltageFilter ?? "all");
    setPriceRange(nextParsed.priceRange ?? "all");
    setViewMode(nextParsed.viewMode ?? "card");
  }
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  const [visibleLimit, setVisibleLimit] = useState(PAGE_STEP);
  const [selectedProduct, setSelectedProduct] = useState<ProductItem | null>(
    null
  );

  /* 일괄 선택 관리 상태 */
  const [isSelectMode, setIsSelectMode] = useState(false);
  const effectiveSelectMode = isAdmin && isSelectMode;
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [isBulkLoading, setIsBulkLoading] = useState(false);

  /* 관리자 로그인 · 신규 상품 등록 모달 */
  const [isAdminAuthModalOpen, setIsAdminAuthModalOpen] = useState(false);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);

  const fetchProducts = useCallback(async (silent = false, showSpinner = false) => {
    if (!silent && showSpinner) {
      setIsLoading(true);
      setLoadError(false);
    }
    try {
      const rows = await queryGalleryProducts();
      setProducts(rows);
      setLoadError(false);
    } catch (err) {
      console.error("제품 목록 조회 실패:", err);
      if (!silent) setLoadError(true);
    } finally {
      if (!silent) setIsLoading(false);
    }
  }, []);

  /* 최초 데이터 조회 */
  useEffect(() => {
    if (initialProducts !== null) return;
    let active = true;
    void (async () => {
      try {
        const rows = await queryGalleryProducts();
        if (active) {
          setProducts(rows);
          setLoadError(false);
        }
      } catch (err) {
        console.error("제품 목록 조회 실패:", err);
        if (active) setLoadError(true);
      } finally {
        if (active) setIsLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [initialProducts]);

  const hasPricedProducts = useMemo(
    () => products.some((p) => hasProductPrice(p.price)),
    [products]
  );
  const effectivePriceRange = hasPricedProducts ? priceRange : "all";
  const effectiveSort: SortOption =
    !hasPricedProducts && (sort === "priceAsc" || sort === "priceDesc")
      ? "latest"
      : sort;

  /* 필터 상태 변경 시 URL 쿼리 파라미터 동기화 (새로고침 시 유지) */
  useEffect(() => {
    const nextUrl = buildGalleryQueryUrl(window.location.href, {
      activeCategory,
      subType: subTypeFilter,
      search,
      sort: effectiveSort,
      statusFilter,
      voltageFilter,
      priceRange,
      viewMode,
      hasPricedProducts,
    });
    if (nextUrl !== `${window.location.pathname}${window.location.search}`) {
      window.history.replaceState(null, "", nextUrl);
    }
  }, [
    activeCategory,
    subTypeFilter,
    search,
    effectiveSort,
    statusFilter,
    voltageFilter,
    priceRange,
    hasPricedProducts,
    viewMode,
  ]);

  /* 카테고리별 개수 및 교차 패싯 개수 계산 */
  const categoryCounts = useMemo(
    () => computeCategoryCounts(products),
    [products]
  );

  const subTypeCounts = useMemo(
    () =>
      computeSubTypeFacetCounts(products, {
        activeCategory,
        statusFilter,
        voltageFilter,
        effectivePriceRange,
        search,
      }),
    [
      products,
      activeCategory,
      statusFilter,
      voltageFilter,
      effectivePriceRange,
      search,
    ]
  );

  const statusCounts = useMemo(
    () =>
      computeStatusFacetCounts(products, {
        activeCategory,
        subType: subTypeFilter,
        voltageFilter,
        effectivePriceRange,
        search,
      }),
    [
      products,
      activeCategory,
      subTypeFilter,
      voltageFilter,
      effectivePriceRange,
      search,
    ]
  );

  const voltageCounts = useMemo(
    () =>
      computeVoltageFacetCounts(products, {
        activeCategory,
        subType: subTypeFilter,
        statusFilter,
        effectivePriceRange,
        search,
      }),
    [
      products,
      activeCategory,
      subTypeFilter,
      statusFilter,
      effectivePriceRange,
      search,
    ]
  );

  const presetCounts = useMemo(
    () => computeSituationPresetCounts(products),
    [products]
  );

  const sellingCount = useMemo(
    () => products.filter((p) => !isProductSold(p.status)).length,
    [products]
  );

  /* 필터링 및 정렬된 상품 목록 (제품명 + 모델명 통합 검색) */
  const filteredProducts = useMemo(
    () =>
      filterAndSortGalleryProducts(products, {
        activeCategory,
        subType: subTypeFilter,
        statusFilter,
        voltageFilter,
        effectivePriceRange,
        search,
        sort: effectiveSort,
      }),
    [
      products,
      activeCategory,
      subTypeFilter,
      statusFilter,
      voltageFilter,
      effectivePriceRange,
      search,
      effectiveSort,
    ]
  );

  const displayedProducts = useMemo(
    () => filteredProducts.slice(0, visibleLimit),
    [filteredProducts, visibleLimit]
  );

  const activeFilterCount =
    (subTypeFilter !== "all" ? 1 : 0) +
    (statusFilter !== "all" ? 1 : 0) +
    (voltageFilter !== "all" ? 1 : 0) +
    (hasPricedProducts && priceRange !== "all" ? 1 : 0) +
    (effectiveSort !== "latest" ? 1 : 0);

  const activeFilterChips = useMemo(
    () =>
      buildActiveGalleryFilterChips({
        activeCategory,
        subType: subTypeFilter,
        search,
        statusFilter,
        voltageFilter,
        priceRange,
        hasPricedProducts,
      }),
    [
      activeCategory,
      subTypeFilter,
      search,
      statusFilter,
      voltageFilter,
      priceRange,
      hasPricedProducts,
    ]
  );

  const scrollCatalogToTop = useCallback(() => {
    if (typeof window === "undefined") return;
    const anchor = catalogTopRef.current;
    if (!anchor) return;
    const rect = anchor.getBoundingClientRect();
    if (rect.top < 88) {
      const reducedMotion = window.matchMedia?.(
        "(prefers-reduced-motion: reduce)"
      )?.matches;
      const top = Math.max(0, window.scrollY + rect.top - 96);
      window.scrollTo({
        top,
        behavior: reducedMotion ? "auto" : "smooth",
      });
    }
  }, []);

  const announceGalleryUpdate = (override: {
    activeCategory?: string;
    subType?: string;
    statusFilter?: StatusFilter;
    voltageFilter?: VoltageFilter;
    effectivePriceRange?: PriceRangeOption;
    search?: string;
    sort?: SortOption;
    prefix?: string;
    scrollToTop?: boolean;
  }) => {
    const nextSort = override.sort ?? effectiveSort;
    const count = filterAndSortGalleryProducts(products, {
      activeCategory: override.activeCategory ?? activeCategory,
      subType: override.subType ?? subTypeFilter,
      statusFilter: override.statusFilter ?? statusFilter,
      voltageFilter: override.voltageFilter ?? voltageFilter,
      effectivePriceRange: override.effectivePriceRange ?? effectivePriceRange,
      search: override.search ?? search,
      sort: nextSort,
    }).length;
    const prefix = override.prefix ?? `정렬 기준: ${SORT_OPTION_LABELS[nextSort]}`;
    setSortStatusMessage(`${prefix}, ${count}건 표시됨`);
    if (override.scrollToTop !== false) {
      scrollCatalogToTop();
    }
  };

  const handleSelectCategory = (cat: string) => {
    setActiveCategory(cat);
    setSubTypeFilter("all");
    setVisibleLimit(PAGE_STEP);
    announceGalleryUpdate({
      activeCategory: cat,
      subType: "all",
      prefix: `카테고리: ${cat}`,
      scrollToTop: false,
    });
  };

  const handleSelectSubType = (nextSubType: string) => {
    setSubTypeFilter(nextSubType);
    setVisibleLimit(PAGE_STEP);
    const label = getApplianceSubTypeLabel(activeCategory, nextSubType) ?? "전체";
    announceGalleryUpdate({
      subType: nextSubType,
      prefix: `${activeCategory} · ${label}`,
      scrollToTop: false,
    });
  };

  const removeActiveFilterChip = (key: ActiveGalleryFilterChipKey) => {
    setVisibleLimit(PAGE_STEP);
    if (key === "category") {
      setActiveCategory("전체");
      setSubTypeFilter("all");
      announceGalleryUpdate({
        activeCategory: "전체",
        subType: "all",
        prefix: "카테고리 필터 해제",
        scrollToTop: false,
      });
    } else if (key === "subType") {
      setSubTypeFilter("all");
      announceGalleryUpdate({
        subType: "all",
        prefix: "세부 유형 필터 해제",
        scrollToTop: false,
      });
    } else if (key === "search") {
      setSearch("");
      announceGalleryUpdate({
        search: "",
        prefix: "검색어 필터 해제",
        scrollToTop: false,
      });
    } else if (key === "status") {
      setStatusFilter("all");
      announceGalleryUpdate({
        statusFilter: "all",
        prefix: "판매 상태 필터 해제",
        scrollToTop: false,
      });
    } else if (key === "voltage") {
      setVoltageFilter("all");
      announceGalleryUpdate({
        voltageFilter: "all",
        prefix: "전원 규격 필터 해제",
        scrollToTop: false,
      });
    } else if (key === "price") {
      setPriceRange("all");
      announceGalleryUpdate({
        effectivePriceRange: "all",
        prefix: "가격대 필터 해제",
        scrollToTop: false,
      });
    }
  };

  const resetFilters = () => {
    setActiveCategory("전체");
    setSubTypeFilter("all");
    setSearch("");
    setStatusFilter("all");
    setVoltageFilter("all");
    setPriceRange("all");
    setSort("latest");
    setVisibleLimit(PAGE_STEP);
    announceGalleryUpdate({
      activeCategory: "전체",
      subType: "all",
      statusFilter: "all",
      voltageFilter: "all",
      effectivePriceRange: "all",
      search: "",
      sort: "latest",
      prefix: "필터 및 정렬 초기화",
    });
  };

  /* 카드 클릭 시 상세 모달 오픈 및 조회수 증가 (DB 실패 시 정확히 롤백) */
  const handleProductClick = async (product: ProductItem) => {
    if (isSelectMode) {
      toggleSelectProduct(product.id);
      return;
    }

    setSelectedProduct(product);
    const prodImages = splitImages(product.image_url);
    addRecentViewedProduct({
      id: product.id,
      title: product.title,
      category: product.category || "기타",
      price: product.price ?? null,
      status: product.status,
      conditionGrade: product.condition_grade ?? null,
      modelName: extractModelName(product.description, product.title) ?? null,
      imageUrl: prodImages[0] || null,
    });
    trackEvent("view_item", {
      category: normalizeProductCategory(product.category),
      status: normalizeProductStatus(product.status),
    });

    // 관리자 로그인 상태에서는 본인 검수/수정 클릭이므로 조회수를 올리지 않음
    if (isAdmin) return;

    const prevViews = product.views || 0;
    try {
      const viewedStr = sessionStorage.getItem("viewed_products") || "[]";
      const viewedList = JSON.parse(viewedStr) as string[];
      if (viewedList.includes(product.id)) return;

      const newViews = prevViews + 1;
      setProducts((prev) =>
        prev.map((p) => (p.id === product.id ? { ...p, views: newViews } : p))
      );
      setSelectedProduct((prev) =>
        prev && prev.id === product.id ? { ...prev, views: newViews } : prev
      );

      const authHeaders = await getOptionalAdminAuthHeaders();
      const res = await fetch(`/api/products/${product.id}/view`, {
        headers: authHeaders,
        method: "POST",
      });
      if (!res.ok) {
        setProducts((prev) =>
          prev.map((p) =>
            p.id === product.id ? { ...p, views: prevViews } : p
          )
        );
        setSelectedProduct((prev) =>
          prev && prev.id === product.id ? { ...prev, views: prevViews } : prev
        );
        return;
      }

      const data = (await res.json().catch(() => null)) as {
        views?: number;
      } | null;
      const confirmedViews =
        data && typeof data.views === "number" ? data.views : newViews;

      setProducts((prev) =>
        prev.map((p) =>
          p.id === product.id ? { ...p, views: confirmedViews } : p
        )
      );
      setSelectedProduct((prev) =>
        prev && prev.id === product.id
          ? { ...prev, views: confirmedViews }
          : prev
      );

      const nextStr = sessionStorage.getItem("viewed_products") || "[]";
      const nextList = JSON.parse(nextStr) as string[];
      if (!nextList.includes(product.id)) {
        nextList.push(product.id);
        sessionStorage.setItem("viewed_products", JSON.stringify(nextList));
      }
    } catch {
      setProducts((prev) =>
        prev.map((p) => (p.id === product.id ? { ...p, views: prevViews } : p))
      );
    }
  };


  const handleProductUpdated = (updated: ProductItem) => {
    setProducts((prev) =>
      prev.map((p) => (p.id === updated.id ? updated : p))
    );
    setSelectedProduct(updated);
  };

  /* ───── 일괄 선택 및 상태 변경/삭제 (DB 성공 후에만 반영) ───── */
  const toggleSelectProduct = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === filteredProducts.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredProducts.map((p) => p.id)));
    }
  };

  const handleBulkStatusChange = async (
    targetStatus: "판매중" | "예약중" | "판매완료"
  ) => {
    if (selectedIds.size === 0) return;
    const ids = Array.from(selectedIds);
    setIsBulkLoading(true);
    const toastId = toast.loading(
      `${ids.length}개 상품 상태를 '${targetStatus}'(으)로 변경 중...`
    );

    try {
      const { bulkUpdateProductStatus } = await import("../../lib/product-ops");
      const { status, updatedCount } = await bulkUpdateProductStatus(
        ids,
        targetStatus
      );

      setProducts((prev) =>
        prev.map((p) => (selectedIds.has(p.id) ? { ...p, status } : p))
      );
      toast.success(
        `${updatedCount}개 상품이 '${status}' 처리되었습니다.`,
        { id: toastId }
      );
      setSelectedIds(new Set());
    } catch (err: unknown) {
      toast.error(
        "상태 변경 실패: " +
          (err instanceof Error ? err.message : "알 수 없는 오류"),
        { id: toastId }
      );
    } finally {
      setIsBulkLoading(false);
    }
  };

  const handleBulkDelete = async () => {
    if (selectedIds.size === 0) return;
    const ids = Array.from(selectedIds);
    if (
      !confirm(
        `선택한 ${ids.length}개의 상품을 영구 삭제하시겠습니까? (복구할 수 없습니다)`
      )
    )
      return;

    setIsBulkLoading(true);
    const toastId = toast.loading(`${ids.length}개 상품 삭제 중...`);

    try {
      const { bulkDeleteProductRecords } = await import(
        "../../lib/product-ops"
      );
      const targetProducts = products.filter((p) => selectedIds.has(p.id));
      await bulkDeleteProductRecords(targetProducts);

      setProducts((prev) => prev.filter((p) => !selectedIds.has(p.id)));
      toast.success(`${ids.length}개 상품이 삭제되었습니다.`, { id: toastId });
      setSelectedIds(new Set());
    } catch (err: unknown) {
      toast.error(
        "삭제 실패: " +
          (err instanceof Error ? err.message : "알 수 없는 오류"),
        { id: toastId }
      );
    } finally {
      setIsBulkLoading(false);
    }
  };

  const handleDeleteProduct = async (id: string) => {
    const target = products.find((p) => p.id === id);
    if (
      !confirm(
        `'${target?.title || "이 상품"}'을(를) 영구 삭제하시겠습니까?`
      )
    )
      return;

    try {
      const { deleteProductRecord } = await import("../../lib/product-ops");
      await deleteProductRecord(id, target?.image_url);

      setProducts((prev) => prev.filter((p) => p.id !== id));
      if (selectedProduct?.id === id) {
        setSelectedProduct(null);
      }
      toast.success("상품이 삭제되었습니다.");
    } catch (error: unknown) {
      toast.error(
        "삭제 실패: " +
          (error instanceof Error ? error.message : "알 수 없는 오류")
      );
    }
  };

  const handleAdminLogout = async () => {
    if (confirm("관리자 모드를 종료하시겠습니까?")) {
      const { supabase } = await import("../../lib/supabase");
      await supabase.auth.signOut();
      notifyAdminAuthChanged();
      setIsSelectMode(false);
      setSelectedIds(new Set());
      toast.success("관리자 모드가 종료되었습니다.");
    }
  };


  return (
    <div className="min-h-screen bg-white text-hb-ink font-sans flex flex-col">
      <SiteHeader>
        {isAdmin && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsUploadModalOpen(true)}
              className="hb-btn-primary h-10 sm:h-11 px-3.5 sm:px-4 text-hb-sm whitespace-nowrap"
            >
              <Icon d={ICON.plus} className="w-3.5 h-3.5" /> 상품 등록
            </button>
            <button
              type="button"
              onClick={handleAdminLogout}
              className="hidden sm:inline-flex items-center rounded-lg border border-hb-border bg-hb-canvas px-3 h-10 sm:h-11 text-hb-xs font-semibold text-hb-text-secondary hover:text-hb-ink transition-colors cursor-pointer [touch-action:manipulation] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink"
            >
              관리자 OFF
            </button>
          </div>
        )}
      </SiteHeader>

      {/* 상단 에디토리얼 갤러리 헤더 (와이드 1440px, 단일 깔끔한 헤더 라인) */}
      <section className="bg-white">
        <div className="mx-auto w-full max-w-[1440px] px-5 sm:px-8 lg:px-12 pt-5 pb-4 sm:pt-8 sm:pb-6 lg:pt-11 lg:pb-7 border-b-2 border-hb-ink">
          <nav
            aria-label="페이지 경로"
            className="flex items-center gap-1.5 text-hb-xs font-medium text-hb-text-muted mb-2.5 sm:mb-4"
          >
            <Link
              href="/"
              className="hover:text-hb-ink transition-colors rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink"
            >
              홈
            </Link>
            <Icon d={ICON.right} className="w-3.5 h-3.5 text-hb-border-strong" />
            <span className="font-semibold text-hb-ink" aria-current="page">
              판매 제품
            </span>
            {activeCategory !== "전체" && (
              <>
                <Icon d={ICON.right} className="w-3.5 h-3.5 text-hb-border-strong" />
                <span className="font-bold text-hb-ink">
                  {activeCategory}
                </span>
              </>
            )}
          </nav>

          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3.5 sm:gap-5">
            <div className="min-w-0">
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <h1 className="text-hb-2xl sm:text-hb-3xl font-extrabold text-hb-ink tracking-[-0.03em] leading-[1.18]">
                  {activeCategory === "전체" ? "판매 제품" : activeCategory}
                </h1>
                {!isLoading && (
                  <span className="font-mono text-hb-sm sm:text-hb-base font-semibold text-hb-text-muted tabular-nums">
                    전시중 {activeCategory === "전체" ? sellingCount : statusCounts.selling}건
                  </span>
                )}
              </div>
              <p className="hidden sm:block mt-2 text-hb-sm text-hb-text-muted break-keep">
                {STORE.name} 중촌동 직영 전시장 실매물 · 고압세척 및 배송 전 작동 점검 완료
              </p>
            </div>

            {/* 미니멀 통합 검색바 + 모바일 상세필터 트리거 */}
            <div className="flex items-center gap-2.5 w-full lg:w-auto shrink-0">
              <div className="relative flex-1 lg:w-[340px]">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-hb-text-muted pointer-events-none">
                  <Icon d={ICON.search} className="w-4 h-4" />
                </span>
                <input
                  id="gallery-search"
                  name="gallery-search"
                  type="search"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setVisibleLimit(PAGE_STEP);
                  }}
                  onBlur={() => commitSearchTracking(search, activeCategory)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      commitSearchTracking(search, activeCategory);
                    } else if (e.key === "Escape" && search.trim() !== "") {
                      e.preventDefault();
                      setSearch("");
                      setVisibleLimit(PAGE_STEP);
                    }
                  }}
                  placeholder="브랜드, 제품명, 모델명 검색"
                  aria-label="브랜드, 제품명 또는 모델명 검색"
                  className="w-full h-11 pl-10 pr-9 rounded-xl border border-hb-border-strong bg-hb-canvas text-hb-base sm:text-hb-sm font-medium text-hb-ink placeholder:text-hb-text-muted focus:border-hb-ink focus:bg-white focus:outline-none focus:ring-2 focus:ring-hb-ink/10 transition-[border-color,background-color,box-shadow] duration-150"
                />
                {search.trim() !== "" && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearch("");
                      setVisibleLimit(PAGE_STEP);
                    }}
                    aria-label="검색어 지우기"
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-hb-text-muted hover:text-hb-ink p-0.5 rounded-sm cursor-pointer [touch-action:manipulation] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink"
                  >
                    <Icon d={ICON.close} className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => setMobileFilterOpen(true)}
                aria-expanded={mobileFilterOpen}
                aria-haspopup="dialog"
                className={`lg:hidden h-11 px-4 inline-flex items-center gap-1.5 rounded-xl border text-hb-xs font-bold shrink-0 transition-colors cursor-pointer [touch-action:manipulation] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink ${
                  activeFilterCount > 0
                    ? "border-hb-ink bg-hb-ink text-white"
                    : "border-hb-border-strong bg-white text-hb-ink hover:border-hb-ink"
                }`}
              >
                <span>{activeFilterCount > 0 ? `필터 (${activeFilterCount})` : "필터"}</span>
                <Icon d={ICON.down} className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 모바일·태블릿 전용 스티키 카테고리 바 (데스크톱은 좌측 고정 사이드바로 통합) */}
      <div className="lg:hidden sticky top-[64px] sm:top-[68px] z-30 border-b border-hb-border-warm bg-white/95 backdrop-blur-md">
        <div className="mx-auto w-full max-w-[1440px] px-5 sm:px-8 pt-1">
          <div className="relative">
            <div
              className="flex items-center gap-6 overflow-x-auto scrollbar-none pr-8"
              role="tablist"
              aria-label="모바일 상품 카테고리 필터"
            >
              {CATEGORIES_WITH_ALL.map((cat) => {
                const active = activeCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      setActiveCategory(cat);
                      setSubTypeFilter("all");
                      setVisibleLimit(PAGE_STEP);
                      announceGalleryUpdate({
                        activeCategory: cat,
                        subType: "all",
                        prefix: `카테고리: ${cat}`,
                      });
                    }}
                    className={`relative pb-3 pt-2 inline-flex items-center text-hb-sm font-bold whitespace-nowrap transition-colors duration-150 shrink-0 cursor-pointer [touch-action:manipulation] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink rounded-sm ${
                      active
                        ? "text-hb-ink"
                        : "text-hb-text-muted hover:text-hb-ink"
                    }`}
                  >
                    <span>{cat}</span>
                    <span className="ml-1.5 font-mono text-hb-xs font-medium text-hb-text-muted tabular-nums">
                      {categoryCounts[cat] || 0}
                    </span>
                    <span
                      className={`absolute inset-x-0 bottom-0 h-[2px] bg-hb-ink transition-opacity duration-150 ${
                        active ? "opacity-100" : "opacity-0"
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                );
              })}
            </div>
            <div
              className="pointer-events-none absolute right-0 top-0 bottom-0 w-8 bg-gradient-to-l from-white/95 to-transparent"
              aria-hidden="true"
            />
          </div>
        </div>
      </div>

      {/* 메인 2컬럼 에디토리얼 카탈로그 (상단 가전 이미지 타일 + 좌측 고정 필터 레일 + 우측 와이드 상품 그리드) */}
      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto w-full max-w-[1440px] px-5 sm:px-8 lg:px-12 py-4 sm:py-8 lg:py-9 flex-1 focus:outline-none"
      >
        <ApplianceCategoryTiles
          activeCategory={activeCategory}
          activeSubType={subTypeFilter}
          categoryCounts={categoryCounts}
          subTypeCounts={subTypeCounts}
          onSelectCategory={handleSelectCategory}
          onSelectSubType={handleSelectSubType}
        />

        {/* 모바일 전용 상황별 맞춤 큐레이션 가로 칩 */}
        <div className="lg:hidden mb-3.5 flex items-center gap-2 overflow-x-auto scrollbar-none pb-0.5">
          {SITUATION_PRESETS.map((preset) => {
            const active =
              activeCategory === preset.category &&
              (!preset.keyword || search === preset.keyword);
            const count = presetCounts[preset.label] ?? 0;
            return (
              <button
                key={preset.label}
                type="button"
                onClick={() => {
                  setActiveCategory(preset.category);
                  setSubTypeFilter("all");
                  setSearch(preset.keyword);
                  setVisibleLimit(PAGE_STEP);
                  announceGalleryUpdate({
                    activeCategory: preset.category,
                    subType: "all",
                    search: preset.keyword,
                    prefix: `맞춤 탐색: ${preset.label}`,
                  });
                  trackEvent("click_situation_preset", {
                    preset: preset.label,
                    category: preset.category,
                    keyword: preset.keyword,
                  });
                }}
                className={`min-h-[32px] inline-flex items-center gap-1.5 rounded-lg px-2.5 text-hb-xs font-semibold transition-colors shrink-0 cursor-pointer [touch-action:manipulation] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink ${
                  active
                    ? "bg-hb-ink text-white"
                    : "bg-hb-warm text-hb-text-secondary hover:bg-hb-border-warm"
                }`}
                title={preset.desc}
              >
                <span>{preset.label}</span>
                <span
                  className={`font-mono text-hb-xs tabular-nums ${
                    active ? "text-white/75" : "text-hb-text-muted"
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="lg:grid lg:grid-cols-[224px_minmax(0,1fr)] xl:grid-cols-[248px_minmax(0,1fr)] lg:gap-10 xl:gap-14 items-start">
          {/* 데스크톱 좌측 에디토리얼 필터 사이드바 */}
          <aside
            aria-label="상품 필터 사이드바"
            className="hidden lg:block sticky top-[92px] self-start space-y-5 pr-2"
          >
            {/* 1. 품목 카테고리 */}
            <div>
              <h2 className="text-hb-xs font-extrabold tracking-[0.04em] text-hb-text-muted pb-2.5 border-b border-hb-border-warm">
                카테고리
              </h2>
              <ul
                role="tablist"
                aria-label="상품 카테고리 필터"
                className="mt-2 space-y-0.5"
              >
                {CATEGORIES_WITH_ALL.map((cat) => {
                  const active = activeCategory === cat;
                  return (
                    <li key={cat}>
                      <button
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => {
                          setActiveCategory(cat);
                          setSubTypeFilter("all");
                          setVisibleLimit(PAGE_STEP);
                          announceGalleryUpdate({
                            activeCategory: cat,
                            subType: "all",
                            prefix: `카테고리: ${cat}`,
                          });
                        }}
                        className={`group flex w-full items-center justify-between py-1.5 text-left text-hb-sm transition-colors cursor-pointer [touch-action:manipulation] rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink ${
                          active
                            ? "font-extrabold text-hb-ink"
                            : "font-medium text-hb-text-secondary hover:text-hb-ink"
                        }`}
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          <span
                            className={`h-3.5 w-[2.5px] rounded-full transition-colors ${
                              active
                                ? "bg-hb-ink"
                                : "bg-transparent group-hover:bg-hb-border-strong"
                            }`}
                            aria-hidden="true"
                          />
                          <span className="truncate">{cat}</span>
                        </span>
                        <span
                          className={`font-mono text-hb-xs tabular-nums ${
                            active
                              ? "font-bold text-hb-ink"
                              : "text-hb-text-muted"
                          }`}
                        >
                          {categoryCounts[cat] || 0}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>

            {/* 2. 상황별 맞춤 탐색 */}
            <div>
              <h2 className="text-hb-xs font-extrabold tracking-[0.04em] text-hb-text-muted pb-3 border-b border-hb-border-warm">
                맞춤 탐색
              </h2>
              <ul className="mt-2.5 space-y-1">
                {SITUATION_PRESETS.map((preset) => {
                  const active =
                    activeCategory === preset.category &&
                    (!preset.keyword || search === preset.keyword);
                  const count = presetCounts[preset.label] ?? 0;
                  return (
                    <li key={preset.label}>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveCategory(preset.category);
                          setSubTypeFilter("all");
                          setSearch(preset.keyword);
                          setVisibleLimit(PAGE_STEP);
                          announceGalleryUpdate({
                            activeCategory: preset.category,
                            subType: "all",
                            search: preset.keyword,
                            prefix: `맞춤 탐색: ${preset.label}`,
                          });
                          trackEvent("click_situation_preset", {
                            preset: preset.label,
                            category: preset.category,
                            keyword: preset.keyword,
                          });
                        }}
                        title={preset.desc}
                        className={`flex w-full items-center justify-between py-1.5 px-2.5 rounded-lg text-hb-sm transition-colors cursor-pointer [touch-action:manipulation] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink ${
                          active
                            ? "bg-hb-ink text-white font-bold"
                            : "text-hb-text-secondary hover:bg-hb-warm hover:text-hb-ink font-medium"
                        }`}
                      >
                        <span className="truncate">{preset.label}</span>
                        <span
                          className={`font-mono text-hb-xs tabular-nums ${
                            active ? "text-white/80" : "text-hb-text-muted"
                          }`}
                        >
                          {count}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>

            {/* 3. 판매 상태 */}
            <div>
              <h2 className="text-hb-xs font-extrabold tracking-[0.04em] text-hb-text-muted pb-3 border-b border-hb-border-warm">
                판매 상태
              </h2>
              <div className="mt-2.5 space-y-1" role="radiogroup" aria-label="판매 상태 필터">
                {(
                  [
                    { value: "all", label: "전체 상태", count: statusCounts.all },
                    { value: "selling", label: "판매중만", count: statusCounts.selling },
                    { value: "reserved", label: "예약중", count: statusCounts.reserved },
                    { value: "sold", label: "판매완료", count: statusCounts.sold },
                  ] as const
                ).map((opt) => {
                  const active = statusFilter === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => {
                        setStatusFilter(opt.value);
                        setVisibleLimit(PAGE_STEP);
                        announceGalleryUpdate({
                          statusFilter: opt.value,
                          prefix: "판매 상태 필터 적용",
                        });
                      }}
                      className={`flex w-full items-center justify-between py-1.5 rounded-md text-hb-sm transition-colors cursor-pointer [touch-action:manipulation] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink ${
                        active
                          ? "font-bold text-hb-ink"
                          : "font-medium text-hb-text-secondary hover:text-hb-ink"
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <span
                          className={`grid h-4 w-4 place-items-center rounded-full border transition-colors ${
                            active
                              ? "border-hb-ink bg-hb-ink"
                              : "border-hb-border-strong bg-white"
                          }`}
                          aria-hidden="true"
                        >
                          {active && (
                            <span className="h-1.5 w-1.5 rounded-full bg-white" />
                          )}
                        </span>
                        <span>{opt.label}</span>
                      </span>
                      <span className="font-mono text-hb-xs text-hb-text-muted tabular-nums">
                        {opt.count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 4. 전원 규격 */}
            <div>
              <h2 className="text-hb-xs font-extrabold tracking-[0.04em] text-hb-text-muted pb-3 border-b border-hb-border-warm">
                전원 규격
              </h2>
              <div className="mt-2.5 space-y-1" role="radiogroup" aria-label="전원 규격 필터">
                {VOLTAGE_FILTER_OPTIONS.map((opt) => {
                  const active = voltageFilter === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => {
                        setVoltageFilter(opt.value);
                        setVisibleLimit(PAGE_STEP);
                        announceGalleryUpdate({
                          voltageFilter: opt.value,
                          prefix: `전원 규격: ${opt.label}`,
                        });
                      }}
                      className={`flex w-full items-center justify-between py-1.5 rounded-md text-hb-sm transition-colors cursor-pointer [touch-action:manipulation] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink ${
                        active
                          ? "font-bold text-hb-ink"
                          : "font-medium text-hb-text-secondary hover:text-hb-ink"
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <span
                          className={`grid h-4 w-4 place-items-center rounded-full border transition-colors ${
                            active
                              ? "border-hb-ink bg-hb-ink"
                              : "border-hb-border-strong bg-white"
                          }`}
                          aria-hidden="true"
                        >
                          {active && (
                            <span className="h-1.5 w-1.5 rounded-full bg-white" />
                          )}
                        </span>
                        <span>{opt.label}</span>
                      </span>
                      <span className="font-mono text-hb-xs text-hb-text-muted tabular-nums">
                        {voltageCounts[opt.value]}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 5. 가격대 (가격 표기 상품 존재 시 노출) */}
            {hasPricedProducts && (
              <div>
                <h2 className="text-hb-xs font-extrabold tracking-[0.04em] text-hb-text-muted pb-3 border-b border-hb-border-warm">
                  가격대
                </h2>
                <div className="mt-2.5 space-y-1">
                  {PRICE_RANGE_OPTIONS.map((opt) => {
                    const active = priceRange === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => {
                          setPriceRange(opt.value);
                          setVisibleLimit(PAGE_STEP);
                          trackEvent("filter_gallery", {
                            category: activeCategory,
                            price_range: opt.value,
                          });
                        }}
                        className={`flex w-full items-center justify-between py-1.5 rounded-md text-hb-sm transition-colors cursor-pointer [touch-action:manipulation] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink ${
                          active
                            ? "font-bold text-hb-ink"
                            : "font-medium text-hb-text-secondary hover:text-hb-ink"
                        }`}
                      >
                        <span>{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 필터 초기화 */}
            {(activeCategory !== "전체" ||
              search.trim() !== "" ||
              statusFilter !== "all" ||
              voltageFilter !== "all" ||
              (hasPricedProducts && priceRange !== "all") ||
              sort !== "latest") && (
              <div className="pt-2 border-t border-hb-border-warm">
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex items-center gap-1.5 text-hb-xs font-bold text-hb-text-muted hover:text-hb-ink underline underline-offset-4 rounded-sm cursor-pointer [touch-action:manipulation] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink"
                >
                  <span>전체 필터 초기화</span>
                </button>
              </div>
            )}
          </aside>

          {/* 우측 메인 카탈로그 영역 */}
          <div ref={catalogTopRef} className="min-w-0">
            {/* 단일 미니멀 툴바 (총 수량 + 통합 활성 필터 칩 + 정렬 + 카드/스펙표 전환) */}
            <div className="flex items-center justify-between gap-2 sm:gap-3 pb-3 sm:pb-4 mb-4 sm:mb-7 border-b border-hb-border-warm">
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 min-w-0">
                <p className="text-hb-xs sm:text-hb-sm text-hb-text-secondary whitespace-nowrap mr-0.5">
                  {isLoading ? (
                    "상품 목록을 불러오는 중..."
                  ) : (
                    <>
                      총{" "}
                      <strong className="font-mono text-hb-ink font-extrabold tabular-nums">
                        {filteredProducts.length}
                      </strong>
                      <span className="hidden sm:inline">개 상품</span>
                      <span className="sm:hidden">개</span>
                    </>
                  )}
                </p>

                {activeFilterChips.map((chip) => (
                  <button
                    key={chip.key}
                    type="button"
                    onClick={() => removeActiveFilterChip(chip.key)}
                    aria-label={chip.ariaLabel}
                    className="inline-flex items-center gap-1 rounded-lg border border-hb-border bg-hb-warm px-2.5 py-0.5 sm:py-1 text-hb-xs font-semibold text-hb-ink hover:border-hb-ink hover:bg-hb-border-warm transition-colors cursor-pointer [touch-action:manipulation] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink"
                  >
                    <span className="max-w-[110px] truncate">{chip.label}</span>
                    <Icon d={ICON.close} className="w-3 h-3 text-hb-text-muted shrink-0" />
                  </button>
                ))}

                {(activeFilterChips.length > 0 || sort !== "latest") && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="text-hb-xs font-semibold text-hb-text-muted hover:text-hb-ink underline underline-offset-4 cursor-pointer [touch-action:manipulation] whitespace-nowrap px-1 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink"
                  >
                    초기화
                  </button>
                )}
              </div>

              <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
                {/* 미니멀 정렬 셀렉트 */}
                <select
                  id="gallery-sort-desktop"
                  name="gallery-sort-desktop"
                  value={effectiveSort}
                  onChange={(e) => {
                    const nextSort = e.target.value as SortOption;
                    setSort(nextSort);
                    announceGalleryUpdate({ sort: nextSort });
                  }}
                  aria-label="정렬 기준"
                  className="h-8 sm:h-9 pl-2 pr-6 sm:pl-2.5 sm:pr-7 rounded-lg border border-transparent hover:border-hb-border bg-transparent text-hb-xs sm:text-hb-sm font-semibold text-hb-ink focus:border-hb-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink cursor-pointer"
                >
                  <option value="latest">{SORT_OPTION_LABELS.latest}</option>
                  <option value="yearDesc">{SORT_OPTION_LABELS.yearDesc}</option>
                  <option value="capacityDesc">{SORT_OPTION_LABELS.capacityDesc}</option>
                  <option value="capacityAsc">{SORT_OPTION_LABELS.capacityAsc}</option>
                  <option value="views">{SORT_OPTION_LABELS.views}</option>
                  {hasPricedProducts && (
                    <>
                      <option value="priceAsc">{SORT_OPTION_LABELS.priceAsc}</option>
                      <option value="priceDesc">{SORT_OPTION_LABELS.priceDesc}</option>
                    </>
                  )}
                </select>

                <span className="h-3.5 w-px bg-hb-border" aria-hidden="true" />

                {/* 미니멀 카드 / 스펙 표 전환 버튼 */}
                <div
                  role="group"
                  aria-label="매물 표시 방식"
                  className="inline-flex items-center gap-1"
                >
                  <button
                    type="button"
                    aria-pressed={viewMode === "card"}
                    onClick={() => {
                      setViewMode("card");
                      trackEvent("gallery_view_mode", { mode: "card" });
                    }}
                    className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-hb-xs font-bold transition-colors cursor-pointer [touch-action:manipulation] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink ${
                      viewMode === "card"
                        ? "bg-hb-ink text-white"
                        : "text-hb-text-muted hover:text-hb-ink hover:bg-hb-warm"
                    }`}
                  >
                    <Icon d={ICON.grid} className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">갤러리</span>
                  </button>
                  <button
                    type="button"
                    aria-pressed={viewMode === "table"}
                    onClick={() => {
                      setViewMode("table");
                      trackEvent("gallery_view_mode", { mode: "table" });
                    }}
                    className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-hb-xs font-bold transition-colors cursor-pointer [touch-action:manipulation] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink ${
                      viewMode === "table"
                        ? "bg-hb-ink text-white"
                        : "text-hb-text-muted hover:text-hb-ink hover:bg-hb-warm"
                    }`}
                  >
                    <Icon d={ICON.list} className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">스펙 표</span>
                  </button>
                </div>

                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsSelectMode(!isSelectMode);
                      setSelectedIds(new Set());
                    }}
                    className={`px-3 h-9 rounded-lg text-hb-xs font-bold border transition-colors flex items-center gap-1.5 cursor-pointer [touch-action:manipulation] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink ${
                      effectiveSelectMode
                        ? "bg-hb-orange text-white border-hb-orange"
                        : "bg-white text-hb-ink border-hb-border-strong hover:border-hb-ink"
                    }`}
                  >
                    <Icon d={ICON.check} className="w-3.5 h-3.5" />
                    {effectiveSelectMode ? "선택 종료" : "일괄 관리"}
                  </button>
                )}
              </div>
            </div>

            <CategoryNoticeGuideBanner
              category={activeCategory}
              variant="banner"
              className="mb-4 sm:mb-7"
            />

            {/* 비로그인 최근 본 매물 슬림 스트립 */}
            <RecentViewedStrip compact className="mb-5 sm:mb-7" />

            <p role="status" className="sr-only">
              {sortStatusMessage}
            </p>

            {isLoading ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-x-4 gap-y-8 sm:gap-x-5 sm:gap-y-10">
                {Array.from({ length: 8 }).map((_, idx) => (
                  <div
                    key={`sk-${idx}`}
                    className="animate-pulse flex flex-col min-w-0"
                  >
                    <div className="aspect-[4/5] w-full rounded-sm bg-hb-warm" />
                    <div className="pt-2.5 space-y-2">
                      <div className="h-4 bg-hb-warm rounded w-11/12" />
                      <div className="h-3 bg-hb-warm rounded w-2/3" />
                      <div className="pt-1 flex items-center justify-between gap-2">
                        <div className="h-4 bg-hb-warm rounded w-2/5" />
                        <div className="h-3 bg-hb-warm rounded w-1/4" />
                      </div>
                      <div className="h-10 sm:h-9 bg-hb-warm rounded-sm w-full" />
                    </div>
                  </div>
                ))}
              </div>
            ) : loadError ? (
              <div className="py-20 px-6 text-center border-y border-hb-border-warm">
                <p className="text-hb-ink text-hb-lg font-bold">
                  상품 목록을 불러오지 못했습니다.
                </p>
                <p className="mt-1.5 text-hb-sm text-hb-text-muted">
                  네트워크 연결을 확인하신 후 다시 시도하거나 매장으로 바로 문의해 주세요.
                </p>
                <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => void fetchProducts(false, true)}
                    className="hb-btn-primary h-11 px-6 text-hb-sm"
                  >
                    다시 불러오기
                  </button>
                  <a
                    href={telHref(STORE.tel)}
                    className="hb-btn-outline h-11 px-5 text-hb-sm"
                  >
                    <Icon d={ICON.phone} className="w-4 h-4 text-hb-brand-text" />
                    <span>전화 문의 ({STORE.tel})</span>
                  </a>
                </div>
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="py-20 px-6 text-center border-y border-hb-border-warm">
                <p className="text-hb-ink text-hb-lg font-bold">
                  {search.trim()
                    ? `'${search.trim()}' 검색 조건에 맞는 등록 매물이 없습니다.`
                    : "선택하신 필터 조건에 맞는 상품이 없습니다."}
                </p>
                <p className="mt-2 text-hb-text-muted text-hb-sm max-w-lg mx-auto break-keep">
                  중촌동 직영 매장에는 온라인에 미처 올리지 못한 대기 매물이 많습니다. 찾으시는 품목을 바로 문의해 주시면 창고 재고를 즉시 확인해 드립니다.
                </p>
                <div className="mt-7 flex flex-wrap justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="hb-btn-outline h-11 px-5 text-hb-sm"
                  >
                    전체 필터 초기화
                  </button>
                  <Link
                    href={`/inquiry?write=1&type=${encodeURIComponent(
                      activeCategory === "업소용기기" ? "대량·업소용 상담" : "구매 문의"
                    )}&title=${encodeURIComponent(
                      `[미등록 재고문의] ${
                        search.trim() || activeCategory
                      } 매물 재고 확인 부탁드립니다`
                    )}`}
                    className="hb-btn-accent h-11 px-5 text-hb-sm"
                  >
                    <Icon d={ICON.pen} className="w-4 h-4" />
                    <span>
                      &lsquo;{search.trim() || activeCategory}&rsquo; 매장 미등록 재고 문의
                    </span>
                  </Link>
                  <a
                    href={smsHref(
                      STORE.mobile,
                      `[${STORE.name} 미등록재고문의] 홈페이지에서 '${
                        search.trim() || activeCategory
                      }' 검색 후 문의드립니다. 매장 보유 재고와 사진 확인 가능할까요?`
                    )}
                    className="hb-btn-primary h-11 px-5 text-hb-sm"
                  >
                    <Icon d={ICON.chat} className="w-4 h-4 text-[#FF8A50]" />
                    <span>문자로 실물사진 요청</span>
                  </a>
                  <a
                    href={STORE.kakaoChat}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hb-btn-kakao h-11 px-5 text-hb-sm"
                  >
                    <Icon d={ICON.chat} className="w-4 h-4" /> 카톡으로 재고 문의
                  </a>
                </div>
              </div>
            ) : (
              <>
                <h2 className="sr-only">판매 제품 목록</h2>
                {viewMode === "table" ? (
                  <GallerySpecTable
                    products={displayedProducts}
                    isSelectMode={effectiveSelectMode}
                    selectedIds={selectedIds}
                    isAdmin={isAdmin}
                    onProductClick={handleProductClick}
                    onQuickView={handleProductClick}
                  />
                ) : (
                  <div className="hb-product-grid grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-x-4 gap-y-8 sm:gap-x-5 sm:gap-y-10">
                    {displayedProducts.map((product, idx) => (
                      <ProductCard
                        key={product.id}
                        product={product}
                        eager={idx < 4}
                        onSelect={effectiveSelectMode ? handleProductClick : undefined}
                        onQuickView={handleProductClick}
                        isSelectMode={effectiveSelectMode}
                        isSelected={selectedIds.has(product.id)}
                        isAdmin={isAdmin}
                        onDelete={handleDeleteProduct}
                      />
                    ))}
                  </div>
                )}

                {filteredProducts.length > visibleLimit && (
                  <div className="mt-12 text-center">
                    <button
                      type="button"
                      onClick={() => setVisibleLimit((prev) => prev + PAGE_STEP)}
                      className="inline-flex h-12 min-w-[240px] items-center justify-center gap-2 rounded-xl border border-hb-ink bg-white px-8 text-hb-sm font-bold text-hb-ink hover:bg-hb-ink hover:text-white active:scale-[0.98] transition-colors cursor-pointer [touch-action:manipulation] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink focus-visible:ring-offset-2"
                    >
                      <span>
                        상품 더 보기 ({filteredProducts.length - visibleLimit}건 남음)
                      </span>
                      <Icon d={ICON.down} className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </>
            )}

            {/* 하단 미등록 매장 재고 및 맞춤 사양 문의 배너 (건축적 헤어라인 스타일) */}
            <div className="mt-14 pt-8 pb-4 border-t-2 border-hb-ink flex flex-col md:flex-row md:items-center justify-between gap-5">
              <div>
                <span className="hb-eyebrow text-hb-brand-text">
                  미등록 매장 재고 문의
                </span>
                <h2 className="mt-1.5 text-hb-xl font-extrabold text-hb-ink tracking-[-0.02em]">
                  찾으시는 모델이나 용량·수량이 목록에 없으신가요?
                </h2>
                <p className="mt-1.5 text-hb-sm text-hb-text-secondary leading-relaxed break-keep">
                  중촌동 매장에는 세척·점검을 마치고 아직 홈페이지에 업로드되지 않은 가전과 업소용 주방설비가 상시 대기 중입니다.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <a
                  href={telHref(STORE.tel)}
                  className="hb-btn-primary h-11 px-5 text-hb-sm whitespace-nowrap"
                >
                  <Icon d={ICON.phone} className="w-4 h-4 text-hb-orange-light" />
                  <span>전화 재고 문의 ({STORE.tel})</span>
                </a>
                <a
                  href={STORE.kakaoChat}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hb-btn-kakao h-11 px-5 text-hb-sm whitespace-nowrap"
                >
                  <Icon d={ICON.chat} className="w-4 h-4" />
                  <span>카톡 실물사진 요청</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* 관리자 일괄 선택 플로팅 작업 바 (지연 로딩) */}
      {effectiveSelectMode && (
        <GalleryBulkActionBar
          selectedCount={selectedIds.size}
          totalFilteredCount={filteredProducts.length}
          isBulkLoading={isBulkLoading}
          onToggleSelectAll={toggleSelectAll}
          onBulkStatusChange={handleBulkStatusChange}
          onBulkDelete={handleBulkDelete}
          onClose={() => {
            setIsSelectMode(false);
            setSelectedIds(new Set());
          }}
        />
      )}

      <SiteFooter
        isAdmin={isAdmin}
        onAdminClick={() =>
          isAdmin ? handleAdminLogout() : setIsAdminAuthModalOpen(true)
        }
      />
      <MobileCtaBar
        primaryActionLabel="재고·견적문의"
        inquiryFallbackType="구매 문의"
      />

      {/* 상세 보기 및 단건 수정 모달 (지연 로딩) */}
      {selectedProduct && (
        <ProductDetailModal
          product={selectedProduct}
          isAdmin={isAdmin}
          onClose={() => setSelectedProduct(null)}
          onProductUpdated={handleProductUpdated}
          onDeleteProduct={handleDeleteProduct}
        />
      )}

      {/* 관리자 신규 상품 등록 모달 (지연 로딩) */}
      {isAdmin && isUploadModalOpen && (
        <GalleryAdminUploadController
          open={isUploadModalOpen}
          onClose={() => setIsUploadModalOpen(false)}
          onUploaded={() => fetchProducts()}
        />
      )}

      {/* 관리자 로그인 모달 (클릭 시 지연 로드) */}
      {isAdminAuthModalOpen && (
        <AdminLoginModal
          open={isAdminAuthModalOpen}
          onClose={() => setIsAdminAuthModalOpen(false)}
        />
      )}

      {/* 모바일 상세 필터 바텀시트 (Native Top-Layer <dialog sheet>) */}
      <Modal
        open={mobileFilterOpen}
        onClose={() => setMobileFilterOpen(false)}
        sheet
        label="상세 필터 및 정렬"
        panelClassName="max-w-lg w-full"
      >
        <div className="rounded-t-2xl sm:rounded-2xl border border-hb-border bg-white p-5 space-y-5 shadow-floating">
          <div className="flex items-center justify-between border-b border-hb-border pb-3.5">
            <h2 className="text-hb-base font-bold text-hb-ink">
              상세 필터 · 정렬
            </h2>
            <button
              type="button"
              onClick={() => setMobileFilterOpen(false)}
              aria-label="필터 닫기"
              className="grid h-9 w-9 place-items-center rounded-xl border border-hb-border bg-hb-canvas text-hb-ink hover:bg-hb-warm transition-colors cursor-pointer [touch-action:manipulation] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink"
            >
              <Icon d={ICON.close} className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-4">
            <div className="space-y-2">
              <label
                htmlFor="gallery-status-mobile"
                className="block text-hb-xs font-bold text-hb-text-muted"
              >
                판매 상태
              </label>
              <select
                id="gallery-status-mobile"
                name="gallery-status-mobile"
                value={statusFilter}
                onChange={(e) => {
                  const nextStatus = e.target.value as StatusFilter;
                  setStatusFilter(nextStatus);
                  setVisibleLimit(PAGE_STEP);
                  announceGalleryUpdate({
                    statusFilter: nextStatus,
                    prefix: `판매 상태 필터 적용`,
                  });
                }}
                className="w-full h-11 px-3.5 rounded-xl border border-hb-border bg-hb-canvas text-hb-base font-bold text-hb-ink focus:border-hb-ink focus:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink/10 tabular-nums"
              >
                <option value="all">전체 상태 ({statusCounts.all})</option>
                <option value="selling">판매중만 ({statusCounts.selling})</option>
                <option value="reserved">예약중 ({statusCounts.reserved})</option>
                <option value="sold">판매완료 ({statusCounts.sold})</option>
              </select>
            </div>

            <div className="space-y-2">
              <label
                htmlFor="gallery-voltage-mobile"
                className="block text-hb-xs font-bold text-hb-text-muted"
              >
                전원 규격
              </label>
              <select
                id="gallery-voltage-mobile"
                name="gallery-voltage-mobile"
                value={voltageFilter}
                onChange={(e) => {
                  const nextVoltage = e.target.value as VoltageFilter;
                  setVoltageFilter(nextVoltage);
                  setVisibleLimit(PAGE_STEP);
                  const voltageLabel =
                    VOLTAGE_FILTER_OPTIONS.find((v) => v.value === nextVoltage)
                      ?.label || "전체 전압";
                  announceGalleryUpdate({
                    voltageFilter: nextVoltage,
                    prefix: `전원 규격: ${voltageLabel}`,
                  });
                }}
                className="w-full h-11 px-3.5 rounded-xl border border-hb-border bg-hb-canvas text-hb-base font-bold text-hb-ink focus:border-hb-ink focus:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink/10 tabular-nums"
              >
                {VOLTAGE_FILTER_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label} ({voltageCounts[opt.value]})
                  </option>
                ))}
              </select>
            </div>

            {hasPricedProducts && (
              <div className="space-y-2">
                <label
                  htmlFor="gallery-price-mobile"
                  className="block text-hb-xs font-bold text-hb-text-muted"
                >
                  가격대 범위
                </label>
                <select
                  id="gallery-price-mobile"
                  name="gallery-price-mobile"
                  value={priceRange}
                  onChange={(e) => {
                    const nextPrice = e.target.value as PriceRangeOption;
                    setPriceRange(nextPrice);
                    setVisibleLimit(PAGE_STEP);
                  }}
                  className="w-full h-11 px-3.5 rounded-xl border border-hb-border bg-hb-canvas text-hb-base font-bold text-hb-ink focus:border-hb-ink focus:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink/10"
                >
                  {PRICE_RANGE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="space-y-2">
              <label
                htmlFor="gallery-sort-mobile"
                className="block text-hb-xs font-bold text-hb-text-muted"
              >
                정렬 기준
              </label>
              <select
                id="gallery-sort-mobile"
                name="gallery-sort-mobile"
                value={effectiveSort}
                onChange={(e) => {
                  const nextSort = e.target.value as SortOption;
                  setSort(nextSort);
                  announceGalleryUpdate({ sort: nextSort });
                }}
                className="w-full h-11 px-3.5 rounded-xl border border-hb-border bg-hb-canvas text-hb-base font-bold text-hb-ink focus:border-hb-ink focus:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink/10"
              >
                <option value="latest">{SORT_OPTION_LABELS.latest}</option>
                <option value="yearDesc">{SORT_OPTION_LABELS.yearDesc}</option>
                <option value="capacityDesc">{SORT_OPTION_LABELS.capacityDesc}</option>
                <option value="capacityAsc">{SORT_OPTION_LABELS.capacityAsc}</option>
                <option value="views">{SORT_OPTION_LABELS.views}</option>
                {hasPricedProducts && (
                  <>
                    <option value="priceAsc">{SORT_OPTION_LABELS.priceAsc}</option>
                    <option value="priceDesc">{SORT_OPTION_LABELS.priceDesc}</option>
                  </>
                )}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 pt-2 border-t border-hb-border">
            <button
              type="button"
              onClick={() => {
                resetFilters();
                setMobileFilterOpen(false);
              }}
              className="hb-btn-outline h-11 text-hb-sm font-bold col-span-1 cursor-pointer"
            >
              초기화
            </button>
            <button
              type="button"
              onClick={() => setMobileFilterOpen(false)}
              className="hb-btn-primary h-11 text-hb-sm font-bold col-span-2 cursor-pointer"
            >
              {filteredProducts.length}건 결과 보기
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

export default function GalleryPage() {
  return (
    <Suspense fallback={null}>
      <GalleryPageContent />
    </Suspense>
  );
}