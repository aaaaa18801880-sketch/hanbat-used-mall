// 파일 경로: components/aircon/aircon-landing-actions.tsx
"use client";

import React from "react";
import { Icon, ICON } from "../../lib/icons";
import {
  STORE,
  telHref,
  trackEvent,
  triggerQuickInquiry,
  type InquiryTypeValue,
} from "../../lib/site";

export function AirconHeroCtas() {
  return (
    <div className="mt-7 flex flex-wrap items-center gap-3">
      <a
        href={telHref(STORE.tel)}
        onClick={() =>
          trackEvent("click_tel_consult", { location: "aircon_hero" })
        }
        className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-hb-brand hover:bg-hb-orange-hover px-6 py-3 text-hb-sm sm:text-hb-base font-bold text-white transition-colors tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 [touch-action:manipulation]"
      >
        <Icon d={ICON.phone} className="w-4 h-4 shrink-0" />
        전화 상담 {STORE.tel}
      </a>
      <a
        href={STORE.kakaoChat}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() =>
          trackEvent("click_kakao_consult", { location: "aircon_hero" })
        }
        className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-hb-kakao hover:bg-hb-kakao-hover px-6 py-3 text-hb-sm sm:text-hb-base font-bold text-hb-kakao-text transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 [touch-action:manipulation]"
      >
        <Icon d={ICON.chat} className="w-4 h-4 shrink-0" />
        카카오톡 상담
      </a>
      <button
        type="button"
        onClick={() => {
          trackEvent("begin_buy_inquiry", { location: "aircon_hero" });
          triggerQuickInquiry({
            type: "구매 문의",
            category: "에어컨/냉난방기",
            productTitle: "에어컨·냉난방기 구매/렌탈 상담",
          });
        }}
        className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-white/30 bg-white/10 hover:bg-white/20 px-5 py-3 text-hb-sm sm:text-hb-base font-semibold text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 [touch-action:manipulation]"
      >
        <Icon d={ICON.pen} className="w-4 h-4 shrink-0" />
        간편 견적 남기기
      </button>
    </div>
  );
}

export function AirconInquiryButton({
  label,
  inquiryType,
  productTitle,
  location,
  variant = "secondary",
}: {
  label: string;
  inquiryType: InquiryTypeValue;
  productTitle: string;
  location: string;
  variant?: "primary" | "secondary";
}) {
  const isPrimary = variant === "primary";
  return (
    <button
      type="button"
      onClick={() => {
        trackEvent(
          inquiryType === "내 물건 팔기"
            ? "begin_buyback_inquiry"
            : "begin_buy_inquiry",
          { location }
        );
        triggerQuickInquiry({
          type: inquiryType,
          category: "에어컨/냉난방기",
          productTitle,
        });
      }}
      className={
        isPrimary
          ? "inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-hb-navy hover:bg-hb-navy-hover px-5 py-2.5 text-hb-sm font-bold text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation]"
          : "inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-hb-border-strong bg-white hover:bg-hb-canvas px-5 py-2.5 text-hb-sm font-bold text-hb-ink transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation]"
      }
    >
      {label}
      <Icon d={ICON.arrow} className="w-4 h-4 shrink-0" />
    </button>
  );
}

export function AirconBottomCtas() {
  return (
    <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
      <a
        href={telHref(STORE.tel)}
        onClick={() =>
          trackEvent("click_tel_consult", { location: "aircon_bottom" })
        }
        className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-hb-brand hover:bg-hb-orange-hover px-6 py-3 text-hb-sm sm:text-hb-base font-bold text-white transition-colors tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation]"
      >
        <Icon d={ICON.phone} className="w-4 h-4 shrink-0" />
        {STORE.tel}
      </a>
      <a
        href={telHref(STORE.mobile)}
        onClick={() =>
          trackEvent("click_tel_consult", { location: "aircon_bottom_mobile" })
        }
        className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-hb-navy hover:bg-hb-navy-hover px-6 py-3 text-hb-sm sm:text-hb-base font-bold text-white transition-colors tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation]"
      >
        <Icon d={ICON.phone} className="w-4 h-4 shrink-0" />
        직통 {STORE.mobile}
      </a>
      <a
        href={STORE.kakaoChat}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() =>
          trackEvent("click_kakao_consult", { location: "aircon_bottom" })
        }
        className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-hb-kakao hover:bg-hb-kakao-hover px-6 py-3 text-hb-sm sm:text-hb-base font-bold text-hb-kakao-text transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation]"
      >
        <Icon d={ICON.chat} className="w-4 h-4 shrink-0" />
        카카오톡 1:1 상담
      </a>
    </div>
  );
}
