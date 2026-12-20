// 파일 경로: components/home/home-editorial-hero.tsx
"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { Icon, ICON } from "../../lib/icons";
import {
  STORE,
  getCategoryWarrantyInfo,
  telHref,
  trackEvent,
} from "../../lib/site";

export function HomeEditorialHero({
  sellingCount,
  onOpenVisitModal,
}: {
  sellingCount: number;
  onOpenVisitModal: () => void;
}) {
  const airconWarranty = getCategoryWarrantyInfo("에어컨/냉난방기").compactLabel;
  const majorWarranty = getCategoryWarrantyInfo("냉장고").compactLabel;

  const proofItems = [
    {
      index: "01",
      label: "1997년 개업",
      value: "대전·충청 28년 직영 유통",
    },
    {
      index: "02",
      label: "실시간 전시 매물",
      value:
        sellingCount > 0 ? `${sellingCount}대 전시장 보유` : "1·2층 직영 상시 전시",
    },
    {
      index: "03",
      label: "직영 무상보증",
      value: `에어컨 ${airconWarranty.replace(" 무상보증", "")} · 가전 ${majorWarranty.replace(" 무상보증", "")}`,
    },
    {
      index: "04",
      label: "구매 · 매입 일괄",
      value: "직영 배송·설치 및 방문 수거",
    },
  ] as const;

  return (
    <section
      aria-labelledby="home-hero-heading"
      className="border-b border-hb-border bg-hb-canvas"
    >
      <div className="hb-container pt-8 pb-10 sm:pt-12 sm:pb-14 lg:pt-14 lg:pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* 좌측 6열: 에디토리얼 헤드라인 + 구매·매입 듀얼 CTA */}
          <div className="lg:col-span-6 min-w-0">
            <div className="inline-flex items-center gap-2.5 text-hb-xs sm:text-hb-sm font-semibold text-hb-text-secondary tracking-[-0.01em]">
              <span
                className="inline-block h-[2px] w-5 bg-hb-orange shrink-0"
                aria-hidden="true"
              />
              <span>1997년 개업 · 대전 중촌동 1·2층 직영 전시장</span>
            </div>

            <h1
              id="home-hero-heading"
              className="mt-4 hb-editorial-h1 text-hb-ink"
            >
              가정용 가전부터
              <br />
              업소용 설비까지,
              <br />
              기준 있게 유통합니다
            </h1>

            <p className="mt-5 max-w-[46ch] text-hb-base sm:text-hb-lg text-hb-text-secondary leading-[1.68] break-keep [text-wrap:pretty]">
              직접 확인한 정상 제품만 세척·작동 점검 후 전시·판매하며,
              가정·식당·카페 방문 매입까지 {STORE.name} 직영 기사가 직접
              진행합니다.
            </p>

            {/* 핵심 구매 · 매입 듀얼 CTA */}
            <div className="mt-7 sm:mt-8 flex flex-wrap items-center gap-3">
              <Link
                href="/gallery"
                onClick={() =>
                  trackEvent("begin_buy_inquiry", {
                    action: "hero_gallery_cta",
                    location: "home_editorial_hero",
                  })
                }
                className="hb-btn-primary h-12 px-6 text-hb-sm sm:text-hb-base font-semibold whitespace-nowrap active:scale-[0.98]"
              >
                <span>판매 제품 보기</span>
                <Icon d={ICON.arrow} className="w-4 h-4 text-white/85" />
              </Link>

              <Link
                href="/purchase#purchase-form"
                onClick={() =>
                  trackEvent("begin_buyback_inquiry", {
                    action: "hero_purchase_cta",
                    location: "home_editorial_hero",
                  })
                }
                className="hb-btn-accent h-12 px-6 text-hb-sm sm:text-hb-base font-semibold whitespace-nowrap active:scale-[0.98]"
              >
                <span>가전 매입 견적</span>
                <Icon d={ICON.right} className="w-4 h-4" />
              </Link>
            </div>

            {/* 보조 유틸리티 링크 */}
            <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 text-hb-xs sm:text-hb-sm text-hb-text-secondary">
              <Link
                href="/quote"
                className="inline-flex items-center gap-1 rounded py-0.5 font-semibold text-hb-ink hover:text-hb-brand-text underline underline-offset-4 decoration-hb-border-strong hover:decoration-hb-brand-text transition-colors [touch-action:manipulation]"
              >
                <span>셀프견적서 작성</span>
              </Link>
              <span className="text-hb-border-strong" aria-hidden="true">
                ·
              </span>
              <button
                type="button"
                onClick={onOpenVisitModal}
                className="inline-flex items-center gap-1 rounded py-0.5 font-semibold text-hb-ink hover:text-hb-brand-text underline underline-offset-4 decoration-hb-border-strong hover:decoration-hb-brand-text transition-colors cursor-pointer [touch-action:manipulation]"
              >
                <span>전시장 방문 안내</span>
              </button>
              <span className="text-hb-border-strong" aria-hidden="true">
                ·
              </span>
              <a
                href={telHref(STORE.tel)}
                onClick={() =>
                  trackEvent("click_tel_consult", {
                    location: "home_editorial_hero",
                  })
                }
                className="inline-flex items-center gap-1.5 rounded py-0.5 font-mono font-semibold text-hb-ink hover:text-hb-brand-text tabular-nums transition-colors [touch-action:manipulation]"
              >
                <Icon d={ICON.phone} className="w-3.5 h-3.5 text-hb-brand-text" />
                <span>{STORE.tel}</span>
              </a>
            </div>
          </div>

          {/* 우측 6열: 실제 오프라인 직영 전시장 아키텍처 프레임 */}
          <div className="lg:col-span-6 min-w-0">
            <figure className="overflow-hidden rounded-md border border-hb-border bg-white">
              <div className="relative aspect-[16/10] w-full overflow-hidden bg-hb-surface-muted">
                <Image
                  src="/images/store-exterior-front.webp"
                  alt={`${STORE.name} ${STORE.roadAddress} 1·2층 직영 전시장 외관`}
                  fill
                  preload
                  fetchPriority="high"
                  sizes="(max-width: 1024px) 100vw, 620px"
                  quality={90}
                  referrerPolicy="no-referrer"
                  className="object-cover object-center"
                />
              </div>
              <figcaption className="flex flex-wrap items-center justify-between gap-2 border-t border-hb-border bg-white px-4 py-3 sm:px-5">
                <div className="min-w-0">
                  <p className="text-hb-xs sm:text-hb-sm font-bold text-hb-ink truncate">
                    {STORE.roadAddress}
                  </p>
                  <p className="text-hb-xs text-hb-text-muted">
                    {STORE.hours} ({STORE.closed}) · 매장 앞 주차 가능
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onOpenVisitModal}
                  className="inline-flex items-center gap-1 rounded border border-hb-border-strong bg-hb-canvas px-3 py-1.5 text-hb-xs font-semibold text-hb-ink hover:border-hb-ink hover:bg-hb-ink hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation]"
                >
                  <span>오시는 길</span>
                  <Icon d={ICON.right} className="w-3.5 h-3.5" />
                </button>
              </figcaption>
            </figure>
          </div>
        </div>

        {/* 하단 4열 스위스 헤어라인 신뢰 지표 스트립 */}
        <dl className="mt-8 sm:mt-10 pt-6 border-t border-hb-border grid grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-4">
          {proofItems.map((item) => (
            <div key={item.index} className="min-w-0">
              <dt className="flex items-center gap-2 text-hb-xs font-semibold text-hb-text-muted">
                <span className="font-mono text-hb-brand-text font-bold tabular-nums">
                  {item.index}
                </span>
                <span>{item.label}</span>
              </dt>
              <dd className="mt-1 text-hb-sm sm:text-hb-base font-bold text-hb-ink tracking-[-0.018em] tabular-nums break-keep">
                {item.value}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
