"use client";

import React from "react";
import Link from "next/link";
import { ICON, Icon } from "../../lib/icons";
import { STORE, telHref, trackEvent } from "../../lib/site";
import { QuickInquiryModal } from "../inquiry/quick-inquiry-modal";
import { HanbatBrandLogo } from "./ui-primitives";
import {
  ChristmasSparkleIcon,
  ChristmasWreathIcon,
  NewYearStampSeal,
  StandingRedSheepSvg,
} from "../home/christmas-holiday-decor";
import { useHolidaySeasonTheme } from "../../lib/holiday-season";
import {
  QuoteBasketFloatingBar,
  FloatingQuickWing,
} from "./quote-basket-floating";

export function SiteFooter({
  isAdmin = false,
  onAdminClick,
}: {
  isAdmin?: boolean;
  onAdminClick?: () => void;
}) {
  const holidayTheme = useHolidaySeasonTheme();

  return (
    <>
      <QuoteBasketFloatingBar />
      <FloatingQuickWing />
      <QuickInquiryModal />
      <footer className="relative bg-hb-ink text-white/85 mt-auto border-t border-white/10">
        {holidayTheme === "christmas" && (
          <div className="hb-footer-holiday-bar">
            <div className="hb-container py-2.5 flex flex-wrap items-center justify-center gap-2 text-center text-hb-xs sm:text-hb-sm font-medium text-white/90">
              <ChristmasWreathIcon className="h-4 w-4 shrink-0" />
              <span className="break-keep">
                따뜻한 연말과 희망찬 새해 되세요 — {STORE.name} 임직원 일동
              </span>
              <ChristmasSparkleIcon className="h-3.5 w-3.5 shrink-0" />
            </div>
          </div>
        )}
        {holidayTheme === "new-year" && (
          <div className="hb-footer-newyear-bar">
            <div className="hb-container py-3 flex flex-wrap items-center justify-center gap-2.5 text-center text-hb-xs sm:text-hb-sm font-medium text-white/95">
              <StandingRedSheepSvg width={32} height={27} className="shrink-0" />
              <NewYearStampSeal size={18} />
              <span className="break-keep">
                2027 정미년(丁未年) 붉은 양의 해 · 새해 복 많이 받으시고 건강과 평안이 가득하세요 — {STORE.name}
              </span>
            </div>
          </div>
        )}
        <div className="hb-container py-12 sm:py-16">
          {/* 상단 브랜드 바 + 빠른 액션 */}
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between pb-7 border-b border-white/15">
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <HanbatBrandLogo dark size="compact" />
              <span className="text-hb-sm font-medium text-white/65 tabular-nums">
                · {STORE.since}년 개업 대전 직영 전시장
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <a
                href={telHref(STORE.tel)}
                onClick={() =>
                  trackEvent("click_tel_consult", { location: "site_footer" })
                }
                className="inline-flex h-10 items-center gap-2 rounded bg-white/10 hover:bg-white/20 border border-white/15 px-4 text-hb-sm font-semibold text-white transition-colors tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 [touch-action:manipulation]"
              >
                <Icon d={ICON.phone} className="w-4 h-4 text-white/80" />
                <span>전화 연결</span>
              </a>
              <a
                href={STORE.kakaoChat}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() =>
                  trackEvent("click_kakao_consult", {
                    location: "site_footer",
                  })
                }
                className="inline-flex h-10 items-center gap-2 rounded bg-hb-kakao hover:bg-hb-kakao-hover px-4 text-hb-sm font-semibold text-hb-kakao-text transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 [touch-action:manipulation]"
              >
                <Icon d={ICON.chat} className="w-4 h-4" />
                <span>카톡 상담</span>
              </a>
            </div>
          </div>

          {/* 3열 실용 상담 · 매입 · 전시장 안내 카드 */}
          <div className="grid gap-4 py-8 lg:grid-cols-3 border-b border-white/15">
            <div className="rounded-md border border-white/15 bg-white/[0.04] p-5 flex flex-col justify-between gap-2">
              <p className="text-hb-xs font-semibold text-white/65">
                구매 · 재고 · A/S 대표전화
              </p>
              <a
                href={telHref(STORE.tel)}
                onClick={() =>
                  trackEvent("click_tel_consult", { location: "site_footer" })
                }
                className="inline-block font-mono text-hb-2xl font-bold tracking-tight text-white hover:text-hb-orange-light transition-colors tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 rounded"
              >
                {STORE.tel}
              </a>
              <p className="text-hb-xs text-white/70 tabular-nums">
                {STORE.hours} · {STORE.closed}
              </p>
            </div>

            <div className="rounded-md border border-white/15 bg-white/[0.04] p-5 flex flex-col justify-between gap-2">
              <p className="text-hb-xs font-semibold text-hb-orange-light">
                가정 · 업소 방문 매입 직통
              </p>
              <a
                href={telHref(STORE.mobile)}
                onClick={() =>
                  trackEvent("click_tel_consult", {
                    location: "site_footer_mobile",
                  })
                }
                className="inline-block font-mono text-hb-2xl font-bold tracking-tight text-white hover:text-hb-orange-light transition-colors tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 rounded"
              >
                {STORE.mobile}
              </a>
              <p className="text-hb-xs text-white/70">
                대전·세종·충청권 방문 수거 · 세금계산서 발행
              </p>
            </div>

            <div className="rounded-md border border-white/15 bg-white/[0.04] p-5 flex flex-col justify-between gap-1.5">
              <p className="text-hb-xs font-semibold text-white/65">
                오프라인 직영 전시장
              </p>
              <p className="text-hb-base sm:text-hb-lg font-bold text-white break-keep leading-snug">
                {STORE.roadAddress}
              </p>
              <p className="text-hb-xs text-white/70 break-keep">
                지번: {STORE.jibunAddress} ({STORE.addressNote}) · {STORE.parking}
              </p>
            </div>
          </div>

          <div className="hb-footer-bottom-row pt-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4 text-hb-xs sm:text-hb-sm leading-relaxed text-white/75">
            <div className="space-y-1">
              <p>
                상호: {STORE.legalName} · 대표자: {STORE.ceo} · 사업자등록번호:{" "}
                <span className="tabular-nums">{STORE.bizNo}</span> ·
                통신판매업신고: {STORE.mailOrderNo}
              </p>
              <p className="tabular-nums text-white/70 text-hb-xs">
                개인정보보호책임자: {STORE.privacyOfficer} · 주소:{" "}
                {STORE.roadAddress} (지번: {STORE.jibunAddress},{" "}
                {STORE.addressNote}) · 대표전화: {STORE.tel} · 휴대전화:{" "}
                {STORE.mobile}
              </p>
              <p className="pt-1 text-hb-xs text-white/60">
                &copy; {new Date().getFullYear()} {STORE.name}. All rights
                reserved.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-4 self-start sm:self-end shrink-0">
              <Link
                href="/privacy"
                className="inline-flex min-h-[36px] items-center rounded text-hb-sm font-bold text-white hover:text-hb-orange-light underline underline-offset-4 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 [touch-action:manipulation]"
              >
                개인정보처리방침
              </Link>
              {onAdminClick && (
                <button
                  type="button"
                  onClick={onAdminClick}
                  className="inline-flex min-h-[36px] items-center rounded text-hb-xs text-white/70 hover:text-white underline underline-offset-4 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 cursor-pointer"
                >
                  {isAdmin ? "관리자 로그아웃" : "관리자 로그인"}
                </button>
              )}
            </div>
          </div>
        </div>
        <div
          className="h-[calc(64px+env(safe-area-inset-bottom))] lg:hidden"
          aria-hidden="true"
        />
      </footer>
    </>
  );
}
