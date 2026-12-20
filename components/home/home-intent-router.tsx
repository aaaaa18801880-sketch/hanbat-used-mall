// 파일 경로: components/home/home-intent-router.tsx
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
import { CountUpNumber, ScrollReveal } from "../motion/showroom-motion";

interface IntentShowcaseCard {
  id: string;
  index: string;
  href: string;
  kickerNode: React.ReactNode;
  titleLine1: string;
  titleLine2: string;
  descLine1: string;
  descLine2: string;
  ctaLabel: string;
  imageSrc: string;
  imageAlt: string;
  onTrack: () => void;
}

export function HomeIntentRouter({
  sellingCount,
  bizCount,
}: {
  sellingCount: number;
  bizCount: number;
}) {
  const airconWarranty = getCategoryWarrantyInfo("에어컨/냉난방기").compactLabel;
  const majorWarranty = getCategoryWarrantyInfo("냉장고").compactLabel;

  const cards: readonly IntentShowcaseCard[] = [
    {
      id: "showroom",
      index: "01",
      href: "/gallery",
      kickerNode: (
        <>
          전시장 실매물 구매{" "}
          {sellingCount > 0 ? (
            <>
              <span className="text-hb-border-strong" aria-hidden="true">
                ·
              </span>{" "}
              <CountUpNumber
                value={sellingCount}
                suffix="대 전시중"
                className="font-mono font-bold text-hb-ink tabular-nums"
              />
            </>
          ) : null}
        </>
      ),
      titleLine1: "고압세척·점검 마친",
      titleLine2: "가정용 실매물 바로 보기",
      descLine1: `에어컨 ${airconWarranty} 지원`,
      descLine2: `주요가전 ${majorWarranty} · 직영 배송`,
      ctaLabel: "실매물 보러 가기",
      imageSrc: "/images/intent/showroom-3d.webp",
      imageAlt:
        "스튜디오 포디움 위에 전시된 4도어 매트 베이지 냉장고와 슬림 스탠드 에어컨",
      onTrack: () =>
        trackEvent("begin_buy_inquiry", {
          action: "gallery_cta",
          location: "home_intent_router",
        }),
    },
    {
      id: "commercial",
      index: "02",
      href: "/gallery?category=%EC%97%85%EC%86%8C%EC%9A%A9%EA%B8%B0%EA%B8%B0",
      kickerNode: (
        <>
          식당·카페 창업 설비{" "}
          {bizCount > 0 ? (
            <>
              <span className="text-hb-border-strong" aria-hidden="true">
                ·
              </span>{" "}
              <CountUpNumber
                value={bizCount}
                suffix="대 전시중"
                className="font-mono font-bold text-hb-ink tabular-nums"
              />
            </>
          ) : null}
        </>
      ),
      titleLine1: "매장 오픈에 필요한",
      titleLine2: "업소용 주방·냉장 설비",
      descLine1: "45박스·쇼케이스·제빙기 일괄 구비",
      descLine2: "전자세금계산서 발행과 일괄 납품까지",
      ctaLabel: "업소용 설비 보기",
      imageSrc: "/images/intent/commercial-3d.webp",
      imageAlt:
        "업소용 45박스 스텐 4도어 냉장고와 유리 도어 음료 쇼케이스",
      onTrack: () =>
        trackEvent("begin_bulk_inquiry", {
          action: "biz_set_gallery",
          location: "home_intent_router",
        }),
    },
    {
      id: "buyback",
      index: "03",
      href: "/purchase#purchase-form",
      kickerNode: "가정용·폐업 방문 매입",
      titleLine1: "처분할 가전·집기,",
      titleLine2: "사진 한 장이면 직영 방문 수거",
      descLine1: "제조 10년 이내 가정용·폐업 집기",
      descLine2: "직접 방문해 현장에서 바로 정산합니다",
      ctaLabel: "매입 견적 보내기",
      imageSrc: "/images/intent/buyback-3d.webp",
      imageAlt:
        "화이트 드럼세탁기와 샴페인 베이지 냉장고가 나란히 배치된 스튜디오 사진",
      onTrack: () =>
        trackEvent("begin_buyback_inquiry", {
          action: "purchase_page",
          location: "home_intent_router",
        }),
    },
  ];

  return (
    <section
      id="buyback-summary-section"
      aria-labelledby="intent-router-heading"
      className="border-b border-hb-border bg-white py-14 sm:py-20"
    >
      <div className="hb-container">
        <ScrollReveal>
          <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between pb-6 border-b border-hb-border">
            <div>
              <p className="text-hb-xs font-semibold text-hb-brand-text tracking-tight">
                SERVICE OVERVIEW
              </p>
              <h2
                id="intent-router-heading"
                className="mt-1 text-hb-2xl sm:text-hb-3xl font-bold tracking-[-0.032em] leading-[1.2] text-hb-ink break-keep [text-wrap:balance]"
              >
                구매부터 업소용 설비·방문 매입까지
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-hb-xs sm:text-hb-sm text-hb-text-secondary shrink-0">
              <a
                href={STORE.kakaoChat}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() =>
                  trackEvent("click_kakao_consult", {
                    action: "kakao_photo_quote",
                    location: "home_intent_router",
                  })
                }
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded px-1 font-semibold text-hb-ink hover:text-hb-brand-text hover:underline underline-offset-4 whitespace-nowrap transition-colors [touch-action:manipulation]"
              >
                <Icon d={ICON.chat} className="w-3.5 h-3.5 text-hb-brand-text" />
                <span>카카오톡 간편 견적</span>
              </a>

              <span className="text-hb-border-strong" aria-hidden="true">
                |
              </span>

              <a
                href={telHref(STORE.mobile)}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded px-1 font-mono font-semibold text-hb-ink hover:text-hb-brand-text tabular-nums hover:underline underline-offset-4 whitespace-nowrap transition-colors [touch-action:manipulation]"
              >
                <Icon d={ICON.phone} className="w-3.5 h-3.5 text-hb-brand-text" />
                <span>매입 직통 {STORE.mobile}</span>
              </a>
            </div>
          </div>
        </ScrollReveal>

        <div className="mt-8 sm:mt-10 grid grid-cols-1 md:grid-cols-3 gap-7 lg:gap-8 items-start">
          {cards.map((card, index) => (
            <ScrollReveal
              key={card.id}
              delayMs={index * 60}
              variant="up"
              className="flex"
            >
              <Link
                href={card.href}
                onClick={card.onTrack}
                className="group block w-full rounded-md text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink focus-visible:ring-offset-4"
              >
                <article className="flex flex-col">
                  <div className="relative aspect-[4/3] w-full overflow-hidden rounded-md border border-hb-border bg-hb-canvas">
                    <Image
                      src={card.imageSrc}
                      alt={card.imageAlt}
                      fill
                      sizes="(max-width: 768px) 100vw, 390px"
                      quality={90}
                      referrerPolicy="no-referrer"
                      className="object-cover object-center transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                    />
                  </div>

                  <div className="pt-4 sm:pt-5">
                    <div className="flex items-center gap-2 text-hb-xs font-medium text-hb-text-muted">
                      <span className="font-mono font-bold text-hb-brand-text tabular-nums">
                        {card.index}
                      </span>
                      <span>{card.kickerNode}</span>
                    </div>

                    <h3 className="mt-2 text-hb-lg sm:text-hb-xl font-bold tracking-[-0.024em] leading-[1.3] text-hb-ink group-hover:text-hb-brand-text transition-colors break-keep">
                      <span className="block">{card.titleLine1}</span>
                      <span className="block">{card.titleLine2}</span>
                    </h3>

                    <p className="mt-2.5 text-hb-sm text-hb-text-secondary leading-[1.6] break-keep">
                      <span className="block">{card.descLine1}</span>
                      <span className="block">{card.descLine2}</span>
                    </p>

                    <span className="mt-4 inline-flex items-center gap-1.5 text-hb-sm font-semibold text-hb-ink group-hover:text-hb-brand-text group-hover:underline underline-offset-4 transition-colors">
                      <span>{card.ctaLabel}</span>
                      <Icon
                        d={ICON.right}
                        className="w-3.5 h-3.5 transition-transform duration-200 ease-out group-hover:translate-x-0.5"
                      />
                    </span>
                  </div>
                </article>
              </Link>
            </ScrollReveal>
          ))}
        </div>
      </div>
    </section>
  );
}
