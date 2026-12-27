import React from "react";
import Link from "next/link";
import Image from "next/image";
import { STORE, telHref } from "../../lib/site";
import { serializeJsonLd } from "../../lib/json-ld";
import {
  SiteHeader,
  SiteFooter,
  MobileCtaBar,
} from "../../lib/ui";
import { Icon, ICON } from "../../lib/icons";
import { V2InquirySectionWithWizard } from "../../components/inquiry/v2-wizard-quick-inquiry";
import { PurchaseGuideLightbox } from "../../components/purchase/purchase-guide-lightbox";

const SELL_ELIGIBLE_CRITERIA = [
  "제조 10년 이내 정상 작동 가전 (냉장고 · 세탁기 · 에어컨 · TV)",
  "식당 · 카페 업소용 기기 일괄 매입 (45박스 · 쇼케이스 · 제빙기)",
  "최근 연식 · 외관 양호 · 실외기/부속 완비 시 우대 매입",
] as const;

const SELL_EXCLUDED_CRITERIA = [
  "고장 · 침수 · 심한 부식 또는 주요 부품이 파손된 제품",
  "단순 폐기물 수거나 재판매가 어려운 오래된 모델",
  "계단 운반 · 에어컨 철거 · 사다리차 필요 시 사전 협의",
] as const;

const BUYBACK_FAQS = [
  {
    q: "사진은 어떻게 찍어 보내면 되나요?",
    a: "제품 정면 1장과 모델명·제조년월이 적힌 스티커 1장만 올려주시면 빠르게 예상 매입가를 안내해 드립니다.",
    image: "/images/purchase/faq-photo.jpg",
    imageAlt: "밝은 주방에서 스마트폰으로 냉장고 정면을 촬영하는 모습",
  },
  {
    q: "방문 가능 지역과 정산은 어떻게 되나요?",
    a: "대전 전역과 세종·계룡·공주·논산·금산·옥천·청주까지 직영 차량이 방문하며, 수거 확인 즉시 현장에서 계좌이체 또는 현금으로 정산합니다.",
    image: "/images/purchase/faq-pickup.jpg",
    imageAlt: "주택가에서 보호 커버로 감싼 냉장고를 직영 차량에 상차하는 모습",
  },
  {
    q: "식당·카페 폐업이나 이전 시 대량 정리도 되나요?",
    a: "네, 45박스·쇼케이스·제빙기·냉난방기 등 업소용 설비 일괄 매입과 철거를 한 번에 도와드립니다.",
    image: "/images/purchase/faq-commercial.jpg",
    imageAlt: "카페와 식당 주방에 깔끔하게 배치된 45박스 냉장고, 쇼케이스, 제빙기",
  },
] as const;

const BUYBACK_STEPS = [
  {
    step: "01단계",
    num: "01",
    title: "사진 · 품목 접수",
    desc: "온라인 또는 카톡으로 간편 접수",
  },
  {
    step: "02단계",
    num: "02",
    title: "예상 시세 · 일정 안내",
    desc: "확인 후 방문 날짜 조율",
  },
  {
    step: "03단계",
    num: "03",
    title: "방문 수거 · 현장 정산",
    desc: "수거 확인 즉시 계좌이체·현금 지급",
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

      {/* 상단 에디토리얼 마스트헤드 (/quote·/inquiry·/guide와 톤 통일) */}
      <section className="bg-hb-canvas border-b border-hb-border pt-7 pb-7 sm:pt-10 sm:pb-9">
        <div className="hb-container">
          <nav
            aria-label="페이지 경로"
            className="flex items-center gap-1.5 text-hb-xs text-hb-text-muted mb-3"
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
              가전 매입
            </span>
          </nav>

          <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-3">
            <div className="space-y-1.5 max-w-2xl">
              <span className="hb-eyebrow text-hb-brand-text">
                대전 · 세종 · 충청권 방문 매입
              </span>
              <h1 className="text-hb-2xl sm:text-hb-3xl font-semibold tracking-[-0.03em] leading-[1.2] text-hb-ink break-keep [text-wrap:balance]">
                중고 가전 · 업소용 기기 방문 매입
              </h1>
              <p className="text-hb-sm sm:text-hb-base text-hb-text-secondary leading-relaxed break-keep">
                사진만 보내주시면 예상 매입가를 안내해 드리고, 직접 방문해 수거·정산해 드립니다.
              </p>
            </div>

            <Link
              href="/guide/appliance-buyback-no-deduction-guide"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-hb-xs sm:text-hb-sm font-medium text-hb-brand-text hover:text-hb-ink transition-colors whitespace-nowrap shrink-0 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink"
            >
              <span>감가 없이 잘 받는 촬영 요령</span>
              <Icon d={ICON.right} className="w-3.5 h-3.5" />
            </Link>
          </div>

          {/* 경량 3단계 진행 절차 */}
          <ol
            aria-label="방문 매입 진행 절차"
            className="mt-5 pt-4 grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-0 sm:divide-x divide-hb-border border-t border-hb-border"
          >
            {BUYBACK_STEPS.map((item, idx) => (
              <li
                key={item.step}
                className={
                  idx === 0
                    ? "sm:pr-5 min-w-0 flex items-baseline gap-2.5"
                    : idx === 1
                    ? "sm:px-5 min-w-0 flex items-baseline gap-2.5"
                    : "sm:pl-5 min-w-0 flex items-baseline gap-2.5"
                }
              >
                <span className="text-hb-xs font-semibold text-hb-brand-text tabular-nums shrink-0">
                  {item.num}
                </span>
                <div className="min-w-0 flex flex-wrap items-baseline gap-x-2">
                  <strong className="text-hb-sm font-semibold text-hb-ink whitespace-nowrap">
                    {item.title}
                  </strong>
                  <span className="text-hb-xs text-hb-text-muted break-keep">
                    {item.desc}
                  </span>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <main
        id="main-content"
        tabIndex={-1}
        className="flex-1 focus:outline-none"
      >
        {/* 1순위: 온라인 매입 신청 폼 + 바로 문의 사이드바 (Surface A: Pure White) */}
        <section className="bg-white border-b border-hb-border py-8 sm:py-12">
          <div className="hb-container">
            <div className="grid gap-6 lg:gap-8 lg:grid-cols-12 items-start">
              {/* 좌측 8컬럼: 통합 매입 신청 폼 */}
              <div
                id="purchase-form"
                aria-labelledby="purchase-form-heading"
                className="scroll-mt-24 hb-card-elevated rounded-2xl bg-white p-5 sm:p-8 lg:col-span-8"
              >
                <div className="mb-5 flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-hb-border">
                  <h2
                    id="purchase-form-heading"
                    className="text-hb-base sm:text-hb-lg font-semibold text-hb-ink"
                  >
                    매입 견적 신청
                  </h2>
                  <span className="text-hb-xs font-medium text-hb-trust">
                    비밀글 자동 보호
                  </span>
                </div>

                <V2InquirySectionWithWizard
                  defaultType="내 물건 팔기"
                  fixedType="내 물건 팔기"
                  hideTypeSelector={true}
                  variant="embedded"
                />
              </div>

              {/* 우측 4컬럼: 카톡·전화 바로 문의 + 공식 매입 안내문 */}
              <aside className="space-y-5 lg:col-span-4 lg:sticky lg:top-20">
                <div className="hb-card-elevated rounded-2xl bg-white p-5 sm:p-6">
                  <h2 className="text-hb-base sm:text-hb-lg font-semibold text-hb-ink break-keep">
                    카톡 · 전화로 바로 문의하기
                  </h2>
                  <p className="mt-1.5 text-hb-sm text-hb-text-muted leading-relaxed break-keep">
                    입력이 번거롭거나 품목이 많다면 카톡으로 사진만 보내주셔도 됩니다.
                  </p>

                  <dl className="mt-4 border-y border-hb-border divide-y divide-hb-border text-hb-xs sm:text-hb-sm">
                    <div className="flex items-center justify-between py-2.5">
                      <dt className="font-medium text-hb-text-muted">대표전화</dt>
                      <dd>
                        <a
                          href={telHref(STORE.tel)}
                          className="font-semibold text-hb-ink hover:text-hb-brand-text transition-colors tabular-nums rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink"
                        >
                          {STORE.tel}
                        </a>
                      </dd>
                    </div>
                    <div className="flex items-center justify-between py-2.5">
                      <dt className="font-medium text-hb-text-muted">매입 직통</dt>
                      <dd>
                        <a
                          href={telHref(STORE.mobile)}
                          className="font-semibold text-hb-brand-text hover:underline tabular-nums rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink"
                        >
                          {STORE.mobile}
                        </a>
                      </dd>
                    </div>
                    <div className="flex items-center justify-between py-2.5">
                      <dt className="font-medium text-hb-text-muted">영업시간</dt>
                      <dd className="font-medium text-hb-text-secondary tabular-nums">
                        {STORE.hours}
                      </dd>
                    </div>
                  </dl>

                  <div className="mt-4 space-y-2.5">
                    <a
                      href={STORE.kakaoChat}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hb-btn-kakao h-11 w-full px-4 text-hb-sm whitespace-nowrap"
                    >
                      <Icon d={ICON.chat} className="h-4 w-4 shrink-0" />
                      <span>카톡으로 사진 보내기</span>
                    </a>
                    <a
                      href={telHref(STORE.tel)}
                      className="hb-btn-outline h-11 w-full px-4 text-hb-sm whitespace-nowrap tabular-nums"
                    >
                      <Icon d={ICON.phone} className="h-4 w-4 text-hb-brand-text shrink-0" />
                      <span>전화 상담 ({STORE.tel})</span>
                    </a>
                  </div>
                </div>

                <PurchaseGuideLightbox />
              </aside>
            </div>
          </div>
        </section>

        {/* 2순위: 매입 가능 / 어려운 경우 비주얼 비교 (Surface B: Warm Canvas) */}
        <section
          aria-label="매입 가능 및 제외 기준"
          className="bg-hb-canvas border-b border-hb-border py-12 sm:py-16"
        >
          <div className="hb-container">
            <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-hb-border">
              <div className="flex flex-col pb-10 md:pb-0 md:pr-10">
                <div className="relative aspect-[16/9] w-full overflow-hidden rounded-xl bg-hb-surface-muted">
                  <Image
                    src="/images/purchase/eligible-appliances.jpg"
                    alt="깨끗하게 관리된 최신형 냉장고, 드럼세탁기, 스탠드 에어컨"
                    fill
                    sizes="(max-width: 768px) 100vw, 50vw"
                    referrerPolicy="no-referrer"
                    className="object-cover"
                  />
                </div>
                <div className="mt-5 flex-1">
                  <div className="flex items-baseline justify-between gap-2 pb-3 border-b border-hb-border">
                    <h2 className="text-hb-base sm:text-hb-lg font-semibold text-hb-ink">
                      매입 가능한 가전
                    </h2>
                    <span className="text-hb-xs font-medium text-hb-trust shrink-0">
                      우선 매입
                    </span>
                  </div>
                  <ul className="divide-y divide-hb-border text-hb-sm text-hb-text-secondary leading-relaxed">
                    {SELL_ELIGIBLE_CRITERIA.map((line, idx) => (
                      <li
                        key={line}
                        className="flex items-baseline gap-3 py-3.5 last:pb-0 break-keep"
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

              <div className="flex flex-col pt-10 md:pt-0 md:pl-10">
                <div className="relative aspect-[16/9] w-full overflow-hidden rounded-xl bg-hb-surface-muted">
                  <Image
                    src="/images/purchase/excluded-appliances.jpg"
                    alt="부식되고 외관이 파손된 노후 냉장고와 세탁기"
                    fill
                    sizes="(max-width: 768px) 100vw, 50vw"
                    referrerPolicy="no-referrer"
                    className="object-cover"
                  />
                </div>
                <div className="mt-5 flex-1">
                  <div className="flex items-baseline justify-between gap-2 pb-3 border-b border-hb-border">
                    <h2 className="text-hb-base sm:text-hb-lg font-semibold text-hb-ink">
                      매입이 어려운 경우
                    </h2>
                    <span className="text-hb-xs font-medium text-hb-brand-text shrink-0">
                      제외 · 협의
                    </span>
                  </div>
                  <ul className="divide-y divide-hb-border text-hb-sm text-hb-text-secondary leading-relaxed">
                    {SELL_EXCLUDED_CRITERIA.map((line, idx) => (
                      <li
                        key={line}
                        className="flex items-baseline gap-3 py-3.5 last:pb-0 break-keep"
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
          </div>
        </section>

        {/* 3순위: 자주 묻는 질문 (Surface A: Pure White, 플랫 에디토리얼 3열) */}
        <section
          aria-labelledby="purchase-faq-title"
          className="bg-white py-12 sm:py-16 pb-16 sm:pb-24"
        >
          <div className="hb-container">
            <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 pb-4 border-b border-hb-border">
              <h2
                id="purchase-faq-title"
                className="text-hb-lg sm:text-hb-xl font-semibold text-hb-ink"
              >
                자주 묻는 질문
              </h2>
              <span className="text-hb-xs font-medium text-hb-text-muted">
                대전 · 세종 · 계룡 · 공주 · 논산 · 옥천 · 청주 출장 수거
              </span>
            </div>

            <div className="mt-6 grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 divide-hb-border md:gap-8">
              {BUYBACK_FAQS.map((item, idx) => (
                <article
                  key={item.q}
                  className="flex flex-col py-6 first:pt-0 last:pb-0 md:py-0"
                >
                  <div className="relative aspect-[16/9] w-full overflow-hidden rounded-xl bg-hb-canvas">
                    <Image
                      src={item.image}
                      alt={item.imageAlt}
                      fill
                      sizes="(max-width: 768px) 100vw, 33vw"
                      referrerPolicy="no-referrer"
                      className="object-cover"
                    />
                  </div>
                  <span className="mt-4 block text-hb-xs font-semibold text-hb-brand-text tabular-nums">
                    Q{idx + 1}
                  </span>
                  <h3 className="mt-1 text-hb-sm sm:text-hb-base font-semibold text-hb-ink break-keep leading-snug">
                    {item.q}
                  </h3>
                  <p className="mt-1.5 text-hb-xs sm:text-hb-sm text-hb-text-secondary leading-relaxed break-keep">
                    {item.a}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
      <MobileCtaBar
        inquiryScrollTargetId="purchase-form"
        inquiryFallbackType="내 물건 팔기"
        primaryActionLabel="매입 신청"
        kakaoLabel="카톡 사진전송"
        accentPrimary
      />
    </div>
  );
}
