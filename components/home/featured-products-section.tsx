// 파일 경로: components/home/featured-products-section.tsx
"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import {
  hasProductPrice,
  normalizeProductCategory,
  STORE,
  telHref,
  trackEvent,
  triggerQuickInquiry,
} from "../../lib/site";
import { matchProductBrandLabel } from "../../lib/product-card-meta";
import { Icon, ICON } from "../../lib/icons";
import { useQuoteBasket } from "../../lib/ui";
import { ProductCard, type ProductItem } from "../products/product-card";
import { type ShowroomCategoryItem } from "./category-pictogram-bar";
import {
  HOME_QUICK_SEARCH_KEYWORDS,
  buildHomeGallerySearchHref,
  filterHomeShowroomProducts,
} from "../../lib/home-showroom-filter";

const ProductCompareModal = dynamic(
  () =>
    import("../products/product-compare-modal").then(
      (m) => m.ProductCompareModal
    ),
  { ssr: false }
);

type QuickConditionKey = "all" | "under30" | "under50" | "home" | "biz";

const INITIAL_DISPLAY_LIMIT = 12;

function matchesQuickCondition(
  product: ProductItem,
  condition: QuickConditionKey
): boolean {
  if (condition === "all") return true;
  if (condition === "under30") {
    return hasProductPrice(product.price) && (product.price ?? 0) <= 300000;
  }
  if (condition === "under50") {
    return hasProductPrice(product.price) && (product.price ?? 0) <= 500000;
  }
  const cat = normalizeProductCategory(product.category);
  if (condition === "biz") return cat === "업소용기기";
  return cat !== "업소용기기";
}

export function FeaturedProductsSection({
  products,
  loading,
  error,
  onRetry,
  selectedCategory,
  onResetCategory,
  searchQuery = "",
  onSearchQueryChange,
  onResetSearch,
  embedded = false,
}: {
  products: ProductItem[];
  loading: boolean;
  error: boolean;
  onRetry: () => void;
  selectedCategory?: ShowroomCategoryItem;
  onResetCategory?: () => void;
  searchQuery?: string;
  onSearchQueryChange?: (q: string) => void;
  onResetSearch?: () => void;
  embedded?: boolean;
}) {
  const currentCategoryKey = selectedCategory?.key || "all";
  const trimmedSearch = searchQuery.trim();
  const [quickCondition, setQuickCondition] =
    useState<QuickConditionKey>("all");
  const [selectedBrand, setSelectedBrand] = useState<string>("all");

  const filterSignature = `${currentCategoryKey}::${trimmedSearch}::${quickCondition}::${selectedBrand}`;
  const [prevFilterSignature, setPrevFilterSignature] =
    useState(filterSignature);
  const [visibleCount, setVisibleCount] = useState(INITIAL_DISPLAY_LIMIT);
  const [compareOpen, setCompareOpen] = useState(false);

  const basketItems = useQuoteBasket();

  if (prevFilterSignature !== filterSignature) {
    setPrevFilterSignature(filterSignature);
    setVisibleCount(INITIAL_DISPLAY_LIMIT);
  }

  const baseFilteredProducts = useMemo(
    () =>
      filterHomeShowroomProducts(products, {
        selectedCategory,
        searchQuery: trimmedSearch,
      }),
    [products, selectedCategory, trimmedSearch]
  );

  // 실제 재고가 있는 조건 탭만 노출 (빈 탭 방지)
  const conditionTabs = useMemo(() => {
    const candidates: Array<{ key: QuickConditionKey; label: string }> = [
      { key: "all", label: "전체" },
      { key: "under30", label: "30만원 이하" },
      { key: "under50", label: "50만원 이하" },
      { key: "home", label: "가정용" },
      { key: "biz", label: "업소용" },
    ];
    return candidates
      .map((item) => ({
        ...item,
        count:
          item.key === "all"
            ? baseFilteredProducts.length
            : baseFilteredProducts.filter((p) =>
                matchesQuickCondition(p, item.key)
              ).length,
      }))
      .filter((item) => item.key === "all" || item.count > 0);
  }, [baseFilteredProducts]);

  // 실제 재고에서 상위 취급 브랜드 동적 집계
  const topBrands = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of baseFilteredProducts) {
      const brand = matchProductBrandLabel(p.title);
      if (!brand) continue;
      counts.set(brand, (counts.get(brand) ?? 0) + 1);
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([brand, count]) => ({ brand, count }));
  }, [baseFilteredProducts]);

  const activeCondition: QuickConditionKey = conditionTabs.some(
    (t) => t.key === quickCondition
  )
    ? quickCondition
    : "all";

  const activeBrand =
    selectedBrand === "all" || topBrands.some((b) => b.brand === selectedBrand)
      ? selectedBrand
      : "all";

  const filteredProducts = useMemo(
    () =>
      baseFilteredProducts.filter((p) => {
        if (!matchesQuickCondition(p, activeCondition)) return false;
        if (activeBrand !== "all") {
          return matchProductBrandLabel(p.title) === activeBrand;
        }
        return true;
      }),
    [baseFilteredProducts, activeCondition, activeBrand]
  );

  const displayedProducts = useMemo(
    () => filteredProducts.slice(0, visibleCount),
    [filteredProducts, visibleCount]
  );

  const hasAnyActiveFilter =
    currentCategoryKey !== "all" ||
    trimmedSearch.length > 0 ||
    activeCondition !== "all" ||
    activeBrand !== "all";

  const resetAllFilters = () => {
    setQuickCondition("all");
    setSelectedBrand("all");
    setVisibleCount(INITIAL_DISPLAY_LIMIT);
    onResetCategory?.();
    onResetSearch?.();
  };

  const activeCategoryTitle =
    selectedCategory && selectedCategory.key !== "all"
      ? `${selectedCategory.label} 실매물`
      : "전시장 실매물";

  const galleryHref = buildHomeGallerySearchHref({
    baseHref: selectedCategory?.href || "/gallery",
    searchQuery: trimmedSearch,
    view: "card",
  });
  const tableViewHref = buildHomeGallerySearchHref({
    baseHref: selectedCategory?.href || "/gallery",
    searchQuery: trimmedSearch,
    view: "table",
  });

  const Wrapper = embedded ? "div" : "section";

  return (
    <Wrapper
      id="featured-products-section"
      aria-labelledby="featured-heading"
      className={
        embedded
          ? "bg-hb-canvas pt-10 pb-14 sm:pt-12 sm:pb-18"
          : "scroll-mt-20 border-b border-hb-border bg-hb-canvas py-10 sm:py-14"
      }
    >
      <div className="hb-container">
        {/* 상단 타이틀 + 전체 보기·스펙 일람표 */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between pb-4 border-b border-hb-border">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
              <h2
                id="featured-heading"
                className="font-display text-hb-2xl sm:text-hb-3xl font-semibold tracking-[-0.025em] text-hb-ink"
              >
                {selectedCategory && selectedCategory.key !== "all" ? (
                  activeCategoryTitle
                ) : (
                  <>
                    중고가전 <span className="hb-heading-accent">실매물</span>
                  </>
                )}
              </h2>
              {trimmedSearch && (
                <span className="text-hb-sm font-medium text-hb-text-muted tabular-nums">
                  &lsquo;{trimmedSearch}&rsquo; {filteredProducts.length}건
                </span>
              )}
              {hasAnyActiveFilter && (
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="inline-flex h-8 items-center rounded-lg border border-hb-border-strong bg-white px-3 text-hb-xs font-medium text-hb-text-secondary hover:border-hb-ink hover:text-hb-ink transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation]"
                >
                  필터 초기화
                </button>
              )}
            </div>
            {(!selectedCategory || selectedCategory.key === "all") && (
              <p className="mt-1 text-hb-sm text-hb-text-muted break-keep">
                고압세척과 작동 점검을 마친 가정용·업소용 중고가전 실매물을 직접 확인하세요.
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Link
              href={tableViewHref}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-hb-border-strong bg-white px-3.5 text-hb-xs sm:text-hb-sm font-medium text-hb-ink hover:border-hb-ink transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation]"
            >
              <Icon d={ICON.list} className="w-3.5 h-3.5 text-hb-brand-text" />
              <span>스펙 일람표</span>
            </Link>
            <Link
              href={galleryHref}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-hb-ink hover:bg-hb-navy-hover text-white px-4 text-hb-xs sm:text-hb-sm font-semibold transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink focus-visible:ring-offset-2 [touch-action:manipulation]"
            >
              <span>전체 제품 목록</span>
              <Icon d={ICON.arrow} className="w-3.5 h-3.5 text-white/80" />
            </Link>
          </div>
        </div>

        {/* 쇼룸 필터 바 (조건 세그먼트 · 자주 찾는 품목 · 브랜드) */}
        {!loading && !error && (
          <div className="mt-4 space-y-3">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              {/* 조건 세그먼트 탭 */}
              <div
                role="tablist"
                aria-label="조건별 빠른 필터"
                className="inline-flex flex-wrap items-center gap-1 self-start rounded-xl bg-white p-1 ring-1 ring-hb-ink/5"
              >
                {conditionTabs.map((tab) => {
                  const isActive = activeCondition === tab.key;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setQuickCondition(tab.key)}
                      className={`h-8 rounded-lg px-3 text-hb-xs transition-[background-color,color,transform] duration-150 active:scale-[0.98] cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation] ${
                        isActive
                          ? "bg-hb-ink text-white font-semibold"
                          : "text-hb-text-secondary font-medium hover:bg-hb-canvas/70 hover:text-hb-ink"
                      }`}
                    >
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* 자주 찾는 품목 텍스트 칩 */}
              {onSearchQueryChange && (
                <div className="flex items-center gap-1 overflow-x-auto scrollbar-none pb-0.5">
                  <span className="text-hb-xs font-medium text-hb-text-muted shrink-0 mr-1.5">
                    자주 찾는 품목
                  </span>
                  {HOME_QUICK_SEARCH_KEYWORDS.map((kw) => {
                    const isActive = trimmedSearch === kw;
                    return (
                      <button
                        key={kw}
                        type="button"
                        onClick={() => {
                          onResetCategory?.();
                          onSearchQueryChange(isActive ? "" : kw);
                        }}
                        className={`h-8 shrink-0 rounded-lg px-2.5 text-hb-xs transition-[background-color,color,transform] duration-150 active:scale-[0.98] cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation] ${
                          isActive
                            ? "bg-hb-ink text-white font-semibold"
                            : "bg-transparent text-hb-text-secondary font-medium hover:bg-white hover:text-hb-ink"
                        }`}
                      >
                        {kw}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* 브랜드 텍스트 탭 스트립 (실제 재고 보유 브랜드만 노출) */}
            {topBrands.length >= 2 && (
              <div className="flex items-center gap-1 overflow-x-auto scrollbar-none pt-3 border-t border-hb-border/70 pb-0.5">
                <span className="text-hb-xs font-medium text-hb-text-muted shrink-0 mr-1.5">
                  브랜드
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedBrand("all")}
                  className={`h-7 shrink-0 rounded-lg px-2.5 text-hb-xs transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation] ${
                    activeBrand === "all"
                      ? "bg-hb-ink text-white font-semibold"
                      : "bg-transparent text-hb-text-secondary font-medium hover:bg-white hover:text-hb-ink"
                  }`}
                >
                  전체
                </button>
                {topBrands.map(({ brand }) => {
                  const isSelected = activeBrand === brand;
                  return (
                    <button
                      key={brand}
                      type="button"
                      onClick={() =>
                        setSelectedBrand(isSelected ? "all" : brand)
                      }
                      className={`h-7 shrink-0 rounded-lg px-2.5 text-hb-xs transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation] ${
                        isSelected
                          ? "bg-hb-ink text-white font-semibold"
                          : "bg-transparent text-hb-text-secondary font-medium hover:bg-white hover:text-hb-ink"
                      }`}
                    >
                      <span>{brand}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* 셀프견적함에 매물을 담았을 때 노출되는 연동 툴바 */}
        {!loading && !error && basketItems.length > 0 && (
          <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between rounded-xl bg-white ring-1 ring-hb-ink/5 shadow-2xs px-4 py-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="grid h-7 w-7 place-items-center rounded-lg bg-hb-ink text-hb-orange-light shrink-0">
                <Icon d={ICON.columns} className="w-3.5 h-3.5" />
              </span>
              <p className="text-hb-xs sm:text-hb-sm font-medium text-hb-ink truncate">
                셀프견적함에{" "}
                <span className="font-semibold text-hb-brand-text tabular-nums">
                  {basketItems.length}종
                </span>
                이 담겼습니다
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  trackEvent("compare_products", {
                    count: basketItems.length,
                    location: "home_featured_bar",
                  });
                  setCompareOpen(true);
                }}
                className="hb-btn-outline h-9 px-3 text-hb-xs font-medium whitespace-nowrap cursor-pointer bg-white"
              >
                <Icon
                  d={ICON.columns}
                  className="w-3.5 h-3.5 text-hb-brand-text"
                />
                <span>스펙 비교 ({Math.min(basketItems.length, 3)})</span>
              </button>
              <Link
                href="/quote"
                className="hb-btn-accent h-9 px-3.5 text-hb-xs font-semibold whitespace-nowrap"
              >
                <Icon d={ICON.fileText} className="w-3.5 h-3.5" />
                <span>셀프견적으로 이동</span>
                <Icon d={ICON.right} className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        )}

        {/* 로딩 스켈레톤 */}
        {loading ? (
          <div
            className="hb-product-grid hb-product-grid-minimal mt-6 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4"
            aria-hidden="true"
          >
            {Array.from({ length: 8 }).map((_, idx) => (
              <div
                key={idx}
                className="animate-pulse overflow-hidden rounded-2xl bg-white shadow-card ring-1 ring-hb-ink/5"
              >
                <div className="aspect-[4/5] w-full bg-hb-warm" />
                <div className="px-3.5 pt-3.5 pb-3.5 sm:px-5 sm:pt-4 sm:pb-4">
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
        ) : error ? (
          <div className="mt-5 rounded-2xl bg-white ring-1 ring-hb-ink/5 shadow-card p-8 sm:p-10 text-center">
            <p className="text-hb-base font-semibold text-hb-ink">
              상품 목록을 불러오지 못했습니다.
            </p>
            <p className="mt-1.5 text-hb-sm text-hb-text-secondary">
              잠시 후 다시 시도하시거나 전화로 재고를 문의해 주세요.
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={onRetry}
                className="hb-btn-primary h-11 px-5 text-hb-sm active:scale-[0.98] cursor-pointer"
              >
                다시 불러오기
              </button>
              <a
                href={telHref(STORE.tel)}
                className="hb-btn-outline h-11 px-5 text-hb-sm active:scale-[0.98] tabular-nums"
              >
                <Icon d={ICON.phone} className="w-4 h-4 text-hb-brand-text" />
                <span>전화 문의 ({STORE.tel})</span>
              </a>
            </div>
          </div>
        ) : displayedProducts.length === 0 ? (
          <div className="mt-5 flex flex-col items-start justify-between gap-6 rounded-2xl bg-white ring-1 ring-hb-ink/5 shadow-card p-6 sm:p-8 sm:flex-row sm:items-center">
            <div>
              <p className="text-hb-lg font-semibold text-hb-ink break-keep">
                {trimmedSearch
                  ? `'${trimmedSearch}' 조건에 맞는 온라인 등록 매물이 없습니다.`
                  : "선택하신 조건에 해당하는 온라인 등록 매물이 없습니다."}
              </p>
              <p className="mt-1 text-hb-sm text-hb-text-secondary break-keep">
                매장에는 온라인 미등록 가전과 주방설비가 상시 전시되어 있습니다. 찾으시는 품목을 알려주시면 바로 확인해 드립니다.
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5 shrink-0">
              {hasAnyActiveFilter && (
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="hb-btn-outline h-11 px-4 text-hb-sm font-semibold cursor-pointer active:scale-[0.98]"
                >
                  조건 초기화
                </button>
              )}
              {trimmedSearch ? (
                <button
                  type="button"
                  onClick={() =>
                    triggerQuickInquiry({
                      type: "구매 문의",
                      productTitle: `[재고 문의] ${trimmedSearch}`,
                    })
                  }
                  className="hb-btn-primary h-11 px-5 text-hb-sm font-semibold cursor-pointer active:scale-[0.98]"
                >
                  <Icon
                    d={ICON.chat}
                    className="w-4 h-4 text-hb-orange-light"
                  />
                  <span>매장 재고 문의</span>
                </button>
              ) : (
                <a
                  href={telHref(STORE.tel)}
                  className="hb-btn-primary h-11 px-5 text-hb-sm active:scale-[0.98]"
                >
                  <Icon d={ICON.phone} className="w-4 h-4" /> 전화로 재고 확인
                </a>
              )}
            </div>
          </div>
        ) : (
          <>
            <div className="hb-product-grid hb-product-grid-minimal mt-6 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
              {displayedProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  variant="minimal"
                />
              ))}
            </div>

            <div className="mt-10 flex flex-wrap items-center justify-center gap-2.5">
              {filteredProducts.length > visibleCount && (
                <button
                  type="button"
                  onClick={() => setVisibleCount((prev) => prev + 12)}
                  className="inline-flex h-11 items-center gap-1.5 rounded-lg border border-hb-border-strong bg-white px-5 text-hb-sm font-medium text-hb-ink hover:border-hb-ink transition-colors cursor-pointer active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation]"
                >
                  <span>매물 더보기</span>
                  <Icon d={ICON.down} className="w-4 h-4" />
                </button>
              )}
              <Link
                href={galleryHref}
                className="inline-flex h-11 items-center gap-1.5 rounded-lg bg-hb-ink hover:bg-hb-navy-hover text-white px-6 text-hb-sm font-semibold transition-colors active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink focus-visible:ring-offset-2 [touch-action:manipulation]"
              >
                <span>전체 제품 목록 보기</span>
                <Icon d={ICON.arrow} className="w-4 h-4 text-white/80" />
              </Link>
            </div>
          </>
        )}
      </div>

      {compareOpen && (
        <ProductCompareModal
          open={compareOpen}
          onClose={() => setCompareOpen(false)}
          items={basketItems}
        />
      )}
    </Wrapper>
  );
}
