// 파일 경로: components/home/home-discovery-hub.tsx
"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Icon, ICON } from "../../lib/icons";
import {
  STORE,
  canUseNextImageUrl,
  formatProductPrice,
  hasProductPrice,
  isProductSold,
  normalizeProductCategory,
  splitImages,
  trackEvent,
  triggerQuickInquiry,
} from "../../lib/site";
import { buildProductCardDisplay } from "../../lib/product-card-meta";
import { SafeImg } from "../../lib/ui";
import {
  QUICK_CATEGORY_IMAGES,
  SHOWROOM_CATEGORIES,
  type PictogramKey,
  type ShowroomCategoryItem,
} from "../../lib/showroom-categories";
import type { ProductItem } from "../products/product-card";

const MAX_SPOTLIGHT_ITEMS = 10;
const SPOTLIGHT_AUTOPLAY_MS = 4200;

function pickSpotlightHighlights(
  specSummary: string | null,
  modelCode: string | null
): string[] {
  const tokens = (specSummary || "")
    .split(/\s*[·•|/]\s*/)
    .map((part) => part.trim())
    .filter(Boolean);

  const picked: string[] = [];
  for (const token of tokens) {
    if (picked.length >= 2) break;
    if (picked.length === 0) {
      picked.push(token);
      continue;
    }
    const combinedLen = picked[0].length + token.length;
    if (combinedLen <= 20) {
      picked.push(token);
    }
  }

  if (picked.length === 0 && modelCode) {
    picked.push(modelCode);
  }
  return picked;
}

const COMPACT_CATEGORY_LABELS: Record<PictogramKey, string> = {
  all: "전체",
  aircon: "에어컨",
  fridge: "냉장고",
  washer: "세탁·건조",
  small: "TV·소형·기타",
  bizFridge: "업소냉장",
  showcase: "쇼케이스",
  kitchen: "제빙·주방",
};

export function HomeDiscoveryHub({
  products,
  loading,
  selectedCategoryKey,
  onSelectCategory,
  onOpenVisitModal,
}: {
  products: readonly ProductItem[];
  loading: boolean;
  selectedCategoryKey: PictogramKey;
  onSelectCategory: (item: ShowroomCategoryItem) => void;
  onOpenVisitModal: () => void;
}) {
  const [spotlightIndex, setSpotlightIndex] = useState(0);
  const [spotlightPaused, setSpotlightPaused] = useState(false);
  const [spotlightHovered, setSpotlightHovered] = useState(false);
  const [isDocumentHidden, setIsDocumentHidden] = useState(false);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  // 가격이 명시된 최근 입고 실매물을 우선 노출 (없으면 전체 실매물 폴백)
  const spotlightItems = useMemo(() => {
    const withPhoto = products.filter(
      (p) => !isProductSold(p.status) && splitImages(p.image_url).length > 0
    );
    const priced = withPhoto.filter((p) => hasProductPrice(p.price));
    const unpriced = withPhoto.filter((p) => !hasProductPrice(p.price));
    const ordered = [...priced, ...unpriced];
    const pool = ordered.length > 0 ? ordered : products;
    return pool.slice(0, MAX_SPOTLIGHT_ITEMS);
  }, [products]);

  const safeIndex =
    spotlightItems.length > 0 ? spotlightIndex % spotlightItems.length : 0;
  const currentProduct = spotlightItems[safeIndex] ?? null;

  const currentDisplay = useMemo(() => {
    if (!currentProduct) return null;
    const categoryLabel = normalizeProductCategory(currentProduct.category);
    const display = buildProductCardDisplay({
      title: currentProduct.title,
      categoryLabel,
      modelName: currentProduct.model_name,
      specCapsules: currentProduct.spec_capsules,
    });
    const imgs = splitImages(currentProduct.image_url);
    return {
      categoryLabel,
      primaryImage: imgs[0] ?? null,
      brandLabel: display.hasBrand ? display.brandLabel : categoryLabel,
      title: display.displayTitle,
      highlightSpecs: pickSpotlightHighlights(
        display.specSummary,
        display.modelCode
      ),
    };
  }, [currentProduct]);

  useEffect(() => {
    if (typeof document === "undefined") return;
    const onVisibility = () => setIsDocumentHidden(document.hidden);
    onVisibility();
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  useEffect(() => {
    if (
      loading ||
      spotlightItems.length <= 1 ||
      spotlightPaused ||
      spotlightHovered ||
      isDocumentHidden
    ) {
      return;
    }
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }
    const timer = window.setInterval(() => {
      setSpotlightIndex((prev) => (prev + 1) % spotlightItems.length);
    }, SPOTLIGHT_AUTOPLAY_MS);
    return () => window.clearInterval(timer);
  }, [
    loading,
    spotlightItems.length,
    spotlightIndex,
    spotlightPaused,
    spotlightHovered,
    isDocumentHidden,
  ]);

  const moveSpotlight = (delta: number) => {
    if (spotlightItems.length <= 1) return;
    setSpotlightIndex(
      (prev) => (prev + delta + spotlightItems.length) % spotlightItems.length
    );
  };

  const scrollToSection = (sectionId: string) => {
    if (typeof document === "undefined") return;
    const target = document.getElementById(sectionId);
    if (target) {
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const handleCategoryPick = (item: ShowroomCategoryItem) => {
    trackEvent("filter_gallery", {
      category: item.label,
      location: "home_discovery_hub",
    });
    onSelectCategory(item);
    scrollToSection("featured-products-section");
  };

  const serviceShortcuts = [
    {
      id: "buyback",
      label: "내 물건 팔기",
      imageSrc: "/images/quick/svc-buyback-148w.webp",
      imageAlt: "가전 방문 매입 3D 아이콘",
      kind: "link" as const,
      href: "/purchase#purchase-form",
      onClick: () =>
        trackEvent("begin_buyback_inquiry", {
          action: "discovery_buyback",
          location: "home_discovery_hub",
        }),
    },
    {
      id: "quote",
      label: "셀프견적",
      imageSrc: "/images/quick/svc-quote-148w.webp",
      imageAlt: "온라인 셀프견적서 3D 아이콘",
      kind: "link" as const,
      href: "/quote",
      onClick: () =>
        trackEvent("begin_bulk_inquiry", {
          action: "discovery_quote",
          location: "home_discovery_hub",
        }),
    },
    {
      id: "visit",
      label: "전시장 방문",
      imageSrc: "/images/quick/svc-visit-148w.webp",
      imageAlt: "대전 중촌동 전시장 방문 3D 아이콘",
      kind: "action" as const,
      onClick: () => {
        trackEvent("open_showroom_modal", {
          location: "home_discovery_hub",
        });
        onOpenVisitModal();
      },
    },
    {
      id: "kakao",
      label: "카톡 상담",
      imageSrc: "/images/quick/svc-kakao-148w.webp",
      imageAlt: "카카오톡 1:1 상담 3D 아이콘",
      kind: "external" as const,
      href: STORE.kakaoChat,
      onClick: () =>
        trackEvent("click_kakao_consult", {
          location: "home_discovery_hub",
        }),
    },
    {
      id: "reviews",
      label: "배송 현장",
      imageSrc: "/images/quick/svc-delivery-148w.webp",
      imageAlt: "매장 기사 직배송 현장 3D 아이콘",
      kind: "action" as const,
      onClick: () => scrollToSection("reviews-section"),
    },
    {
      id: "inquiry",
      label: "1:1 문의",
      imageSrc: "/images/quick/svc-inquiry-148w.webp",
      imageAlt: "1:1 빠른 문의 3D 아이콘",
      kind: "action" as const,
      onClick: () => triggerQuickInquiry({ type: "구매 문의" }),
    },
  ];

  return (
    <section
      id="buyback-summary-section"
      aria-label="최근 입고 실매물 및 품목 빠른 탐색"
      className="border-b border-hb-border bg-white py-3.5 sm:py-11 lg:py-12"
    >
      <div className="hb-container">
        {/* 모바일 전용 최상단 구매·매입 빠른 진입 2버튼 */}
        <div className="sm:hidden grid grid-cols-2 gap-2 mb-3">
          <Link
            href="/gallery"
            onClick={() =>
              trackEvent("click_situation_preset", {
                action: "mobile_quick_gallery",
                location: "home_discovery_hub",
              })
            }
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-hb-ink px-3 py-2 text-hb-xs font-semibold text-white active:scale-[0.98] transition-[background-color,transform] duration-150 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink focus-visible:ring-offset-1 [touch-action:manipulation]"
          >
            <span>실매물 전체 보기</span>
            <Icon d={ICON.arrow} className="w-3.5 h-3.5 shrink-0" />
          </Link>
          <Link
            href="/purchase"
            onClick={() =>
              trackEvent("begin_buyback_inquiry", {
                action: "mobile_quick_buyback",
                location: "home_discovery_hub",
              })
            }
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-hb-orange-border bg-hb-orange-subtle px-3 py-2 text-hb-xs font-semibold text-hb-brand-text active:scale-[0.98] transition-[background-color,border-color,transform] duration-150 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink focus-visible:ring-offset-1 [touch-action:manipulation]"
          >
            <span>내 물건 팔기</span>
            <Icon d={ICON.arrow} className="w-3.5 h-3.5 shrink-0" />
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-8 lg:gap-10 items-center">
          {/* 좌측 5열: 오픈형 최근 입고 실매물 스포트라이트 */}
          <div className="order-2 sm:order-1 pt-4 border-t border-hb-border sm:pt-0 sm:border-t-0 lg:col-span-5 lg:border-r lg:border-hb-border lg:pr-9 xl:pr-10">
            {loading ? (
              <div className="flex items-center justify-between gap-6 animate-pulse py-2">
                <div className="flex-1 space-y-3">
                  <div className="h-6 w-24 rounded-full bg-hb-warm" />
                  <div className="h-5 w-4/5 rounded bg-hb-warm" />
                  <div className="h-4 w-3/5 rounded bg-hb-warm" />
                  <div className="h-7 w-32 rounded bg-hb-warm" />
                </div>
                <div className="w-[164px] h-[200px] sm:w-[192px] sm:h-[232px] shrink-0 rounded-2xl bg-hb-warm" />
              </div>
            ) : currentProduct && currentDisplay ? (
              <div
                onMouseEnter={() => setSpotlightHovered(true)}
                onMouseLeave={() => setSpotlightHovered(false)}
                onFocus={() => setSpotlightHovered(true)}
                onBlur={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                    setSpotlightHovered(false);
                  }
                }}
                className="flex items-stretch justify-between gap-5 sm:gap-7"
              >
                {/* 좌측 텍스트 영역 (상단 가변 콘텐츠 + 하단 고정 컨트롤로 버튼 위치 흔들림 제로) */}
                <div className="min-w-0 flex-1 flex flex-col justify-between min-h-[216px] sm:min-h-[236px]">
                  <div className="min-w-0">
                    <p className="text-hb-xs font-semibold text-hb-brand-text tracking-[-0.01em] whitespace-nowrap">
                      최근 입고
                    </p>

                    <div
                      key={currentProduct.id}
                      className="hb-spotlight-swap min-w-0"
                    >
                      <p className="mt-2 text-hb-xs font-medium text-hb-text-muted truncate">
                        {currentDisplay.brandLabel}
                      </p>

                      <Link
                        href={`/${currentProduct.id}`}
                        prefetch={false}
                        className="mt-1 block font-display text-hb-lg sm:text-hb-xl font-semibold text-hb-ink hover:text-hb-brand-text leading-[1.36] tracking-[-0.02em] line-clamp-2 break-keep transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink rounded"
                      >
                        {currentDisplay.title}
                      </Link>

                      {currentDisplay.highlightSpecs.length > 0 && (
                        <p className="mt-1.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-hb-xs font-medium text-hb-text-secondary break-keep">
                          {currentDisplay.highlightSpecs.map((spec, idx) => (
                            <React.Fragment key={spec}>
                              {idx > 0 && (
                                <span
                                  aria-hidden="true"
                                  className="text-hb-border-strong"
                                >
                                  ·
                                </span>
                              )}
                              <span>{spec}</span>
                            </React.Fragment>
                          ))}
                        </p>
                      )}

                      {hasProductPrice(currentProduct.price) && (
                        <p className="mt-2.5 font-display text-hb-2xl font-semibold text-hb-ink tabular-nums tracking-[-0.03em]">
                          {formatProductPrice(
                            currentProduct.price,
                            currentDisplay.categoryLabel
                          )}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* 하단 고정 페이징 + 정지/재생 + 상세 링크 */}
                  <div className="mt-auto pt-4 flex flex-wrap items-center gap-2">
                    {spotlightItems.length > 1 && (
                      <div className="inline-flex items-center gap-0.5">
                        <button
                          type="button"
                          onClick={() => moveSpotlight(-1)}
                          aria-label="이전 최근 입고 매물"
                          className="grid h-8 w-8 place-items-center rounded-full text-hb-text-secondary hover:bg-hb-canvas hover:text-hb-ink active:scale-[0.94] transition-[background-color,color,transform] duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation]"
                        >
                          <Icon d={ICON.left} className="w-3.5 h-3.5" />
                        </button>
                        <span className="min-w-[2.75rem] text-center text-hb-xs font-medium text-hb-ink tabular-nums select-none">
                          {safeIndex + 1}
                          <span className="text-hb-text-muted">
                            {" "}
                            / {spotlightItems.length}
                          </span>
                        </span>
                        <button
                          type="button"
                          onClick={() => moveSpotlight(1)}
                          aria-label="다음 최근 입고 매물"
                          className="grid h-8 w-8 place-items-center rounded-full text-hb-text-secondary hover:bg-hb-canvas hover:text-hb-ink active:scale-[0.94] transition-[background-color,color,transform] duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation]"
                        >
                          <Icon d={ICON.right} className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setSpotlightPaused((v) => !v)}
                          aria-pressed={spotlightPaused}
                          aria-label={
                            spotlightPaused
                              ? "최근 입고 자동 전환 재생"
                              : "최근 입고 자동 전환 일시정지"
                          }
                          title={spotlightPaused ? "자동 전환 재생" : "자동 전환 정지"}
                          className="grid h-8 w-8 place-items-center rounded-full text-hb-text-secondary hover:bg-hb-canvas hover:text-hb-ink active:scale-[0.94] transition-[background-color,color,transform] duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation]"
                        >
                          {spotlightPaused ? (
                            <svg
                              viewBox="0 0 16 16"
                              fill="currentColor"
                              className="w-3 h-3 translate-x-[0.5px]"
                              aria-hidden="true"
                            >
                              <path d="M5 3.2v9.6L12.6 8 5 3.2Z" />
                            </svg>
                          ) : (
                            <svg
                              viewBox="0 0 16 16"
                              fill="currentColor"
                              className="w-3 h-3"
                              aria-hidden="true"
                            >
                              <rect x="4.2" y="3.5" width="2.4" height="9" rx="0.8" />
                              <rect x="9.4" y="3.5" width="2.4" height="9" rx="0.8" />
                            </svg>
                          )}
                        </button>
                      </div>
                    )}

                    <Link
                      href={`/${currentProduct.id}`}
                      prefetch={false}
                      className="inline-flex h-8 items-center gap-1 rounded-lg border border-hb-border-strong bg-white px-3 text-hb-xs font-medium text-hb-ink hover:border-hb-ink hover:bg-hb-ink hover:text-white active:scale-[0.97] transition-[background-color,color,border-color,transform] duration-150 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation]"
                    >
                      <span>상세 보기</span>
                      <Icon d={ICON.right} className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>

                {/* 우측 단일 풀블리드 포토 프레임 */}
                <Link
                  href={`/${currentProduct.id}`}
                  prefetch={false}
                  aria-label={`${currentProduct.title} 상세 보기`}
                  className="group relative w-[160px] h-[196px] sm:w-[192px] sm:h-[232px] xl:w-[204px] xl:h-[244px] shrink-0 rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink focus-visible:ring-offset-2"
                >
                  <div
                    key={currentProduct.id}
                    className="hb-product-photo-stage hb-spotlight-swap relative h-full w-full overflow-hidden rounded-2xl ring-1 ring-hb-ink/5 shadow-card group-hover:shadow-card-hover transition-shadow duration-200"
                  >
                    {currentDisplay.primaryImage &&
                    canUseNextImageUrl(currentDisplay.primaryImage) &&
                    failedSrc !== currentDisplay.primaryImage ? (
                      <Image
                        key={currentDisplay.primaryImage}
                        src={currentDisplay.primaryImage}
                        alt={currentProduct.title}
                        fill
                        sizes="(max-width: 640px) 160px, 204px"
                        loading="eager"
                        quality={85}
                        referrerPolicy="no-referrer"
                        onError={() => setFailedSrc(currentDisplay.primaryImage)}
                        className="object-cover object-center transition-transform duration-300 ease-out group-hover:scale-[1.03]"
                      />
                    ) : (
                      <SafeImg
                        src={currentDisplay.primaryImage}
                        alt={currentProduct.title}
                        eager
                        className="h-full w-full object-cover object-center transition-transform duration-300 ease-out group-hover:scale-[1.03]"
                      />
                    )}
                  </div>
                </Link>
              </div>
            ) : (
              <div className="flex flex-col justify-center gap-3 py-4">
                <p className="text-hb-sm font-semibold text-hb-ink">
                  전시장 실매물을 불러오고 있습니다.
                </p>
                <Link
                  href="/gallery"
                  className="hb-btn-primary h-9 self-start px-4 text-hb-xs"
                >
                  <span>판매 제품 보기</span>
                  <Icon d={ICON.arrow} className="w-3.5 h-3.5" />
                </Link>
              </div>
            )}
          </div>

          {/* 우측 7열: 1행 서비스 바로가기 6종 + 2행 스튜디오 품목 타일 8종 (모바일은 8개 품목 그리드 최상단 배치) */}
          <div className="order-1 sm:order-2 lg:col-span-7 flex flex-col gap-4 sm:gap-5">
            {/* 1행: 서비스 바로가기 타일 6종 */}
            <div className="order-2 sm:order-1 pt-4 border-t border-hb-border sm:pt-0 sm:border-t-0 grid grid-cols-3 sm:grid-cols-6 gap-2.5 sm:gap-3">
              {serviceShortcuts.map((item) => {
                const body = (
                  <>
                    <span className="relative block h-12 w-12 sm:h-14 sm:w-14 overflow-hidden rounded-xl bg-white ring-1 ring-hb-ink/5 transition-transform duration-200 group-hover:-translate-y-0.5 group-active:scale-[0.96]">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={item.imageSrc}
                        alt={item.imageAlt}
                        width={148}
                        height={148}
                        loading="eager"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover object-center"
                      />
                    </span>
                    <span className="text-hb-xs sm:text-hb-sm font-medium text-hb-ink group-hover:text-hb-brand-text transition-colors whitespace-nowrap">
                      {item.label}
                    </span>
                  </>
                );

                const tileClass =
                  "group flex flex-col items-center justify-center gap-2 rounded-xl bg-hb-canvas/70 hover:bg-hb-canvas px-2 py-3 text-center transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation]";

                if (item.kind === "link") {
                  return (
                    <Link
                      key={item.id}
                      href={item.href}
                      onClick={item.onClick}
                      className={tileClass}
                    >
                      {body}
                    </Link>
                  );
                }

                if (item.kind === "external") {
                  return (
                    <a
                      key={item.id}
                      href={item.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={item.onClick}
                      className={tileClass}
                    >
                      {body}
                    </a>
                  );
                }

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={item.onClick}
                    className={`${tileClass} cursor-pointer`}
                  >
                    {body}
                  </button>
                );
              })}
            </div>

            {/* 2행: 스튜디오 실사 품목 타일 8종 */}
            <div className="order-1 sm:order-2 sm:pt-5 sm:border-t sm:border-hb-border">
              <div className="grid grid-cols-4 sm:grid-cols-8 gap-x-2 sm:gap-x-2.5 gap-y-2.5 sm:gap-y-4">
                {SHOWROOM_CATEGORIES.map((item) => {
                  const isSelected = selectedCategoryKey === item.key;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      aria-pressed={isSelected}
                      aria-label={item.label}
                      onClick={() => handleCategoryPick(item)}
                      className="group min-w-0 flex flex-col items-center gap-1.5 sm:gap-2 rounded-xl py-0.5 text-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation]"
                    >
                      <span
                        className={`relative block aspect-square w-full max-w-[68px] sm:max-w-none overflow-hidden rounded-xl bg-hb-surface-muted transition-[transform,box-shadow] duration-200 group-hover:-translate-y-0.5 group-active:scale-[0.96] ${
                          isSelected
                            ? "ring-2 ring-hb-ink ring-offset-2 shadow-card"
                            : "ring-1 ring-hb-ink/5 group-hover:ring-hb-ink/15 group-hover:shadow-card"
                        }`}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={QUICK_CATEGORY_IMAGES[item.key]}
                          alt={item.imageAlt}
                          width={160}
                          height={160}
                          loading="eager"
                          decoding="async"
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover object-center transition-transform duration-300 ease-out group-hover:scale-[1.04]"
                        />
                      </span>
                      <span
                        className={`block max-w-full truncate text-hb-xs leading-tight tracking-[-0.03em] sm:tracking-[-0.01em] whitespace-nowrap transition-colors ${
                          isSelected
                            ? "font-semibold text-hb-ink"
                            : "font-medium text-hb-text-secondary group-hover:text-hb-ink"
                        }`}
                      >
                        {COMPACT_CATEGORY_LABELS[item.key]}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
