// 파일 경로: components/home/home-intent-router.tsx
"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { Icon, ICON } from "../../lib/icons";
import { type HeroBannerSlide } from "../../lib/hero-banners";
import {
  STORE,
  getCategoryWarrantyInfo,
  telHref,
  trackEvent,
} from "../../lib/site";
import { CountUpNumber, ScrollReveal } from "../motion/showroom-motion";

interface IntentShowcaseCard {
  id: string;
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
  activeBannerTheme = "glacial-blue",
}: {
  sellingCount: number;
  bizCount: number;
  activeBannerTheme?: HeroBannerSlide["theme"];
}) {
  const airconWarranty = getCategoryWarrantyInfo("에어컨/냉난방기").compactLabel;
  const majorWarranty = getCategoryWarrantyInfo("냉장고").compactLabel;

  const cards: readonly IntentShowcaseCard[] = [
    {
      id: "buyback",
      href: "/purchase#purchase-form",
      kickerNode: "가정용·폐업 방문 매입",
      titleLine1: "처분할 가전·집기,",
      titleLine2: "사진 한 장이면 직영 방문 수거",
      descLine1: "제조 10년 이내 가정용·폐업 집기",
      descLine2: "직접 방문해 현장에서 바로 정산합니다",
      ctaLabel: "매입 견적 보내기",
      imageSrc: "/images/intent/buyback-3d.webp",
      imageAlt:
        "따뜻한 자연광이 드는 웜 스톤 공간에 나란히 배치된 화이트 드럼세탁기와 샴페인 베이지 냉장고",
      onTrack: () =>
        trackEvent("begin_buyback_inquiry", {
          action: "purchase_page",
          location: "home_intent_router",
        }),
    },
    {
      id: "showroom",
      href: "/gallery",
      kickerNode: (
        <>
          전시장 실매물{" "}
          {sellingCount > 0 ? (
            <>
              <span aria-hidden="true">·</span>{" "}
              <CountUpNumber
                value={sellingCount}
                suffix="대 전시중"
                className="hb-intent-kicker-strong font-semibold tabular-nums"
              />
            </>
          ) : null}
        </>
      ),
      titleLine1: "고압세척·점검 마친",
      titleLine2: "전시장 실매물 바로 보기",
      descLine1: `에어컨 ${airconWarranty} 지원`,
      descLine2: `주요가전 ${majorWarranty} · 직영 배송`,
      ctaLabel: "실매물 보러 가기",
      imageSrc: "/images/intent/showroom-3d.webp",
      imageAlt:
        "트래버틴 스톤 포디움 위에 전시된 4도어 매트 베이지 냉장고와 슬림 스탠드 에어컨",
      onTrack: () =>
        trackEvent("begin_buy_inquiry", {
          action: "gallery_cta",
          location: "home_intent_router",
        }),
    },
    {
      id: "commercial",
      href: "/gallery?category=%EC%97%85%EC%86%8C%EC%9A%A9%EA%B8%B0%EA%B8%B0",
      kickerNode: (
        <>
          식당·카페 창업 설비{" "}
          {bizCount > 0 ? (
            <>
              <span aria-hidden="true">·</span>{" "}
              <CountUpNumber
                value={bizCount}
                suffix="대 전시중"
                className="hb-intent-kicker-strong font-semibold tabular-nums"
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
        "웜 스톤 인테리어 매장에 배치된 업소용 45박스 스텐 4도어 냉장고와 유리 도어 음료 쇼케이스",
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
      data-theme={activeBannerTheme}
      className="hb-intent-theme py-14 sm:py-20"
    >
      <div className="hb-container">
        <ScrollReveal>
          <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
            <h2
              id="intent-router-heading"
              className="hb-intent-display text-left"
            >
              구매부터 매입·창업까지{" "}
              <span className="hb-intent-heading-accent">한 번에 해결하세요</span>
            </h2>

            {/* 우측 1줄 빠른 상담 연결 */}
            <div className="hb-intent-meta flex flex-wrap items-center gap-x-4 gap-y-1.5 text-hb-xs sm:text-hb-sm shrink-0">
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
                className="hb-intent-meta-link inline-flex min-h-[36px] items-center gap-1.5 rounded px-1 font-medium hover:underline underline-offset-4 whitespace-nowrap [touch-action:manipulation]"
              >
                <Icon d={ICON.chat} className="w-3.5 h-3.5 opacity-80" />
                <span>카카오톡 간편 견적</span>
              </a>

              <span className="hb-intent-meta-dot" aria-hidden="true">
                ·
              </span>

              <a
                href={telHref(STORE.mobile)}
                className="hb-intent-meta-link inline-flex min-h-[36px] items-center gap-1.5 rounded px-1 font-mono font-semibold tabular-nums hover:underline underline-offset-4 whitespace-nowrap [touch-action:manipulation]"
              >
                <Icon d={ICON.phone} className="w-3.5 h-3.5 opacity-80" />
                <span>매입 직통 {STORE.mobile}</span>
              </a>
            </div>
          </div>
        </ScrollReveal>

        <div className="mt-8 sm:mt-10 grid grid-cols-1 md:grid-cols-3 gap-8 sm:gap-7 lg:gap-8 items-start">
          {cards.map((card, index) => (
            <ScrollReveal
              key={card.id}
              delayMs={index * 70}
              variant="up"
              className="flex"
            >
              <Link
                href={card.href}
                onClick={card.onTrack}
                className="hb-intent-card group block w-full rounded-2xl text-left"
              >
                <article className="flex flex-col">
                  {/* 사진 우선 에디토리얼 프레임 (이중 박스·내부 구분선 제거) */}
                  <div className="hb-intent-card-media relative aspect-[4/3] w-full overflow-hidden rounded-2xl">
                    <Image
                      src={card.imageSrc}
                      alt={card.imageAlt}
                      fill
                      sizes="(max-width: 768px) 100vw, 380px"
                      quality={90}
                      referrerPolicy="no-referrer"
                      className="object-cover object-center transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                    />
                  </div>

                  {/* 캔버스 직결 정제 타이포그래피 */}
                  <div className="pt-4 sm:pt-5">
                    <p className="hb-intent-kicker text-hb-xs font-medium tracking-[-0.01em]">
                      {card.kickerNode}
                    </p>

                    <h3 className="mt-1.5 hb-intent-card-title hb-intent-card-title-color">
                      <span className="block">{card.titleLine1}</span>
                      <span className="block">{card.titleLine2}</span>
                    </h3>

                    <p className="mt-2.5 hb-intent-card-desc hb-intent-card-desc-color">
                      <span className="block">{card.descLine1}</span>
                      <span className="block">{card.descLine2}</span>
                    </p>

                    <span className="hb-intent-card-cta mt-4 inline-flex items-center gap-1 text-hb-sm font-semibold group-hover:underline underline-offset-4">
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
