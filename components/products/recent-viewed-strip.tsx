// 파일 경로: components/products/recent-viewed-strip.tsx
"use client";

import React, { useSyncExternalStore } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import {
  clearRecentViewedProducts,
  EMPTY_RECENT_VIEWED,
  formatProductPrice,
  getRecentViewedProducts,
  hasProductPrice,
  isProductSold,
  MAX_QUOTE_BASKET_ITEMS,
  removeRecentViewedProduct,
  subscribeRecentViewed,
  toggleQuoteBasketItem,
} from "../../lib/site";
import { splitCardPriceDisplay } from "../../lib/product-card-meta";
import { Icon, ICON } from "../../lib/icons";
import { SafeImg, useQuoteBasket } from "../../lib/ui";

const getServerRecentSnapshot = () => EMPTY_RECENT_VIEWED;

/**
 * 비로그인 최근 본 매물 가로 스트립 컴포넌트
 * - compact 모드: /gallery 상단 배치용 슬림 원라인 카드 + 원클릭 비교·견적함 담기
 * - 기본 모드: /[id] 하단 배치용 elevated 카드 스트립 (ProductCard와 동일 비율·조형)
 */
export function RecentViewedStrip({
  excludeId,
  compact = false,
  className = "",
}: {
  excludeId?: string;
  compact?: boolean;
  className?: string;
}) {
  const allItems = useSyncExternalStore(
    subscribeRecentViewed,
    getRecentViewedProducts,
    getServerRecentSnapshot
  );
  const basketItems = useQuoteBasket();

  const items = excludeId
    ? allItems.filter((x) => x.id !== excludeId)
    : allItems;

  if (items.length === 0) return null;

  if (compact) {
    return (
      <section
        aria-label="최근 본 매물"
        className={`border-y border-hb-border bg-white py-3.5 ${className}`}
      >
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-hb-xs font-semibold text-hb-ink tabular-nums">
              최근 본 매물 ({items.length})
            </span>
            <span className="hidden sm:inline text-hb-xs text-hb-text-muted truncate">
              확인한 매물을 바로 비교·견적함에 담을 수 있습니다
            </span>
          </div>
          <button
            type="button"
            onClick={() => clearRecentViewedProducts()}
            className="shrink-0 min-h-[32px] inline-flex items-center text-hb-xs font-medium text-hb-text-muted hover:text-hb-ink underline underline-offset-4 cursor-pointer"
          >
            기록 비우기
          </button>
        </div>

        <div className="flex gap-2.5 overflow-x-auto pb-0.5 scrollbar-none">
          {items.map((item) => {
            const sold = isProductSold(item.status);
            const inBasket = basketItems.some((b) => b.id === item.id);
            return (
              <div
                key={item.id}
                className="group flex w-[248px] sm:w-[272px] shrink-0 items-center gap-2.5 rounded-xl border border-hb-border/80 bg-hb-canvas/60 px-2.5 py-2 hover:bg-white hover:border-hb-border-strong transition-colors"
              >
                <Link
                  href={`/${item.id}`}
                  prefetch={false}
                  className="flex min-w-0 flex-1 items-center gap-2.5"
                >
                  <div className="hb-product-photo-stage relative h-11 w-11 shrink-0 overflow-hidden rounded-lg">
                    <SafeImg
                      src={item.imageUrl}
                      alt={item.title}
                      className={`h-full w-full object-cover object-center ${
                        sold ? "grayscale opacity-65" : ""
                      }`}
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <span className="block text-hb-xs font-medium text-hb-text-muted truncate">
                      {item.category}
                    </span>
                    <p className="truncate text-hb-xs font-semibold text-hb-ink group-hover:text-hb-brand-text transition-colors">
                      {item.title}
                    </p>
                  </div>
                </Link>

                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      const res = toggleQuoteBasketItem({
                        id: item.id,
                        title: item.title,
                        category: item.category,
                        price: item.price,
                        status: item.status,
                        imageUrl: item.imageUrl,
                      });
                      if (res.limitReached) {
                        toast.error(
                          `견적함에는 최대 ${MAX_QUOTE_BASKET_ITEMS}개까지 담을 수 있습니다.`
                        );
                      } else if (res.added) {
                        toast.success("비교·견적함에 담았습니다.");
                      } else {
                        toast("비교·견적함에서 뺐습니다.");
                      }
                    }}
                    className={`inline-flex min-h-[32px] items-center rounded-lg px-2.5 text-hb-xs font-medium transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink ${
                      inBasket
                        ? "bg-hb-ink text-white"
                        : "border border-hb-border-strong bg-white text-hb-ink hover:border-hb-ink"
                    }`}
                    aria-label={
                      inBasket
                        ? `${item.title} 비교함에서 제거`
                        : `${item.title} 비교함에 담기`
                    }
                  >
                    {inBasket ? "담김" : "비교담기"}
                  </button>
                  <button
                    type="button"
                    onClick={() => removeRecentViewedProduct(item.id)}
                    aria-label={`${item.title} 최근 본 목록에서 삭제`}
                    className="grid h-8 w-8 place-items-center rounded-lg text-hb-text-muted hover:bg-hb-warm hover:text-hb-ink transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink"
                  >
                    <Icon d={ICON.close} className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    );
  }

  return (
    <section
      aria-label="최근 본 매물"
      className={`pt-8 border-t border-hb-border ${className}`}
    >
      <div className="flex items-center justify-between gap-2 mb-4">
        <div className="flex flex-wrap items-baseline gap-2">
          <h2 className="text-hb-lg sm:text-hb-xl font-semibold tracking-[-0.025em] text-hb-ink">
            최근 본 매물{" "}
            <span className="font-medium text-hb-text-muted tabular-nums">
              ({items.length})
            </span>
          </h2>
          <span className="hidden sm:inline text-hb-xs text-hb-text-muted">
            현재 기기에만 안전하게 보관됩니다
          </span>
        </div>
        <button
          type="button"
          onClick={() => clearRecentViewedProducts()}
          className="inline-flex min-h-[32px] items-center text-hb-xs font-medium text-hb-text-muted hover:text-hb-ink underline underline-offset-4 cursor-pointer"
        >
          기록 비우기
        </button>
      </div>

      <div className="flex gap-4 overflow-x-auto pb-2 pt-0.5 scrollbar-none">
        {items.map((item) => {
          const sold = isProductSold(item.status);
          const priceDisplay =
            !sold && hasProductPrice(item.price)
              ? splitCardPriceDisplay(
                  formatProductPrice(item.price, item.category)
                )
              : null;

          return (
            <div
              key={item.id}
              className="group relative flex w-[176px] sm:w-[204px] shrink-0 flex-col overflow-hidden rounded-2xl bg-white hb-card-elevated transition-[transform,box-shadow] duration-200 hover:-translate-y-0.5"
            >
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  removeRecentViewedProduct(item.id);
                }}
                aria-label={`${item.title} 최근 본 목록에서 삭제`}
                className="absolute right-2 top-2 z-20 grid h-7 w-7 place-items-center rounded-full bg-white/90 text-hb-text-secondary shadow-xs backdrop-blur-sm transition-[opacity,background-color,color] duration-150 hover:bg-hb-ink hover:text-white cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink lg:opacity-0 lg:group-hover:opacity-100 lg:focus-visible:opacity-100"
              >
                <Icon d={ICON.close} className="w-3.5 h-3.5" />
              </button>

              <Link
                href={`/${item.id}`}
                prefetch={false}
                className="flex flex-1 flex-col focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-hb-ink"
              >
                <div className="hb-product-photo-stage relative aspect-[4/5] w-full overflow-hidden border-b border-hb-border/60">
                  <SafeImg
                    src={item.imageUrl}
                    alt={item.title}
                    className={`h-full w-full object-cover object-center transition-transform duration-300 group-hover:scale-[1.02] ${
                      sold ? "grayscale opacity-60" : ""
                    }`}
                  />
                  {sold && (
                    <div className="absolute inset-0 z-10 flex items-center justify-center bg-hb-ink/45">
                      <span className="rounded-md bg-hb-ink/90 px-2.5 py-1 text-hb-xs font-semibold tracking-[0.02em] text-white">
                        판매완료
                      </span>
                    </div>
                  )}
                </div>
                <div className="p-3.5 flex flex-1 flex-col justify-between gap-2.5 bg-white">
                  <div>
                    <span className="block text-hb-xs font-medium text-hb-text-muted truncate">
                      {item.category}
                    </span>
                    <p className="mt-1 line-clamp-2 text-hb-sm font-semibold leading-[1.4] text-hb-ink group-hover:text-hb-brand-text transition-colors break-keep">
                      {item.title}
                    </p>
                  </div>
                  {sold ? (
                    <span className="text-hb-xs font-medium text-hb-text-muted">
                      판매완료
                    </span>
                  ) : priceDisplay ? (
                    <span className="inline-flex items-baseline gap-0.5 text-hb-ink tabular-nums whitespace-nowrap">
                      <span className="text-hb-base font-bold tracking-[-0.02em]">
                        {priceDisplay.amount}
                      </span>
                      {priceDisplay.suffix && (
                        <span className="text-hb-xs font-medium text-hb-text-secondary">
                          {priceDisplay.suffix}
                        </span>
                      )}
                    </span>
                  ) : (
                    <span className="text-hb-xs font-medium text-hb-text-secondary">
                      가격 상담
                    </span>
                  )}
                </div>
              </Link>
            </div>
          );
        })}
      </div>
    </section>
  );
}
