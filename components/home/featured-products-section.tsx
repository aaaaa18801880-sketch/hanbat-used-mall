// 파일 경로: components/home/featured-products-section.tsx
"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import {
  getCategoryWarrantyInfo,
  isProductSold,
  STORE,
  telHref,
  trackEvent,
  triggerQuickInquiry,
} from "../../lib/site";
import { Icon, ICON } from "../../lib/icons";
import { useQuoteBasket } from "../../lib/ui";
import {
  ProductCard,
  type ProductItem,
} from "../products/product-card";
import {
  type ShowroomCategoryItem,
} from "./category-pictogram-bar";
import {
  buildHomeGallerySearchHref,
  filterHomeShowroomProducts,
} from "../../lib/home-showroom-filter";
import {
  ModernApplianceIcon,
  type ModernIconType,
} from "../ui/modern-icons";

const ProductCompareModal = dynamic(
  () =>
    import("../products/product-compare-modal").then(
      (m) => m.ProductCompareModal
    ),
  { ssr: false }
);

interface CategoryQualityFact {
  badge: string;
  headline: string;
  points: [string, string, string];
  icon: ModernIconType;
}

const AIRCON_WARRANTY = getCategoryWarrantyInfo("에어컨/냉난방기");
const MAJOR_WARRANTY = getCategoryWarrantyInfo("냉장고");

const CATEGORY_QUALITY_FACTS: Record<string, CategoryQualityFact> = {
  aircon: {
    badge: "에어컨·냉난방기 출고 기준",
    headline: "고압세척 정리 · 실내외기 1:1 세트 구성 및 가스 누설·냉방 작동 점검",
    points: [
      "필터·열교환기 및 외관 고압세척 완료",
      "가스 누설 여부 및 냉방 작동 점검",
      AIRCON_WARRANTY.compactLabel,
    ],
    icon: "aircon",
  },
  fridge: {
    badge: "냉장고·김치냉장고 출고 기준",
    headline: "내부 선반·도어패킹 세척 · 배송 전 냉장·냉동 작동 점검",
    points: [
      "선반·야채칸·도어패킹 깔끔 세척 완료",
      "배송 전 냉장·냉동 냉기 작동 점검",
      MAJOR_WARRANTY.compactLabel,
    ],
    icon: "fridge",
  },
  washer: {
    badge: "세탁기·건조기 출고 기준",
    headline: "내·외부 고압세척 · 배송 전 급배수 및 탈수 작동 점검",
    points: [
      "내부·거름망·외관 고압세척 완료",
      "배송 전 급수·배수 및 탈수 작동 점검",
      MAJOR_WARRANTY.compactLabel,
    ],
    icon: "washer",
  },
  small: {
    badge: "TV·소형가전 출고 기준",
    headline: "화면 출력 · 단자 연결 및 전원 작동 상태 확인 후 출고",
    points: [
      "화면 출력 및 외관 상태 실물 확인",
      "단자 입출력 및 리모컨·전원 작동 점검",
      "품목별 출고 확인 및 직영 A/S 상담 지원",
    ],
    icon: "small",
  },
  bizFridge: {
    badge: "업소용 냉장설비 출고 기준",
    headline: "업소용 냉장·냉동 설비 고압세척 및 배송 전 냉각 작동 점검",
    points: [
      "내·외부 고압세척 및 냉각 작동 점검",
      "식당·카페 바로 투입 가능한 정리 상태",
      "사업자 전자세금계산서 발행 및 직배송",
    ],
    icon: "biz-fridge",
  },
  showcase: {
    badge: "쇼케이스 출고 기준",
    headline: "유리 도어·선반 세척 및 배송 전 냉각·조명 작동 점검",
    points: [
      "도어 유리 열선 및 내부 조명 작동 확인",
      "배송 전 냉각 작동 및 온도 도달 확인",
      "식당·카페 매장 맞춤 배송 및 자리 배치",
    ],
    icon: "showcase",
  },
  kitchen: {
    badge: "제빙기·주방설비 출고 기준",
    headline: "제빙기·주방설비 세척 정리 및 출고 전 기본 작동 점검",
    points: [
      "제빙기·주방설비 내·외부 세척 정리",
      "급수·배수 및 기본 작동 상태 확인",
      "창업 일괄 납품 및 사업자 세금계산서 발행",
    ],
    icon: "kitchen",
  },
};

const INITIAL_DISPLAY_LIMIT = 12;

export function FeaturedProductsSection({
  products,
  loading,
  error,
  onRetry,
  selectedCategory,
  onResetCategory,
  searchQuery = "",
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
  onResetSearch?: () => void;
  embedded?: boolean;
}) {
  const currentCategoryKey = selectedCategory?.key || "all";
  const trimmedSearch = searchQuery.trim();
  const filterSignature = `${currentCategoryKey}::${trimmedSearch}`;
  const [prevFilterSignature, setPrevFilterSignature] =
    useState(filterSignature);
  const [visibleCount, setVisibleCount] = useState(INITIAL_DISPLAY_LIMIT);
  const [compareOpen, setCompareOpen] = useState(false);

  const basketItems = useQuoteBasket();

  if (prevFilterSignature !== filterSignature) {
    setPrevFilterSignature(filterSignature);
    setVisibleCount(INITIAL_DISPLAY_LIMIT);
  }

  const filteredProducts = useMemo(
    () =>
      filterHomeShowroomProducts(products, {
        selectedCategory,
        searchQuery: trimmedSearch,
      }),
    [products, selectedCategory, trimmedSearch]
  );

  const displayedProducts = useMemo(
    () => filteredProducts.slice(0, visibleCount),
    [filteredProducts, visibleCount]
  );

  const totalSellingCount = useMemo(
    () => products.filter((p) => !isProductSold(p.status)).length,
    [products]
  );

  const activeCategoryTitle =
    selectedCategory && selectedCategory.key !== "all"
      ? `${selectedCategory.label} 검수 완료 실매물`
      : "검수 완료 쇼룸 전시 매물";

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

  const categoryFact =
    currentCategoryKey !== "all"
      ? CATEGORY_QUALITY_FACTS[currentCategoryKey]
      : undefined;

  const Wrapper = embedded ? "div" : "section";

  return (
    <Wrapper
      id="featured-products-section"
      aria-labelledby={embedded ? "category-heading" : "featured-heading"}
      className={
        embedded
          ? "bg-white pt-1 pb-16 sm:pt-2 sm:pb-24"
          : "border-b border-hb-border bg-white pt-10 pb-14 sm:pt-14 sm:pb-20"
      }
    >
      <div className="hb-container">
        {/* embedded 모드: 카테고리 쇼룸과 실매물 그리드를 자연스럽게 잇는 컨테이너 정렬 인덱스 바 */}
        {embedded && (
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-hb-border/80 pt-5 pb-1 text-hb-xs sm:text-hb-sm">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 min-w-0">
              <span className="font-bold text-hb-ink">
                {selectedCategory && selectedCategory.key !== "all"
                  ? selectedCategory.label
                  : "전체 실매물"}
              </span>
              <span className="text-hb-border-strong" aria-hidden="true">
                ·
              </span>
              <span className="font-medium text-hb-text-muted tabular-nums">
                {filteredProducts.length}건 전시중
              </span>
              <span
                className="hidden md:inline text-hb-border-strong"
                aria-hidden="true"
              >
                ·
              </span>
              <span className="hidden md:inline text-hb-xs text-hb-text-muted">
                입고 세척 및 출고 전 작동 점검 완료
              </span>
            </div>

            <div className="flex items-center gap-4 shrink-0">
              <Link
                href={tableViewHref}
                className="inline-flex items-center gap-1.5 text-hb-xs font-semibold text-hb-text-secondary hover:text-hb-ink transition-colors whitespace-nowrap rounded py-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink focus-visible:ring-offset-2 [touch-action:manipulation]"
              >
                <Icon d={ICON.list} className="w-3.5 h-3.5 text-hb-text-muted" />
                <span>스펙 일람표</span>
              </Link>
            </div>
          </div>
        )}

        {/* 상단 실매물 쇼케이스 헤더 및 빠른 비교/일람표 액션 바 */}
        {!embedded && (
          <div className="flex flex-col gap-3.5 sm:flex-row sm:items-end sm:justify-between pb-4 border-b border-hb-border-warm">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-hb-xs font-bold text-hb-trust">
                <Icon d={ICON.shieldCheck} className="w-3.5 h-3.5 shrink-0" />
                <span>입고 확인 · 배송 전 작동 점검 실매물</span>
              </div>
              <div className="mt-1 flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
                <h2
                  id="featured-heading"
                  className="text-hb-xl sm:text-hb-2xl font-bold tracking-[-0.025em] text-hb-ink"
                >
                  {activeCategoryTitle}
                </h2>
                <span className="font-mono text-hb-xs sm:text-hb-sm font-bold text-hb-text-muted tabular-nums">
                  {filteredProducts.length}건
                </span>
                {selectedCategory &&
                  selectedCategory.key !== "all" &&
                  onResetCategory && (
                    <button
                      type="button"
                      onClick={() => {
                        setVisibleCount(INITIAL_DISPLAY_LIMIT);
                        onResetCategory();
                      }}
                      className="min-h-[34px] rounded-xl border border-hb-border-strong bg-white px-3 py-1 text-hb-xs font-bold text-hb-ink shadow-2xs hover:border-hb-ink hover:bg-hb-canvas active:scale-[0.97] transition-[border-color,background-color,transform] duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-navy [touch-action:manipulation]"
                    >
                      전체 품목 보기
                    </button>
                  )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <Link
                href={tableViewHref}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-hb-border-strong bg-white px-3.5 py-2 text-hb-xs sm:text-hb-sm font-bold text-hb-ink shadow-2xs hover:border-hb-ink hover:bg-hb-canvas active:scale-[0.97] transition-[border-color,background-color,transform] duration-150 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-navy [touch-action:manipulation]"
              >
                <Icon d={ICON.list} className="w-3.5 h-3.5 text-hb-brand-text" />
                <span>스펙 일람표</span>
              </Link>
              <Link
                href={galleryHref}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-hb-ink hover:bg-hb-navy-hover text-white px-4 py-2 text-hb-xs sm:text-hb-sm font-bold shadow-xs active:scale-[0.97] transition-[background-color,transform] duration-150 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-navy focus-visible:ring-offset-2 [touch-action:manipulation]"
              >
                <span>전체 매물 필터</span>
                <Icon d={ICON.arrow} className="w-3.5 h-3.5 text-hb-orange-light" />
              </Link>
            </div>
          </div>
        )}

        {/* 셀프견적함에 매물을 담았을 때만 노출되는 간결한 연동 툴바 */}
        {!loading && !error && basketItems.length > 0 && (
          <div
            className={`${embedded ? "" : "mt-4"} flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between rounded-xl border border-hb-border bg-white px-4 py-2.5 shadow-2xs`}
          >
            <div className="flex items-center gap-2 min-w-0">
              <span className="grid h-7 w-7 place-items-center rounded-lg bg-hb-ink text-hb-orange-light shrink-0">
                <Icon d={ICON.columns} className="w-3.5 h-3.5" />
              </span>
              <div className="min-w-0">
                <p className="text-hb-xs sm:text-hb-sm font-bold text-hb-ink truncate">
                  셀프견적함에{" "}
                  <span className="font-mono text-hb-brand-text tabular-nums">
                    {basketItems.length}종
                  </span>
                  이 담겼습니다
                </p>
              </div>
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
                className="hb-btn-outline min-h-[36px] h-9 rounded-xl px-3 text-hb-xs font-bold whitespace-nowrap cursor-pointer bg-white"
              >
                <Icon d={ICON.columns} className="w-3.5 h-3.5 text-hb-brand-text" />
                <span>
                  스펙 비교 ({Math.min(basketItems.length, 3)})
                </span>
              </button>
              <Link
                href="/quote"
                className="hb-btn-accent min-h-[36px] h-9 rounded-xl px-3.5 text-hb-xs font-bold whitespace-nowrap"
              >
                <Icon d={ICON.fileText} className="w-3.5 h-3.5" />
                <span>셀프견적으로 이동</span>
                <Icon d={ICON.right} className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        )}

        {/* 선택 카테고리 특화 검수 기준 스트립 (embedded 모드에서는 상단 쇼룸 바의 점검 기준 스트립과 중복되므로 생략) */}
        {!embedded && !loading && !error && categoryFact && (
          <div className="mt-3.5 rounded-xl border border-hb-border-strong bg-white p-4 divide-y lg:divide-y-0 lg:divide-x divide-hb-border-warm flex flex-col lg:flex-row lg:items-center justify-between gap-3 sm:gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <ModernApplianceIcon
                name={categoryFact.icon}
                className="w-8 h-8 shrink-0 text-hb-ink"
              />
              <div className="min-w-0">
                <span className="hb-trim block text-hb-xs font-bold text-hb-brand-text">
                  {categoryFact.badge}
                </span>
                <strong className="mt-0.5 block text-hb-xs sm:text-hb-sm font-bold text-hb-ink break-keep [text-wrap:pretty]">
                  {categoryFact.headline}
                </strong>
              </div>
            </div>

            <div className="pt-2.5 lg:pt-0 lg:pl-5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-hb-xs shrink-0">
              {categoryFact.points.map((pt) => (
                <span
                  key={pt}
                  className="inline-flex items-center gap-1.5 font-semibold text-hb-ink tabular-nums"
                >
                  <Icon
                    d={ICON.check}
                    className="w-3.5 h-3.5 text-hb-trust shrink-0"
                  />
                  <span>{pt}</span>
                </span>
              ))}
            </div>
          </div>
        )}

        {/* 로딩 스켈레톤 상태 (ProductCard 4:5 프레임과 동일 비율로 CLS 방지) */}
        {loading ? (
          <div
            className="hb-product-grid mt-5 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-4 gap-y-8 sm:gap-x-5 sm:gap-y-10"
            aria-hidden="true"
          >
            {Array.from({ length: 8 }).map((_, idx) => (
              <div key={idx} className="animate-pulse rounded-xl border border-hb-border bg-white overflow-hidden">
                <div className="aspect-[4/5] bg-hb-warm" />
                <div className="p-3.5 sm:p-4 space-y-2.5">
                  <div className="h-3.5 w-1/3 rounded bg-hb-surface-muted" />
                  <div className="h-4 w-11/12 rounded bg-hb-surface-muted" />
                  <div className="h-3.5 w-2/3 rounded bg-hb-surface-muted" />
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="mt-5 rounded-2xl bg-white border border-hb-border-warm p-8 sm:p-10 text-center">
            <p className="text-hb-base font-bold text-hb-ink">
              상품 목록을 불러오지 못했습니다.
            </p>
            <p className="mt-1.5 text-hb-sm text-hb-text-secondary">
              네트워크 상태를 확인하시거나 잠시 후 다시 시도해 주세요. 급한 재고 확인은 전화로 바로 안내해 드립니다.
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={onRetry}
                className="hb-btn-primary h-11 px-5 text-hb-sm active:scale-[0.96] cursor-pointer"
              >
                다시 불러오기
              </button>
              <a
                href={telHref(STORE.tel)}
                className="hb-btn-outline h-11 px-5 text-hb-sm active:scale-[0.96] tabular-nums"
              >
                <Icon d={ICON.phone} className="w-4 h-4 text-hb-brand-text" />
                <span>전화 문의 ({STORE.tel})</span>
              </a>
            </div>
          </div>
        ) : displayedProducts.length === 0 ? (
          <div className="mt-5 flex flex-col items-start justify-between gap-6 rounded-2xl bg-white border border-hb-border-warm p-6 sm:p-8 sm:flex-row sm:items-center">
            <div>
              <p className="text-hb-lg font-bold text-hb-ink break-keep">
                {trimmedSearch
                  ? `'${trimmedSearch}' 검색 조건에 맞는 온라인 등록 매물이 없습니다.`
                  : "선택하신 분류의 온라인 등록 매물을 준비 중입니다."}
              </p>
              <p className="mt-1 text-hb-sm text-hb-text-secondary break-keep">
                매장에는 온라인에 미처 올리지 못한 가전과 주방설비가 상시 준비되어 있습니다. 찾으시는 품목을 말씀해 주시면 즉시 재고를 확인해 드립니다.
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5 shrink-0">
              {trimmedSearch && onResetSearch && (
                <button
                  type="button"
                  onClick={onResetSearch}
                  className="hb-btn-outline h-11 px-4 text-hb-sm font-bold cursor-pointer active:scale-[0.96]"
                >
                  검색어 초기화
                </button>
              )}
              {selectedCategory &&
                selectedCategory.key !== "all" &&
                onResetCategory && (
                  <button
                    type="button"
                    onClick={onResetCategory}
                    className="hb-btn-outline h-11 px-4 text-hb-sm font-bold cursor-pointer active:scale-[0.96]"
                  >
                    전체 매물 보기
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
                  className="hb-btn-primary h-11 px-5 text-hb-sm font-bold cursor-pointer active:scale-[0.96]"
                >
                  <Icon d={ICON.chat} className="w-4 h-4 text-hb-orange-light" />
                  <span>이 품목 매장 재고 문의</span>
                </button>
              ) : (
                <a
                  href={telHref(STORE.tel)}
                  className="hb-btn-primary h-11 px-5 text-hb-sm active:scale-[0.96]"
                >
                  <Icon d={ICON.phone} className="w-4 h-4" /> 전화로 재고 확인
                </a>
              )}
            </div>
          </div>
        ) : (
          <>
            <div className="hb-product-grid mt-6 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-4 gap-y-8 sm:gap-x-5 sm:gap-y-10">
              {displayedProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>

            {/* 하단 더보기 및 전체 갤러리 이동 바 */}
            <div className="mt-12 pt-7 border-t border-hb-border/80 flex flex-col sm:flex-row items-center justify-between gap-4">
              <p className="text-hb-xs sm:text-hb-sm text-hb-text-secondary">
                표시 중{" "}
                <strong className="font-bold text-hb-ink tabular-nums">
                  {displayedProducts.length}
                </strong>
                <span className="mx-1 text-hb-border-strong">/</span>
                전체{" "}
                <strong className="font-bold text-hb-ink tabular-nums">
                  {filteredProducts.length}
                </strong>
                건
              </p>

              <div className="flex flex-wrap items-center gap-2.5">
                {filteredProducts.length > visibleCount && (
                  <button
                    type="button"
                    onClick={() => setVisibleCount((prev) => prev + 10)}
                    className="hb-btn-outline h-11 px-5 text-hb-sm font-semibold cursor-pointer active:scale-[0.97]"
                  >
                    <span>매물 더보기 (+10)</span>
                    <Icon d={ICON.down} className="w-4 h-4" />
                  </button>
                )}
                <Link
                  href={galleryHref}
                  className="hb-btn-primary h-11 px-6 text-hb-sm font-semibold active:scale-[0.97]"
                >
                  <span>전체 판매 제품 갤러리 ({totalSellingCount}건)</span>
                  <Icon d={ICON.arrow} className="w-4 h-4 text-hb-orange-light" />
                </Link>
              </div>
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
