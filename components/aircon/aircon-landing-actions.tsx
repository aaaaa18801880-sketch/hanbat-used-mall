// 파일 경로: components/aircon/aircon-landing-actions.tsx
"use client";

import React, { useState } from "react";
import { Icon, ICON } from "../../lib/icons";
import {
  STORE,
  smsHref,
  telHref,
  trackEvent,
  triggerQuickInquiry,
  type InquiryTypeValue,
} from "../../lib/site";
import { copyTextAndOpenKakao } from "../../lib/ui";

type AirconQuickIntent = "구매·설치" | "렌탈" | "매입·처분";

const QUICK_INTENT_OPTIONS: readonly AirconQuickIntent[] = [
  "구매·설치",
  "렌탈",
  "매입·처분",
] as const;

function buildAirconTemplateMessage(intent: AirconQuickIntent): string {
  if (intent === "매입·처분") {
    return `[${STORE.name} 에어컨·냉난방기 ${intent} 문의]\n- 제품/평형(또는 모델명):\n- 정면·명판 사진: 첨부 예정\n- 방문 지역(동)·층수(엘리베이터):\n- 희망 일정:`;
  }
  if (intent === "렌탈") {
    return `[${STORE.name} 에어컨·냉난방기 ${intent} 문의]\n- 공간 용도(매장/사무실/기타)·평수:\n- 희망 기간(단기/장기):\n- 설치 지역(동)·층수:\n- 희망 일정:`;
  }
  return `[${STORE.name} 에어컨·냉난방기 ${intent} 문의]\n- 희망 품목(벽걸이/스탠드/천장형/냉난방기):\n- 공간 평수·전원(220V/380V):\n- 설치 지역(동)·층수:\n- 희망 일정:`;
}

export function AirconHeroCtas() {
  return (
    <div className="mt-7 flex flex-wrap items-center gap-3">
      <a
        href={telHref(STORE.tel)}
        onClick={() =>
          trackEvent("click_tel_consult", { location: "aircon_hero" })
        }
        className="inline-flex min-h-[48px] items-center gap-2 rounded-full bg-hb-brand hover:bg-hb-orange-hover px-6 py-3 text-hb-sm sm:text-hb-base font-semibold text-white transition-colors tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 [touch-action:manipulation]"
      >
        <Icon d={ICON.phone} className="w-4 h-4 shrink-0" />
        전화 상담 {STORE.tel}
      </a>
      <button
        type="button"
        onClick={() => {
          void copyTextAndOpenKakao(
            buildAirconTemplateMessage("구매·설치"),
            "click_kakao_consult",
            { location: "aircon_hero" },
            "10초 문의 문구가 복사되었습니다! 카톡창에 붙여넣기 후 지역·평수만 적어주세요."
          );
        }}
        className="inline-flex min-h-[48px] items-center gap-2 rounded-full bg-hb-kakao hover:bg-hb-kakao-hover px-6 py-3 text-hb-sm sm:text-hb-base font-semibold text-hb-kakao-text transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 [touch-action:manipulation]"
      >
        <Icon d={ICON.chat} className="w-4 h-4 shrink-0" />
        카톡 10초 문의
      </button>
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
        className="inline-flex min-h-[48px] items-center gap-2 rounded-full border border-white/30 bg-white/10 hover:bg-white/20 px-5 py-3 text-hb-sm sm:text-hb-base font-medium text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 [touch-action:manipulation]"
      >
        <Icon d={ICON.pen} className="w-4 h-4 shrink-0" />
        간편 견적 남기기
      </button>
    </div>
  );
}

export function AirconQuickTemplatePanel() {
  const [selectedIntent, setSelectedIntent] =
    useState<AirconQuickIntent>("구매·설치");
  const templateText = buildAirconTemplateMessage(selectedIntent);

  return (
    <div className="hb-card-elevated rounded-2xl p-5 sm:p-7">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-hb-border">
        <div>
          <h3 className="text-hb-lg font-semibold text-hb-ink break-keep">
            10초 카톡·문자 간편 양식
          </h3>
          <p className="mt-1 text-hb-xs sm:text-hb-sm text-hb-text-secondary break-keep">
            영업시간 {STORE.hours} · 출장 중에도 사진·내용만 남겨주시면 확인 즉시 회신드립니다.
          </p>
        </div>
        <div
          className="inline-flex rounded-lg border border-hb-border bg-hb-canvas p-1 shrink-0"
          role="group"
          aria-label="문의 유형 선택"
        >
          {QUICK_INTENT_OPTIONS.map((intent) => {
            const active = selectedIntent === intent;
            return (
              <button
                key={intent}
                type="button"
                aria-pressed={active}
                onClick={() => setSelectedIntent(intent)}
                className={
                  active
                    ? "rounded-md px-3 py-1.5 text-hb-xs font-semibold bg-hb-ink text-white transition-colors [touch-action:manipulation]"
                    : "rounded-md px-3 py-1.5 text-hb-xs font-medium text-hb-text-secondary hover:text-hb-ink transition-colors [touch-action:manipulation]"
                }
              >
                {intent}
              </button>
            );
          })}
        </div>
      </div>

      <pre className="mt-4 whitespace-pre-wrap rounded-xl bg-hb-canvas p-4 font-sans text-hb-xs sm:text-hb-sm leading-relaxed text-hb-ink">
        {templateText}
      </pre>

      <div className="mt-4 flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={() => {
            void copyTextAndOpenKakao(
              templateText,
              "click_kakao_consult",
              { location: "aircon_template", intent: selectedIntent },
              "양식이 복사되었습니다! 카톡 대화창에 붙여넣기(Ctrl+V) 후 보내주세요."
            );
          }}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-hb-kakao hover:bg-hb-kakao-hover px-5 py-2.5 text-hb-sm font-semibold text-hb-kakao-text transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation]"
        >
          <Icon d={ICON.chat} className="w-4 h-4 shrink-0" />
          복사 후 카톡으로 보내기
        </button>
        <a
          href={smsHref(STORE.mobile, templateText)}
          onClick={() =>
            trackEvent("click_sms_consult", {
              location: "aircon_template",
              intent: selectedIntent,
            })
          }
          className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-hb-border-strong bg-white hover:border-hb-ink hover:bg-hb-canvas px-5 py-2.5 text-hb-sm font-semibold text-hb-ink transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation]"
        >
          <Icon d={ICON.copy} className="w-4 h-4 shrink-0" />
          문자 앱으로 바로 열기
        </a>
      </div>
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
          ? "inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-hb-navy hover:bg-hb-navy-hover px-5 py-2.5 text-hb-sm font-semibold text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation]"
          : "inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-hb-border-strong bg-white hover:border-hb-ink hover:bg-hb-canvas px-5 py-2.5 text-hb-sm font-semibold text-hb-ink transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation]"
      }
    >
      {label}
      <Icon d={ICON.arrow} className="w-4 h-4 shrink-0" />
    </button>
  );
}

export function AirconBottomCtas() {
  return (
    <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
      <a
        href={telHref(STORE.tel)}
        onClick={() =>
          trackEvent("click_tel_consult", { location: "aircon_bottom" })
        }
        className="inline-flex min-h-[46px] items-center gap-2 rounded-lg bg-hb-brand hover:bg-hb-orange-hover px-6 py-2.5 text-hb-sm sm:text-hb-base font-semibold text-white transition-colors tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation]"
      >
        <Icon d={ICON.phone} className="w-4 h-4 shrink-0" />
        전화 상담 {STORE.tel}
      </a>
      <button
        type="button"
        onClick={() => {
          void copyTextAndOpenKakao(
            buildAirconTemplateMessage("구매·설치"),
            "click_kakao_consult",
            { location: "aircon_bottom" },
            "10초 문의 문구가 복사되었습니다! 카톡창에 붙여넣기 후 보내주세요."
          );
        }}
        className="inline-flex min-h-[46px] items-center gap-2 rounded-lg bg-hb-kakao hover:bg-hb-kakao-hover px-5 py-2.5 text-hb-sm sm:text-hb-base font-semibold text-hb-kakao-text transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation]"
      >
        <Icon d={ICON.chat} className="w-4 h-4 shrink-0" />
        카카오톡 1:1 상담
      </button>
      <a
        href={telHref(STORE.mobile)}
        onClick={() =>
          trackEvent("click_tel_consult", { location: "aircon_bottom_mobile" })
        }
        className="inline-flex min-h-[46px] items-center gap-2 rounded-lg border border-hb-border-strong bg-white hover:border-hb-ink hover:bg-hb-canvas px-5 py-2.5 text-hb-sm sm:text-hb-base font-medium text-hb-ink transition-colors tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation]"
      >
        <Icon d={ICON.phone} className="w-4 h-4 shrink-0 text-hb-text-muted" />
        직통 {STORE.mobile}
      </a>
    </div>
  );
}
