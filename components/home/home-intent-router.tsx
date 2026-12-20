// 파일 경로: components/home/home-intent-router.tsx
"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { Icon, ICON } from "../../lib/icons";
import type { HeroBannerTheme } from "../../lib/hero-banners";
import { STORE, telHref, trackEvent } from "../../lib/site";
import { ScrollReveal } from "../motion/showroom-motion";

interface IntentShowcaseCard {
  id: string;
  href: string;
  kicker: string;
  mobileTitle: string;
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
  heroTheme = "glacial-blue",
}: {
  sellingCount?: number;
  bizCount?: number;
  heroTheme?: HeroBannerTheme;
}) {
  void sellingCount;
  void bizCount;

  const cards: readonly IntentShowcaseCard[] = [
    {
      id: "buyback",
      href: "/purchase#purchase-form",
      kicker: "가정용·폐업 방문 매입",
      mobileTitle: "방문 매입",
      titleLine1: "처분할 가전·집기,",
      titleLine2: "사진 한 장이면 방문 수거",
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
    {
      id: "showroom",
      href: "/gallery",
      kicker: "전시장 실매물",
      mobileTitle: "실매물 구매",
      titleLine1: "고압세척·점검 마친",
      titleLine2: "전시장 실매물 바로 보기",
      descLine1: "에어컨 최대 8개월 무상보증 지원",
      descLine2: "주요가전 최대 4개월 무상보증 · 직접 배송",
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
      href: "/gallery?category=%EC%97%85%EC%86%8C%EC%9A%A9%EA%B8%B0%EA%B8%B0",
      kicker: "식당·카페 창업 설비",
      mobileTitle: "업소용 설비",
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
  ];

  return (
    <section
      id="buyback-summary-section"
      aria-labelledby="intent-router-heading"
      data-theme={heroTheme}
      className="hb-intent-theme py-12 sm:py-16 md:py-24"
    >
      <div className="hb-container">
        <ScrollReveal>
          <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
            <h2
              id="intent-router-heading"
              className="hb-intent-display break-keep"
            >
              구매부터 매입·창업까지{" "}
              <span className="hb-intent-heading-accent">
                한 번에 해결하세요
              </span>
            </h2>

            <div className="hb-intent-meta flex flex-wrap items-center gap-x-2.5 sm:gap-x-3.5 gap-y-1 text-hb-xs sm:text-hb-sm shrink-0">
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
                className="hb-intent-meta-link inline-flex min-h-[36px] items-center gap-1.5 rounded px-0.5 font-semibold whitespace-nowrap [touch-action:manipulation]"
              >
                <Icon d={ICON.chat} className="w-3.5 h-3.5 opacity-75" />
                <span>카카오톡 간편 견적</span>
              </a>

              <span className="hb-intent-meta-dot" aria-hidden="true">
                ·
              </span>

              <a
                href={telHref(STORE.mobile)}
                className="hb-intent-meta-link inline-flex min-h-[36px] items-center gap-1.5 rounded px-0.5 font-mono font-semibold tabular-nums whitespace-nowrap [touch-action:manipulation]"
              >
                <Icon d={ICON.phone} className="w-3.5 h-3.5 opacity-75" />
                <span>매입 직통 {STORE.mobile}</span>
              </a>
            </div>
          </div>
        </ScrollReveal>

        <ScrollReveal variant="up" className="mt-6 sm:mt-9 md:mt-11">
          <div className="grid grid-cols-3 gap-2.5 sm:gap-5 md:gap-7 lg:gap-8 items-start">
            {cards.map((card) => (
              <Link
                key={card.id}
                href={card.href}
                onClick={card.onTrack}
                className="hb-intent-card group block w-full rounded-xl text-left active:scale-[0.99] [touch-action:manipulation]"
              >
                <article className="flex flex-col">
                  <div className="hb-intent-card-media relative aspect-[4/3] w-full overflow-hidden rounded-lg md:rounded-xl">
                    <Image
                      src={card.imageSrc}
                      alt={card.imageAlt}
                      fill
                      sizes="(max-width: 768px) 34vw, 390px"
                      quality={90}
                      referrerPolicy="no-referrer"
                      className="object-cover object-center transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                    />
                  </div>

                  <div className="pt-2.5 sm:pt-4 md:pt-5">
                    <p className="hb-intent-kicker hidden md:block text-hb-xs font-medium tracking-[-0.01em]">
                      {card.kicker}
                    </p>

                    <h3 className="hb-intent-card-title-color md:mt-2 text-hb-sm sm:text-hb-base md:text-hb-xl font-bold tracking-[-0.028em] leading-[1.32] break-keep">
                      <span className="flex items-center justify-between gap-1 md:hidden">
                        <span>{card.mobileTitle}</span>
                        <Icon
                          d={ICON.right}
                          strokeWidth={2}
                          className="w-3.5 h-3.5 shrink-0 opacity-75"
                        />
                      </span>
                      <span className="hidden md:block">
                        {card.titleLine1}
                        <br />
                        {card.titleLine2}
                      </span>
                    </h3>

                    <p className="hb-intent-card-desc hb-intent-card-desc-color hidden md:block mt-2.5">
                      {card.descLine1}
                      <br />
                      {card.descLine2}
                    </p>

                    <span className="hb-intent-card-cta hidden md:inline-flex items-center gap-1 mt-4 text-hb-sm font-semibold tracking-[-0.015em]">
                      <span>{card.ctaLabel}</span>
                      <Icon
                        d={ICON.right}
                        strokeWidth={2}
                        className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
                      />
                    </span>
                  </div>
                </article>
              </Link>
            ))}
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
}
