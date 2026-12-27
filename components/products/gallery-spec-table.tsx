"use client";

import React from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import {
  extractModelName,
  extractSpecCapsules,
  extractWidthMmFromText,
  formatProductPrice,
  getCategoryWarrantyInfo,
  hasProductPrice,
  isProductSold,
  normalizeProductCategory,
  splitImages,
  toggleQuoteBasketItem,
  trackEvent,
} from "../../lib/site";
import { Icon, ICON, SafeImg, useQuoteBasket } from "../../lib/ui";
import { ProductStatusBadge } from "./product-status-badge";
import type { ProductItem } from "./product-card";

interface GallerySpecTableProps {
  products: ProductItem[];
  isSelectMode?: boolean;
  selectedIds?: Set<string>;
  isAdmin?: boolean;
  onProductClick?: (product: ProductItem) => void;
  onQuickView?: (product: ProductItem) => void;
}

/**
 * 갤러리 스펙 비교 테이블 뷰
 * - 업소용 설비·다량 구매 고객이 규격(가로폭/용량/전압)·모델명·A/S·가격을
 *   한눈에 비교하고 바로 견적함(스플릿 비교)에 담을 수 있는 표 형식 뷰입니다.
 */
export function GallerySpecTable({
  products,
  isSelectMode = false,
  selectedIds,
  isAdmin = false,
  onProductClick,
  onQuickView,
}: GallerySpecTableProps) {
  const basketItems = useQuoteBasket();
  const basketIdSet = new Set(basketItems.map((item) => item.id));

  const handleToggleBasket = (e: React.MouseEvent, product: ProductItem) => {
    e.stopPropagation();
    e.preventDefault();
    const images = splitImages(product.image_url);
    const categoryLabel = normalizeProductCategory(product.category);
    const modelName =
      product.model_name !== undefined
        ? product.model_name
        : extractModelName(product.description, product.title);

    const res = toggleQuoteBasketItem({
      id: product.id,
      title: product.title,
      category: categoryLabel,
      price: product.price,
      status: product.status,
      conditionGrade: product.condition_grade,
      description: product.description,
      modelName,
      imageUrl: images[0] || null,
      quantity: 1,
    });

    if (res.limitReached) {
      toast.error("견적함에는 최대 8개까지 담을 수 있습니다.");
    } else if (res.added) {
      trackEvent("add_to_quote_basket", {
        category: categoryLabel,
        location: "spec_table",
      });
      toast.success("스플릿 비교 · 견적함에 담았습니다.");
    } else {
      toast("견적함에서 제외했습니다.");
    }
  };

  return (
    <div className="rounded-2xl border border-hb-border bg-white shadow-card overflow-hidden">
      <div
        tabIndex={0}
        role="region"
        aria-labelledby="gallery-spec-table-caption"
        className="hb-spec-table-wrap focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-hb-ink"
      >
        <table className="hb-spec-table text-left text-hb-xs sm:text-hb-sm">
          <caption id="gallery-spec-table-caption" className="sr-only">
            판매 매물 모델명, 핵심 규격, 보증 조건 및 가격 일람표
          </caption>
          <thead>
            <tr className="border-b border-hb-border bg-hb-canvas/70 text-hb-xs font-medium text-hb-text-secondary">
              <th scope="col" className="py-3.5 pl-4 pr-3 font-medium min-w-[260px]">
                매물명 / 분류
              </th>
              <th scope="col" className="px-3 py-3.5 font-medium whitespace-nowrap">
                모델명
              </th>
              <th scope="col" className="px-3 py-3.5 font-medium min-w-[190px]">
                핵심 규격 · 가로폭
              </th>
              <th scope="col" className="px-3 py-3.5 font-medium whitespace-nowrap">
                무상 A/S · 등급
              </th>
              <th
                scope="col"
                className="py-3.5 pl-3 pr-4 font-medium text-right whitespace-nowrap"
              >
                가격 · 비교 담기
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-hb-border">
            {products.map((product) => {
              const images = splitImages(product.image_url);
              const sold = isProductSold(product.status);
              const categoryLabel = normalizeProductCategory(product.category);
              const priced = hasProductPrice(product.price);
              const priceText = formatProductPrice(product.price, categoryLabel);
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
              const widthMm =
                product.width_mm !== undefined
                  ? product.width_mm
                  : extractWidthMmFromText(
                      `${product.title || ""}\n${product.description || ""}`
                    );
              const warrantyText = getCategoryWarrantyInfo(categoryLabel).shortLabel;
              const inBasket = basketIdSet.has(product.id);
              const isSelected = Boolean(selectedIds?.has(product.id));

              return (
                <tr
                  key={product.id}
                  onClick={() => {
                    if (isSelectMode && onProductClick) {
                      onProductClick(product);
                    }
                  }}
                  className={`transition-colors ${
                    isSelected
                      ? "bg-hb-orange-soft"
                      : sold
                      ? "bg-hb-canvas/60"
                      : "hover:bg-hb-canvas/60"
                  } ${isSelectMode ? "cursor-pointer" : ""}`}
                >
                  <th
                    scope="row"
                    className="py-3.5 pl-4 pr-3 font-normal text-left align-middle"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {isSelectMode && (
                        <span
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                            isSelected
                              ? "border-hb-orange bg-hb-orange text-white"
                              : "border-hb-border-strong bg-white text-transparent"
                          }`}
                        >
                          <Icon d={ICON.check} className="h-3.5 w-3.5" />
                        </span>
                      )}

                      <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg border border-hb-border bg-hb-canvas">
                        <SafeImg
                          src={images[0]}
                          alt={product.title}
                          className={`h-full w-full object-cover ${
                            sold ? "grayscale opacity-65" : ""
                          }`}
                        />
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex hb-flex-balance items-center gap-1.5 mb-1">
                          <span className="text-hb-xs font-medium text-hb-text-muted">
                            {categoryLabel}
                          </span>
                          <ProductStatusBadge
                            status={product.status}
                            createdAt={product.created_at}
                            showNew={false}
                          />
                        </div>
                        {isSelectMode && onProductClick ? (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onProductClick(product);
                            }}
                            className="text-left font-semibold text-hb-sm text-hb-ink hover:text-hb-brand-text line-clamp-2 break-keep rounded-sm cursor-pointer [touch-action:manipulation] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink"
                          >
                            {product.title}
                          </button>
                        ) : (
                          <Link
                            href={`/${product.id}`}
                            prefetch={false}
                            className="block font-semibold text-hb-sm text-hb-ink hover:text-hb-brand-text line-clamp-2 break-keep rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink"
                          >
                            {product.title}
                          </Link>
                        )}
                      </div>
                    </div>
                  </th>

                  <td
                    data-label="모델명"
                    className="px-3 py-3.5 text-hb-xs align-middle whitespace-nowrap tabular-nums"
                  >
                    {modelName ? (
                      <span className="font-medium text-hb-ink tracking-[-0.01em]">
                        {modelName}
                      </span>
                    ) : (
                      <span className="text-hb-text-muted">매장 문의</span>
                    )}
                  </td>

                  <td
                    data-label="핵심 규격 · 가로폭"
                    className="px-3 py-3.5 align-middle"
                  >
                    <div className="flex hb-flex-balance items-baseline justify-end sm:justify-start gap-x-2 gap-y-0.5 text-hb-xs">
                      {widthMm && (
                        <span className="font-medium text-hb-ink tabular-nums">
                          가로 {widthMm.toLocaleString()}mm
                        </span>
                      )}
                      {specCapsules.length > 0 ? (
                        <span className="font-normal text-hb-text-secondary tabular-nums">
                          {specCapsules.join(" · ")}
                        </span>
                      ) : !widthMm ? (
                        <span className="text-hb-text-muted">
                          세척 · 작동 점검 완료
                        </span>
                      ) : null}
                    </div>
                  </td>

                  <td
                    data-label="무상 A/S · 등급"
                    className="px-3 py-3.5 align-middle whitespace-nowrap"
                  >
                    <div className="text-right sm:text-left">
                      <span className="block text-hb-xs font-semibold text-hb-ink">
                        {warrantyText}
                      </span>
                      <span className="text-hb-xs text-hb-text-muted">
                        {product.condition_grade
                          ? product.condition_grade.split(" ")[0]
                          : "작동 점검"}
                      </span>
                    </div>
                  </td>

                  <td
                    data-label="가격 · 비교 담기"
                    className="py-3.5 pl-3 pr-4 align-middle whitespace-nowrap"
                  >
                    <div className="flex items-center justify-end gap-2">
                      <div className="text-right mr-1">
                        {sold ? (
                          <span className="text-hb-xs font-medium text-hb-text-muted">
                            판매완료
                          </span>
                        ) : priced ? (
                          <strong className="text-hb-sm sm:text-hb-base font-semibold text-hb-ink tabular-nums">
                            {priceText}
                          </strong>
                        ) : (
                          <span className="text-hb-xs sm:text-hb-sm font-semibold text-hb-brand-text">
                            {priceText || "견적 상담"}
                          </span>
                        )}
                      </div>

                      {!isSelectMode && onQuickView && (
                        <button
                          type="button"
                          onClick={() => onQuickView(product)}
                          aria-label={`${product.title} ${isAdmin ? "수정" : "미리보기"}`}
                          className="inline-flex min-h-[40px] items-center gap-1 rounded-lg border border-hb-border bg-white px-3 text-hb-xs font-semibold text-hb-text-secondary hover:border-hb-ink hover:text-hb-ink transition-colors cursor-pointer [touch-action:manipulation] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink"
                        >
                          <Icon
                            d={isAdmin ? ICON.pen : ICON.search}
                            className="w-3.5 h-3.5 text-hb-text-muted"
                          />
                          <span className="hidden xl:inline">
                            {isAdmin ? "수정" : "미리보기"}
                          </span>
                        </button>
                      )}

                      {!isSelectMode && !sold && (
                        <button
                          type="button"
                          onClick={(e) => handleToggleBasket(e, product)}
                          aria-pressed={inBasket}
                          aria-label={`${inBasket ? "담김" : "비교"} - ${product.title} ${
                            inBasket ? "비교함 제외" : "스플릿 비교 담기"
                          }`}
                          className={`inline-flex min-h-[40px] items-center gap-1 rounded-lg border px-3 text-hb-xs font-semibold transition-colors cursor-pointer [touch-action:manipulation] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink ${
                            inBasket
                              ? "border-hb-brand/40 bg-hb-orange-subtle text-hb-brand-text"
                              : "border-hb-border-strong bg-white text-hb-ink hover:bg-hb-ink hover:text-white hover:border-hb-ink"
                          }`}
                        >
                          <Icon
                            d={inBasket ? ICON.check : ICON.plus}
                            className="w-3.5 h-3.5"
                          />
                          <span>{inBasket ? "담김" : "비교"}</span>
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
