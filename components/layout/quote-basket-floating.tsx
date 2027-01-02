"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { ICON, Icon } from "../../lib/icons";
import { DesktopConsultDock } from "./desktop-consult-dock";
import {
  STORE,
  smsHref,
  buildQuoteBasketSmsBody,
  trackEvent,
  removeQuoteBasketItem,
  updateQuoteBasketItemQuantity,
  clearQuoteBasket,
  restoreQuoteBasket,
  formatProductPrice,
  isProductSold,
} from "../../lib/site";
import {
  SafeImg,
  useQuoteBasket,
  copyQuoteAndOpenKakao,
  showUndoToast,
} from "./ui-primitives";

const ProductCompareModal = dynamic(
  () =>
    import("../products/product-compare-modal").then(
      (m) => m.ProductCompareModal
    ),
  { ssr: false }
);

const QuoteDocumentModal = dynamic(
  () =>
    import("../quote/quote-document-modal").then(
      (m) => m.QuoteDocumentModal
    ),
  { ssr: false }
);

/* ════════════════════════════════════════════════════════════
   관심 매물 플로팅 견적함 바 (라이트 글래스 미니멀 도크)
   ════════════════════════════════════════════════════════════ */
export function QuoteBasketFloatingBar() {
  const pathname = usePathname();
  const items = useQuoteBasket();
  const [expanded, setExpanded] = useState(false);
  const [compareOpen, setCompareOpen] = useState(false);
  const [quoteDocOpen, setQuoteDocOpen] = useState(false);
  const asideRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!expanded || compareOpen || quoteDocOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setExpanded(false);
      }
    };

    const handlePointerDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (asideRef.current?.contains(target)) return;
      if (target.closest("[data-hb-undo-toast]")) return;
      setExpanded(false);
    };

    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("pointerdown", handlePointerDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("pointerdown", handlePointerDown);
    };
  }, [expanded, compareOpen, quoteDocOpen]);

  if (items.length === 0 || pathname === "/quote") return null;

  const totalUnits = items.reduce(
    (acc, it) => acc + (it.quantity && it.quantity > 0 ? it.quantity : 1),
    0
  );

  const previewThumbs = items.slice(0, 2);

  const handleClearBasketWithUndo = () => {
    const snapshot = [...items];
    clearQuoteBasket();
    setExpanded(false);
    showUndoToast(
      `담은 제품 ${snapshot.length}종을 모두 비웠습니다.`,
      () => restoreQuoteBasket(snapshot),
      { restoredMessage: `견적함 ${snapshot.length}종을 되돌렸습니다.` }
    );
  };

  const handleRemoveItemWithUndo = (id: string, title: string) => {
    const snapshot = [...items];
    removeQuoteBasketItem(id);
    showUndoToast(
      "견적함에서 뺐습니다.",
      () => restoreQuoteBasket(snapshot),
      { restoredMessage: `'${title}' 항목을 되돌렸습니다.` }
    );
  };

  return (
    <>
      <aside
        ref={asideRef}
        aria-label="견적함 빠른 관리"
        className={`fixed bottom-[calc(68px+env(safe-area-inset-bottom))] lg:bottom-6 left-3 right-3 sm:left-1/2 sm:right-auto sm:-translate-x-1/2 z-40 border border-hb-border-strong/80 bg-white/95 backdrop-blur-xl text-hb-ink shadow-floating overflow-hidden transition-[max-width,border-radius,box-shadow] duration-200 ${
          expanded
            ? "rounded-2xl sm:w-[calc(100vw-32px)] sm:max-w-[460px]"
            : "rounded-2xl sm:rounded-full sm:w-auto sm:max-w-[calc(100vw-48px)]"
        }`}
      >
        {expanded ? (
          /* ═════════════ 확장 시트 (단일 밝은 팝오버 · 중복 하단 바 없음) ═════════════ */
          <div className="bg-white">
            {/* 헤더 */}
            <div className="flex items-center justify-between gap-3 border-b border-hb-border px-5 py-3.5">
              <div className="flex items-baseline gap-2 min-w-0">
                <span className="text-hb-base font-semibold tracking-[-0.02em] text-hb-ink">
                  견적함
                </span>
                <span className="text-hb-xs font-medium text-hb-text-muted tabular-nums">
                  {items.length}종 · {totalUnits}대
                </span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={handleClearBasketWithUndo}
                  className="inline-flex h-8 items-center rounded-lg px-2 text-hb-xs font-medium text-hb-text-muted hover:bg-hb-canvas hover:text-hb-ink transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation]"
                >
                  전체 비우기
                </button>
                <button
                  type="button"
                  onClick={() => setExpanded(false)}
                  aria-label="견적함 닫기"
                  className="grid h-8 w-8 place-items-center rounded-full bg-hb-canvas text-hb-text-secondary hover:bg-hb-border hover:text-hb-ink transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation]"
                >
                  <Icon d={ICON.close} className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* 담은 제품 목록 */}
            <div className="max-h-[280px] overflow-y-auto divide-y divide-hb-border px-5">
              {items.map((item) => {
                const qty = item.quantity || 1;
                const sold = isProductSold(item.status);
                return (
                  <div
                    key={item.id}
                    className="flex items-center gap-3 py-3.5"
                  >
                    <div className="h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-hb-border/70 bg-hb-canvas">
                      <SafeImg
                        src={item.imageUrl}
                        alt={item.title}
                        className={`h-full w-full object-cover ${
                          sold ? "grayscale opacity-65" : ""
                        }`}
                      />
                    </div>

                    <div className="min-w-0 flex-1">
                      <Link
                        href={`/${item.id}`}
                        prefetch={false}
                        onClick={() => setExpanded(false)}
                        className="block truncate text-hb-sm font-semibold text-hb-ink hover:text-hb-brand-text transition-colors rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink"
                      >
                        {item.title}
                      </Link>
                      <span className="mt-0.5 block text-hb-xs text-hb-text-muted tabular-nums">
                        {sold
                          ? "판매완료 · 유사매물 문의"
                          : formatProductPrice(item.price, item.category)}
                      </span>
                    </div>

                    {/* 미니멀 라이트 수량 스텝퍼 */}
                    <div className="inline-flex h-8 items-center rounded-full border border-hb-border bg-hb-canvas/70 shrink-0 overflow-hidden">
                      <button
                        type="button"
                        onClick={() =>
                          updateQuoteBasketItemQuantity(item.id, qty - 1)
                        }
                        aria-label={`${item.title} 수량 감소`}
                        className="grid h-8 w-7 place-items-center text-hb-xs font-semibold text-hb-text-secondary hover:bg-white hover:text-hb-ink transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-hb-ink [touch-action:manipulation]"
                      >
                        -
                      </button>
                      <span className="min-w-[26px] text-center text-hb-xs font-semibold text-hb-ink tabular-nums">
                        {qty}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          updateQuoteBasketItemQuantity(item.id, qty + 1)
                        }
                        aria-label={`${item.title} 수량 증가`}
                        className="grid h-8 w-7 place-items-center text-hb-xs font-semibold text-hb-text-secondary hover:bg-white hover:text-hb-ink transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-hb-ink [touch-action:manipulation]"
                      >
                        +
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        handleRemoveItemWithUndo(item.id, item.title)
                      }
                      aria-label={`${item.title} 삭제`}
                      title="항목 빼기"
                      className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-hb-text-muted hover:bg-hb-canvas hover:text-hb-ink transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation]"
                    >
                      <Icon d={ICON.trash} className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>

            {/* 하단 액션 영역 */}
            <div className="border-t border-hb-border bg-hb-canvas/70 px-5 py-4 space-y-2.5">
              <Link
                href="/quote"
                onClick={() => setExpanded(false)}
                className="hb-btn-primary h-11 w-full rounded-xl px-4 text-hb-sm [touch-action:manipulation]"
              >
                <Icon d={ICON.fileText} className="w-4 h-4 shrink-0" />
                <span>견적서 작성 · 이동 ({items.length}종)</span>
                <Icon d={ICON.right} className="w-4 h-4 shrink-0" />
              </Link>

              <div className="grid grid-cols-4 gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    trackEvent("open_quote_document", {
                      count: items.length,
                      location: "quote_basket_drawer",
                    });
                    setExpanded(false);
                    setQuoteDocOpen(true);
                  }}
                  className="inline-flex h-9 items-center justify-center gap-1 rounded-lg border border-hb-border bg-white px-2 text-hb-xs font-medium text-hb-ink hover:border-hb-border-strong hover:bg-hb-canvas/60 transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation]"
                >
                  <Icon
                    d={ICON.download}
                    className="w-3.5 h-3.5 shrink-0 text-hb-text-muted"
                  />
                  <span>PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    trackEvent("compare_products", {
                      count: items.length,
                      location: "quote_basket_drawer",
                    });
                    setExpanded(false);
                    setCompareOpen(true);
                  }}
                  className="inline-flex h-9 items-center justify-center gap-1 rounded-lg border border-hb-border bg-white px-2 text-hb-xs font-medium text-hb-ink hover:border-hb-border-strong hover:bg-hb-canvas/60 transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation]"
                >
                  <Icon
                    d={ICON.columns}
                    className="w-3.5 h-3.5 shrink-0 text-hb-text-muted"
                  />
                  <span>비교</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    void copyQuoteAndOpenKakao(
                      items,
                      "click_quote_basket_kakao",
                      "견적함 목록이 복사되었습니다. 카카오톡 상담창에 붙여넣기 해주세요.",
                      4000
                    )
                  }
                  className="inline-flex h-9 items-center justify-center gap-1 rounded-lg border border-hb-border bg-white px-2 text-hb-xs font-medium text-hb-ink hover:border-hb-border-strong hover:bg-hb-canvas/60 transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation]"
                >
                  <Icon
                    d={ICON.chat}
                    className="w-3.5 h-3.5 shrink-0 text-hb-brand-text"
                  />
                  <span>카톡</span>
                </button>
                <a
                  href={smsHref(STORE.mobile, buildQuoteBasketSmsBody(items))}
                  onClick={() => {
                    trackEvent("click_quote_basket_sms", {
                      count: items.length,
                    });
                  }}
                  className="inline-flex h-9 items-center justify-center gap-1 rounded-lg border border-hb-border bg-white px-2 text-hb-xs font-medium text-hb-ink hover:border-hb-border-strong hover:bg-hb-canvas/60 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation]"
                >
                  <Icon
                    d={ICON.sms}
                    className="w-3.5 h-3.5 shrink-0 text-hb-trust"
                  />
                  <span>문자</span>
                </a>
              </div>
            </div>
          </div>
        ) : (
          /* ═════════════ 접힘 상태 (애플 스토어 스타일 밝은 플로팅 필 바) ═════════════ */
          <div className="flex items-center justify-between gap-2.5 px-3 py-2 sm:pl-3 sm:pr-2 sm:py-2">
            <button
              type="button"
              onClick={() => setExpanded(true)}
              aria-expanded={false}
              className="flex min-h-[38px] min-w-0 flex-1 items-center gap-2.5 rounded-full pr-1 text-left transition-colors hover:bg-hb-canvas/80 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation]"
            >
              {/* 미니 실물 썸네일 스택 */}
              <span className="flex items-center -space-x-2 shrink-0 pl-0.5">
                {previewThumbs.map((it) => (
                  <span
                    key={it.id}
                    className="relative h-7 w-7 overflow-hidden rounded-full border border-hb-border bg-hb-canvas ring-2 ring-white"
                  >
                    <SafeImg
                      src={it.imageUrl}
                      alt=""
                      className="h-full w-full object-cover"
                    />
                  </span>
                ))}
              </span>

              <span className="inline-flex items-center gap-1.5 min-w-0">
                <span className="text-hb-xs sm:text-hb-sm font-semibold text-hb-ink whitespace-nowrap">
                  견적함
                </span>
                <span
                  key={`badge-${items.length}-${totalUnits}`}
                  className="hb-elastic-pop inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-hb-ink px-1.5 text-hb-xs font-semibold text-white tabular-nums leading-none"
                >
                  {items.length}
                </span>
                <span className="hidden md:inline truncate max-w-[210px] text-hb-xs text-hb-text-muted">
                  {items.length === 1
                    ? items[0].title
                    : `${items[0].title} 외 ${items.length - 1}종`}
                </span>
              </span>
            </button>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setExpanded(true)}
                aria-expanded={false}
                className="inline-flex h-9 items-center gap-1 rounded-full px-3 text-hb-xs font-medium text-hb-text-secondary hover:bg-hb-canvas hover:text-hb-ink transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation]"
              >
                <span>목록</span>
                <Icon d={ICON.up} className="w-3.5 h-3.5 shrink-0" />
              </button>

              <Link
                href="/quote"
                className="inline-flex h-9 items-center gap-1 rounded-full bg-hb-ink px-4 text-hb-xs sm:text-hb-sm font-semibold text-white hover:bg-hb-navy-hover transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink focus-visible:ring-offset-1 [touch-action:manipulation]"
              >
                <span>견적서 보기</span>
                <Icon d={ICON.right} className="w-3.5 h-3.5 shrink-0" />
              </Link>
            </div>
          </div>
        )}
      </aside>

      {compareOpen && (
        <ProductCompareModal
          open={compareOpen}
          onClose={() => setCompareOpen(false)}
          items={items}
        />
      )}

      {quoteDocOpen && (
        <QuoteDocumentModal
          open={quoteDocOpen}
          onClose={() => setQuoteDocOpen(false)}
          items={items}
        />
      )}
    </>
  );
}

/* ════════════════════════════════════════════════════════════
   우측 하단 데스크톱 상담 도우미 (FloatingQuickWing)
   ════════════════════════════════════════════════════════════ */
export function FloatingQuickWing() {
  return <DesktopConsultDock />;
}
