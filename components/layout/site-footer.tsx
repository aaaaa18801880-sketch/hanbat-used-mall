"use client";

import React from "react";
import Link from "next/link";
import { ICON, Icon } from "../../lib/icons";
import { STORE, telHref, trackEvent } from "../../lib/site";
import { QuickInquiryModal } from "../inquiry/quick-inquiry-modal";
import { HanbatBrandLogo } from "./ui-primitives";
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
  return (
    <>
      <QuoteBasketFloatingBar />
      <FloatingQuickWing />
      <QuickInquiryModal />
      <footer className="relative bg-hb-ink text-white/85 mt-auto border-t border-white/10">
        <div className="hb-container py-12 sm:py-16">
          <div className="grid gap-8 lg:grid-cols-12 items-start pb-9 border-b border-white/15">
            {/* 좌측 7컬럼: 브랜드 · 직통 상담 연락처 */}
            <div className="lg:col-span-7 space-y-4">
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <HanbatBrandLogo dark size="compact" />
                <span className="text-hb-sm font-bold text-hb-orange-light tabular-nums">
                  · {STORE.since}년 개업 직영 매장
                </span>
              </div>
              <p className="max-w-xl text-hb-sm sm:text-hb-base leading-[1.68] text-white/85 break-keep">
                가정용 중고가전부터 식당·카페 업소용 설비까지 고압세척과 배송 전 작동 점검을 마친 정직한 매물만 출고합니다.
              </p>

              <div className="pt-2 space-y-1.5">
                <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
                  <a
                    href={telHref(STORE.tel)}
                    onClick={() =>
                      trackEvent("click_tel_consult", {
                        location: "site_footer",
                      })
                    }
                    className="rounded text-hb-2xl sm:text-hb-3xl font-extrabold tracking-tight text-white hover:text-hb-orange-light transition-colors tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
                  >
                    {STORE.tel}
                  </a>
                  <a
                    href={telHref(STORE.mobile)}
                    onClick={() =>
                      trackEvent("click_tel_consult", {
                        location: "site_footer_mobile",
                      })
                    }
                    className="rounded text-hb-base font-bold text-white/90 hover:text-white transition-colors tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
                  >
                    직통 {STORE.mobile}
                  </a>
                </div>
                <p className="text-hb-sm text-white/80">
                  영업시간 {STORE.hours} · {STORE.closed} · 세금계산서 발행
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <a
                  href={telHref(STORE.tel)}
                  onClick={() =>
                    trackEvent("click_tel_consult", { location: "site_footer" })
                  }
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-white/15 hover:bg-white/20 border border-white/15 px-5 py-2 text-hb-sm font-bold text-white transition-colors tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 [touch-action:manipulation]"
                >
                  <Icon d={ICON.phone} className="w-4 h-4 text-hb-orange-light" />
                  전화 연결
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
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-hb-kakao hover:bg-hb-kakao-hover px-5 py-2 text-hb-sm font-bold text-hb-kakao-text transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 [touch-action:manipulation]"
                >
                  <Icon d={ICON.chat} className="w-4 h-4" />
                  카톡 상담
                </a>
              </div>
            </div>

            {/* 우측 5컬럼: 오프라인 매장 안내 카드 (고대비 시안성 강화) */}
            <div className="lg:col-span-5 rounded-2xl border border-white/15 bg-white/[0.06] p-5 sm:p-6">
              <p className="text-hb-sm font-extrabold text-hb-orange-light">
                오프라인 매장 안내
              </p>
              <ul className="mt-3 space-y-2 text-hb-sm sm:text-hb-base leading-relaxed text-white/90">
                <li className="text-hb-base sm:text-hb-lg font-extrabold text-white break-keep">
                  {STORE.roadAddress}
                </li>
                <li className="text-hb-sm text-white/85">
                  지번: {STORE.jibunAddress} ({STORE.addressNote})
                </li>
                <li className="text-hb-sm text-white/85 tabular-nums">
                  영업시간: {STORE.hours} · {STORE.closed}
                </li>
                <li className="pt-1.5 text-hb-sm font-bold text-hb-orange-light">
                  매장 앞 전용 주차 · 실물 확인 가능
                </li>
              </ul>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4 text-hb-xs sm:text-hb-sm leading-relaxed text-white/75">
            <div className="space-y-1">
              <p>
                상호: {STORE.legalName} · 대표자: {STORE.ceo} · 사업자등록번호:{" "}
                <span className="tabular-nums">{STORE.bizNo}</span> · 통신판매업신고: {STORE.mailOrderNo}
              </p>
              <p className="tabular-nums text-white/70 text-hb-xs">
                개인정보보호책임자: {STORE.privacyOfficer} · 주소:{" "}
                {STORE.roadAddress} (지번: {STORE.jibunAddress}, {STORE.addressNote}) · 대표전화: {STORE.tel} ·
                휴대전화: {STORE.mobile}
              </p>
              <p className="pt-1 text-hb-xs text-white/60">
                &copy; {new Date().getFullYear()} {STORE.name}. All rights reserved.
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
        <div className="h-[calc(64px+env(safe-area-inset-bottom))] lg:hidden" aria-hidden="true" />
      </footer>
    </>
  );
}
