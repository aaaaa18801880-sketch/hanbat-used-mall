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
  isProductPendingReview,
  isProductSold,
  PRODUCT_STATUS,
  PUBLIC_CATALOG_QUERY_LIMIT,
  normalizeProductStatus,
  normalizeProductCategory,
  hasProductPrice,
  trackEvent,
  type ProductCardSummarySource,
} from "../../lib/site";
import {
  buildGalleryQueryUrl,
  CATEGORIES_WITH_ALL,
  computeBoxFacetCounts,
  computeBrandFacetCounts,
  computeCapacityFacetCounts,
  computeCategoryCounts,
  computePyeongFacetCounts,
  computeStatusFacetCounts,
  computeSubTypeFacetCounts,
  computeVoltageFacetCounts,
  filterAndSortGalleryProducts,
  FRIDGE_CAPACITY_OPTIONS,
  getApplianceSubTypeLabel,
  getApplianceSubTypeOptions,
  getCapacityOptionLabel,
  PAGE_STEP,
  parseGalleryQueryParams,
  PRICE_RANGE_OPTIONS,
  PYEONG_RANGE_OPTIONS,
  SORT_OPTION_LABELS,
  toGalleryListSummary,
  VOLTAGE_FILTER_OPTIONS,
  WASHER_CAPACITY_OPTIONS,
  type CapacityRangeOption,
  type GalleryViewMode,
  type PriceRangeOption,
  type PyeongRangeOption,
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
const GALLERY_CATEGORY_LABELS: Record<string, string> = {
  전체: "전체",
  "에어컨/냉난방기": "에어컨/냉난방기",
  냉장고: "냉장고",
  "세탁기/건조기": "세탁기/건조기",
  업소용기기: "업소용기기",
  기타: "TV·소형가전·기타",
};

function getGalleryCategoryLabel(category: string): string {
  return GALLERY_CATEGORY_LABELS[category] ?? category;
}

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
    .limit(PUBLIC_CATALOG_QUERY_LIMIT);
  if (error) throw error;
  return ((data ?? []) as ProductCardSummarySource[])
    .filter((p) => !isProductPendingReview(p.status))
    .map(toGalleryListSummary);
}

/**
 * useSearchParams() 호출을 독립 Suspense 경계 안으로 격리해
 * /gallery 전체 페이지가 SSR 빈 껍데기(fallback={null})로 빠지지 않도록 합니다.
 */
function GalleryQuerySync({
  onQueryKeyChange,
}: {
  onQueryKeyChange: (nextKey: string) => void;
}) {
  const searchParams = useSearchParams();
  const queryKey = searchParams.toString();

  useEffect(() => {
    onQueryKeyChange(queryKey);
  }, [queryKey, onQueryKeyChange]);

  return null;
}

function GalleryPageContent() {
  const initialProducts = useGalleryInitialProducts();
  const [products, setProducts] = useState<ProductItem[]>(
    () => initialProducts ?? []
  );
  const [isLoading, setIsLoading] = useState(() => initialProducts === null);
  const [loadError, setLoadError] = useState(false);
  const isAdmin = useIsAdminSession();

  /* 검색·필터·정렬·페이지네이션 상태 */
  const [activeCategory, setActiveCategory] = useState<string>("전체");
  const [subTypeFilter, setSubTypeFilter] = useState<string>("all");
  const [pyeongFilter, setPyeongFilter] = useState<PyeongRangeOption>("all");
  const [boxFilter, setBoxFilter] = useState<string>("all");
  const [capacityFilter, setCapacityFilter] =
    useState<CapacityRangeOption>("all");
  const [brandFilter, setBrandFilter] = useState<string>("all");
  const [search, setSearch] = useState("");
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
  const [sort, setSort] = useState<SortOption>("latest");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [voltageFilter, setVoltageFilter] = useState<VoltageFilter>("all");
  const [priceRange, setPriceRange] = useState<PriceRangeOption>("all");
  const [viewMode, setViewMode] = useState<GalleryViewMode>("card");
  const [sortStatusMessage, setSortStatusMessage] = useState("");
  const prevRawQueryKeyRef = useRef<string | null>(null);

  const handleQueryKeyChange = useCallback((nextRawQueryKey: string) => {
    if (prevRawQueryKeyRef.current === nextRawQueryKey) return;
    prevRawQueryKeyRef.current = nextRawQueryKey;
    const nextParsed = parseGalleryQueryParams(
      new URLSearchParams(nextRawQueryKey)
    );
    setActiveCategory(nextParsed.activeCategory ?? "전체");
    setSubTypeFilter(nextParsed.subType ?? "all");
    setPyeongFilter(nextParsed.pyeongRange ?? "all");
    setBoxFilter(nextParsed.boxSize ?? "all");
    setCapacityFilter(nextParsed.capacityRange ?? "all");
    setBrandFilter(nextParsed.brandFilter ?? "all");
    const nextSearch = nextParsed.search ?? "";
    setSearch((prev) =>
      prev.trim() === nextSearch.trim() ? prev : nextSearch
    );
    setSort(nextParsed.sort ?? "latest");
    setStatusFilter(nextParsed.statusFilter ?? "all");
    setVoltageFilter(nextParsed.voltageFilter ?? "all");
    setPriceRange(nextParsed.priceRange ?? "all");
    setViewMode(nextParsed.viewMode ?? "card");
  }, []);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  const [showAllBrands, setShowAllBrands] = useState(false);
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
      pyeongRange: pyeongFilter,
      boxSize: boxFilter,
      capacityRange: capacityFilter,
      brandFilter,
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
    pyeongFilter,
    boxFilter,
    capacityFilter,
    brandFilter,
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
        pyeongRange: pyeongFilter,
        boxSize: boxFilter,
        capacityRange: capacityFilter,
        brandFilter,
        statusFilter,
        voltageFilter,
        effectivePriceRange,
        search,
      }),
    [
      products,
      activeCategory,
      pyeongFilter,
      boxFilter,
      capacityFilter,
      brandFilter,
      statusFilter,
      voltageFilter,
      effectivePriceRange,
      search,
    ]
  );

  const pyeongCounts = useMemo(
    () =>
      activeCategory === "전체" || activeCategory === "에어컨/냉난방기"
        ? computePyeongFacetCounts(products, {
            activeCategory,
            subType: subTypeFilter,
            boxSize: activeCategory === "전체" ? "all" : boxFilter,
            capacityRange: capacityFilter,
            brandFilter,
            statusFilter,
            voltageFilter,
            effectivePriceRange,
            search,
          })
        : ({
            all: 0,
            under10: 0,
            "11to20": 0,
            "21to35": 0,
            over36: 0,
            unlabeled: 0,
          } as Record<PyeongRangeOption, number>),
    [
      products,
      activeCategory,
      subTypeFilter,
      boxFilter,
      capacityFilter,
      brandFilter,
      statusFilter,
      voltageFilter,
      effectivePriceRange,
      search,
    ]
  );

  const boxFacets = useMemo(
    () =>
      activeCategory === "전체" || activeCategory === "업소용기기"
        ? computeBoxFacetCounts(products, {
            activeCategory,
            subType: subTypeFilter,
            pyeongRange: activeCategory === "전체" ? "all" : pyeongFilter,
            capacityRange: capacityFilter,
            brandFilter,
            statusFilter,
            voltageFilter,
            effectivePriceRange,
            search,
          })
        : { total: 0, items: [] },
    [
      products,
      activeCategory,
      subTypeFilter,
      pyeongFilter,
      capacityFilter,
      brandFilter,
      statusFilter,
      voltageFilter,
      effectivePriceRange,
      search,
    ]
  );

  const capacityCounts = useMemo(
    () =>
      computeCapacityFacetCounts(products, {
        activeCategory,
        subType: subTypeFilter,
        pyeongRange: pyeongFilter,
        boxSize: boxFilter,
        brandFilter,
        statusFilter,
        voltageFilter,
        effectivePriceRange,
        search,
      }),
    [
      products,
      activeCategory,
      subTypeFilter,
      pyeongFilter,
      boxFilter,
      brandFilter,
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
        pyeongRange: pyeongFilter,
        boxSize: boxFilter,
        capacityRange: capacityFilter,
        brandFilter,
        voltageFilter,
        effectivePriceRange,
        search,
      }),
    [
      products,
      activeCategory,
      subTypeFilter,
      pyeongFilter,
      boxFilter,
      capacityFilter,
      brandFilter,
      voltageFilter,
      effectivePriceRange,
      search,
    ]
  );

  const brandFacets = useMemo(
    () =>
      computeBrandFacetCounts(
        products,
        {
          activeCategory,
          subType: subTypeFilter,
          pyeongRange: pyeongFilter,
          boxSize: boxFilter,
          capacityRange: capacityFilter,
          statusFilter,
          voltageFilter,
          effectivePriceRange,
          search,
        },
        7
      ),
    [
      products,
      activeCategory,
      subTypeFilter,
      pyeongFilter,
      boxFilter,
      capacityFilter,
      statusFilter,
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
        pyeongRange: pyeongFilter,
        boxSize: boxFilter,
        capacityRange: capacityFilter,
        brandFilter,
        statusFilter,
        effectivePriceRange,
        search,
      }),
    [
      products,
      activeCategory,
      subTypeFilter,
      pyeongFilter,
      boxFilter,
      capacityFilter,
      brandFilter,
      statusFilter,
      effectivePriceRange,
      search,
    ]
  );

  const sellingCount = useMemo(
    () => products.filter((p) => !isProductSold(p.status)).length,
    [products]
  );

  const activeCategoryLabel = getGalleryCategoryLabel(activeCategory);

  const showVoltageFilter =
    activeCategory === "전체" ||
    activeCategory === "에어컨/냉난방기" ||
    activeCategory === "업소용기기" ||
    voltageCounts["380v"] > 0 ||
    voltageFilter !== "all";

  const desktopSubTypeOptions = useMemo(
    () => getApplianceSubTypeOptions(activeCategory),
    [activeCategory]
  );

  const visibleBrandOptions = useMemo(() => {
    const items = [...brandFacets.items];
    if (
      brandFilter !== "all" &&
      !items.some((item) => item.value === brandFilter)
    ) {
      items.unshift({ value: brandFilter, label: brandFilter, count: 0 });
    }
    return [
      { value: "all", label: "전체 브랜드", count: brandFacets.total },
      ...items,
    ];
  }, [brandFacets, brandFilter]);

  const boxLabeledCount = useMemo(
    () => boxFacets.items.reduce((sum, item) => sum + item.count, 0),
    [boxFacets.items]
  );
  const boxUnlabeledCount = Math.max(0, boxFacets.total - boxLabeledCount);

  const visibleBoxOptions = useMemo(() => {
    const items = [...boxFacets.items];
    if (
      (activeCategory === "전체" || activeCategory === "업소용기기") &&
      boxFilter !== "all" &&
      boxFilter !== "none" &&
      !items.some((item) => item.value === boxFilter)
    ) {
      items.unshift({
        value: boxFilter,
        label: `${boxFilter}박스`,
        box: Number(boxFilter) || 0,
        count: 0,
      });
    }
    const base = [
      { value: "all", label: "전체 규격", box: 0, count: boxFacets.total },
      ...items,
    ];
    if (
      activeCategory === "업소용기기" &&
      (boxUnlabeledCount > 0 || boxFilter === "none")
    ) {
      base.push({
        value: "none",
        label: "기타 · 미표기",
        box: 9999,
        count: boxUnlabeledCount,
      });
    }
    return base;
  }, [activeCategory, boxFacets, boxFilter, boxUnlabeledCount]);

  const pyeongLabeledCount =
    pyeongCounts.under10 +
    pyeongCounts["11to20"] +
    pyeongCounts["21to35"] +
    pyeongCounts.over36;
  const pyeongUnlabeledCount = pyeongCounts.unlabeled;
  const showPyeongFilter =
    (activeCategory === "전체" || activeCategory === "에어컨/냉난방기") &&
    (pyeongLabeledCount > 0 || pyeongFilter !== "all");
  const showBoxFilter =
    (activeCategory === "전체" || activeCategory === "업소용기기") &&
    (boxLabeledCount > 0 || boxFilter !== "all");
  const pyeongHeading = activeCategory === "전체" ? "에어컨 평수" : "평수";
  const boxHeading = activeCategory === "전체" ? "업소용 박스 규격" : "박스 규격";

  const visiblePyeongOptions = useMemo(() => {
    const base: Array<{ value: PyeongRangeOption; label: string }> = [
      ...PYEONG_RANGE_OPTIONS,
    ];
    if (
      activeCategory === "에어컨/냉난방기" &&
      (pyeongUnlabeledCount > 0 || pyeongFilter === "unlabeled")
    ) {
      base.push({ value: "unlabeled", label: "평수 미표기" });
    }
    return base;
  }, [activeCategory, pyeongFilter, pyeongUnlabeledCount]);

  const capacityOptions = useMemo(() => {
    if (activeCategory === "냉장고") {
      const base: Array<{ value: CapacityRangeOption; label: string }> = [
        ...FRIDGE_CAPACITY_OPTIONS,
      ];
      if (capacityCounts.unlabeled > 0 || capacityFilter === "unlabeled") {
        base.push({ value: "unlabeled", label: "용량 미표기" });
      }
      return base;
    }
    if (activeCategory === "세탁기/건조기") {
      const base: Array<{ value: CapacityRangeOption; label: string }> = [
        ...WASHER_CAPACITY_OPTIONS,
      ];
      if (capacityCounts.unlabeled > 0 || capacityFilter === "unlabeled") {
        base.push({ value: "unlabeled", label: "용량 미표기" });
      }
      return base;
    }
    return [];
  }, [activeCategory, capacityCounts.unlabeled, capacityFilter]);

  const capacityLabeledCount =
    activeCategory === "냉장고"
      ? capacityCounts.under300 +
        capacityCounts["301to600"] +
        capacityCounts.over601
      : activeCategory === "세탁기/건조기"
      ? capacityCounts.under16 +
        capacityCounts["17to20"] +
        capacityCounts.over21
      : 0;
  const showCapacityFilter =
    capacityOptions.length > 0 &&
    (capacityLabeledCount > 0 || capacityFilter !== "all");
  const capacityHeading =
    activeCategory === "냉장고"
      ? "용량 (L)"
      : activeCategory === "세탁기/건조기"
      ? "용량 (kg)"
      : "용량";

  /* 필터링 및 정렬된 상품 목록 (제품명 + 모델명 통합 검색) */
  const filteredProducts = useMemo(
    () =>
      filterAndSortGalleryProducts(products, {
        activeCategory,
        subType: subTypeFilter,
        pyeongRange: pyeongFilter,
        boxSize: boxFilter,
        capacityRange: capacityFilter,
        brandFilter,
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
      pyeongFilter,
      boxFilter,
      capacityFilter,
      brandFilter,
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
    ((activeCategory === "전체" || activeCategory === "에어컨/냉난방기") &&
    pyeongFilter !== "all"
      ? 1
      : 0) +
    ((activeCategory === "전체" || activeCategory === "업소용기기") &&
    boxFilter !== "all"
      ? 1
      : 0) +
    ((activeCategory === "냉장고" || activeCategory === "세탁기/건조기") &&
    capacityFilter !== "all"
      ? 1
      : 0) +
    (brandFilter !== "all" ? 1 : 0) +
    (statusFilter !== "all" ? 1 : 0) +
    (voltageFilter !== "all" ? 1 : 0) +
    (hasPricedProducts && priceRange !== "all" ? 1 : 0) +
    (effectiveSort !== "latest" ? 1 : 0);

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
    pyeongRange?: PyeongRangeOption;
    boxSize?: string;
    capacityRange?: CapacityRangeOption;
    brandFilter?: string;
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
      pyeongRange: override.pyeongRange ?? pyeongFilter,
      boxSize: override.boxSize ?? boxFilter,
      capacityRange: override.capacityRange ?? capacityFilter,
      brandFilter: override.brandFilter ?? brandFilter,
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

  const handleSelectCategory = (cat: string, scrollToTop = false) => {
    setActiveCategory(cat);
    setSubTypeFilter("all");
    setPyeongFilter("all");
    setBoxFilter("all");
    setCapacityFilter("all");
    setBrandFilter("all");
    setShowAllBrands(false);
    setVoltageFilter("all");
    setStatusFilter("all");
    setPriceRange("all");
    setVisibleLimit(PAGE_STEP);
    announceGalleryUpdate({
      activeCategory: cat,
      subType: "all",
      pyeongRange: "all",
      boxSize: "all",
      capacityRange: "all",
      brandFilter: "all",
      statusFilter: "all",
      voltageFilter: "all",
      effectivePriceRange: "all",
      prefix: `카테고리: ${getGalleryCategoryLabel(cat)}`,
      scrollToTop,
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

  const resetFilters = () => {
    setActiveCategory("전체");
    setSubTypeFilter("all");
    setPyeongFilter("all");
    setBoxFilter("all");
    setCapacityFilter("all");
    setBrandFilter("all");
    setShowAllBrands(false);
    setSearch("");
    setStatusFilter("all");
    setVoltageFilter("all");
    setPriceRange("all");
    setSort("latest");
    setVisibleLimit(PAGE_STEP);
    announceGalleryUpdate({
      activeCategory: "전체",
      subType: "all",
      pyeongRange: "all",
      boxSize: "all",
      capacityRange: "all",
      brandFilter: "all",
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
    trackEvent("view_item", {
      id: String(product.id),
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
        deduplicated?: boolean;
      } | null;
      const confirmedViews =
        data && typeof data.views === "number"
          ? data.views
          : data?.deduplicated
            ? prevViews
            : newViews;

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
    <div className="min-h-screen bg-hb-canvas text-hb-ink font-sans flex flex-col">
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

      {/* 상단 컴팩트 갤러리 헤더 (SiteHeader/Footer와 동일한 1600px 축 정렬) */}
      <section className="bg-white border-b border-hb-border">
        <div className="hb-container py-4 sm:py-5">
          <nav
            aria-label="페이지 경로"
            className="flex items-center gap-1.5 text-hb-xs font-medium text-hb-text-muted mb-2.5"
          >
            <Link
              href="/"
              className="hover:text-hb-ink transition-colors rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink"
            >
              홈
            </Link>
            <Icon d={ICON.right} className="w-3.5 h-3.5 text-hb-border-strong" />
            {activeCategory === "전체" ? (
              <span className="font-semibold text-hb-ink" aria-current="page">
                판매 제품
              </span>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => handleSelectCategory("전체")}
                  className="hover:text-hb-ink transition-colors rounded-sm cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink"
                >
                  판매 제품
                </button>
                <Icon d={ICON.right} className="w-3.5 h-3.5 text-hb-border-strong" />
                <span className="font-semibold text-hb-ink" aria-current="page">
                  {activeCategoryLabel}
                </span>
              </>
            )}
          </nav>

          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3.5 sm:gap-5">
            <div className="min-w-0">
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <h1 className="text-hb-2xl sm:text-hb-3xl font-semibold text-hb-ink tracking-[-0.03em] leading-[1.18]">
                  {activeCategory === "전체" ? "판매 제품" : activeCategoryLabel}
                </h1>
                {!isLoading && (() => {
                  const displaySelling =
                    activeCategory === "전체"
                      ? sellingCount
                      : statusCounts.selling;
                  const displayTotal =
                    activeCategory === "전체"
                      ? products.length
                      : statusCounts.all;
                  return (
                    <span className="text-hb-sm font-medium text-hb-text-muted tabular-nums">
                      판매중{" "}
                      <strong className="font-semibold text-hb-brand-text">
                        {displaySelling}건
                      </strong>
                      {displayTotal > displaySelling && (
                        <>
                          <span
                            aria-hidden="true"
                            className="mx-1.5 text-hb-border-strong"
                          >
                            ·
                          </span>
                          <span>전체 {displayTotal}건</span>
                        </>
                      )}
                    </span>
                  );
                })()}
              </div>
              <p className="hidden sm:block mt-1.5 text-hb-sm text-hb-text-secondary break-keep">
                대전 중촌동 전시장에서 판매 중인 실매물입니다.
              </p>
            </div>

            {/* 갤러리 내 빠른 필터 검색 + 모바일 상세필터 트리거 */}
            <div className="flex items-center gap-2 w-full lg:w-auto shrink-0">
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
                  placeholder="제품명·모델명 검색"
                  aria-label="브랜드, 제품명 또는 모델명 검색"
                  className="w-full h-10 sm:h-11 pl-10 pr-9 rounded-lg border border-hb-border-strong bg-hb-canvas/60 text-hb-base sm:text-hb-sm font-normal text-hb-ink placeholder:text-hb-text-muted focus:border-hb-ink focus:bg-white focus:outline-none focus:ring-2 focus:ring-hb-ink/10 transition-[border-color,background-color,box-shadow] duration-150"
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
                className={`lg:hidden h-10 sm:h-11 px-3.5 inline-flex items-center gap-1.5 rounded-lg border text-hb-xs font-semibold shrink-0 transition-colors cursor-pointer [touch-action:manipulation] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink ${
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

      {/* 메인 카탈로그 (확장 1600px 컨테이너 + 슬림 좌측 필터 사이드바 + 사진 중심 4열 그리드) */}
      <main
        id="main-content"
        tabIndex={-1}
        className="hb-container py-5 sm:py-6 flex-1 focus:outline-none"
      >
        <ApplianceCategoryTiles
          activeCategory={activeCategory}
          activeSubType={subTypeFilter}
          categoryCounts={categoryCounts}
          subTypeCounts={subTypeCounts}
          onSelectCategory={handleSelectCategory}
          onSelectSubType={handleSelectSubType}
          className="lg:hidden"
        />

        <div className="lg:grid lg:grid-cols-[224px_minmax(0,1fr)] xl:grid-cols-[240px_minmax(0,1fr)] lg:gap-8 xl:gap-10 items-start">
          {/* 데스크톱 좌측 필터 사이드바 */}
          <aside
            aria-label="상품 필터 사이드바"
            className="hidden lg:block sticky top-[88px] self-start space-y-6 pr-1 lg:max-h-[calc(100vh-104px)] lg:overflow-y-auto scrollbar-none"
          >
            {/* 1. 품목 카테고리 */}
            <div>
              <h2 className="text-hb-xs font-semibold tracking-[0.02em] text-hb-text-muted pb-2.5 border-b border-hb-border">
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
                        onClick={() => handleSelectCategory(cat, true)}
                        className={`flex w-full items-center justify-between px-2.5 py-2 text-left text-hb-sm rounded-lg transition-colors cursor-pointer [touch-action:manipulation] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink ${
                          active
                            ? "bg-hb-surface-muted font-semibold text-hb-ink"
                            : "font-medium text-hb-text-secondary hover:bg-white/70 hover:text-hb-ink"
                        }`}
                      >
                        <span className="truncate">
                          {getGalleryCategoryLabel(cat)}
                        </span>
                        <span
                          className={`text-hb-xs tabular-nums shrink-0 ${
                            active
                              ? "font-semibold text-hb-ink"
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

            {/* 2. 브랜드 (대우위니아 통합 · 평수/박스/용량보다 상단 배치) */}
            {(() => {
              const selectedBrandIndex = visibleBrandOptions.findIndex(
                (opt) => opt.value === brandFilter
              );
              const isExpanded =
                showAllBrands ||
                (selectedBrandIndex >= 5 && brandFilter !== "all");
              const renderedBrandOptions = isExpanded
                ? visibleBrandOptions
                : visibleBrandOptions.slice(0, 5);
              const hiddenBrandCount = Math.max(0, visibleBrandOptions.length - 5);
              const canToggleBrands =
                hiddenBrandCount > 0 &&
                !(selectedBrandIndex >= 5 && brandFilter !== "all");

              return (
                <div>
                  <h2 className="text-hb-xs font-semibold tracking-[0.02em] text-hb-text-muted pb-2.5 border-b border-hb-border">
                    브랜드
                  </h2>
                  <div className="mt-2 space-y-0.5" role="radiogroup" aria-label="브랜드 필터">
                    {renderedBrandOptions.map((opt) => {
                      const active = brandFilter === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          onClick={() => {
                            setBrandFilter(opt.value);
                            setVisibleLimit(PAGE_STEP);
                            announceGalleryUpdate({
                              brandFilter: opt.value,
                              prefix: `브랜드: ${opt.label}`,
                            });
                          }}
                          className={`flex w-full items-center justify-between px-2.5 py-1.5 rounded-lg text-hb-sm transition-colors cursor-pointer [touch-action:manipulation] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink ${
                            active
                              ? "bg-hb-surface-muted font-semibold text-hb-ink"
                              : "font-medium text-hb-text-secondary hover:bg-white/70 hover:text-hb-ink"
                          }`}
                        >
                          <span className="flex items-center gap-2.5 min-w-0">
                            <span
                              className={`grid h-4 w-4 shrink-0 place-items-center rounded-full border transition-colors ${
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
                            <span className="truncate">{opt.label}</span>
                          </span>
                          <span className="text-hb-xs text-hb-text-muted tabular-nums shrink-0">
                            {opt.count}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  {canToggleBrands && (
                    <button
                      type="button"
                      onClick={() => setShowAllBrands((prev) => !prev)}
                      className="mt-1.5 px-2.5 text-hb-xs font-medium text-hb-text-muted hover:text-hb-ink transition-colors cursor-pointer [touch-action:manipulation] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink rounded-sm"
                    >
                      {showAllBrands ? "접기" : `더보기 (+${hiddenBrandCount})`}
                    </button>
                  )}
                </div>
              );
            })()}

            {/* 2-1. 품목별 맞춤 규격 (에어컨: 평수 / 업소용: 박스 규격 / 냉장·세탁: 용량) */}
            {showPyeongFilter && (
              <div>
                <div className="flex items-baseline justify-between gap-2 pb-2.5 border-b border-hb-border">
                  <h2 className="text-hb-xs font-semibold tracking-[0.02em] text-hb-text-muted">
                    {pyeongHeading}
                  </h2>
                  <span className="text-hb-xs text-hb-text-muted tabular-nums shrink-0">
                    표기 {pyeongLabeledCount}건
                  </span>
                </div>
                <div className="mt-2 space-y-0.5" role="radiogroup" aria-label={pyeongHeading}>
                  {visiblePyeongOptions.map((opt) => {
                    const active = pyeongFilter === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => {
                          const nextBox = opt.value !== "all" ? "all" : boxFilter;
                          setPyeongFilter(opt.value);
                          if (opt.value !== "all" && boxFilter !== "all") {
                            setBoxFilter("all");
                          }
                          setVisibleLimit(PAGE_STEP);
                          announceGalleryUpdate({
                            pyeongRange: opt.value,
                            boxSize: nextBox,
                            prefix: `${pyeongHeading}: ${opt.label}`,
                          });
                        }}
                        className={`flex w-full items-center justify-between px-2.5 py-1.5 rounded-lg text-hb-sm transition-colors cursor-pointer [touch-action:manipulation] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink ${
                          active
                            ? "bg-hb-surface-muted font-semibold text-hb-ink"
                            : "font-medium text-hb-text-secondary hover:bg-white/70 hover:text-hb-ink"
                        }`}
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          <span
                            className={`grid h-4 w-4 shrink-0 place-items-center rounded-full border transition-colors ${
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
                          <span className="truncate">{opt.label}</span>
                        </span>
                        <span className="text-hb-xs text-hb-text-muted tabular-nums shrink-0">
                          {pyeongCounts[opt.value]}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {showBoxFilter && (
              <div>
                <div className="flex items-baseline justify-between gap-2 pb-2.5 border-b border-hb-border">
                  <h2 className="text-hb-xs font-semibold tracking-[0.02em] text-hb-text-muted">
                    {boxHeading}
                  </h2>
                  <span className="text-hb-xs text-hb-text-muted tabular-nums shrink-0">
                    표기 {boxLabeledCount}건
                  </span>
                </div>
                <div className="mt-2 space-y-0.5" role="radiogroup" aria-label={boxHeading}>
                  {visibleBoxOptions.map((opt) => {
                    const active = boxFilter === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => {
                          const nextPyeong = opt.value !== "all" ? "all" : pyeongFilter;
                          setBoxFilter(opt.value);
                          if (opt.value !== "all" && pyeongFilter !== "all") {
                            setPyeongFilter("all");
                          }
                          setVisibleLimit(PAGE_STEP);
                          announceGalleryUpdate({
                            boxSize: opt.value,
                            pyeongRange: nextPyeong,
                            prefix: `${boxHeading}: ${opt.label}`,
                          });
                        }}
                        className={`flex w-full items-center justify-between px-2.5 py-1.5 rounded-lg text-hb-sm transition-colors cursor-pointer [touch-action:manipulation] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink ${
                          active
                            ? "bg-hb-surface-muted font-semibold text-hb-ink"
                            : "font-medium text-hb-text-secondary hover:bg-white/70 hover:text-hb-ink"
                        }`}
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          <span
                            className={`grid h-4 w-4 shrink-0 place-items-center rounded-full border transition-colors ${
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
                          <span className="truncate">{opt.label}</span>
                        </span>
                        <span className="text-hb-xs text-hb-text-muted tabular-nums shrink-0">
                          {opt.count}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {showCapacityFilter && (
              <div>
                <div className="flex items-baseline justify-between gap-2 pb-2.5 border-b border-hb-border">
                  <h2 className="text-hb-xs font-semibold tracking-[0.02em] text-hb-text-muted">
                    {capacityHeading}
                  </h2>
                  <span className="text-hb-xs text-hb-text-muted tabular-nums shrink-0">
                    표기 {capacityLabeledCount}건
                  </span>
                </div>
                <div className="mt-2 space-y-0.5" role="radiogroup" aria-label={capacityHeading}>
                  {capacityOptions.map((opt) => {
                    const active = capacityFilter === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => {
                          setCapacityFilter(opt.value);
                          setVisibleLimit(PAGE_STEP);
                          announceGalleryUpdate({
                            capacityRange: opt.value,
                            prefix: `${capacityHeading}: ${opt.label}`,
                          });
                        }}
                        className={`flex w-full items-center justify-between px-2.5 py-1.5 rounded-lg text-hb-sm transition-colors cursor-pointer [touch-action:manipulation] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink ${
                          active
                            ? "bg-hb-surface-muted font-semibold text-hb-ink"
                            : "font-medium text-hb-text-secondary hover:bg-white/70 hover:text-hb-ink"
                        }`}
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          <span
                            className={`grid h-4 w-4 shrink-0 place-items-center rounded-full border transition-colors ${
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
                          <span className="truncate">{opt.label}</span>
                        </span>
                        <span className="text-hb-xs text-hb-text-muted tabular-nums shrink-0">
                          {capacityCounts[opt.value]}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 3. 전원 규격 */}
            {showVoltageFilter && (
              <div>
                <h2 className="text-hb-xs font-semibold tracking-[0.02em] text-hb-text-muted pb-2.5 border-b border-hb-border">
                  전원 규격
                </h2>
                <div className="mt-2 space-y-0.5" role="radiogroup" aria-label="전원 규격 필터">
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
                        className={`flex w-full items-center justify-between px-2.5 py-1.5 rounded-lg text-hb-sm transition-colors cursor-pointer [touch-action:manipulation] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink ${
                          active
                            ? "bg-hb-surface-muted font-semibold text-hb-ink"
                            : "font-medium text-hb-text-secondary hover:bg-white/70 hover:text-hb-ink"
                        }`}
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          <span
                            className={`grid h-4 w-4 shrink-0 place-items-center rounded-full border transition-colors ${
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
                          <span className="truncate">{opt.label}</span>
                        </span>
                        <span className="text-hb-xs text-hb-text-muted tabular-nums shrink-0">
                          {voltageCounts[opt.value]}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 4. 가격대 (가격 표기 상품 존재 시 노출) */}
            {hasPricedProducts && (
              <div>
                <h2 className="text-hb-xs font-semibold tracking-[0.02em] text-hb-text-muted pb-2.5 border-b border-hb-border">
                  가격대
                </h2>
                <div className="mt-2 space-y-0.5">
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
                        className={`flex w-full items-center justify-between px-2.5 py-1.5 rounded-lg text-hb-sm transition-colors cursor-pointer [touch-action:manipulation] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink ${
                          active
                            ? "bg-hb-surface-muted font-semibold text-hb-ink"
                            : "font-medium text-hb-text-secondary hover:bg-white/70 hover:text-hb-ink"
                        }`}
                      >
                        <span className="truncate">{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 필터 초기화 */}
            {(activeCategory !== "전체" ||
              pyeongFilter !== "all" ||
              boxFilter !== "all" ||
              capacityFilter !== "all" ||
              brandFilter !== "all" ||
              search.trim() !== "" ||
              statusFilter !== "all" ||
              voltageFilter !== "all" ||
              (hasPricedProducts && priceRange !== "all") ||
              sort !== "latest") && (
              <div className="pt-2 border-t border-hb-border">
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex items-center gap-1.5 px-2 text-hb-xs font-medium text-hb-text-muted hover:text-hb-ink underline underline-offset-4 rounded-sm cursor-pointer [touch-action:manipulation] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-hb-ink/40"
                >
                  <span>전체 필터 초기화</span>
                </button>
              </div>
            )}
          </aside>

          {/* 우측 메인 카탈로그 영역 */}
          <div ref={catalogTopRef} className="min-w-0">
            {/* 단일 미니멀 툴바 (총 수량 + 정렬 + 카드/스펙표 전환) */}
            <div className="flex items-center justify-between gap-2 sm:gap-3 pb-3.5 border-b border-hb-border">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 min-w-0">
                <p className="text-hb-xs sm:text-hb-sm text-hb-text-secondary whitespace-nowrap tabular-nums">
                  {isLoading ? (
                    "상품 목록을 불러오는 중..."
                  ) : (
                    <>
                      총{" "}
                      <strong className="text-hb-ink font-semibold tabular-nums">
                        {filteredProducts.length}
                      </strong>
                      건
                    </>
                  )}
                </p>
                {!isLoading && filteredProducts.length > 0 && (
                  <p className="hidden md:block text-hb-xs text-hb-text-muted truncate">
                    여러 대·업소 구매는 카드의{" "}
                    <strong className="font-semibold text-hb-ink">
                      + 견적 담기
                    </strong>
                    로 모아 한 번에 문의하세요
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {/* 정렬 셀렉트 */}
                <div className="relative inline-flex h-9 items-center gap-1.5 rounded-lg border border-hb-border bg-white px-3 text-hb-xs font-medium text-hb-ink hover:border-hb-border-strong transition-colors has-[select:focus-visible]:border-hb-ink has-[select:focus-visible]:ring-2 has-[select:focus-visible]:ring-hb-ink">
                  <span aria-hidden="true" className="whitespace-nowrap">
                    {SORT_OPTION_LABELS[effectiveSort]}
                  </span>
                  <Icon
                    d={ICON.down}
                    className="w-3.5 h-3.5 text-hb-text-muted shrink-0"
                  />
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
                    className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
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

                {/* 카드 / 스펙 표 전환 버튼 */}
                <div
                  role="group"
                  aria-label="매물 표시 방식"
                  className="inline-flex items-center rounded-lg border border-hb-border bg-white p-0.5"
                >
                  <button
                    type="button"
                    aria-pressed={viewMode === "card"}
                    onClick={() => {
                      setViewMode("card");
                      trackEvent("gallery_view_mode", { mode: "card" });
                    }}
                    className={`inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-hb-xs transition-colors cursor-pointer [touch-action:manipulation] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink ${
                      viewMode === "card"
                        ? "bg-hb-ink text-white font-semibold"
                        : "font-medium text-hb-text-muted hover:text-hb-ink"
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
                    className={`inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-hb-xs transition-colors cursor-pointer [touch-action:manipulation] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink ${
                      viewMode === "table"
                        ? "bg-hb-ink text-white font-semibold"
                        : "font-medium text-hb-text-muted hover:text-hb-ink"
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
                    className={`px-3 h-9 rounded-lg text-hb-xs font-semibold border transition-colors flex items-center gap-1.5 cursor-pointer [touch-action:manipulation] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink ${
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

            <div className="mt-4">
              {/* 데스크톱 카테고리 세부 유형 캡슐 필터 */}
              {desktopSubTypeOptions.length > 0 && (
                <div
                  role="tablist"
                  aria-label={`${activeCategoryLabel} 세부 유형 선택`}
                  className="hidden lg:flex flex-wrap items-center gap-1.5 mb-4"
                >
                  {desktopSubTypeOptions.map((opt) => {
                    const isSelected = subTypeFilter === opt.value;
                    const count = subTypeCounts[opt.value] ?? 0;

                    return (
                      <button
                        key={opt.value}
                        type="button"
                        role="tab"
                        aria-selected={isSelected}
                        onClick={() => handleSelectSubType(opt.value)}
                        className={`inline-flex items-center gap-1.5 h-8 rounded-full px-3.5 text-hb-xs whitespace-nowrap transition-[background-color,border-color,color,transform] duration-150 cursor-pointer [touch-action:manipulation] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink focus-visible:ring-offset-1 active:scale-[0.98] ${
                          isSelected
                            ? "bg-hb-ink text-white border border-hb-ink font-semibold shadow-2xs"
                            : "bg-white text-hb-text-secondary border border-hb-border font-medium hover:border-hb-border-strong hover:text-hb-ink"
                        }`}
                      >
                        <span>{opt.label}</span>
                        <span
                          className={`tabular-nums ${
                            isSelected ? "text-white/75" : "text-hb-text-muted"
                          }`}
                        >
                          {count}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              <CategoryNoticeGuideBanner
                category={activeCategory}
                variant="banner"
                className="mb-4"
              />

              <p role="status" className="sr-only">
                {sortStatusMessage}
              </p>

              {isLoading ? (
                <div
                  className="hb-product-grid hb-product-grid-minimal grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4"
                  aria-hidden="true"
                >
                  {Array.from({ length: 8 }).map((_, idx) => (
                    <div
                      key={`sk-${idx}`}
                      className="animate-pulse overflow-hidden rounded-2xl bg-white shadow-card ring-1 ring-hb-ink/5"
                    >
                      <div className="aspect-[4/5] w-full bg-hb-warm" />
                      <div className="px-3 pt-2.5 pb-3 sm:px-4 sm:pt-3 sm:pb-3.5">
                        <div className="h-3 w-14 rounded bg-hb-surface-muted" />
                        <div className="mt-2 h-4 w-4/5 rounded bg-hb-surface-muted" />
                        <div className="mt-2 h-3 w-3/5 rounded bg-hb-surface-muted" />
                        <div className="mt-4 flex items-center justify-between">
                          <div className="h-4 w-20 rounded bg-hb-surface-muted" />
                          <div className="h-7 w-7 rounded-full bg-hb-surface-muted" />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : loadError ? (
                <div className="hb-card-elevated rounded-2xl py-16 px-6 text-center">
                  <p className="text-hb-ink text-hb-lg font-semibold">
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
                      onClick={() =>
                        trackEvent("click_tel_consult", {
                          location: "gallery_error_fallback",
                        })
                      }
                      className="hb-btn-outline h-11 px-5 text-hb-sm tabular-nums"
                    >
                      <Icon d={ICON.phone} className="w-4 h-4 text-hb-brand-text" />
                      <span>전화 문의 ({STORE.tel})</span>
                    </a>
                  </div>
                </div>
              ) : filteredProducts.length === 0 ? (
                <div className="hb-card-elevated rounded-2xl py-16 px-6 text-center">
                  <p className="text-hb-ink text-hb-lg font-semibold break-keep">
                    {search.trim()
                      ? `'${search.trim()}' 검색 조건에 맞는 등록 매물이 없습니다.`
                      : "선택하신 필터 조건에 맞는 상품이 없습니다."}
                  </p>
                  <p className="mt-2 text-hb-text-secondary text-hb-sm max-w-lg mx-auto break-keep">
                    중촌동 직영 매장에는 온라인에 미처 올리지 못한 대기 매물이 많습니다. 찾으시는 품목을 문의해 주시면 창고 재고를 바로 확인해 드립니다.
                  </p>
                  <div className="mt-6 flex flex-wrap justify-center gap-2.5">
                    <button
                      type="button"
                      onClick={resetFilters}
                      className="hb-btn-outline h-11 px-5 text-hb-sm cursor-pointer"
                    >
                      전체 필터 초기화
                    </button>
                    <Link
                      href={`/inquiry?write=1&type=${encodeURIComponent(
                        activeCategory === "업소용기기" ? "대량·업소용 상담" : "구매 문의"
                      )}&title=${encodeURIComponent(
                        `[미등록 재고문의] ${
                          search.trim() || activeCategoryLabel
                        } 매물 재고 확인 부탁드립니다`
                      )}`}
                      className="hb-btn-primary h-11 px-6 text-hb-sm"
                    >
                      <Icon d={ICON.pen} className="w-4 h-4" />
                      <span>
                        &lsquo;{search.trim() || activeCategoryLabel}&rsquo; 미등록 재고 문의
                      </span>
                    </Link>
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
                    <div className="hb-product-grid hb-product-grid-minimal grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4">
                      {displayedProducts.map((product, idx) => (
                        <ProductCard
                          key={product.id}
                          product={product}
                          eager={idx < 4}
                          variant="minimal"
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
                    <div className="mt-10 text-center">
                      <button
                        type="button"
                        onClick={() => setVisibleLimit((prev) => prev + PAGE_STEP)}
                        className="inline-flex h-11 items-center justify-center gap-2 rounded-full border border-hb-border-strong bg-white px-7 text-hb-sm font-semibold text-hb-ink hover:border-hb-ink hover:bg-hb-surface-muted active:scale-[0.98] transition-colors cursor-pointer [touch-action:manipulation] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink focus-visible:ring-offset-2 tabular-nums"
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
            </div>

            {/* 하단 미등록 매장 재고 및 맞춤 사양 문의 카드 */}
            <div className="mt-12 hb-card-elevated rounded-2xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-5">
              <div>
                <span className="hb-eyebrow">미등록 매장 재고 문의</span>
                <h2 className="mt-1.5 text-hb-xl font-semibold text-hb-ink tracking-[-0.02em] break-keep">
                  찾으시는 모델이나 용량·수량이 목록에 없으신가요?
                </h2>
                <p className="mt-1.5 text-hb-sm text-hb-text-secondary leading-relaxed break-keep">
                  중촌동 매장에는 세척·점검을 마치고 아직 홈페이지에 업로드되지 않은 가전과 업소용 주방설비가 상시 대기 중입니다.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <a
                  href={telHref(STORE.tel)}
                  onClick={() =>
                    trackEvent("click_tel_consult", {
                      location: "gallery_unlisted_card",
                    })
                  }
                  className="hb-btn-primary h-11 px-5 text-hb-sm whitespace-nowrap tabular-nums"
                >
                  <Icon d={ICON.phone} className="w-4 h-4 text-hb-orange-light" />
                  <span>전화 재고 문의 ({STORE.tel})</span>
                </a>
                <a
                  href={STORE.kakaoChat}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() =>
                    trackEvent("click_kakao_consult", {
                      location: "gallery_unlisted_card",
                    })
                  }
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
          key={selectedProduct.id}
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
        <div className="rounded-t-2xl sm:rounded-2xl border border-hb-border bg-white p-5 sm:p-6 space-y-5 shadow-floating">
          <div className="flex items-center justify-between border-b border-hb-border pb-3.5">
            <h2 className="text-hb-base font-semibold text-hb-ink">
              상세 필터 · 정렬
            </h2>
            <button
              type="button"
              onClick={() => setMobileFilterOpen(false)}
              aria-label="필터 닫기"
              className="grid h-9 w-9 place-items-center rounded-lg border border-hb-border bg-hb-canvas text-hb-ink hover:bg-hb-warm transition-colors cursor-pointer [touch-action:manipulation] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink"
            >
              <Icon d={ICON.close} className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="gallery-brand-mobile"
                className="block text-hb-xs font-medium text-hb-text-muted"
              >
                브랜드
              </label>
              <select
                id="gallery-brand-mobile"
                name="gallery-brand-mobile"
                value={brandFilter}
                onChange={(e) => {
                  const nextBrand = e.target.value;
                  setBrandFilter(nextBrand);
                  setVisibleLimit(PAGE_STEP);
                  announceGalleryUpdate({
                    brandFilter: nextBrand,
                    prefix:
                      nextBrand === "all"
                        ? "전체 브랜드"
                        : `브랜드: ${nextBrand}`,
                  });
                }}
                className="w-full h-11 px-3.5 rounded-lg border border-hb-border bg-hb-canvas text-hb-sm font-medium text-hb-ink focus:border-hb-ink focus:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink/10 tabular-nums"
              >
                {visibleBrandOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label} ({opt.count})
                  </option>
                ))}
              </select>
            </div>

            {showPyeongFilter && (
              <div className="space-y-1.5">
                <label
                  htmlFor="gallery-pyeong-mobile"
                  className="block text-hb-xs font-medium text-hb-text-muted"
                >
                  {pyeongHeading} (표기 {pyeongLabeledCount}건)
                </label>
                <select
                  id="gallery-pyeong-mobile"
                  name="gallery-pyeong-mobile"
                  value={pyeongFilter}
                  onChange={(e) => {
                    const nextPyeong = e.target.value as PyeongRangeOption;
                    const nextBox = nextPyeong !== "all" ? "all" : boxFilter;
                    setPyeongFilter(nextPyeong);
                    if (nextPyeong !== "all" && boxFilter !== "all") {
                      setBoxFilter("all");
                    }
                    setVisibleLimit(PAGE_STEP);
                    const pyeongLabel =
                      visiblePyeongOptions.find((opt) => opt.value === nextPyeong)
                        ?.label ?? "전체 평수";
                    announceGalleryUpdate({
                      pyeongRange: nextPyeong,
                      boxSize: nextBox,
                      prefix: `${pyeongHeading}: ${pyeongLabel}`,
                    });
                  }}
                  className="w-full h-11 px-3.5 rounded-lg border border-hb-border bg-hb-canvas text-hb-sm font-medium text-hb-ink focus:border-hb-ink focus:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink/10 tabular-nums"
                >
                  {visiblePyeongOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.value === "all"
                        ? `${opt.label} (표기 ${pyeongLabeledCount}건)`
                        : `${opt.label} (${pyeongCounts[opt.value]})`}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {showBoxFilter && (
              <div className="space-y-1.5">
                <label
                  htmlFor="gallery-box-mobile"
                  className="block text-hb-xs font-medium text-hb-text-muted"
                >
                  {boxHeading} (표기 {boxLabeledCount}건)
                </label>
                <select
                  id="gallery-box-mobile"
                  name="gallery-box-mobile"
                  value={boxFilter}
                  onChange={(e) => {
                    const nextBox = e.target.value;
                    const nextPyeong = nextBox !== "all" ? "all" : pyeongFilter;
                    setBoxFilter(nextBox);
                    if (nextBox !== "all" && pyeongFilter !== "all") {
                      setPyeongFilter("all");
                    }
                    setVisibleLimit(PAGE_STEP);
                    announceGalleryUpdate({
                      boxSize: nextBox,
                      pyeongRange: nextPyeong,
                      prefix:
                        nextBox === "all"
                          ? "전체 규격"
                          : nextBox === "none"
                          ? `${boxHeading}: 기타 · 미표기`
                          : `${boxHeading}: ${nextBox}박스`,
                    });
                  }}
                  className="w-full h-11 px-3.5 rounded-lg border border-hb-border bg-hb-canvas text-hb-sm font-medium text-hb-ink focus:border-hb-ink focus:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink/10 tabular-nums"
                >
                  {visibleBoxOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.value === "all"
                        ? `${opt.label} (표기 ${boxLabeledCount}건)`
                        : `${opt.label} (${opt.count})`}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {showCapacityFilter && (
              <div className="space-y-1.5">
                <label
                  htmlFor="gallery-capacity-mobile"
                  className="block text-hb-xs font-medium text-hb-text-muted"
                >
                  {capacityHeading} (표기 {capacityLabeledCount}건)
                </label>
                <select
                  id="gallery-capacity-mobile"
                  name="gallery-capacity-mobile"
                  value={capacityFilter}
                  onChange={(e) => {
                    const nextCap = e.target.value as CapacityRangeOption;
                    setCapacityFilter(nextCap);
                    setVisibleLimit(PAGE_STEP);
                    announceGalleryUpdate({
                      capacityRange: nextCap,
                      prefix: `${capacityHeading}: ${getCapacityOptionLabel(
                        activeCategory,
                        nextCap
                      )}`,
                    });
                  }}
                  className="w-full h-11 px-3.5 rounded-lg border border-hb-border bg-hb-canvas text-hb-sm font-medium text-hb-ink focus:border-hb-ink focus:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink/10 tabular-nums"
                >
                  {capacityOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label} ({capacityCounts[opt.value]})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {showVoltageFilter && (
              <div className="space-y-1.5">
                <label
                  htmlFor="gallery-voltage-mobile"
                  className="block text-hb-xs font-medium text-hb-text-muted"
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
                  className="w-full h-11 px-3.5 rounded-lg border border-hb-border bg-hb-canvas text-hb-sm font-medium text-hb-ink focus:border-hb-ink focus:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink/10 tabular-nums"
                >
                  {VOLTAGE_FILTER_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label} ({voltageCounts[opt.value]})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {hasPricedProducts && (
              <div className="space-y-1.5">
                <label
                  htmlFor="gallery-price-mobile"
                  className="block text-hb-xs font-medium text-hb-text-muted"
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
                  className="w-full h-11 px-3.5 rounded-lg border border-hb-border bg-hb-canvas text-hb-sm font-medium text-hb-ink focus:border-hb-ink focus:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink/10"
                >
                  {PRICE_RANGE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="space-y-1.5">
              <label
                htmlFor="gallery-sort-mobile"
                className="block text-hb-xs font-medium text-hb-text-muted"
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
                className="w-full h-11 px-3.5 rounded-lg border border-hb-border bg-hb-canvas text-hb-sm font-medium text-hb-ink focus:border-hb-ink focus:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink/10"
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

          <div className="grid grid-cols-3 gap-2.5 pt-2 border-t border-hb-border">
            <button
              type="button"
              onClick={() => {
                resetFilters();
                setMobileFilterOpen(false);
              }}
              className="hb-btn-outline h-11 text-hb-sm font-semibold col-span-1 cursor-pointer"
            >
              초기화
            </button>
            <button
              type="button"
              onClick={() => setMobileFilterOpen(false)}
              className="hb-btn-primary h-11 text-hb-sm font-semibold col-span-2 cursor-pointer tabular-nums"
            >
              {filteredProducts.length}건 결과 보기
            </button>
          </div>
        </div>
      </Modal>
      <Suspense fallback={null}>
        <GalleryQuerySync onQueryKeyChange={handleQueryKeyChange} />
      </Suspense>
    </div>
  );
}

export default function GalleryPage() {
  return <GalleryPageContent />;
}