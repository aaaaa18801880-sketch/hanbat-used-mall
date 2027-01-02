"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import toast from "react-hot-toast";
import {
  canUseNextImageUrl,
  extractModelName,
  extractSpecCapsules,
  extractWidthMmFromText,
  formatProductPrice,
  getCategoryWarrantyInfo,
  hasProductPrice,
  isProductSold,
  MAX_QUOTE_BASKET_ITEMS,
  normalizeProductCategory,
  restoreQuoteBasket,
  splitImages,
  STORE,
  toggleQuoteBasketItem,
  trackEvent,
} from "../../lib/site";
import {
  buildProductCardDisplay,
  extractCardHighlightSpecs,
  splitCardPriceDisplay,
} from "../../lib/product-card-meta";
import {
  Icon,
  ICON,
  SafeImg,
  showUndoToast,
  useQuoteBasket,
} from "../../lib/ui";

export interface ProductItem {
  id: string;
  title: string;
  category: string | null;
  description?: string | null;
  brand?: string | null;
  model_name?: string | null;
  spec_capsules?: string[] | null;
  width_mm?: number | null;
  commercial_hint?: "showcase" | "bizFridge" | "kitchen" | null;
  voltage?: "220v" | "380v" | null;
  pyeong?: number | null;
  box_size?: number | null;
  manufacture_ym?: number | null;
  capacity_metric?: {
    value: number;
    unit: "평" | "L" | "kg" | "박스" | "mm";
    normalizedScore: number;
  } | null;
  sub_types?: string[] | null;
  search_text?: string | null;
  image_url: string | null;
  price: number | null;
  status: string | null;
  condition_grade?: string | null;
  created_at: string;
  views?: number | null;
}

export function ProductTrustMicroStrip({
  category,
  className = "",
}: {
  category?: string | null;
  className?: string;
}) {
  const normalizedCategory = normalizeProductCategory(category);
  const isHvac = normalizedCategory === "에어컨/냉난방기";
  const isMajorAppliance =
    normalizedCategory === "냉장고" || normalizedCategory === "세탁기/건조기";
  const warrantyHighlight =
    getCategoryWarrantyInfo(normalizedCategory).detailLabel;

  const items = [
    {
      step: "01.",
      title: "고압세척·작동 점검",
      desc:
        isHvac || isMajorAppliance
          ? "입고 확인, 고압세척 및 배송 전 작동 점검 완료"
          : "입고 확인, 내·외부 세척 및 배송 전 작동 점검 완료",
      accent: "text-hb-trust",
    },
    {
      step: "02.",
      title: "사후 무상 A/S 보증",
      desc: warrantyHighlight,
      accent: "text-hb-brand-text",
    },
    {
      step: "03.",
      title: "세금계산서·직배송",
      desc: "전자세금계산서 정식 발행 및 충청권 직배송",
      accent: "text-hb-ink",
    },
  ] as const;

  return (
    <section
      aria-label={`${STORE.name} 핵심 거래 보증 안내`}
      className={`border-y border-hb-border-warm ${className}`}
    >
      <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-hb-border-warm">
        {items.map((item) => (
          <div
            key={item.title}
            className="py-3 sm:py-3.5 sm:px-3.5 first:sm:pl-0 last:sm:pr-0"
          >
            <div className="flex items-baseline gap-1.5 text-hb-xs sm:text-hb-sm font-semibold text-hb-ink">
              <span
                className={`text-hb-xs font-semibold tabular-nums ${item.accent}`}
              >
                {item.step}
              </span>
              <span className="truncate">{item.title}</span>
            </div>
            <p className="mt-1 text-hb-xs leading-relaxed text-hb-text-muted break-keep">
              {item.desc}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}

export function ProductCard({
  product,
  onSelect,
  onQuickView,
  isSelectMode = false,
  isSelected = false,
  isAdmin = false,
  onDelete,
  eager = false,
  variant = "default",
}: {
  product: ProductItem;
  onSelect?: (product: ProductItem) => void;
  onQuickView?: (product: ProductItem) => void;
  isSelectMode?: boolean;
  isSelected?: boolean;
  isAdmin?: boolean;
  onDelete?: (id: string) => void;
  eager?: boolean;
  variant?: "default" | "minimal";
}) {
  const isMinimal = variant === "minimal";
  const images = splitImages(product.image_url);
  const primaryImage = images[0];
  const secondaryImage = images.length > 1 ? images[1] : null;
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const [secondaryFailedSrc, setSecondaryFailedSrc] = useState<string | null>(
    null
  );
  const canUseNextImage =
    canUseNextImageUrl(primaryImage) && failedSrc !== primaryImage;
  const canUseSecondaryNextImage =
    Boolean(secondaryImage) &&
    canUseNextImageUrl(secondaryImage) &&
    secondaryFailedSrc !== secondaryImage;
  const sold = isProductSold(product.status);
  const showHoverSecondary = Boolean(secondaryImage) && !sold && !isSelectMode;
  const categoryLabel = normalizeProductCategory(product.category);
  const modelName =
    product.model_name !== undefined
      ? product.model_name
      : extractModelName(product.description, product.title);
  const specCapsules =
    product.spec_capsules && product.spec_capsules.length > 0
      ? product.spec_capsules.slice(0, 3)
      : extractSpecCapsules(
          product.title,
          product.description,
          3,
          product.category
        );

  const { brandLabel, displayTitle, modelCode, specSummary, subMetaLine } =
    buildProductCardDisplay({
      title: product.title,
      categoryLabel,
      modelName,
      specCapsules,
    });
  const highlightSpecs = extractCardHighlightSpecs({
    subMetaLine,
    modelCode,
    specSummary,
    maxCount: 2,
  });
  const priceDisplay =
    !sold && hasProductPrice(product.price)
      ? splitCardPriceDisplay(formatProductPrice(product.price, categoryLabel))
      : null;

  const basketItems = useQuoteBasket();
  const inBasket = basketItems.some((x) => x.id === product.id);

  const handleToggleBasket = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    const previousSnapshot = [...basketItems];
    const resolvedWidthMm =
      product.width_mm !== undefined
        ? product.width_mm
        : extractWidthMmFromText(
            `${product.title || ""}\n${product.description || ""}`
          );
    const res = toggleQuoteBasketItem({
      id: product.id,
      title: product.title,
      category: categoryLabel,
      price: product.price,
      status: product.status,
      conditionGrade: product.condition_grade,
      description: product.description,
      modelName,
      specCapsules,
      widthMm: resolvedWidthMm,
      imageUrl: images[0] || null,
      quantity: 1,
    });
    if (res.limitReached) {
      toast.error(
        `셀프견적함에는 최대 ${MAX_QUOTE_BASKET_ITEMS}종까지 담을 수 있습니다.`
      );
    } else if (res.added) {
      trackEvent("add_to_quote_basket", {
        category: categoryLabel,
        location: "card",
      });
      toast.success("셀프견적함에 담았습니다.");
    } else {
      showUndoToast(
        "견적함에서 취소했습니다.",
        () => restoreQuoteBasket(previousSnapshot),
        { restoredMessage: "견적함에 다시 담았습니다." }
      );
    }
  };

  return (
    <article
      className={`group relative flex flex-col min-w-0 hb-product-card ${
        isMinimal
          ? "hb-product-card-elevated overflow-hidden rounded-2xl bg-white transition-[transform,box-shadow] duration-300 ease-out hover:-translate-y-1 has-[h3_a:focus-visible]:ring-2 has-[h3_a:focus-visible]:ring-hb-ink has-[h3_a:focus-visible]:ring-offset-2 has-[h3_button:focus-visible]:ring-2 has-[h3_button:focus-visible]:ring-hb-ink has-[h3_button:focus-visible]:ring-offset-2"
          : "rounded-xl transition-transform duration-200 hover:-translate-y-0.5 has-[h3_a:focus-visible]:ring-2 has-[h3_a:focus-visible]:ring-hb-ink has-[h3_a:focus-visible]:ring-offset-4 has-[h3_button:focus-visible]:ring-2 has-[h3_button:focus-visible]:ring-hb-ink has-[h3_button:focus-visible]:ring-offset-4"
      } ${isSelected ? "ring-2 ring-hb-brand ring-offset-4" : ""}`}
    >
      {/* 1. 제품 실물 중심의 4:5 갤러리 플린스 포토 프레임 */}
      <div
        className={`hb-product-photo-stage relative aspect-[4/5] w-full overflow-hidden ${
          isMinimal ? "border-b border-hb-border/50" : "rounded-xl"
        }`}
      >
        {canUseNextImage && primaryImage ? (
          <Image
            key={primaryImage}
            src={primaryImage}
            alt={product.title}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            loading={eager ? "eager" : "lazy"}
            quality={80}
            referrerPolicy="no-referrer"
            onError={() => setFailedSrc(primaryImage)}
            className={`object-cover object-center transition-transform duration-300 ease-out group-hover:scale-[1.02] ${
              sold ? "grayscale opacity-55" : ""
            }`}
          />
        ) : (
          <SafeImg
            src={primaryImage}
            alt={product.title}
            eager={eager}
            className={`h-full w-full object-cover object-center transition-transform duration-300 ease-out group-hover:scale-[1.02] ${
              sold ? "grayscale opacity-55" : ""
            }`}
          />
        )}

        {showHoverSecondary && secondaryImage && (
          <div
            aria-hidden="true"
            className="hb-product-photo-stage pointer-events-none hidden lg:block absolute inset-0 opacity-0 transition-opacity duration-300 ease-out group-hover:opacity-100"
          >
            {canUseSecondaryNextImage ? (
              <Image
                key={secondaryImage}
                src={secondaryImage}
                alt=""
                fill
                sizes="(max-width: 1024px) 33vw, 25vw"
                loading="lazy"
                quality={75}
                referrerPolicy="no-referrer"
                onError={() => setSecondaryFailedSrc(secondaryImage)}
                className="object-cover object-center transition-transform duration-300 ease-out group-hover:scale-[1.02]"
              />
            ) : (
              <SafeImg
                src={secondaryImage}
                alt=""
                className="h-full w-full object-cover object-center transition-transform duration-300 ease-out group-hover:scale-[1.02]"
              />
            )}
          </div>
        )}

        {sold && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-hb-ink/45">
            <span className="hb-trim rounded-md bg-hb-ink px-3 py-1.5 text-hb-xs font-semibold tracking-[0.02em] text-white">
              판매완료
            </span>
          </div>
        )}

        {/* 견적 담기 필 버튼 (일반 고객은 우상단 상시 노출, 관리자는 삭제 버튼과 겹치지 않게 우하단 배치) */}
        {!sold && !isSelectMode && (
          <button
            type="button"
            onClick={handleToggleBasket}
            aria-pressed={inBasket}
            aria-label={
              inBasket
                ? `${product.title} 견적 담기 취소`
                : `${product.title} 견적함에 담기`
            }
            title={inBasket ? "견적함에서 취소" : "견적함에 담기"}
            className={`absolute ${
              isAdmin ? "bottom-2.5 right-2.5" : "top-2.5 right-2.5"
            } z-20 inline-flex h-7 items-center gap-1 rounded-full border px-2.5 text-hb-xs font-semibold whitespace-nowrap backdrop-blur-sm transition-[background-color,color,border-color,transform] duration-150 active:scale-[0.96] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation] ${
              inBasket
                ? "border-hb-brand bg-hb-brand text-white shadow-sm hover:bg-hb-orange-hover"
                : "border-hb-ink/15 bg-white/95 text-hb-ink shadow-xs hover:border-hb-ink hover:bg-hb-ink hover:text-white"
            }`}
          >
            <Icon
              d={inBasket ? ICON.check : ICON.plus}
              className="h-3 w-3 shrink-0"
            />
            <span>{inBasket ? "견적 담김" : "견적 담기"}</span>
          </button>
        )}

        {isSelectMode && (
          <div
            className={`absolute left-2.5 top-2.5 z-20 flex h-6 w-6 items-center justify-center rounded-md border transition-colors ${
              isSelected
                ? "border-hb-brand bg-hb-brand text-white"
                : "border-hb-border-strong bg-white/95 text-transparent"
            }`}
          >
            <Icon d={ICON.check} className="h-3.5 w-3.5" />
          </div>
        )}

        {isAdmin && !isSelectMode && onQuickView && (
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onQuickView(product);
            }}
            title="관리자 수정"
            aria-label={`${product.title} 수정`}
            className="absolute left-2.5 top-2.5 z-20 inline-flex items-center gap-1 rounded-lg border border-hb-border bg-white/95 px-2.5 py-1 text-hb-xs font-semibold text-hb-ink hover:border-hb-ink hover:bg-hb-ink hover:text-white transition-colors cursor-pointer [touch-action:manipulation] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink"
          >
            <Icon d={ICON.pen} className="w-3 h-3 text-hb-brand-text" />
            <span>수정</span>
          </button>
        )}

        {isAdmin && !isSelectMode && onDelete && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              e.preventDefault();
              onDelete(product.id);
            }}
            title="상품 삭제"
            aria-label={`${product.title} 삭제`}
            className="absolute right-2.5 top-2.5 z-20 flex h-8 w-8 items-center justify-center rounded-lg border border-hb-border bg-white/95 text-red-600 hover:bg-red-50 transition-colors cursor-pointer [touch-action:manipulation] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink"
          >
            <Icon d={ICON.close} className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* 2. 브랜드 · 제품명 · 핵심 스펙 (CSS Subgrid 2번 트랙) */}
      <div
        className={`hb-product-info min-w-0 ${
          isMinimal ? "px-3 pt-2.5 sm:px-4 sm:pt-3" : "pt-3.5 px-0.5"
        }`}
      >
        <div className="flex items-center justify-between gap-2 min-w-0">
          <span className="truncate text-hb-xs font-medium tracking-[-0.01em] text-hb-text-muted">
            {brandLabel}
          </span>
          {modelCode && (
            <span className="hb-product-model-code shrink-0 max-w-[48%] truncate text-hb-xs text-hb-text-muted tabular-nums">
              {modelCode}
            </span>
          )}
        </div>

        <h3
          className={`mt-1 hb-product-title line-clamp-2 font-sans font-semibold leading-[1.42] tracking-[-0.02em] transition-colors duration-200 break-keep text-hb-sm sm:text-hb-base ${
            sold
              ? "text-hb-text-muted"
              : "text-hb-ink group-hover:text-hb-brand-text"
          }`}
        >
          {onSelect ? (
            <button
              type="button"
              aria-label={`${product.title} ${
                isSelectMode ? "선택" : "상세 보기"
              }`}
              onClick={() => onSelect(product)}
              className="text-left focus-visible:outline-none after:absolute after:inset-0 after:z-10 cursor-pointer [touch-action:manipulation]"
            >
              {displayTitle}
            </button>
          ) : (
            <Link
              href={`/${product.id}`}
              prefetch={false}
              className="focus-visible:outline-none after:absolute after:inset-0 after:z-10 [touch-action:manipulation]"
            >
              {displayTitle}
            </Link>
          )}
        </h3>

        <p className="mt-1 truncate text-hb-xs leading-[1.45] text-hb-text-muted">
          {highlightSpecs.length > 0 ? (
            highlightSpecs.map((spec, idx) => (
              <React.Fragment key={spec}>
                {idx > 0 && (
                  <span
                    aria-hidden="true"
                    className="mx-1 text-hb-border-strong"
                  >
                    ·
                  </span>
                )}
                {spec}
              </React.Fragment>
            ))
          ) : (
            <span aria-hidden="true">{"\u00A0"}</span>
          )}
        </p>
      </div>

      {/* 3. 가격 (CSS Subgrid 3번 트랙 — 하단 기준선 정렬) */}
      <div
        className={`hb-product-footer mt-auto self-end w-full min-w-0 ${
          isMinimal
            ? "px-3 pt-2 pb-3 sm:px-4 sm:pt-2.5 sm:pb-3.5"
            : "pt-3 px-0.5"
        }`}
      >
        <div
          data-sold={sold ? "true" : undefined}
          className="hb-product-price-row flex items-center justify-between gap-2 min-w-0"
        >
          {sold ? (
            <>
              <span className="text-hb-xs sm:text-hb-sm font-semibold text-hb-text-muted">
                판매완료
              </span>
              <span className="truncate text-hb-xs text-hb-text-muted">
                유사매물 문의
              </span>
            </>
          ) : (
            <>
              {priceDisplay ? (
                <span className="inline-flex items-baseline gap-0.5 text-hb-ink tabular-nums whitespace-nowrap">
                  <span className="font-display text-hb-base sm:text-hb-lg font-semibold tracking-[-0.025em]">
                    {priceDisplay.amount}
                  </span>
                  {priceDisplay.suffix && (
                    <span className="font-sans text-hb-xs sm:text-hb-sm font-medium text-hb-text-secondary">
                      {priceDisplay.suffix}
                    </span>
                  )}
                </span>
              ) : (
                <span className="text-hb-xs sm:text-hb-sm font-semibold tracking-[-0.015em] text-hb-text-secondary transition-colors group-hover:text-hb-brand-text whitespace-nowrap">
                  가격 상담
                </span>
              )}
              {isMinimal && !isSelectMode && (
                <span
                  aria-hidden="true"
                  className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-hb-canvas text-hb-text-secondary transition-[background-color,color,transform] duration-200 group-hover:bg-hb-ink group-hover:text-white group-hover:translate-x-0.5"
                >
                  <Icon d={ICON.right} className="h-3 w-3" />
                </span>
              )}
            </>
          )}
        </div>

        {!sold && !isSelectMode && inBasket && (
          <div className="relative z-20 mt-2.5">
            <Link
              href="/quote"
              prefetch={false}
              onClick={(e) => e.stopPropagation()}
              aria-label={`${product.title} 담긴 셀프견적으로 이동`}
              className="inline-flex w-full h-9 items-center justify-center gap-1 rounded-lg border border-hb-brand/30 bg-hb-orange-subtle px-3 text-hb-xs font-semibold text-hb-brand-text hover:bg-hb-brand hover:text-white active:scale-[0.98] transition-[background-color,color,transform] duration-150 whitespace-nowrap [touch-action:manipulation] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink focus-visible:ring-offset-1"
            >
              <span className="truncate">견적함 담김 · 셀프견적 보기</span>
              <Icon d={ICON.right} className="h-3.5 w-3.5 shrink-0" />
            </Link>
          </div>
        )}
      </div>
    </article>
  );
}
