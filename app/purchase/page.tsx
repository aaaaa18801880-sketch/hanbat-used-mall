import React from "react";
import Link from "next/link";
import Image from "next/image";
import { STORE } from "../../lib/site";
import { serializeJsonLd } from "../../lib/json-ld";
import { SiteHeader, SiteFooter, MobileCtaBar } from "../../lib/ui";
import { Icon, ICON } from "../../lib/icons";
import { PurchaseGuideLightbox } from "../../components/purchase/purchase-guide-lightbox";
import { PurchaseStepWidget } from "../../components/purchase/purchase-step-widget";

const SELL_ELIGIBLE_CRITERIA = [
  "10년 이내 잘 작동하는 가전 (냉장고 · 세탁기 · 에어컨 · TV)",
  "식당 · 카페 업소용 기기 (45박스 · 쇼케이스 · 제빙기)",
  "연식이 짧고 상태가 좋으면 더 높게 매입",
] as const;

const SELL_EXCLUDED_CRITERIA = [
  "고장 · 침수 · 녹이 심하거나 파손된 제품",
  "너무 오래돼 다시 쓰기 어려운 제품",
  "계단 운반 · 에어컨 철거 · 사다리차는 미리 안내",
] as const;

const BUYBACK_FAQS = [
  {
    q: "사진은 어떻게 찍어 보내면 되나요?",
    a: "제품 정면 1장과 모델명·제조년월 스티커 1장을 보내주시면 예상 매입가를 빠르게 알려드립니다.",
    image: "/images/purchase/faq-photo.webp",
    imageAlt: "밝은 주방에서 스마트폰으로 냉장고 정면을 촬영하는 모습",
  },
  {
    q: "어디까지 방문하고 대금은 언제 받나요?",
    a: "대전과 세종·계룡·공주·논산·금산·옥천·청주까지 직접 방문하며, 현장에서 확인 직후 계좌이체나 현금으로 바로 드립니다.",
    image: "/images/purchase/faq-pickup.webp",
    imageAlt: "주택가에서 보호 커버로 감싼 냉장고를 직영 차량에 상차하는 모습",
  },
  {
    q: "식당·카페 폐업이나 이전 정리도 되나요?",
    a: "네, 45박스·쇼케이스·제빙기·냉난방기 등 매장 기기를 한 번에 매입하고 철거까지 도와드립니다.",
    image: "/images/purchase/faq-commercial.webp",
    imageAlt: "카페와 식당 주방에 깔끔하게 배치된 45박스 냉장고, 쇼케이스, 제빙기",
  },
] as const;

export default function PurchasePage() {
  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "@id": `${STORE.url}/purchase#faq`,
    mainEntity: BUYBACK_FAQS.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.a,
      },
    })),
  };

  return (
    <div className="min-h-screen bg-white font-sans text-hb-ink flex flex-col">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(faqJsonLd) }}
      />
      <SiteHeader />

      {/* 상단 슬림 마스트헤드 */}
      <section className="bg-hb-canvas border-b border-hb-border pt-3 pb-3 sm:pt-4 sm:pb-4">
        <div className="hb-container">
          <nav
            aria-label="페이지 경로"
            className="flex items-center gap-1.5 text-hb-xs text-hb-text-muted mb-1"
          >
            <Link
              href="/"
              className="hover:text-hb-ink transition-colors rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink"
            >
              홈
            </Link>
            <span aria-hidden="true">/</span>
            <span
              className="font-medium text-hb-text-secondary"
              aria-current="page"
            >
              내 물건 팔기
            </span>
          </nav>

          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2">
            <div className="min-w-0 max-w-2xl">
              <h1 className="text-hb-xl sm:text-hb-2xl font-semibold tracking-[-0.025em] leading-[1.2] text-hb-ink break-keep [text-wrap:balance]">
                내 물건 팔기
              </h1>
              <p className="mt-1 text-hb-xs sm:text-hb-sm text-hb-text-secondary leading-snug break-keep [text-wrap:pretty]">
                쓰던 가전·업소용 기기, 사진과 방문 주소를 남기시면 예상 매입가를 알려드립니다.
              </p>
            </div>

            <Link
              href="/guide/appliance-buyback-no-deduction-guide"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-hb-xs font-medium text-hb-brand-text hover:text-hb-ink transition-colors whitespace-nowrap shrink-0 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink"
            >
              <span>사진 찍는 법</span>
              <Icon d={ICON.right} className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </section>

      {/* 메인 2컬럼 영역: 모바일은 신청 위젯 최상단 / PC는 좌측 안내 스크롤 + 우측 신청 위젯 고정 */}
      <main
        id="main-content"
        tabIndex={-1}
        className="flex-1 bg-white py-5 sm:py-8 pb-16 sm:pb-24 focus:outline-none"
      >
        <div className="hb-container">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-10 items-start">
            {/* 우측(모바일 최상단) 5컬럼: Sticky 내 물건 팔기 위젯 */}
            <aside
              id="purchase-form"
              aria-label="내 물건 팔기"
              className="order-1 lg:order-2 lg:col-span-5 lg:sticky lg:top-20 min-w-0 scroll-mt-24"
            >
              <PurchaseStepWidget />
            </aside>

            {/* 좌측(모바일 하단) 7컬럼: 매입 기준 · 안내문 · FAQ */}
            <div className="order-2 lg:order-1 lg:col-span-7 min-w-0 space-y-10 sm:space-y-12">
              {/* 1. 매입 기준 */}
              <section
                aria-labelledby="buyback-criteria-heading"
                className="space-y-4"
              >
                <div className="pb-3 border-b border-hb-border">
                  <h2
                    id="buyback-criteria-heading"
                    className="text-hb-lg sm:text-hb-xl font-semibold text-hb-ink"
                  >
                    매입 기준
                  </h2>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div className="flex flex-col rounded-2xl border border-hb-border bg-white overflow-hidden">
                    <div className="relative aspect-[16/10] w-full bg-hb-surface-muted">
                      <Image
                        src="/images/purchase/eligible-appliances.webp"
                        alt="깨끗하게 관리된 최신형 냉장고, 드럼세탁기, 스탠드 에어컨"
                        fill
                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 28vw"
                        referrerPolicy="no-referrer"
                        className="object-cover"
                      />
                    </div>
                    <div className="p-4 sm:p-5 flex-1">
                      <div className="flex items-baseline justify-between gap-2 pb-2.5 border-b border-hb-border">
                        <h3 className="text-hb-base font-semibold text-hb-ink">
                          매입 가능
                        </h3>
                        <span className="text-hb-xs font-medium text-hb-trust shrink-0">
                          우선 매입
                        </span>
                      </div>
                      <ul className="divide-y divide-hb-border text-hb-xs sm:text-hb-sm text-hb-text-secondary leading-relaxed">
                        {SELL_ELIGIBLE_CRITERIA.map((line, idx) => (
                          <li
                            key={line}
                            className="flex items-baseline gap-2.5 py-2.5 last:pb-0 break-keep"
                          >
                            <span className="text-hb-xs font-medium text-hb-trust tabular-nums shrink-0">
                              0{idx + 1}
                            </span>
                            <span>{line}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="flex flex-col rounded-2xl border border-hb-border bg-white overflow-hidden">
                    <div className="relative aspect-[16/10] w-full bg-hb-surface-muted">
                      <Image
                        src="/images/purchase/excluded-appliances.webp"
                        alt="부식되고 외관이 파손된 노후 냉장고와 세탁기"
                        fill
                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 28vw"
                        referrerPolicy="no-referrer"
                        className="object-cover"
                      />
                    </div>
                    <div className="p-4 sm:p-5 flex-1">
                      <div className="flex items-baseline justify-between gap-2 pb-2.5 border-b border-hb-border">
                        <h3 className="text-hb-base font-semibold text-hb-ink">
                          매입 어려움
                        </h3>
                        <span className="text-hb-xs font-medium text-hb-brand-text shrink-0">
                          제외 · 문의
                        </span>
                      </div>
                      <ul className="divide-y divide-hb-border text-hb-xs sm:text-hb-sm text-hb-text-secondary leading-relaxed">
                        {SELL_EXCLUDED_CRITERIA.map((line, idx) => (
                          <li
                            key={line}
                            className="flex items-baseline gap-2.5 py-2.5 last:pb-0 break-keep"
                          >
                            <span className="text-hb-xs font-medium text-hb-text-muted tabular-nums shrink-0">
                              0{idx + 1}
                            </span>
                            <span>{line}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              </section>

              {/* 3. 사진 촬영 · 매입 안내문 */}
              <section aria-label="사진 촬영 및 매입 안내문">
                <PurchaseGuideLightbox variant="card" />
              </section>

              {/* 4. 자주 묻는 질문 */}
              <section
                aria-labelledby="purchase-faq-title"
                className="space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 pb-3 border-b border-hb-border">
                  <h2
                    id="purchase-faq-title"
                    className="text-hb-lg sm:text-hb-xl font-semibold text-hb-ink"
                  >
                    자주 묻는 질문
                  </h2>
                  <span className="text-hb-xs font-medium text-hb-text-muted">
                    사진 · 방문 지역 · 폐업 정리 안내
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                  {BUYBACK_FAQS.map((item, idx) => (
                    <article
                      key={item.q}
                      className="flex flex-col rounded-xl border border-hb-border bg-white overflow-hidden"
                    >
                      <div className="relative aspect-[16/10] w-full bg-hb-canvas">
                        <Image
                          src={item.image}
                          alt={item.imageAlt}
                          fill
                          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 33vw, 20vw"
                          referrerPolicy="no-referrer"
                          className="object-cover"
                        />
                      </div>
                      <div className="p-3.5 flex-1">
                        <span className="block text-hb-xs font-semibold text-hb-brand-text tabular-nums">
                          Q{idx + 1}
                        </span>
                        <h3 className="mt-1 text-hb-sm font-semibold text-hb-ink break-keep leading-snug">
                          {item.q}
                        </h3>
                        <p className="mt-1.5 text-hb-xs text-hb-text-secondary leading-relaxed break-keep">
                          {item.a}
                        </p>
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            </div>
          </div>
        </div>
      </main>

      <SiteFooter />
      <MobileCtaBar
        inquiryScrollTargetId="purchase-form"
        inquiryFallbackType="내 물건 팔기"
        primaryActionLabel="내 물건 팔기"
        kakaoLabel="카톡 문의"
      />
    </div>
  );
}
