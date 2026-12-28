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
    <div className="mt-5 flex flex-wrap items-center gap-2.5">
      <a
        href={telHref(STORE.tel)}
        onClick={() =>
          trackEvent("click_tel_consult", { location: "aircon_hero" })
        }
        className="hb-btn-accent h-11 sm:h-12 px-5 sm:px-6 text-hb-sm sm:text-hb-base tabular-nums whitespace-nowrap focus-visible:ring-white/80 focus-visible:ring-offset-hb-ink [touch-action:manipulation]"
      >
        <Icon d={ICON.phone} className="w-4 h-4 shrink-0" />
        <span>전화 상담 {STORE.tel}</span>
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
        className="hb-btn-kakao h-11 sm:h-12 px-5 sm:px-6 text-hb-sm sm:text-hb-base whitespace-nowrap focus-visible:ring-white/80 focus-visible:ring-offset-hb-ink [touch-action:manipulation]"
      >
        <Icon d={ICON.chat} className="w-4 h-4 shrink-0" />
        <span>카톡 10초 문의</span>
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
        className="hb-btn h-11 sm:h-12 border border-white/30 bg-white/10 hover:bg-white/20 px-5 text-hb-sm sm:text-hb-base font-medium text-white whitespace-nowrap focus-visible:ring-white/80 focus-visible:ring-offset-hb-ink [touch-action:manipulation]"
      >
        <Icon d={ICON.pen} className="w-4 h-4 shrink-0" />
        <span>간편 견적 남기기</span>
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
                    ? "min-h-[36px] rounded-md px-3 py-1.5 text-hb-xs font-semibold bg-hb-ink text-white transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation]"
                    : "min-h-[36px] rounded-md px-3 py-1.5 text-hb-xs font-medium text-hb-text-secondary hover:text-hb-ink transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation]"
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
          className="hb-btn-kakao h-11 px-5 text-hb-sm [touch-action:manipulation]"
        >
          <Icon d={ICON.chat} className="w-4 h-4 shrink-0" />
          <span>복사 후 카톡으로 보내기</span>
        </button>
        <a
          href={smsHref(STORE.mobile, templateText)}
          onClick={() =>
            trackEvent("click_sms_consult", {
              location: "aircon_template",
              intent: selectedIntent,
            })
          }
          className="hb-btn-outline h-11 px-5 text-hb-sm [touch-action:manipulation]"
        >
          <Icon d={ICON.copy} className="w-4 h-4 shrink-0" />
          <span>문자 앱으로 바로 열기</span>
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
          ? "hb-btn-primary h-11 w-full px-5 text-hb-sm [touch-action:manipulation]"
          : "hb-btn-outline h-11 w-full px-5 text-hb-sm [touch-action:manipulation]"
      }
    >
      <span>{label}</span>
      <Icon d={ICON.arrow} className="w-4 h-4 shrink-0" />
    </button>
  );
}

export function AirconBottomCtas() {
  return (
    <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
      <a
        href={telHref(STORE.tel)}
        onClick={() =>
          trackEvent("click_tel_consult", { location: "aircon_bottom" })
        }
        className="hb-btn-accent h-11 px-6 text-hb-sm sm:text-hb-base tabular-nums [touch-action:manipulation]"
      >
        <Icon d={ICON.phone} className="w-4 h-4 shrink-0" />
        <span>전화 상담 {STORE.tel}</span>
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
        className="hb-btn-kakao h-11 px-5 text-hb-sm sm:text-hb-base [touch-action:manipulation]"
      >
        <Icon d={ICON.chat} className="w-4 h-4 shrink-0" />
        <span>카카오톡 1:1 상담</span>
      </button>
      <a
        href={telHref(STORE.mobile)}
        onClick={() =>
          trackEvent("click_tel_consult", { location: "aircon_bottom_mobile" })
        }
        className="hb-btn-outline h-11 px-5 text-hb-sm sm:text-hb-base font-medium tabular-nums [touch-action:manipulation]"
      >
        <Icon d={ICON.phone} className="w-4 h-4 shrink-0 text-hb-text-muted" />
        <span>직통 {STORE.mobile}</span>
      </a>
    </div>
  );
}
