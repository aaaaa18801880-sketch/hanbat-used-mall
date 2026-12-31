// 파일 경로: components/quote/self-quote-client.tsx
"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import toast from "react-hot-toast";
import { Icon, ICON } from "../../lib/icons";
import {
  MAX_QUOTE_BASKET_ITEMS,
  PRODUCT_CATEGORIES,
  STORE,
  clearQuoteBasket,
  isProductSold,
  normalizeProductCategory,
  removeQuoteBasketItem,
  smsHref,
  splitImages,
  toggleQuoteBasketItem,
  trackEvent,
  updateQuoteBasketItemQuantity,
  type ProductCardSummaryItem,
  type QuoteBasketItem,
} from "../../lib/site";
import {
  buildQuoteDocumentSummary,
  buildQuoteShareMessage,
  formatQuoteDateKst,
} from "../../lib/quote-document";
import {
  formatQuoteListProductTitle,
  isEligibleForSelfQuoteList,
} from "../../lib/product-card-meta";
import {
  ALL_SUBCATEGORY_ID,
  classifyProductSubcategory,
  computeCategorySubcategoryTabs,
  getSubcategoryLabel,
} from "../../lib/product-subcategories";
import { MobileCtaBar, SafeImg, useQuoteBasket } from "../../lib/ui";
import { UNIFIED_CATEGORY_THUMBNAILS } from "../../lib/showroom-categories";

const QuoteDocumentModal = dynamic(
  () =>
    import("./quote-document-modal").then((m) => m.QuoteDocumentModal),
  { ssr: false }
);

const CATEGORY_SHORT_LABELS: Record<string, string> = {
  "에어컨/냉난방기": "에어컨·냉난방",
  냉장고: "냉장고",
  "세탁기/건조기": "세탁·건조",
  업소용기기: "업소용기기",
  기타: "TV·소형·기타",
};

async function copyQuoteTextSafe(text: string): Promise<boolean> {
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback below
    }
  }
  if (typeof document === "undefined") return false;
  try {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand("copy");
    textarea.remove();
    return ok;
  } catch {
    return false;
  }
}

const INITIAL_VISIBLE_QUOTE_ITEMS = 30;
const QUOTE_VISIBLE_STEP = 30;

export function SelfQuoteClient({
  initialProducts,
}: {
  initialProducts: ProductCardSummaryItem[];
}) {
  const basketItems = useQuoteBasket();
  const [selectedCategory, setSelectedCategory] = useState<string>("전체");
  const [selectedSubcategory, setSelectedSubcategory] =
    useState<string>(ALL_SUBCATEGORY_ID);
  const [searchQuery, setSearchQuery] = useState("");
  const [visibleLimit, setVisibleLimit] = useState(INITIAL_VISIBLE_QUOTE_ITEMS);
  const [docOpen, setDocOpen] = useState(false);

  const basketMap = useMemo(() => {
    const map = new Map<string, QuoteBasketItem>();
    for (const item of basketItems) {
      map.set(item.id, item);
    }
    return map;
  }, [basketItems]);

  const eligibleProducts = useMemo(
    () =>
      initialProducts.filter((product) =>
        isEligibleForSelfQuoteList({
          title: product.title,
          category: normalizeProductCategory(product.category),
          modelName: product.model_name,
        })
      ),
    [initialProducts]
  );

  const categoryTabs = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of eligibleProducts) {
      const cat = normalizeProductCategory(p.category);
      counts.set(cat, (counts.get(cat) || 0) + 1);
    }

    return [
      { key: "전체", label: "전체", count: eligibleProducts.length },
      ...PRODUCT_CATEGORIES.map((cat) => ({
        key: cat,
        label: CATEGORY_SHORT_LABELS[cat] ?? cat,
        count: counts.get(cat) || 0,
      })),
    ];
  }, [eligibleProducts]);

  const subcategoryTabs = useMemo(
    () => computeCategorySubcategoryTabs(eligibleProducts, selectedCategory),
    [eligibleProducts, selectedCategory]
  );

  const activeCategoryLabel =
    selectedCategory === "전체"
      ? "전체"
      : (CATEGORY_SHORT_LABELS[selectedCategory] ?? selectedCategory);

  const activeSubcategoryLabel = useMemo(
    () => getSubcategoryLabel(selectedCategory, selectedSubcategory),
    [selectedCategory, selectedSubcategory]
  );

  const handleSelectCategory = (nextCategory: string) => {
    setSelectedCategory(nextCategory);
    setSelectedSubcategory(ALL_SUBCATEGORY_ID);
    setVisibleLimit(INITIAL_VISIBLE_QUOTE_ITEMS);
  };

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return eligibleProducts.filter((product) => {
      const normalizedCat = normalizeProductCategory(product.category);
      if (selectedCategory !== "전체" && normalizedCat !== selectedCategory) {
        return false;
      }

      const sub = classifyProductSubcategory(product);
      if (
        selectedCategory !== "전체" &&
        selectedSubcategory !== ALL_SUBCATEGORY_ID &&
        sub.id !== selectedSubcategory
      ) {
        return false;
      }

      if (!q) return true;
      const haystack = [
        product.title,
        product.model_name || "",
        normalizedCat,
        sub.label,
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [eligibleProducts, selectedCategory, selectedSubcategory, searchQuery]);

  const summary = useMemo(
    () => buildQuoteDocumentSummary(basketItems),
    [basketItems]
  );

  const quoteDate = useMemo(() => formatQuoteDateKst(), []);
  const quickShareMessage = useMemo(
    () =>
      buildQuoteShareMessage(basketItems, {
        recipientName: "",
        contactName: "",
        quoteName: summary.defaultQuoteName,
        quoteDate,
        validDays: 7,
        deliveryNote: "직영 배송·설치 협의",
      }),
    [basketItems, summary.defaultQuoteName, quoteDate]
  );

  const handleAddProduct = (product: ProductCardSummaryItem) => {
    const existing = basketMap.get(product.id);
    if (existing) {
      const nextQty = (existing.quantity || 1) + 1;
      updateQuoteBasketItemQuantity(product.id, nextQty);
      toast.success(`수량을 ${nextQty}대로 늘렸습니다.`);
      return;
    }

    const firstImg = splitImages(product.image_url)[0] || null;
    const res = toggleQuoteBasketItem({
      id: product.id,
      title: product.title,
      category: normalizeProductCategory(product.category),
      price: product.price,
      quantity: 1,
      status: product.status,
      conditionGrade: product.condition_grade ?? null,
      modelName: product.model_name ?? null,
      specCapsules: product.spec_capsules ?? null,
      widthMm: product.width_mm ?? null,
      imageUrl: firstImg,
    });

    if (res.limitReached) {
      toast.error(
        `견적함에는 최대 ${MAX_QUOTE_BASKET_ITEMS}종까지 담을 수 있습니다.`
      );
      return;
    }

    trackEvent("add_to_quote_basket", {
      category: normalizeProductCategory(product.category),
      location: "self_quote_page",
    });
    toast.success("견적 제품에 담았습니다.");
  };

  const handleDirectKakaoClick = () => {
    trackEvent("click_quote_document_kakao", {
      count: basketItems.length,
      location: "self_quote_panel",
    });
    void copyQuoteTextSafe(quickShareMessage).then((copied) => {
      if (copied) {
        toast.success(
          "견적 목록이 복사되었습니다! 카카오톡 창에 붙여넣기(Ctrl+V)해 보내주세요.",
          { duration: 4200 }
        );
      }
    });
  };

  const handleDirectSmsClick = () => {
    trackEvent("click_quote_document_sms", {
      count: basketItems.length,
      location: "self_quote_panel",
    });
    void copyQuoteTextSafe(quickShareMessage).then((copied) => {
      if (copied) {
        toast.success(
          "문자 발송을 연결합니다. 견적 내용도 함께 복사해 두었습니다.",
          { duration: 3500 }
        );
      }
    });
  };

  const handleScrollToBasket = () => {
    const el = document.getElementById("quote-basket-panel");
    if (!el) return;
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    el.scrollIntoView({
      behavior: reducedMotion ? "auto" : "smooth",
      block: "start",
    });
  };

  return (
    <>
      {/* 상단 에디토리얼 헤더 밴드 (갤러리·매입 페이지와 톤 통일) */}
      <section className="bg-hb-canvas border-b border-hb-border pt-4 pb-4 sm:pt-5 sm:pb-5">
        <div className="hb-container max-w-[1320px]">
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
            <span className="text-hb-text-secondary font-medium">셀프견적</span>
          </nav>

          <div className="flex flex-col gap-2.5 lg:flex-row lg:items-end lg:justify-between">
            <div className="min-w-0">
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <h1 className="text-hb-xl sm:text-hb-2xl font-semibold tracking-[-0.025em] leading-[1.2] text-hb-ink [text-wrap:balance]">
                  셀프견적
                </h1>
                <span className="text-hb-sm text-hb-text-muted tabular-nums">
                  견적 가능 {eligibleProducts.length}건
                </span>
              </div>
              <p className="mt-1 text-hb-xs sm:text-hb-sm text-hb-text-secondary break-keep [text-wrap:pretty]">
                필요한 제품을 담고 수량을 조정하면 PDF 견적서 출력과 카톡·문자 발송까지 한 번에 완료됩니다.
              </p>
            </div>

            <ol
              aria-label="셀프견적 이용 순서"
              className="hidden md:flex items-center gap-4 text-hb-xs text-hb-text-secondary shrink-0"
            >
              <li className="flex items-center gap-1.5">
                <span className="font-semibold text-hb-brand-text tabular-nums">01</span>
                <span>제품 담기</span>
              </li>
              <li aria-hidden="true" className="text-hb-border-strong">
                /
              </li>
              <li className="flex items-center gap-1.5">
                <span className="font-semibold text-hb-brand-text tabular-nums">02</span>
                <span>수량 조정</span>
              </li>
              <li aria-hidden="true" className="text-hb-border-strong">
                /
              </li>
              <li className="flex items-center gap-1.5">
                <span className="font-semibold text-hb-brand-text tabular-nums">03</span>
                <span>견적서·카톡 발송</span>
              </li>
            </ol>
          </div>
        </div>
      </section>

      {/* 메인 2컬럼 셀프견적 워크스페이스 */}
      <section className="bg-hb-canvas/45 py-5 sm:py-7 pb-20 sm:pb-24">
        <div className="hb-container max-w-[1320px]">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-8 lg:items-start">
            {/* 좌측 7컬럼: 제품 선택 */}
            <div className="lg:col-span-7">
              <div className="flex items-center justify-between gap-2 mb-3">
                <div className="flex items-baseline gap-2 min-w-0">
                  <h2 className="text-hb-lg sm:text-hb-xl font-semibold tracking-[-0.02em] text-hb-ink">
                    제품선택
                  </h2>
                  <span className="text-hb-xs sm:text-hb-sm text-hb-text-muted tabular-nums">
                    {filteredProducts.length}건
                  </span>
                </div>
                {basketItems.length > 0 && (
                  <button
                    type="button"
                    onClick={handleScrollToBasket}
                    className="lg:hidden inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-lg border border-hb-orange-border bg-hb-orange-subtle px-2.5 text-hb-xs font-semibold text-hb-brand-text tabular-nums cursor-pointer [touch-action:manipulation] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink"
                  >
                    <span>
                      견적함 {summary.totalKindCount}종 · {summary.totalUnits}대
                    </span>
                    <Icon d={ICON.right} className="w-3.5 h-3.5 shrink-0" />
                  </button>
                )}
              </div>

              <div className="hb-card-elevated rounded-2xl bg-white overflow-hidden">
                {/* 1단 품목 4:5 스튜디오 타일 바 */}
                <div
                  role="tablist"
                  aria-label="제품 품목 필터"
                  className="bg-hb-canvas/70 border-b border-hb-border px-3 py-3 sm:px-5 sm:py-4"
                >
                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-x-2 gap-y-3 sm:gap-3">
                    {categoryTabs.map((tab) => {
                      const active = selectedCategory === tab.key;
                      const thumb = UNIFIED_CATEGORY_THUMBNAILS[tab.key];
                      return (
                        <button
                          key={tab.key}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          onClick={() => handleSelectCategory(tab.key)}
                          className="group relative flex flex-col items-center text-center cursor-pointer [touch-action:manipulation] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink focus-visible:ring-offset-2 rounded-xl py-1"
                        >
                          <span
                            className={`relative block aspect-[4/5] w-14 sm:w-16 rounded-xl overflow-hidden bg-hb-surface-muted transition-[transform,box-shadow] duration-200 ${
                              active
                                ? "ring-2 ring-hb-ink ring-offset-2 shadow-card"
                                : "ring-1 ring-hb-ink/5 group-hover:-translate-y-0.5 group-hover:shadow-card"
                            }`}
                          >
                            {thumb && (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={thumb.src}
                                alt={thumb.alt}
                                width={160}
                                height={200}
                                loading="eager"
                                decoding="async"
                                referrerPolicy="no-referrer"
                                className="h-full w-full object-cover object-center"
                              />
                            )}
                          </span>
                          <span
                            className={`mt-1.5 text-hb-xs sm:text-hb-sm tracking-[-0.015em] whitespace-nowrap leading-tight transition-colors ${
                              active
                                ? "font-semibold text-hb-ink"
                                : "font-medium text-hb-text-secondary group-hover:text-hb-ink"
                            }`}
                          >
                            {tab.label}
                          </span>
                          <span
                            className={`mt-0.5 text-hb-xs tabular-nums leading-none ${
                              active
                                ? "font-semibold text-hb-brand-text"
                                : "text-hb-text-muted"
                            }`}
                          >
                            {tab.count}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 2단 소분류 필터 바 (특정 품목 선택 시 자동 노출) */}
                {subcategoryTabs.length > 0 && (
                  <div
                    role="group"
                    aria-label={`${activeCategoryLabel} 소분류 필터`}
                    className="border-b border-hb-border bg-white px-3.5 py-2.5 sm:px-5"
                  >
                    <div className="flex flex-wrap items-center gap-1.5">
                      {subcategoryTabs.map((sub) => {
                        const active = selectedSubcategory === sub.id;
                        return (
                          <button
                            key={sub.id}
                            type="button"
                            aria-pressed={active}
                            onClick={() => {
                              setSelectedSubcategory(sub.id);
                              setVisibleLimit(INITIAL_VISIBLE_QUOTE_ITEMS);
                            }}
                            className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border px-3 py-1 text-hb-xs leading-none whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation] ${
                              active
                                ? "border-hb-ink bg-hb-ink text-white font-semibold"
                                : "border-hb-border bg-hb-canvas/70 text-hb-text-secondary font-medium hover:border-hb-border-strong hover:text-hb-ink"
                            }`}
                          >
                            <span>{sub.label}</span>
                            <span
                              className={`text-hb-xs tabular-nums ${
                                active ? "text-white/80" : "text-hb-text-muted"
                              }`}
                            >
                              {sub.count}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* 통합 검색 바 */}
                <div className="border-b border-hb-border bg-white px-3.5 py-3 sm:px-5">
                  <div className="relative flex items-center rounded-lg border border-hb-border bg-hb-canvas/60 transition-colors focus-within:border-hb-ink focus-within:bg-white">
                    <Icon
                      d={ICON.search}
                      className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-hb-text-muted"
                    />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => {
                        setSearchQuery(e.target.value);
                        setVisibleLimit(INITIAL_VISIBLE_QUOTE_ITEMS);
                      }}
                      placeholder="제품명·모델명 검색 (예: 45박스, 벽걸이, 삼성)"
                      aria-label="셀프견적 매물 검색"
                      className="w-full h-10 bg-transparent pl-10 pr-10 text-hb-sm text-hb-ink placeholder:text-hb-text-muted focus:outline-none"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery("")}
                        aria-label="검색어 지우기"
                        className="absolute right-1 top-1/2 -translate-y-1/2 grid h-8 w-8 place-items-center rounded-lg text-hb-text-muted hover:bg-hb-warm hover:text-hb-ink transition-colors cursor-pointer [touch-action:manipulation] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink"
                      >
                        <Icon d={ICON.close} className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {/* 제품 리스트 */}
                <div className="max-h-[680px] overflow-y-auto divide-y divide-hb-border">
                  {filteredProducts.length === 0 ? (
                    <div className="px-4 py-20 text-center">
                      <p className="text-hb-base font-semibold text-hb-ink">
                        조건에 맞는 제품이 없습니다.
                      </p>
                      {(searchQuery ||
                        selectedCategory !== "전체" ||
                        selectedSubcategory !== ALL_SUBCATEGORY_ID) && (
                        <div className="mt-3 flex flex-wrap items-center justify-center gap-4">
                          {selectedCategory !== "전체" &&
                            selectedSubcategory !== ALL_SUBCATEGORY_ID && (
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedSubcategory(ALL_SUBCATEGORY_ID);
                                  setSearchQuery("");
                                }}
                                className="text-hb-sm font-semibold text-hb-ink hover:underline rounded-sm cursor-pointer [touch-action:manipulation] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink"
                              >
                                {activeCategoryLabel} 전체 보기
                                {activeSubcategoryLabel
                                  ? ` (${activeSubcategoryLabel} 해제)`
                                  : ""}
                              </button>
                            )}
                          <button
                            type="button"
                            onClick={() => {
                              setSearchQuery("");
                              setSelectedCategory("전체");
                              setSelectedSubcategory(ALL_SUBCATEGORY_ID);
                            }}
                            className="text-hb-sm font-semibold text-hb-brand-text hover:underline rounded-sm cursor-pointer [touch-action:manipulation] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink"
                          >
                            전체 목록 보기
                          </button>
                        </div>
                      )}
                    </div>
                  ) : (
                    <>
                      {filteredProducts.slice(0, visibleLimit).map((product) => {
                      const inBasket = basketMap.get(product.id);
                      const firstImg = splitImages(product.image_url)[0] || null;
                      const normalizedCat = normalizeProductCategory(product.category);
                      const shortCatLabel =
                        CATEGORY_SHORT_LABELS[normalizedCat] ?? normalizedCat;
                      const display = formatQuoteListProductTitle(
                        product.title,
                        product.model_name
                      );

                      return (
                        <div
                          key={product.id}
                          className={`flex items-center gap-3.5 sm:gap-4 py-3.5 sm:py-4 px-4 sm:px-5 transition-colors ${
                            inBasket
                              ? "bg-hb-orange-subtle/45 hover:bg-hb-orange-subtle/70"
                              : "hover:bg-hb-canvas/70"
                          }`}
                        >
                          <Link
                            href={`/${product.id}`}
                            prefetch={false}
                            className="group h-[76px] w-[76px] sm:h-[88px] sm:w-[88px] shrink-0 overflow-hidden rounded-xl bg-hb-canvas focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink"
                          >
                            <SafeImg
                              src={firstImg}
                              alt={product.title}
                              className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                            />
                          </Link>

                          <Link
                            href={`/${product.id}`}
                            prefetch={false}
                            title={product.title}
                            className="min-w-0 flex-1 group rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink"
                          >
                            {selectedCategory === "전체" && (
                              <span className="block text-hb-xs font-medium text-hb-text-muted mb-1">
                                {shortCatLabel}
                              </span>
                            )}
                            <span className="block line-clamp-2 text-hb-sm sm:text-hb-base font-semibold text-hb-ink leading-snug tracking-[-0.015em] group-hover:text-hb-brand-text transition-colors break-keep">
                              {display.shortTitle}
                            </span>
                            {display.modelCode && (
                              <span className="mt-1 block truncate text-hb-xs text-hb-text-muted tabular-nums">
                                {display.modelCode}
                              </span>
                            )}
                          </Link>

                          <button
                            type="button"
                            onClick={() => handleAddProduct(product)}
                            aria-label={
                              inBasket
                                ? `${product.title} 수량 추가 (현재 ${inBasket.quantity || 1}대)`
                                : `${product.title} 견적에 담기`
                            }
                            className={`inline-flex h-11 min-w-[44px] sm:h-11 sm:min-w-[48px] shrink-0 items-center justify-center rounded-lg border transition-colors cursor-pointer [touch-action:manipulation] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink ${
                              inBasket
                                ? "border-hb-orange bg-hb-orange text-white hover:bg-hb-orange-hover px-3.5"
                                : "border-hb-border-strong bg-white text-hb-ink hover:border-hb-ink hover:bg-hb-canvas px-3"
                            }`}
                          >
                            {inBasket ? (
                              <span className="text-hb-sm font-semibold tabular-nums">
                                +{inBasket.quantity || 1}
                              </span>
                            ) : (
                              <Icon d={ICON.plus} className="w-5 h-5" />
                            )}
                          </button>
                        </div>
                      );
                    })}
                      {filteredProducts.length > visibleLimit && (
                        <div className="p-4 text-center bg-hb-canvas/40">
                          <button
                            type="button"
                            onClick={() =>
                              setVisibleLimit((prev) => prev + QUOTE_VISIBLE_STEP)
                            }
                            className="hb-btn-outline h-10 px-5 text-hb-sm font-semibold cursor-pointer [touch-action:manipulation]"
                          >
                            매물 더 보기 ({visibleLimit}/{filteredProducts.length})
                          </button>
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* 우측 5컬럼: 통합 스티키 견적함 카드 */}
            <aside
              id="quote-basket-panel"
              className="scroll-mt-24 lg:col-span-5 lg:sticky lg:top-20"
            >
              <div className="flex items-baseline justify-between gap-2 mb-3.5">
                <h2 className="text-hb-lg sm:text-hb-xl font-semibold tracking-[-0.02em] text-hb-ink">
                  견적제품
                </h2>
                {basketItems.length > 0 ? (
                  <button
                    type="button"
                    onClick={() => {
                      clearQuoteBasket();
                      toast.success("견적 제품을 초기화했습니다.");
                    }}
                    className="text-hb-xs sm:text-hb-sm font-medium text-hb-text-muted hover:text-hb-ink transition-colors cursor-pointer [touch-action:manipulation] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink rounded-sm"
                  >
                    전체 비우기
                  </button>
                ) : (
                  <span className="text-hb-xs sm:text-hb-sm text-hb-text-muted tabular-nums">
                    최대 {MAX_QUOTE_BASKET_ITEMS}종
                  </span>
                )}
              </div>

              <div className="hb-card-elevated rounded-2xl bg-white overflow-hidden flex flex-col">
                {/* 담긴 제품 리스트 영역 */}
                {basketItems.length === 0 ? (
                  <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
                    <div className="grid h-12 w-12 place-items-center rounded-xl bg-hb-canvas text-hb-text-muted mb-4">
                      <Icon d={ICON.plus} className="w-5 h-5" />
                    </div>
                    <p className="text-hb-base font-semibold text-hb-ink">
                      선택된 제품이 없습니다
                    </p>
                    <p className="mt-1.5 text-hb-sm text-hb-text-muted break-keep max-w-[260px]">
                      왼쪽 목록에서 + 버튼을 눌러 견적할 제품을 담아주세요.
                    </p>
                  </div>
                ) : (
                  <ul className="divide-y divide-hb-border max-h-[380px] overflow-y-auto px-5 sm:px-6">
                    {basketItems.map((item) => {
                      const qty = item.quantity || 1;
                      const sold = isProductSold(item.status);
                      const display = formatQuoteListProductTitle(
                        item.title,
                        item.modelName
                      );
                      return (
                        <li
                          key={item.id}
                          className="flex items-start gap-4 py-4"
                        >
                          <div className="h-[76px] w-[76px] sm:h-[82px] sm:w-[82px] shrink-0 overflow-hidden rounded-xl bg-hb-canvas">
                            <SafeImg
                              src={item.imageUrl}
                              alt={item.title}
                              className="h-full w-full object-cover"
                            />
                          </div>

                          <div className="min-w-0 flex-1 flex flex-col justify-between min-h-[76px] sm:min-h-[82px]">
                            <div className="flex items-start justify-between gap-2.5">
                              <Link
                                href={`/${item.id}`}
                                prefetch={false}
                                title={item.title}
                                className="min-w-0 flex-1 group rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink"
                              >
                                <span className="block truncate text-hb-sm font-semibold text-hb-ink leading-snug group-hover:text-hb-brand-text transition-colors">
                                  {sold && (
                                    <span className="mr-1.5 text-hb-xs font-medium text-hb-text-muted">
                                      [판매완료]
                                    </span>
                                  )}
                                  {display.shortTitle}
                                </span>
                                {display.modelCode && (
                                  <span className="mt-0.5 block truncate text-hb-xs text-hb-text-muted tabular-nums">
                                    {display.modelCode}
                                  </span>
                                )}
                              </Link>
                              <button
                                type="button"
                                onClick={() => removeQuoteBasketItem(item.id)}
                                aria-label={`${item.title} 삭제`}
                                className="-mr-1.5 -mt-1 grid h-8 w-8 shrink-0 place-items-center rounded-lg text-hb-text-muted hover:bg-hb-warm hover:text-hb-ink transition-colors cursor-pointer [touch-action:manipulation] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink"
                              >
                                <Icon d={ICON.close} className="w-3.5 h-3.5" />
                              </button>
                            </div>

                            <div className="mt-2.5 flex justify-end">
                              {/* 수량 스테퍼 */}
                              <div className="inline-flex items-center rounded-lg border border-hb-border bg-white overflow-hidden">
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateQuoteBasketItemQuantity(
                                      item.id,
                                      qty - 1
                                    )
                                  }
                                  disabled={qty <= 1}
                                  aria-label={`${item.title} 수량 감소`}
                                  className="grid h-7 w-8 place-items-center text-hb-sm text-hb-ink hover:bg-hb-warm disabled:opacity-30 cursor-pointer [touch-action:manipulation] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-hb-ink"
                                >
                                  -
                                </button>
                                <span className="min-w-[30px] text-center text-hb-xs sm:text-hb-sm font-semibold text-hb-ink tabular-nums">
                                  {qty}
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateQuoteBasketItemQuantity(
                                      item.id,
                                      qty + 1
                                    )
                                  }
                                  aria-label={`${item.title} 수량 증가`}
                                  className="grid h-7 w-8 place-items-center text-hb-sm text-hb-ink hover:bg-hb-warm cursor-pointer [touch-action:manipulation] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-hb-ink"
                                >
                                  +
                                </button>
                              </div>
                            </div>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}

                {/* 통합 하단 요약 + 실행 푸터 (금액 계산 없음) */}
                <div className="border-t border-hb-border bg-hb-canvas/70 p-5 sm:p-6">
                  <dl className="space-y-2.5 text-hb-sm">
                    <div className="flex items-center justify-between">
                      <dt className="text-hb-text-secondary">총 견적품목</dt>
                      <dd className="font-semibold text-hb-ink tabular-nums">
                        {summary.totalKindCount}종
                      </dd>
                    </div>

                    <div className="pt-2.5 border-t border-hb-border flex items-baseline justify-between">
                      <dt className="font-semibold text-hb-ink">총 견적수량</dt>
                      <dd className="text-hb-xl sm:text-hb-2xl font-bold text-hb-brand-text tabular-nums">
                        {summary.totalUnits}대
                      </dd>
                    </div>
                  </dl>

                  {/* 메인 CTA: 견적서 작성 */}
                  <div className="mt-5">
                    <button
                      type="button"
                      disabled={basketItems.length === 0}
                      onClick={() => {
                        trackEvent("open_quote_document", {
                          count: basketItems.length,
                          location: "self_quote_page",
                        });
                        setDocOpen(true);
                      }}
                      className="hb-btn-accent w-full min-h-[48px] px-6 text-hb-base font-semibold disabled:bg-hb-warm disabled:text-hb-text-muted disabled:border disabled:border-hb-border disabled:shadow-none disabled:cursor-not-allowed disabled:active:scale-100"
                    >
                      견적서 작성
                    </button>
                  </div>

                  {/* 보조 즉시 전송: 카톡 발송 · 문자 발송 */}
                  <div className="mt-3 grid grid-cols-2 gap-2.5">
                    <a
                      href={STORE.kakaoChat}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={handleDirectKakaoClick}
                      aria-disabled={basketItems.length === 0}
                      className={`inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg px-3 text-hb-sm font-semibold transition-colors whitespace-nowrap [touch-action:manipulation] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink ${
                        basketItems.length === 0
                          ? "border border-hb-border bg-white text-hb-text-muted pointer-events-none opacity-65"
                          : "border border-transparent bg-hb-kakao text-hb-kakao-text hover:bg-hb-kakao-hover"
                      }`}
                    >
                      <Icon
                        d={ICON.chat}
                        className="w-4 h-4 shrink-0"
                      />
                      <span>카톡 발송</span>
                    </a>

                    <a
                      href={smsHref(STORE.mobile, quickShareMessage)}
                      onClick={handleDirectSmsClick}
                      aria-disabled={basketItems.length === 0}
                      className={`inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg border px-3 text-hb-sm font-semibold transition-colors whitespace-nowrap [touch-action:manipulation] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink ${
                        basketItems.length === 0
                          ? "border-hb-border bg-white text-hb-text-muted pointer-events-none opacity-65"
                          : "border-hb-border-strong bg-white text-hb-ink hover:border-hb-ink hover:bg-hb-surface"
                      }`}
                    >
                      <Icon
                        d={ICON.phone}
                        className="w-4 h-4 shrink-0 text-hb-brand-text"
                      />
                      <span>문자 발송</span>
                    </a>
                  </div>
                </div>
              </div>
            </aside>
          </div>
        </div>
      </section>

      {docOpen && (
        <QuoteDocumentModal
          open={docOpen}
          onClose={() => setDocOpen(false)}
          items={basketItems}
        />
      )}
    </>
  );
}

export function QuoteMobileCtaBar() {
  const basketItems = useQuoteBasket();
  const summary = useMemo(
    () => buildQuoteDocumentSummary(basketItems),
    [basketItems]
  );

  if (basketItems.length > 0) {
    return (
      <MobileCtaBar
        primaryActionLabel={`견적함 보기 (${summary.totalKindCount}종·${summary.totalUnits}대)`}
        primaryActionHref="#quote-basket-panel"
        accentPrimary
      />
    );
  }

  return <MobileCtaBar />;
}
