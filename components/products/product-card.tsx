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
  resolveCardWarrantyCategory,
  splitWarrantyHighlight,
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
  model_name?: string | null;
  spec_capsules?: string[] | null;
  width_mm?: number | null;
  commercial_hint?: "showcase" | "bizFridge" | "kitchen" | null;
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
      desc: "사업자 계산서 100% 정식 발행 및 충청권 직배송",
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
            <div className="flex items-baseline gap-1.5 text-hb-xs sm:text-hb-sm font-bold text-hb-ink">
              <span
                className={`font-mono text-hb-xs font-bold tabular-nums ${item.accent}`}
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
}: {
  product: ProductItem;
  onSelect?: (product: ProductItem) => void;
  onQuickView?: (product: ProductItem) => void;
  isSelectMode?: boolean;
  isSelected?: boolean;
  isAdmin?: boolean;
  onDelete?: (id: string) => void;
  eager?: boolean;
}) {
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

  const {
    brandLabel,
    hasBrand,
    displayTitle,
    specSummary,
    subMetaLine,
  } = buildProductCardDisplay({
    title: product.title,
    categoryLabel,
    modelName,
    specCapsules,
  });
  const cardHeadingTitle = hasBrand
    ? `${brandLabel} ${displayTitle}`
    : displayTitle;
  const compactMetaLine = subMetaLine || specSummary || "\u00A0";
  const warrantyCategory = resolveCardWarrantyCategory(
    categoryLabel,
    product.title
  );
  const warrantyHighlight = splitWarrantyHighlight(
    getCategoryWarrantyInfo(warrantyCategory).compactLabel
  );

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
      className={`group relative flex flex-col min-w-0 hb-product-card rounded-md transition-opacity duration-200 has-[h3_a:focus-visible]:ring-2 has-[h3_a:focus-visible]:ring-hb-ink has-[h3_a:focus-visible]:ring-offset-4 has-[h3_button:focus-visible]:ring-2 has-[h3_button:focus-visible]:ring-hb-ink has-[h3_button:focus-visible]:ring-offset-4 ${
        isSelected ? "ring-2 ring-hb-orange ring-offset-4" : ""
      }`}
    >
      {/* 1. 제품 실물 중심의 대형 4:5 스튜디오 갤러리 포토 프레임 */}
      <div className="hb-product-photo-stage relative aspect-[4/5] w-full overflow-hidden rounded-sm">
        {canUseNextImage && primaryImage ? (
          <Image
            key={primaryImage}
            src={primaryImage}
            alt={product.title}
            fill
            sizes="(max-width: 768px) 50vw, (max-width: 1280px) 33vw, 310px"
            loading={eager ? "eager" : "lazy"}
            quality={80}
            referrerPolicy="no-referrer"
            onError={() => setFailedSrc(primaryImage)}
            className={`object-cover object-center mix-blend-multiply transition-transform duration-500 ease-out group-hover:scale-[1.03] ${
              sold ? "grayscale opacity-55" : ""
            }`}
          />
        ) : (
          <SafeImg
            src={primaryImage}
            alt={product.title}
            eager={eager}
            className={`h-full w-full object-cover object-center mix-blend-multiply transition-transform duration-500 ease-out group-hover:scale-[1.03] ${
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
                sizes="(max-width: 1280px) 33vw, 310px"
                loading="lazy"
                quality={75}
                referrerPolicy="no-referrer"
                onError={() => setSecondaryFailedSrc(secondaryImage)}
                className="object-cover object-center mix-blend-multiply transition-transform duration-500 ease-out group-hover:scale-[1.03]"
              />
            ) : (
              <SafeImg
                src={secondaryImage}
                alt=""
                className="h-full w-full object-cover object-center mix-blend-multiply transition-transform duration-500 ease-out group-hover:scale-[1.03]"
              />
            )}
          </div>
        )}

        {sold && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-hb-ink/40 backdrop-blur-[1px]">
            <span className="hb-trim rounded-sm bg-hb-ink/95 px-3 py-1.5 text-hb-xs font-bold tracking-[0.04em] text-white">
              판매완료
            </span>
          </div>
        )}

        {!isSelectMode && !sold && inBasket && (
          <div className="pointer-events-none absolute bottom-2.5 left-2.5 z-20 inline-flex items-center gap-1 rounded-sm bg-hb-ink/90 px-2 py-1 text-hb-xs font-bold text-white backdrop-blur-sm">
            <Icon d={ICON.check} className="h-3 w-3 text-hb-orange-light" />
            <span>견적 담김</span>
          </div>
        )}

        {isSelectMode && (
          <div
            className={`absolute left-2.5 top-2.5 z-20 flex h-6 w-6 items-center justify-center rounded-sm border transition-colors ${
              isSelected
                ? "border-hb-orange bg-hb-orange text-white"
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
            className="absolute left-2.5 top-2.5 z-20 inline-flex items-center gap-1 rounded-sm border border-hb-border bg-white/95 backdrop-blur-md px-2.5 py-1 text-hb-xs font-bold text-hb-ink shadow-2xs hover:border-hb-ink hover:bg-hb-ink hover:text-white transition-colors cursor-pointer [touch-action:manipulation] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink"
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
            className="absolute right-2.5 top-2.5 z-20 flex h-7 w-7 items-center justify-center rounded-sm border border-hb-border bg-white/95 text-red-700 shadow-2xs hover:bg-red-50 transition-colors cursor-pointer [touch-action:manipulation] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink"
          >
            <Icon d={ICON.close} className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* 2. 사진 비중을 살린 컴팩트 제품명 · 핵심 스펙 · 가격/견적 영역 */}
      <div className="flex flex-1 flex-col pt-2.5 min-w-0">
        <div className="min-w-0">
          {/* 제품명 (군더더기 여백 없는 1~2줄) */}
          <h3
            className={`line-clamp-2 text-hb-xs sm:text-hb-sm font-bold leading-[1.35] tracking-[-0.02em] transition-colors break-keep ${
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
                {cardHeadingTitle}
              </button>
            ) : (
              <Link
                href={`/${product.id}`}
                className="focus-visible:outline-none after:absolute after:inset-0 after:z-10 [touch-action:manipulation]"
              >
                {cardHeadingTitle}
              </Link>
            )}
          </h3>

          {/* 핵심 스펙 · 모델코드 1줄 */}
          <p className="mt-0.5 truncate text-hb-xs leading-[1.4] text-hb-text-muted">
            {compactMetaLine}
          </p>
        </div>

        {/* 가격 · 보증 + 컴팩트 견적 담기 바 (행 하단 정렬) */}
        <div className="mt-auto pt-2.5 space-y-2 min-w-0">
          <div className="flex items-baseline justify-between gap-1.5 min-w-0">
            {sold ? (
              <>
                <span className="text-hb-xs sm:text-hb-sm font-bold text-hb-text-muted">
                  판매완료
                </span>
                <span className="truncate text-hb-xs text-hb-text-muted">
                  유사매물 문의
                </span>
              </>
            ) : (
              <>
                {hasProductPrice(product.price) ? (
                  <span className="text-hb-sm font-extrabold text-hb-ink tabular-nums whitespace-nowrap tracking-[-0.02em]">
                    {formatProductPrice(product.price, categoryLabel)}
                  </span>
                ) : (
                  <span className="text-hb-sm font-extrabold text-hb-ink whitespace-nowrap tracking-[-0.02em]">
                    가격 상담
                  </span>
                )}
                <span className="truncate text-hb-xs font-medium text-hb-trust tabular-nums">
                  {warrantyHighlight.accent} {warrantyHighlight.label}
                </span>
              </>
            )}
          </div>

          {!sold && !isSelectMode && (
            <div className="relative z-20 flex items-center gap-1.5">
              {inBasket ? (
                <>
                  <Link
                    href="/quote"
                    onClick={(e) => e.stopPropagation()}
                    aria-label={`${product.title} 담긴 셀프견적으로 이동`}
                    className="inline-flex flex-1 min-w-0 h-10 sm:h-9 items-center justify-center gap-1 rounded-sm bg-hb-ink px-2.5 text-hb-xs font-bold text-white hover:bg-hb-orange transition-colors whitespace-nowrap [touch-action:manipulation] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink focus-visible:ring-offset-1"
                  >
                    <span className="truncate">셀프견적 이동</span>
                    <Icon d={ICON.right} className="h-3 w-3 shrink-0" />
                  </Link>
                  <button
                    type="button"
                    onClick={handleToggleBasket}
                    aria-label={`${product.title} 견적 담기 취소`}
                    title="견적함에서 취소"
                    className="inline-flex h-10 w-10 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-sm border border-hb-border-strong bg-white text-hb-text-secondary hover:border-red-300 hover:bg-red-50 hover:text-red-700 active:scale-[0.97] transition-colors cursor-pointer [touch-action:manipulation] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink focus-visible:ring-offset-1"
                  >
                    <Icon d={ICON.close} className="h-3.5 w-3.5 shrink-0" />
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={handleToggleBasket}
                  aria-pressed={false}
                  aria-label={`${product.title} 셀프견적함에 담기`}
                  className="inline-flex w-full h-10 sm:h-9 items-center justify-center gap-1.5 rounded-sm border border-hb-border-strong bg-white px-3 text-hb-xs font-bold text-hb-ink hover:border-hb-ink hover:bg-hb-ink hover:text-white active:scale-[0.98] transition-colors whitespace-nowrap cursor-pointer [touch-action:manipulation] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink focus-visible:ring-offset-1"
                >
                  <Icon d={ICON.plus} className="h-3.5 w-3.5 shrink-0" />
                  <span>견적 담기</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
