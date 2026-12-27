// 파일 경로: components/products/product-compare-modal.tsx
"use client";

import React from "react";
import Link from "next/link";
import {
  STORE,
  smsHref,
  buildQuoteBasketSmsBody,
  trackEvent,
  extractModelName,
  extractSpecCapsules,
  extractWidthMmFromText,
  formatProductPrice,
  getCategoryWarrantyInfo,
  isProductSold,
  normalizeProductCategory,
  normalizeProductStatus,
  parseProductDescription,
  type QuoteBasketItem,
  triggerQuickInquiry,
  updateQuoteBasketItemQuantity,
  removeQuoteBasketItem,
} from "../../lib/site";
import {
  copyQuoteAndOpenKakao,
  Icon,
  ICON,
  Modal,
  SafeImg,
} from "../../lib/ui";
import { V2SpatialFitPlanner } from "./v2-spatial-fit-planner";

function extractWidthMmFromItem(item: QuoteBasketItem): number | null {
  if (typeof item.widthMm === "number" && item.widthMm > 0) {
    return item.widthMm;
  }
  return extractWidthMmFromText(
    `${item.title || ""}\n${item.description || ""}\n${(
      item.specCapsules ?? []
    ).join(" ")}`
  );
}

export function ProductCompareModal({
  open,
  onClose,
  items,
}: {
  open: boolean;
  onClose: () => void;
  items: QuoteBasketItem[];
}) {
  const compareItems = items.slice(0, 3);

  // 각 상품의 description에서 파싱된 실제 사양(specs) 추출
  const parsedSpecsPerItem = compareItems.map((item) => {
    const parsed = parseProductDescription(item.description);
    const map = new Map<string, string>();
    for (const s of parsed.specs) {
      if (s.label && s.value) {
        map.set(s.label.trim(), s.value.trim());
      }
    }
    return map;
  });

  // 실제 데이터에 존재하는 사양 라벨만 수집 (최대 6개 핵심 항목)
  const allSpecLabels = Array.from(
    new Set(
      parsedSpecsPerItem.flatMap((map) =>
        Array.from(map.keys()).filter((k) => k !== "모델명")
      )
    )
  ).slice(0, 6);

  const getWarrantyText = (catRaw: string) =>
    getCategoryWarrantyInfo(catRaw).compactLabel;

  return (
    <Modal
      open={open}
      onClose={onClose}
      label="관심 매물 상세 비교"
      panelClassName="max-w-4xl"
      closeOnOverlayClick={false}
    >
      <div className="flex max-h-[90vh] w-full flex-col overflow-hidden rounded-2xl border border-hb-border bg-white shadow-floating">
        {/* 상단 헤더 */}
        <div className="flex items-center justify-between border-b border-white/10 bg-hb-ink px-5 py-4 text-white">
          <div>
            <span className="inline-flex items-center gap-1.5 text-hb-xs font-medium text-hb-orange-light">
              <Icon d={ICON.columns} className="w-3.5 h-3.5" />
              <span>실매물 스펙 · 가로폭 스플릿 비교</span>
            </span>
            <h2 className="mt-0.5 text-hb-lg font-semibold tracking-[-0.02em]">
              선택한 매물 나란히 비교 (
              <span className="tabular-nums font-mono">{compareItems.length}</span> / 3종)
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="비교 창 닫기"
            className="grid h-8 w-8 place-items-center rounded-lg bg-white/10 text-white hover:bg-white/20 transition-colors cursor-pointer"
          >
            <Icon d={ICON.close} className="w-5 h-5" />
          </button>
        </div>

        {/* 비교 테이블 본문 */}
        <div className="flex-1 overflow-x-auto overflow-y-auto p-5 sm:p-6">
          {items.length > 3 && (
            <div className="mb-4 rounded-xl bg-hb-canvas/80 px-4 py-2.5 text-hb-xs text-hb-text-secondary">
              견적함에 담긴 전체{" "}
              <span className="font-semibold text-hb-ink tabular-nums">
                {items.length}종
              </span>{" "}
              중 앞 3종을 나란히 비교 중입니다. 다른 매물을 비교하려면 현재 항목을 제외해 주세요.
            </div>
          )}
          {compareItems.length === 0 ? (
            <div className="py-12 text-center text-hb-sm text-hb-text-muted">
              비교할 상품이 없습니다. 갤러리에서 관심 매물을 견적함에 담아주세요.
            </div>
          ) : (
            <>
              {(() => {
                const widths = compareItems
                  .map((it) => {
                    const w = extractWidthMmFromItem(it);
                    const qty = it.quantity && it.quantity > 0 ? it.quantity : 1;
                    return w ? { title: it.title, width: w * qty, qty } : null;
                  })
                  .filter(
                    (x): x is { title: string; width: number; qty: number } =>
                      Boolean(x)
                  );

                if (widths.length === 0) return null;
                const totalWidthMm = widths.reduce(
                  (acc, cur) => acc + cur.width,
                  0
                );

                return (
                  <div className="mb-5 space-y-3">
                    <div className="rounded-xl bg-hb-canvas/80 px-4 py-3 text-hb-xs sm:text-hb-sm text-hb-text-secondary flex flex-wrap items-center justify-between gap-2">
                      <span>
                        <span className="font-semibold text-hb-ink">
                          설치 공간 가로폭 참고:
                        </span>{" "}
                        치수가 확인된 {widths.length}종 매물의 가로폭 합계는 약{" "}
                        <span className="font-semibold text-hb-ink tabular-nums">
                          {totalWidthMm.toLocaleString()}mm (
                          {(totalWidthMm / 1000).toFixed(2)}m)
                        </span>
                        입니다.
                      </span>
                      <span className="text-hb-xs text-hb-text-muted">
                        방열 및 문열림을 위해 양옆 최소 100mm 이상 여유 공간을 권장합니다.
                      </span>
                    </div>
                    <V2SpatialFitPlanner
                      overrideWidthMm={totalWidthMm}
                      title={compareItems.map((it) => it.title).join(" + ")}
                    />
                  </div>
                );
              })()}

              <table className="w-full min-w-[540px] border-collapse text-left text-hb-sm">
                <thead>
                  <tr className="border-b border-hb-border">
                    <th className="w-[104px] sm:w-[124px] py-3.5 pr-4 pl-1 text-hb-xs font-medium text-hb-text-muted align-bottom">
                      비교 항목
                    </th>
                    {compareItems.map((item) => {
                      const sold = isProductSold(item.status);
                      return (
                        <th key={item.id} className="w-1/3 px-4 py-3.5 align-top">
                          <div className="flex flex-col gap-2.5">
                            <div className="hb-product-photo-stage relative aspect-[4/3] w-full overflow-hidden rounded-xl">
                              <SafeImg
                                src={item.imageUrl}
                                alt={item.title}
                                className="h-full w-full object-cover"
                              />
                              {sold && (
                                <span className="absolute inset-0 flex items-center justify-center bg-hb-ink/45">
                                  <span className="rounded-md bg-hb-ink/90 px-2.5 py-1 text-hb-xs font-semibold tracking-[0.02em] text-white">
                                    판매완료
                                  </span>
                                </span>
                              )}
                            </div>
                            <Link
                              href={`/${item.id}`}
                              prefetch={false}
                              onClick={onClose}
                              className="text-hb-sm font-semibold text-hb-ink hover:text-hb-brand-text transition-colors line-clamp-2 leading-snug"
                            >
                              {item.title}
                            </Link>
                            <div className="flex items-center justify-between gap-2 pt-0.5">
                              <Link
                                href={`/${item.id}`}
                                prefetch={false}
                                onClick={onClose}
                                className="text-hb-xs font-medium text-hb-text-muted hover:text-hb-ink underline underline-offset-4 transition-colors"
                              >
                                상세보기
                              </Link>
                              <button
                                type="button"
                                onClick={() => removeQuoteBasketItem(item.id)}
                                className="text-hb-xs font-medium text-hb-text-muted hover:text-red-600 transition-colors cursor-pointer"
                              >
                                제외
                              </button>
                            </div>
                          </div>
                        </th>
                      );
                    })}
                  </tr>
                </thead>
                <tbody className="divide-y divide-hb-border">
                  {/* 1. 판매 가격 */}
                  <tr>
                    <th className="py-3.5 pr-4 pl-1 text-hb-xs font-medium text-hb-text-muted">
                      판매 가격
                    </th>
                    {compareItems.map((item) => {
                      const sold = isProductSold(item.status);
                      return (
                        <td
                          key={item.id}
                          className={`px-4 py-3.5 text-hb-base tabular-nums ${
                            sold
                              ? "font-medium text-hb-text-muted"
                              : "font-semibold text-hb-ink"
                          }`}
                        >
                          {sold
                            ? "판매완료 (유사재고 문의)"
                            : formatProductPrice(item.price, item.category)}
                        </td>
                      );
                    })}
                  </tr>

                  {/* 2. 희망 수량 조절 */}
                  <tr>
                    <th className="py-3.5 pr-4 pl-1 text-hb-xs font-medium text-hb-text-muted">
                      문의 수량
                    </th>
                    {compareItems.map((item) => {
                      const qty = item.quantity || 1;
                      return (
                        <td key={item.id} className="px-4 py-3.5">
                          <div className="inline-flex items-center rounded-lg border border-hb-border-strong bg-white overflow-hidden">
                            <button
                              type="button"
                              onClick={() =>
                                updateQuoteBasketItemQuantity(item.id, qty - 1)
                              }
                              aria-label="수량 감소"
                              className="h-8 w-8 font-medium text-hb-ink hover:bg-hb-canvas transition-colors cursor-pointer"
                            >
                              -
                            </button>
                            <span className="px-2.5 text-hb-xs font-semibold text-hb-ink tabular-nums">
                              {qty}대
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                updateQuoteBasketItemQuantity(item.id, qty + 1)
                              }
                              aria-label="수량 증가"
                              className="h-8 w-8 font-medium text-hb-ink hover:bg-hb-canvas transition-colors cursor-pointer"
                            >
                              +
                            </button>
                          </div>
                        </td>
                      );
                    })}
                  </tr>

                  {/* 3. 품목 분류 및 판매 상태 */}
                  <tr>
                    <th className="py-3.5 pr-4 pl-1 text-hb-xs font-medium text-hb-text-muted">
                      품목 / 상태
                    </th>
                    {compareItems.map((item) => (
                      <td
                        key={item.id}
                        className="px-4 py-3.5 text-hb-xs sm:text-hb-sm text-hb-ink"
                      >
                        <span className="font-medium">
                          {normalizeProductCategory(item.category)}
                        </span>
                        <span
                          aria-hidden="true"
                          className="mx-1.5 text-hb-border-strong"
                        >
                          ·
                        </span>
                        <span className="font-medium text-hb-text-secondary">
                          {normalizeProductStatus(item.status)}
                        </span>
                      </td>
                    ))}
                  </tr>

                  {/* 4. 확인된 모델명 */}
                  <tr>
                    <th className="py-3.5 pr-4 pl-1 text-hb-xs font-medium text-hb-text-muted">
                      모델명
                    </th>
                    {compareItems.map((item) => {
                      const model =
                        item.modelName ||
                        extractModelName(item.description, item.title);
                      return (
                        <td key={item.id} className="px-4 py-3.5 font-mono text-hb-xs">
                          {model ? (
                            <span className="font-semibold text-hb-ink tabular-nums">
                              {model}
                            </span>
                          ) : (
                            <span className="font-sans text-hb-text-muted">
                              정보 없음 (상세 문의)
                            </span>
                          )}
                        </td>
                      );
                    })}
                  </tr>

                  {/* 5. 확인된 상태 등급 */}
                  <tr>
                    <th className="py-3.5 pr-4 pl-1 text-hb-xs font-medium text-hb-text-muted">
                      상태 등급
                    </th>
                    {compareItems.map((item) => (
                      <td
                        key={item.id}
                        className="px-4 py-3.5 text-hb-xs sm:text-hb-sm"
                      >
                        {item.conditionGrade ? (
                          <span className="font-medium text-hb-ink">
                            {item.conditionGrade}
                          </span>
                        ) : (
                          <span className="text-hb-text-secondary">
                            세척·점검 완료 (상세 문의)
                          </span>
                        )}
                      </td>
                    ))}
                  </tr>

                  {/* 6. 핵심 규격 */}
                  <tr>
                    <th className="py-3.5 pr-4 pl-1 text-hb-xs font-medium text-hb-text-muted align-top">
                      주요 규격
                    </th>
                    {compareItems.map((item) => {
                      const tags =
                        item.specCapsules && item.specCapsules.length > 0
                          ? item.specCapsules.slice(0, 4)
                          : extractSpecCapsules(
                              item.title,
                              item.description,
                              4,
                              item.category
                            );
                      return (
                        <td
                          key={item.id}
                          className="px-4 py-3.5 text-hb-xs sm:text-hb-sm leading-relaxed"
                        >
                          {tags.length > 0 ? (
                            <span className="font-medium text-hb-ink break-keep">
                              {tags.map((t, idx) => (
                                <React.Fragment key={t}>
                                  {idx > 0 && (
                                    <span
                                      aria-hidden="true"
                                      className="mx-1.5 text-hb-border-strong"
                                    >
                                      ·
                                    </span>
                                  )}
                                  <span>{t}</span>
                                </React.Fragment>
                              ))}
                            </span>
                          ) : (
                            <span className="text-hb-text-muted">
                              정보 없음 (상세 문의)
                            </span>
                          )}
                        </td>
                      );
                    })}
                  </tr>

                  {/* 7. 실제 상세 설명에서 파싱된 세부 사양 행 */}
                  {allSpecLabels.map((label) => (
                    <tr key={label}>
                      <th className="py-3.5 pr-4 pl-1 text-hb-xs font-medium text-hb-text-muted">
                        {label}
                      </th>
                      {compareItems.map((item, idx) => {
                        const val = parsedSpecsPerItem[idx]?.get(label);
                        return (
                          <td
                            key={item.id + label}
                            className="px-4 py-3.5 text-hb-xs sm:text-hb-sm font-medium text-hb-ink tabular-nums"
                          >
                            {val || (
                              <span className="font-normal text-hb-text-muted">
                                정보 없음 (상세 문의)
                              </span>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}

                  {/* 8. 보증 및 증빙 기준 */}
                  <tr>
                    <th className="py-3.5 pr-4 pl-1 text-hb-xs font-medium text-hb-text-muted align-top">
                      보증 / 증빙
                    </th>
                    {compareItems.map((item) => (
                      <td
                        key={item.id}
                        className="px-4 py-3.5 text-hb-xs text-hb-text-secondary space-y-0.5"
                      >
                        <span className="block font-semibold text-hb-ink">
                          {getWarrantyText(item.category)}
                        </span>
                        <span className="block text-hb-xs text-hb-text-muted">
                          세금계산서 · 카드 · 직배송 상담
                        </span>
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </>
          )}
        </div>

        {/* 하단 액션 바 */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-hb-border bg-hb-canvas/70 px-5 py-3.5">
          <p className="text-hb-xs text-hb-text-muted">
            설치 공간·전원·배관 호환 여부는 묶음 문의로 남겨주시면 정확히 안내해 드립니다.
          </p>
          <div className="flex flex-wrap items-center gap-2 ml-auto">
            <button
              type="button"
              onClick={onClose}
              className="hb-btn-outline h-10 px-3.5 text-hb-sm font-semibold cursor-pointer"
            >
              닫기
            </button>
            <a
              href={smsHref(STORE.mobile, buildQuoteBasketSmsBody(compareItems))}
              onClick={() => {
                trackEvent("click_quote_compare_sms", {
                  count: compareItems.length,
                });
              }}
              className="hb-btn-outline h-10 px-3.5 text-hb-sm font-semibold"
            >
              <Icon d={ICON.phone} className="w-4 h-4 text-hb-text-muted" />
              <span>문자 묶음 문의</span>
            </a>
            <button
              type="button"
              onClick={() =>
                void copyQuoteAndOpenKakao(
                  compareItems,
                  "click_quote_compare_kakao",
                  "비교 매물 목록이 복사되었습니다! 카카오톡 상담창에 붙여넣기(Ctrl+V) 해주세요.",
                  4000
                )
              }
              className="hb-btn-kakao h-10 px-3.5 text-hb-sm font-semibold cursor-pointer"
            >
              <Icon d={ICON.chat} className="w-4 h-4" />
              <span>카톡 묶음 상담</span>
            </button>
            <button
              type="button"
              onClick={() => {
                trackEvent("begin_buy_inquiry", {
                  use_bundle: true,
                  count: compareItems.length,
                  location: "product_compare_modal",
                });
                onClose();
                triggerQuickInquiry({
                  type: "구매 문의",
                  useBundle: true,
                });
              }}
              className="hb-btn-accent h-10 px-4 text-hb-sm font-semibold whitespace-nowrap cursor-pointer"
            >
              <span>비교 매물 한 번에 문의</span>
              <Icon d={ICON.arrow} className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
}

export { RecentViewedStrip } from "./recent-viewed-strip";
