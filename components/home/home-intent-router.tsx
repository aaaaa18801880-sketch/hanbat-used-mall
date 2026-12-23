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
  desc: string;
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
      desc: "제조 10년 이내 가전, 현장 방문 정산",
      ctaLabel: "매입 견적 보내기",
      imageSrc: "/images/intent/buyback-photo.webp",
      imageAlt:
        "스마트폰으로 냉장고를 촬영해 간편 방문 매입 견적을 신청하는 모습",
      onTrack: () =>
        trackEvent("begin_buyback_inquiry", {
          action: "purchase_page",
          location: "home_intent_router",
        }),
    },
    {
      id: "showroom",
      href: "/gallery",
      kicker: "가정용·업소용 전시장 실매물",
      mobileTitle: "실매물 보기",
      titleLine1: "가정용부터 업소용까지",
      titleLine2: "전시장 실매물 바로 보기",
      desc: "에어컨 최대 8개월 · 가전 최대 4개월 보증",
      ctaLabel: "전체 실매물 보기",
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
      id: "quote",
      href: "/quote",
      kicker: "온라인 셀프견적",
      mobileTitle: "셀프견적",
      titleLine1: "원하는 가전·설비 담아",
      titleLine2: "내 예산대로 바로 견적 뽑기",
      desc: "원하는 품목 담아 예상 견적 바로 확인",
      ctaLabel: "셀프견적 뽑아보기",
      imageSrc: "/images/intent/self-quote.webp",
      imageAlt:
        "전시장 상담 테이블 위에 태블릿, 견적 체크리스트, 줄자가 놓여 있고 뒤편으로 가정용·업소용 가전이 보이는 모습",
      onTrack: () =>
        trackEvent("begin_bulk_inquiry", {
          action: "self_quote_cta",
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
              매입부터 구매·견적까지{" "}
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

                    <p className="hb-intent-card-desc hb-intent-card-desc-color hidden md:block mt-2.5 truncate">
                      {card.desc}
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
