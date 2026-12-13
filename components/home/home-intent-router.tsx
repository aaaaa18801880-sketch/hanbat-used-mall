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
  titleNode: React.ReactNode;
  descLine1: string;
  descLine2: string;
  surfaceClass: string;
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
      titleNode: (
        <>
          <span className="block">처분할 가전·집기</span>
          <span className="block">사진 한 장 보내면</span>
          <span className="block hb-intent-card-accent">직영 방문 수거</span>
        </>
      ),
      descLine1: "제조 10년 이내 가정용·폐업 집기",
      descLine2: "직접 방문해 현장에서 바로 정산합니다",
      surfaceClass: "bg-white",
      imageSrc: "/images/intent/buyback-3d.webp",
      imageAlt: "따뜻한 자연광이 드는 웜 스톤 공간에 나란히 배치된 화이트 드럼세탁기와 샴페인 베이지 냉장고",
      onTrack: () =>
        trackEvent("begin_buyback_inquiry", {
          action: "purchase_page",
          location: "home_intent_router",
        }),
    },
    {
      id: "showroom",
      href: "/gallery",
      titleNode: (
        <>
          <span className="block">세척·점검 마친</span>
          <span className="block">
            전시장 보유{" "}
            <span className="hb-intent-card-accent-center tabular-nums">
              {sellingCount > 0 ? (
                <CountUpNumber value={sellingCount} suffix="대" />
              ) : (
                "실매물"
              )}
            </span>
          </span>
          <span className="block hb-intent-card-accent-center">
            실매물 바로 보기
          </span>
        </>
      ),
      descLine1: `에어컨 ${airconWarranty} 지원`,
      descLine2: `주요가전 ${majorWarranty} · 직영 배송`,
      surfaceClass: "hb-intent-card-center",
      imageSrc: "/images/intent/showroom-3d.webp",
      imageAlt: "트래버틴 스톤 포디움 위에 전시된 4도어 매트 베이지 냉장고와 슬림 스탠드 에어컨",
      onTrack: () =>
        trackEvent("begin_buy_inquiry", {
          action: "gallery_cta",
          location: "home_intent_router",
        }),
    },
    {
      id: "commercial",
      href: "/gallery?category=%EC%97%85%EC%86%8C%EC%9A%A9%EA%B8%B0%EA%B8%B0",
      titleNode: (
        <>
          <span className="block">매장 오픈 준비라면</span>
          <span className="block">필요한 기기만 모은</span>
          <span className="block hb-intent-card-accent">업소용 주방 설비</span>
        </>
      ),
      descLine1: `45박스·쇼케이스·제빙기 ${bizCount > 0 ? `${bizCount}대` : "다수"} 전시`,
      descLine2: "전자세금계산서 발행과 일괄 납품까지",
      surfaceClass: "bg-white",
      imageSrc: "/images/intent/commercial-3d.webp",
      imageAlt: "웜 스톤 인테리어 매장에 배치된 업소용 45박스 스텐 4도어 냉장고와 유리 도어 음료 쇼케이스",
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
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between border-b border-current/15 pb-6">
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
                className="hb-intent-meta-link inline-flex min-h-[36px] items-center gap-1.5 rounded px-1 font-semibold hover:underline underline-offset-4 whitespace-nowrap [touch-action:manipulation]"
              >
                <Icon d={ICON.chat} className="w-3.5 h-3.5 opacity-85" />
                <span>카카오톡 간편 견적</span>
              </a>

              <span className="hb-intent-meta-dot" aria-hidden="true">
                ·
              </span>

              <a
                href={telHref(STORE.mobile)}
                className="hb-intent-meta-link inline-flex min-h-[36px] items-center gap-1.5 rounded px-1 font-mono font-bold tabular-nums whitespace-nowrap [touch-action:manipulation]"
              >
                <Icon d={ICON.phone} className="w-3.5 h-3.5 opacity-85" />
                <span>매입 직통 {STORE.mobile}</span>
              </a>
            </div>
          </div>
        </ScrollReveal>

        <div className="mt-7 sm:mt-8 grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5 items-stretch">
          {cards.map((card, index) => (
            <ScrollReveal
              key={card.id}
              delayMs={index * 75}
              variant="up"
              className="flex"
            >
              <Link
                href={card.href}
                onClick={card.onTrack}
                className={`hb-intent-card group block w-full rounded-xl bg-white ${card.surfaceClass} hover:-translate-y-1 active:scale-[0.99] transition-[transform,box-shadow,border-color] duration-200`}
              >
                <article className="flex h-full min-h-[360px] md:min-h-[420px] flex-col justify-between p-6 text-left">
                  <div>
                    <div className="flex items-center justify-between pb-3.5 mb-4 border-b border-hb-border">
                      <span className="font-mono text-hb-xs font-extrabold tracking-[0.04em] text-hb-brand-text tabular-nums">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <Icon
                        d={ICON.arrow}
                        className="w-4 h-4 text-hb-text-muted group-hover:text-hb-ink group-hover:translate-x-0.5 transition-[color,transform] duration-150"
                      />
                    </div>
                    <h3 className="hb-intent-card-title text-hb-ink">
                      {card.titleNode}
                    </h3>
                    <p className="mt-3 hb-intent-card-desc text-hb-text-secondary">
                      <span className="block">
                        {card.id === "commercial" && bizCount > 0 ? (
                          <>
                            45박스·쇼케이스·제빙기{" "}
                            <CountUpNumber
                              value={bizCount}
                              suffix="대"
                              className="font-bold text-hb-ink"
                            />{" "}
                            전시
                          </>
                        ) : (
                          card.descLine1
                        )}
                      </span>
                      <span className="block">{card.descLine2}</span>
                    </p>
                  </div>

                  <div className="mt-6">
                    <div className="relative aspect-[4/3] w-full overflow-hidden rounded-lg bg-hb-canvas ring-1 ring-hb-border">
                      <Image
                        src={card.imageSrc}
                        alt={card.imageAlt}
                        fill
                        sizes="(max-width: 768px) 100vw, 360px"
                        quality={90}
                        referrerPolicy="no-referrer"
                        className="object-cover object-center transition-transform duration-300 ease-out group-hover:scale-[1.03]"
                      />
                    </div>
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
