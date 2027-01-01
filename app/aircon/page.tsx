// 파일 경로: app/aircon/page.tsx
// 네이버 검색광고 에어컨·냉난방기 전용 직행 랜딩 페이지 (ISR 2시간 정적 캐시)

import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { createAnonServerClient, hasSupabaseEnv } from "../../lib/supabase";
import {
  STORE,
  PRODUCT_STATUS,
  PUBLIC_CATALOG_QUERY_LIMIT,
  getCategoryWarrantyInfo,
  isProductPendingReview,
  isProductSold,
  normalizeProductCategory,
  toProductCardSummary,
  type ProductCardSummarySource,
} from "../../lib/site";
import { serializeJsonLd } from "../../lib/json-ld";
import { Icon, ICON } from "../../lib/icons";
import { SiteHeader, SiteFooter, MobileCtaBar } from "../../lib/ui";
import {
  ProductCard,
  type ProductItem,
} from "../../components/products/product-card";
import {
  AirconBottomCtas,
  AirconHeroCtas,
  AirconInquiryButton,
  AirconQuickTemplatePanel,
} from "../../components/aircon/aircon-landing-actions";

export const revalidate = 7200;

const AIRCON_WARRANTY = getCategoryWarrantyInfo("에어컨/냉난방기");
const AIRCON_GALLERY_HREF =
  "/gallery?category=%EC%97%90%EC%96%B4%EC%BB%A8%2F%EB%83%89%EB%82%9C%EB%B0%A9%EA%B8%B0";
const HERO_IMAGE = "/images/banners/hero-aircon-v8-1600w.webp";

const AIRCON_QUICK_FILTERS = [
  { label: "벽걸이", href: `${AIRCON_GALLERY_HREF}&sub=wall` },
  { label: "스탠드", href: `${AIRCON_GALLERY_HREF}&sub=stand` },
  { label: "냉난방기", href: `${AIRCON_GALLERY_HREF}&sub=heat_cool` },
  { label: "업소용 중대형", href: `${AIRCON_GALLERY_HREF}&pyeong=over36` },
] as const;

const AIRCON_B2B_BENEFITS = [
  {
    title: "전자세금계산서 발행",
    detail: "사업자·관공서 지출 증빙 지원",
  },
  {
    title: "대량·세트·렌탈 맞춤 견적",
    detail: "식당·사무실·창업 현장 수량별 상담",
  },
  {
    title: "기존 제품 매입·철거 동시 상담",
    detail: "교체·폐업 일정에 맞춰 함께 진행",
  },
] as const;

export const metadata: Metadata = {
  title: "중고 에어컨·냉난방기, 평형별 실매물과 무상보증",
  description: `비싼 에어컨·냉난방기, 벽걸이부터 스탠드·업소용 중대형까지 고압세척과 작동 점검을 마친 실매물로 알뜰하게 고르세요. 평형별 맞춤 추천과 ${AIRCON_WARRANTY.compactLabel}, 방문 매입·전자세금계산서 발행까지 한 번에 안내합니다.`,
  alternates: {
    canonical: "/aircon",
  },
  openGraph: {
    title: `중고 에어컨·냉난방기, 평형별 실매물과 무상보증 | ${STORE.name}`,
    description: `비싼 에어컨·냉난방기, 벽걸이부터 스탠드·업소용 중대형까지 고압세척과 작동 점검을 마친 실매물로 알뜰하게 고르세요. 평형별 맞춤 추천과 ${AIRCON_WARRANTY.compactLabel}, 방문 매입·전자세금계산서 발행까지 한 번에 안내합니다.`,
    url: `${STORE.url}/aircon`,
    siteName: STORE.name,
    type: "website",
    images: [
      {
        url: HERO_IMAGE,
        width: 1600,
        height: 900,
        alt: `${STORE.name} 중고 에어컨·냉난방기 직영 안내`,
      },
    ],
  },
};

async function loadAirconProducts(): Promise<ProductItem[]> {
  if (!hasSupabaseEnv) {
    return [];
  }

  const supabase = createAnonServerClient();
  const { data, error } = await supabase
    .from("products")
    .select(
      "id, title, category, description, image_url, price, status, condition_grade, created_at"
    )
    .neq("category", "배송인증")
    .neq("status", PRODUCT_STATUS.PENDING_REVIEW)
    .neq("status", PRODUCT_STATUS.SOLD)
    .order("created_at", { ascending: false })
    .limit(PUBLIC_CATALOG_QUERY_LIMIT);

  if (error) {
    return [];
  }

  const rows = ((data ?? []) as ProductCardSummarySource[]).filter(
    (p) =>
      !isProductPendingReview(p.status) &&
      !isProductSold(p.status) &&
      normalizeProductCategory(p.category) === "에어컨/냉난방기"
  );
  return rows.map(toProductCardSummary).slice(0, 12);
}

export default async function AirconLandingPage() {
  const airconProducts = await loadAirconProducts();

  const pageJsonLd = {
    "@context": "https://schema.org",
    "@type": "Service",
    name: `${STORE.name} 중고에어컨·냉난방기 판매·매입·렌탈`,
    description: `${STORE.since}년 개업 대전 중구 중촌동 직영 매장. 가정용·업소용 중고에어컨·냉난방기 실매물 판매, 매입, 렌탈 상담. ${AIRCON_WARRANTY.detailLabel}.`,
    url: `${STORE.url}/aircon`,
    areaServed: "대전광역시, 세종특별자치시, 충청남도, 충청북도",
    provider: {
      "@type": "LocalBusiness",
      name: STORE.name,
      telephone: STORE.tel,
      address: {
        "@type": "PostalAddress",
        streetAddress: STORE.roadAddress,
        addressLocality: "대전광역시",
        addressCountry: "KR",
      },
    },
  };

  return (
    <div className="min-h-screen flex flex-col bg-hb-canvas text-hb-ink">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(pageJsonLd) }}
      />
      <SiteHeader />

      <main id="main-content" className="flex-1 pb-24 lg:pb-0">
        {/* 1. 히어로: 광고 메시지와 즉시 일치 */}
        <section
          aria-labelledby="aircon-hero-title"
          className="relative overflow-hidden bg-hb-ink text-white"
        >
          <div className="absolute inset-0">
            <Image
              src={HERO_IMAGE}
              alt="가정용 및 업소용 중고 에어컨·냉난방기 대표 이미지"
              fill
              sizes="100vw"
              loading="eager"
              fetchPriority="high"
              className="object-cover object-center opacity-50"
            />
            <div
              className="absolute inset-0 bg-gradient-to-r from-hb-ink/95 via-hb-ink/80 to-hb-ink/35"
              aria-hidden="true"
            />
          </div>

          <div className="relative hb-container py-4 sm:py-11 lg:py-12">
            <div className="max-w-2xl">
              <p className="text-hb-xs sm:text-hb-sm font-medium text-white/75 tabular-nums">
                {STORE.since}년 개업 · 대전 중촌동 1·2층 직영 매장
                <span className="hidden sm:inline"> · 영업 {STORE.hours}</span>
              </p>
              <h1
                id="aircon-hero-title"
                className="mt-1.5 sm:mt-2.5 text-hb-xl sm:text-hb-3xl font-semibold text-white tracking-[-0.03em] leading-[1.2] break-keep [text-wrap:balance]"
              >
                중고 에어컨 · 냉난방기
                <span className="mt-0.5 sm:mt-1 block">
                  판매 · 매입 · 렌탈 직영 상담
                </span>
              </h1>
              <p className="mt-1.5 sm:mt-3 text-hb-xs sm:text-hb-base text-white/85 leading-snug sm:leading-relaxed break-keep [text-wrap:pretty]">
                {AIRCON_WARRANTY.detailLabel}.
                <span className="hidden sm:inline">
                  {" "}
                  가정용 벽걸이·스탠드부터 업소용 대형·천장형 냉난방기까지 고압세척과 냉방·누설 점검을 마친 실매물만 안내해 드립니다.
                </span>
              </p>
              <div className="-mt-2 sm:mt-0 max-sm:[&>div]:gap-2 max-sm:[&_a]:h-10 max-sm:[&_a]:px-3.5 max-sm:[&_button]:h-10 max-sm:[&_button]:px-3.5">
                <AirconHeroCtas />
              </div>
              <p className="hidden sm:block mt-3 text-hb-xs text-white/70 break-keep">
                출장 중에도 사진·지역·평수만 남겨주시면 확인 즉시 회신드립니다.
              </p>
            </div>
          </div>
        </section>

        {/* 2. 데스크톱·태블릿 매장 안내 (모바일은 히어로 직후 바로 실매물로 연결) */}
        <section className="hidden sm:block bg-white border-b border-hb-border">
          <div className="hb-container py-6">
            <dl className="grid sm:grid-cols-4 sm:gap-0 sm:divide-x divide-hb-border">
              <div className="sm:pr-5 lg:pr-7">
                <dt className="text-hb-xs font-medium text-hb-text-muted">
                  사후 무상 A/S
                </dt>
                <dd className="mt-1.5 text-hb-base sm:text-hb-lg font-semibold text-hb-trust tabular-nums break-keep">
                  {AIRCON_WARRANTY.compactLabel}
                </dd>
              </div>
              <div className="sm:px-5 lg:px-7">
                <dt className="text-hb-xs font-medium text-hb-text-muted">
                  출고 전 점검
                </dt>
                <dd className="mt-1.5 text-hb-base sm:text-hb-lg font-semibold text-hb-ink break-keep">
                  고압세척 · 가스 누설 점검
                </dd>
              </div>
              <div className="sm:px-5 lg:px-7">
                <dt className="text-hb-xs font-medium text-hb-text-muted">
                  상담 범위
                </dt>
                <dd className="mt-1.5 text-hb-base sm:text-hb-lg font-semibold text-hb-ink break-keep">
                  판매 · 매입 · 렌탈
                </dd>
              </div>
              <div className="sm:pl-5 lg:pl-7">
                <dt className="text-hb-xs font-medium text-hb-text-muted">
                  방문 안내
                </dt>
                <dd className="mt-1.5 text-hb-base sm:text-hb-lg font-semibold text-hb-ink break-keep">
                  매장 앞 전용 주차장
                </dd>
              </div>
            </dl>

            <div className="hidden sm:grid mt-4 grid-cols-1 md:grid-cols-3 gap-3 pt-4 border-t border-hb-border text-hb-sm text-hb-text-secondary">
              {AIRCON_B2B_BENEFITS.map((item) => (
                <p key={item.title} className="flex items-start gap-2 break-keep">
                  <Icon
                    d={ICON.check}
                    className="w-4 h-4 mt-0.5 shrink-0 text-hb-trust"
                  />
                  <span>
                    <strong className="font-semibold text-hb-ink">
                      {item.title}
                    </strong>{" "}
                    · {item.detail}
                  </span>
                </p>
              ))}
            </div>
          </div>
        </section>

        {/* 3. 실시간 에어컨·냉난방기 매물 */}
        <section
          aria-labelledby="aircon-inventory-title"
          className="bg-hb-canvas py-5 sm:py-12"
        >
          <div className="hb-container">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 sm:gap-4 mb-2.5 sm:mb-4">
              <div className="min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <h2
                    id="aircon-inventory-title"
                    className="text-hb-base sm:text-hb-2xl font-semibold text-hb-ink tracking-tight break-keep"
                  >
                    현재 보유 에어컨 · 냉난방기 실매물
                  </h2>
                  <Link
                    href={AIRCON_GALLERY_HREF}
                    className="sm:hidden inline-flex items-center gap-0.5 text-hb-xs font-semibold text-hb-brand-text whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink rounded [touch-action:manipulation]"
                  >
                    <span>전체 보기</span>
                    <Icon d={ICON.right} className="w-3.5 h-3.5 shrink-0" />
                  </Link>
                </div>
                <p className="mt-1 sm:mt-1.5 text-hb-xs sm:text-hb-sm text-hb-text-secondary break-keep">
                  <span className="sm:hidden">
                    홈페이지 미등록 입고분도 평형별 바로 찾아드립니다.
                  </span>
                  <span className="hidden sm:inline">
                    홈페이지 미등록 입고분도 많습니다. 원하시는 평형·전원(단상/3상)을 말씀해 주시면 바로 찾아드립니다.
                  </span>
                </p>
              </div>
              <Link
                href={AIRCON_GALLERY_HREF}
                className="hidden sm:inline-flex hb-btn-outline h-10 px-4 text-hb-sm shrink-0 whitespace-nowrap [touch-action:manipulation]"
              >
                <span>전체 에어컨 매물 보기</span>
                <Icon d={ICON.arrow} className="w-4 h-4 shrink-0" />
              </Link>
            </div>

            {/* 유형별 빠른 필터 바로가기 4종 */}
            <nav
              aria-label="에어컨 유형별 빠른 이동"
              className="mb-3.5 sm:mb-5 flex flex-wrap items-center gap-1.5 sm:gap-2"
            >
              {AIRCON_QUICK_FILTERS.map((filter) => (
                <Link
                  key={filter.label}
                  href={filter.href}
                  className="inline-flex min-h-[34px] sm:min-h-[36px] items-center rounded-full border border-hb-border-strong bg-white px-2.5 sm:px-3.5 py-1 text-hb-xs sm:text-hb-sm font-medium text-hb-ink hover:border-hb-ink hover:bg-hb-ink hover:text-white active:scale-[0.98] transition-[background-color,color,border-color,transform] duration-150 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation]"
                >
                  {filter.label}
                </Link>
              ))}
            </nav>

            {airconProducts.length > 0 ? (
              <div className="hb-product-grid hb-product-grid-minimal grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {airconProducts.map((product, idx) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    eager={idx < 4}
                    variant="minimal"
                  />
                ))}
              </div>
            ) : (
              <div className="hb-card-elevated rounded-2xl p-8 sm:p-10 text-center">
                <p className="text-hb-base font-semibold text-hb-ink break-keep">
                  신규 입고 매물을 정리 중입니다.
                </p>
                <p className="mt-2 text-hb-sm text-hb-text-secondary break-keep">
                  전화나 카카오톡으로 평형과 설치 지역을 알려주시면 매장 보유 실물을 사진으로 바로 안내해 드립니다.
                </p>
                <div className="mt-5 flex justify-center">
                  <Link
                    href={AIRCON_GALLERY_HREF}
                    className="hb-btn-primary h-11 px-5 text-hb-sm [touch-action:manipulation]"
                  >
                    <span>전체 판매 제품 둘러보기</span>
                    <Icon d={ICON.arrow} className="w-4 h-4 shrink-0" />
                  </Link>
                </div>
              </div>
            )}

            {/* 모바일: 사업자·소상공인 3대 특화 안내 (실매물 그리드 하단에 정보 누락 없이 배치) */}
            <div className="sm:hidden mt-5 rounded-xl border border-hb-border bg-white p-4 space-y-2.5 text-hb-xs text-hb-text-secondary">
              {AIRCON_B2B_BENEFITS.map((item) => (
                <p key={item.title} className="flex items-start gap-2 break-keep">
                  <Icon
                    d={ICON.check}
                    className="w-4 h-4 mt-0.5 shrink-0 text-hb-trust"
                  />
                  <span>
                    <strong className="font-semibold text-hb-ink">
                      {item.title}
                    </strong>{" "}
                    · {item.detail}
                  </span>
                </p>
              ))}
            </div>
          </div>
        </section>

        {/* 4. 3가지 이용 방식 (구매·설치 / 렌탈 / 매입·처분) */}
        <section
          aria-labelledby="aircon-lanes-title"
          className="bg-white border-y border-hb-border py-9 sm:py-12"
        >
          <div className="hb-container">
            <h2
              id="aircon-lanes-title"
              className="text-hb-xl sm:text-hb-2xl font-semibold text-hb-ink tracking-tight break-keep"
            >
              필요하신 상담을 바로 선택해 주세요
            </h2>
            <p className="mt-1.5 text-hb-sm text-hb-text-secondary break-keep">
              현장 평수·층수·전원 환경만 간단히 남겨주시면 맞춤 견적과 일정을 안내해 드립니다.
            </p>

            <div className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
              <article className="hb-card-elevated flex flex-col rounded-2xl bg-hb-canvas/65 p-5 sm:p-6">
                <p className="text-hb-xs font-medium text-hb-text-muted">
                  구매 · 설치
                </p>
                <h3 className="mt-2 text-hb-lg font-semibold text-hb-ink break-keep">
                  가정용 · 업소용 실매물 구매
                </h3>
                <p className="mt-2 flex-1 text-hb-sm text-hb-text-secondary leading-relaxed break-keep">
                  벽걸이·스탠드·천장형(4way)·중대형 냉난방기 실매물 확인 및 설치 환경별 견적 안내. {AIRCON_WARRANTY.compactLabel}.
                </p>
                <div className="mt-5">
                  <AirconInquiryButton
                    label="구매·설치 견적 문의"
                    inquiryType="구매 문의"
                    productTitle="중고 에어컨·냉난방기 구매·설치 문의"
                    location="aircon_lane_buy"
                    variant="primary"
                  />
                </div>
              </article>

              <article className="hb-card-elevated flex flex-col rounded-2xl bg-hb-canvas/65 p-5 sm:p-6">
                <p className="text-hb-xs font-medium text-hb-text-muted">
                  렌탈 상담
                </p>
                <h3 className="mt-2 text-hb-lg font-semibold text-hb-ink break-keep">
                  에어컨 · 냉난방기 렌탈
                </h3>
                <p className="mt-2 flex-1 text-hb-sm text-hb-text-secondary leading-relaxed break-keep">
                  매장·사무실·임시 공간 등 초기 구매 비용 부담을 줄이고 싶은 분을 위한 단기·장기 렌탈 조건 상담.
                </p>
                <div className="mt-5">
                  <AirconInquiryButton
                    label="렌탈 조건 상담하기"
                    inquiryType="구매 문의"
                    productTitle="에어컨·냉난방기 렌탈 문의"
                    location="aircon_lane_rental"
                  />
                </div>
              </article>

              <article className="hb-card-elevated flex flex-col rounded-2xl bg-hb-canvas/65 p-5 sm:p-6">
                <p className="text-hb-xs font-medium text-hb-text-muted">
                  매입 · 철거
                </p>
                <h3 className="mt-2 text-hb-lg font-semibold text-hb-ink break-keep">
                  에어컨 · 냉난방기 매입·처분
                </h3>
                <p className="mt-2 flex-1 text-hb-sm text-hb-text-secondary leading-relaxed break-keep">
                  이사·폐업·교체 시 정면 사진과 모델명·연식 스티커 사진만 보내주시면 빠르게 매입 가능 여부를 안내해 드립니다.
                </p>
                <div className="mt-5">
                  <Link
                    href="/purchase#purchase-form"
                    className="hb-btn-outline h-11 w-full px-5 text-hb-sm [touch-action:manipulation]"
                  >
                    <span>사진으로 매입 신청</span>
                    <Icon d={ICON.arrow} className="w-4 h-4 shrink-0" />
                  </Link>
                </div>
              </article>
            </div>
          </div>
        </section>

        {/* 5. 10초 카톡·문자 간편 양식 */}
        <section className="bg-hb-canvas py-9 sm:py-12">
          <div className="hb-container space-y-6">
            <AirconQuickTemplatePanel />

            <div className="hb-card-elevated rounded-2xl p-7 sm:p-10 text-center">
              <p className="text-hb-xs font-medium text-hb-text-muted tabular-nums">
                {STORE.roadAddress} ({STORE.addressNote})
              </p>
              <h2 className="mt-2 text-hb-xl sm:text-hb-2xl font-semibold text-hb-ink tracking-tight break-keep">
                매장 방문 전 전화·카톡으로 재고를 먼저 확인해 보세요
              </h2>
              <p className="mt-2 text-hb-sm text-hb-text-secondary tabular-nums break-keep">
                영업시간 {STORE.hours} · {STORE.closed} · {STORE.parking}
              </p>
              <AirconBottomCtas />
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
      <MobileCtaBar
        inquiryFallbackType="구매 문의"
        kakaoLabel="카톡상담"
        phoneLabel="전화상담"
      />
    </div>
  );
}
