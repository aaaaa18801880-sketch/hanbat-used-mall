"use client";

import React from "react";
import Link from "next/link";
import { ICON, Icon } from "../../lib/icons";
import {
  STORE,
  telHref,
  buildProductInquirySmsBody,
  trackEvent,
  isProductSold,
  triggerQuickInquiry,
  type InquiryTypeValue,
} from "../../lib/site";
import { copyTextAndOpenKakao } from "./ui-primitives";

export interface MobileProductCtaContext {
  id: string;
  title: string;
  category: string;
  price: number | null;
  status?: string | null;
  conditionGrade?: string | null;
  description?: string | null;
  modelName?: string | null;
  imageUrl?: string | null;
  inquiryHref?: string;
}

export function MobileCtaBar({
  onInquiryClick,
  inquiryScrollTargetId,
  inquiryFallbackType = "구매 문의",
  productContext,
  primaryActionLabel,
  primaryActionHref,
  kakaoLabel = "카톡상담",
  phoneLabel = "전화상담",
  accentPrimary = false,
}: {
  onInquiryClick?: () => void;
  inquiryScrollTargetId?: string;
  inquiryFallbackType?: InquiryTypeValue;
  productContext?: MobileProductCtaContext;
  primaryActionLabel?: string;
  primaryActionHref?: string;
  kakaoLabel?: string;
  phoneLabel?: string;
  accentPrimary?: boolean;
}) {
  if (productContext) {
    const sold = isProductSold(productContext.status);
    const productSmsBody = buildProductInquirySmsBody({
      id: productContext.id,
      title: productContext.title,
      category: productContext.category,
      price: productContext.price,
      status: productContext.status,
      modelName: productContext.modelName,
    });

    return (
      <div
        role="region"
        aria-label="상품 상세 모바일 구매·문의 바"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-hb-border bg-white/95 backdrop-blur-md pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        <div className="grid grid-cols-[auto_auto_1fr] items-center gap-2 px-3 py-2">
          <a
            href={telHref(STORE.tel)}
            onClick={() =>
              trackEvent("click_tel_consult", {
                location: "product_mobile_bar",
              })
            }
            aria-label="전화 상담"
            className="flex h-11 min-w-[60px] items-center justify-center gap-1.5 rounded-lg border border-hb-border bg-hb-canvas px-3 text-hb-xs font-medium text-hb-ink active:scale-[0.98] active:bg-hb-warm transition-[background-color,border-color,transform] duration-150 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation]"
          >
            <Icon d={ICON.phone} className="h-3.5 w-3.5 text-hb-ink shrink-0" />
            <span>전화</span>
          </a>
          <button
            type="button"
            onClick={() =>
              void copyTextAndOpenKakao(
                productSmsBody,
                "click_kakao_consult",
                {
                  location: "product_mobile_bar",
                  product_id: productContext.id,
                }
              )
            }
            className="flex h-11 min-w-[62px] items-center justify-center gap-1.5 rounded-lg bg-hb-kakao px-3 text-hb-xs font-medium text-hb-kakao-text active:scale-[0.98] active:bg-hb-kakao-hover transition-[background-color,transform] duration-150 whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation]"
          >
            <Icon d={ICON.chat} className="h-3.5 w-3.5 shrink-0" />
            <span>카톡</span>
          </button>
          <button
            type="button"
            onClick={() => {
              trackEvent("begin_buy_inquiry", {
                location: "product_mobile_bar",
                product_id: productContext.id,
              });
              triggerQuickInquiry({
                type:
                  productContext.category === "업소용기기"
                    ? "대량·업소용 상담"
                    : "구매 문의",
                productId: productContext.id,
                productTitle: productContext.title,
                modelName: productContext.modelName || undefined,
                category: productContext.category,
              });
            }}
            className="flex h-11 items-center justify-center gap-1.5 rounded-lg bg-hb-orange hover:bg-hb-orange-hover px-4 text-hb-sm font-semibold text-white whitespace-nowrap active:scale-[0.98] transition-[background-color,transform] duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation]"
          >
            <span>{sold ? "유사매물 문의" : "이 매물 문의"}</span>
            <Icon d={ICON.arrow} className="h-3.5 w-3.5 shrink-0" />
          </button>
        </div>
      </div>
    );
  }

  const resolvedPrimaryLabel = primaryActionLabel || "간편 견적 문의";
  const primaryInquiryEvent =
    inquiryFallbackType === "내 물건 팔기"
      ? "begin_buyback_inquiry"
      : inquiryFallbackType === "대량·업소용 상담"
      ? "begin_bulk_inquiry"
      : "begin_buy_inquiry";
  const primaryBtnClass = accentPrimary
    ? "flex h-11 items-center justify-center gap-1.5 rounded-lg bg-hb-orange hover:bg-hb-orange-hover px-4 text-hb-sm font-semibold text-white transition-[transform,background-color] duration-150 active:scale-[0.98] whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation]"
    : "flex h-11 items-center justify-center gap-1.5 rounded-lg bg-hb-ink hover:bg-hb-navy-hover px-4 text-hb-sm font-semibold text-white transition-[transform,background-color] duration-150 active:scale-[0.98] whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation]";

  return (
    <div
      role="region"
      aria-label="모바일 빠른 상담 바"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-hb-border bg-white/95 backdrop-blur-md pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
      <div className="grid grid-cols-[auto_auto_1fr] items-center gap-2 px-3 py-2">
        <a
          href={telHref(STORE.tel)}
          onClick={() =>
            trackEvent("click_tel_consult", { location: "mobile_cta_bar" })
          }
          className="flex h-11 min-w-[60px] items-center justify-center gap-1.5 rounded-lg border border-hb-border bg-hb-canvas px-3 text-hb-xs font-medium text-hb-ink transition-[transform,background-color,border-color] duration-150 active:scale-[0.98] active:bg-hb-warm whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation]"
        >
          <Icon d={ICON.phone} className="w-3.5 h-3.5 text-hb-ink shrink-0" />
          <span>{phoneLabel === "전화상담" ? "전화" : phoneLabel}</span>
        </a>
        <a
          href={STORE.kakaoChat}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() =>
            trackEvent("click_kakao_consult", { location: "mobile_cta_bar" })
          }
          className="flex h-11 min-w-[62px] items-center justify-center gap-1.5 rounded-lg bg-hb-kakao px-3 text-hb-xs font-medium text-hb-kakao-text transition-[transform,background-color] duration-150 active:scale-[0.98] active:bg-hb-kakao-hover whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation]"
        >
          <Icon d={ICON.chat} className="w-3.5 h-3.5 shrink-0" />
          <span>{kakaoLabel === "카톡상담" ? "카톡" : kakaoLabel}</span>
        </a>
        {primaryActionHref ? (
          primaryActionHref.startsWith("#") ? (
            <button
              type="button"
              onClick={() => {
                trackEvent(primaryInquiryEvent, {
                  location: "mobile_cta_bar",
                  target: primaryActionHref,
                });
                const target = document.getElementById(primaryActionHref.slice(1));
                if (target) {
                  target.scrollIntoView({ behavior: "smooth", block: "start" });
                }
              }}
              className={primaryBtnClass}
            >
              <span>{resolvedPrimaryLabel}</span>
              <Icon d={ICON.arrow} className="w-4 h-4 shrink-0 text-white" />
            </button>
          ) : (
            <Link
              href={primaryActionHref}
              onClick={() =>
                trackEvent(primaryInquiryEvent, {
                  location: "mobile_cta_bar",
                  target: primaryActionHref,
                })
              }
              className={primaryBtnClass}
            >
              <span>{resolvedPrimaryLabel}</span>
              <Icon d={ICON.arrow} className="w-4 h-4 shrink-0 text-white" />
            </Link>
          )
        ) : (
          <button
            type="button"
            onClick={() => {
              trackEvent(primaryInquiryEvent, {
                location: "mobile_cta_bar",
              });
              if (onInquiryClick) {
                onInquiryClick();
              } else if (inquiryScrollTargetId) {
                const target = document.getElementById(inquiryScrollTargetId);
                if (target) {
                  target.scrollIntoView({ behavior: "smooth", block: "start" });
                } else {
                  triggerQuickInquiry({ type: inquiryFallbackType });
                }
              } else {
                triggerQuickInquiry({ type: inquiryFallbackType });
              }
            }}
            className={primaryBtnClass}
          >
            <span>{resolvedPrimaryLabel}</span>
            <Icon d={ICON.arrow} className="w-4 h-4 shrink-0 text-white" />
          </button>
        )}
      </div>
    </div>
  );
}
