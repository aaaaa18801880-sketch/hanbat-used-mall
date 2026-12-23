// 파일 경로: app/aircon/page.tsx
// 네이버 검색광고 에어컨·냉난방기 전용 직행 랜딩 페이지 (ISR 2시간 정적 캐시)

import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { createAnonServerClient } from "../../lib/supabase";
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

export const metadata: Metadata = {
  title: "대전 중고에어컨·냉난방기 판매·매입·렌탈",
  description: `${STORE.since}년 개업 ${STORE.address} ${STORE.name} 직영 매장. 가정용·업소용 중고에어컨·냉난방기 실매물 조회, ${AIRCON_WARRANTY.compactLabel}, 판매·매입·렌탈 상담, 전자세금계산서 발행.`,
  alternates: {
    canonical: "/aircon",
  },
  openGraph: {
    title: `대전 중고에어컨·냉난방기 판매·매입·렌탈 | ${STORE.name}`,
    description: `${STORE.since}년 개업 직영 매장. 가정용·업소용 중고에어컨·냉난방기 실매물, ${AIRCON_WARRANTY.detailLabel}, 판매·매입·렌탈 상담.`,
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

export default async function AirconLandingPage() {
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

  let airconProducts: ProductItem[] = [];
  if (!error) {
    const rows = ((data ?? []) as ProductCardSummarySource[]).filter(
      (p) =>
        !isProductPendingReview(p.status) &&
        !isProductSold(p.status) &&
        normalizeProductCategory(p.category) === "에어컨/냉난방기"
    );
    airconProducts = rows.map(toProductCardSummary).slice(0, 12);
  }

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
              className="object-cover object-center opacity-45"
            />
            <div
              className="absolute inset-0 bg-gradient-to-r from-hb-ink via-hb-ink/85 to-hb-ink/40"
              aria-hidden="true"
            />
          </div>

          <div className="relative hb-container py-12 sm:py-16 lg:py-20">
            <div className="max-w-2xl">
              <p className="text-hb-xs sm:text-hb-sm font-medium text-hb-orange-light tabular-nums">
                {STORE.since}년 개업 · 대전 중촌동 1·2층 직영 매장 · 영업 {STORE.hours}
              </p>
              <h1
                id="aircon-hero-title"
                className="mt-3 text-hb-2xl sm:text-hb-3xl font-semibold tracking-tight leading-tight break-keep"
              >
                중고 에어컨 · 냉난방기
                <span className="mt-1 block text-hb-orange-light">
                  판매 · 매입 · 렌탈 직영 상담
                </span>
              </h1>
              <p className="mt-4 text-hb-sm sm:text-hb-base text-white/85 leading-relaxed break-keep">
                {AIRCON_WARRANTY.detailLabel}. 가정용 벽걸이·스탠드부터 업소용 대형·천장형 냉난방기까지 고압세척과 냉방·누설 점검을 마친 실매물만 안내해 드립니다.
              </p>
              <AirconHeroCtas />
              <p className="mt-4 text-hb-xs text-white/75 break-keep">
                출장 중에도 사진·지역·평수만 남겨주시면 확인 즉시 회신드립니다.
              </p>
            </div>
          </div>
        </section>

        {/* 2. 핵심 신뢰 지표 + 1인·소상공인 특화 안내 */}
        <section className="bg-white border-b border-hb-border">
          <div className="hb-container py-7">
            <dl className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="rounded-md border border-hb-border bg-hb-canvas p-4">
                <dt className="text-hb-xs font-medium text-hb-text-muted">
                  사후 무상 A/S
                </dt>
                <dd className="mt-1 text-hb-base sm:text-hb-lg font-semibold text-hb-brand-text tabular-nums break-keep">
                  {AIRCON_WARRANTY.compactLabel}
                </dd>
              </div>
              <div className="rounded-md border border-hb-border bg-hb-canvas p-4">
                <dt className="text-hb-xs font-medium text-hb-text-muted">
                  출고 전 점검
                </dt>
                <dd className="mt-1 text-hb-base sm:text-hb-lg font-semibold text-hb-ink break-keep">
                  고압세척 · 가스 누설 점검
                </dd>
              </div>
              <div className="rounded-md border border-hb-border bg-hb-canvas p-4">
                <dt className="text-hb-xs font-medium text-hb-text-muted">
                  상담 범위
                </dt>
                <dd className="mt-1 text-hb-base sm:text-hb-lg font-semibold text-hb-ink break-keep">
                  판매 · 매입 · 렌탈
                </dd>
              </div>
              <div className="rounded-md border border-hb-border bg-hb-canvas p-4">
                <dt className="text-hb-xs font-medium text-hb-text-muted">
                  방문 안내
                </dt>
                <dd className="mt-1 text-hb-base sm:text-hb-lg font-semibold text-hb-ink break-keep">
                  매장 앞 전용 주차장
                </dd>
              </div>
            </dl>

            <div className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-3 pt-5 border-t border-hb-border text-hb-sm text-hb-text-secondary">
              <p className="flex items-start gap-2 break-keep">
                <Icon
                  d={ICON.check}
                  className="w-4 h-4 mt-0.5 shrink-0 text-hb-trust"
                />
                <span>
                  <strong className="font-semibold text-hb-ink">
                    전자세금계산서 100% 정식 발행
                  </strong>{" "}
                  · 사업자·관공서 지출 증빙 지원
                </span>
              </p>
              <p className="flex items-start gap-2 break-keep">
                <Icon
                  d={ICON.check}
                  className="w-4 h-4 mt-0.5 shrink-0 text-hb-trust"
                />
                <span>
                  <strong className="font-semibold text-hb-ink">
                    대량·세트·렌탈 맞춤 견적
                  </strong>{" "}
                  · 식당·사무실·창업 현장 수량별 상담
                </span>
              </p>
              <p className="flex items-start gap-2 break-keep">
                <Icon
                  d={ICON.check}
                  className="w-4 h-4 mt-0.5 shrink-0 text-hb-trust"
                />
                <span>
                  <strong className="font-semibold text-hb-ink">
                    기존 제품 매입·철거 동시 상담
                  </strong>{" "}
                  · 교체·폐업 일정에 맞춘 원스톱 안내
                </span>
              </p>
            </div>
          </div>
        </section>

        {/* 3. 실시간 에어컨·냉난방기 매물 */}
        <section
          aria-labelledby="aircon-inventory-title"
          className="bg-hb-canvas py-12 sm:py-16"
        >
          <div className="hb-container">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-7">
              <div>
                <h2
                  id="aircon-inventory-title"
                  className="text-hb-xl sm:text-hb-2xl font-semibold text-hb-ink tracking-tight break-keep"
                >
                  현재 보유 에어컨 · 냉난방기 실매물
                </h2>
                <p className="mt-1.5 text-hb-sm text-hb-text-secondary break-keep">
                  홈페이지 미등록 입고분도 많습니다. 원하시는 평형·전원(단상/3상)을 말씀해 주시면 바로 찾아드립니다.
                </p>
              </div>
              <Link
                href={AIRCON_GALLERY_HREF}
                className="inline-flex min-h-[42px] shrink-0 items-center gap-1.5 rounded border border-hb-border-strong bg-white hover:bg-hb-surface-muted px-4 py-2 text-hb-sm font-semibold text-hb-ink transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation]"
              >
                전체 에어컨 매물 보기
                <Icon d={ICON.arrow} className="w-4 h-4 shrink-0" />
              </Link>
            </div>

            {airconProducts.length > 0 ? (
              <div className="grid grid-cols-1 xs:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-5">
                {airconProducts.map((product, idx) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    eager={idx < 4}
                  />
                ))}
              </div>
            ) : (
              <div className="rounded-md border border-hb-border bg-white p-8 sm:p-10 text-center">
                <p className="text-hb-base font-semibold text-hb-ink break-keep">
                  신규 입고 매물을 정리 중입니다.
                </p>
                <p className="mt-2 text-hb-sm text-hb-text-secondary break-keep">
                  전화나 카카오톡으로 평형과 설치 지역을 알려주시면 매장 보유 실물을 사진으로 바로 안내해 드립니다.
                </p>
                <div className="mt-5 flex justify-center">
                  <Link
                    href={AIRCON_GALLERY_HREF}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded bg-hb-navy hover:bg-hb-navy-hover px-5 py-2.5 text-hb-sm font-semibold text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink"
                  >
                    전체 판매 제품 둘러보기
                    <Icon d={ICON.arrow} className="w-4 h-4 shrink-0" />
                  </Link>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* 4. 3가지 이용 방식 (구매·설치 / 렌탈 / 매입·처분) */}
        <section
          aria-labelledby="aircon-lanes-title"
          className="bg-white border-y border-hb-border py-12 sm:py-16"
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

            <div className="mt-7 grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
              <article className="flex flex-col rounded-md border border-hb-border bg-hb-canvas p-6">
                <p className="text-hb-xs font-semibold text-hb-brand-text">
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

              <article className="flex flex-col rounded-md border border-hb-border bg-hb-canvas p-6">
                <p className="text-hb-xs font-semibold text-hb-trust">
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

              <article className="flex flex-col rounded-md border border-hb-border bg-hb-canvas p-6">
                <p className="text-hb-xs font-semibold text-hb-text-secondary">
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
                    className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded border border-hb-border-strong bg-white hover:bg-hb-canvas px-5 py-2.5 text-hb-sm font-semibold text-hb-ink transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation]"
                  >
                    사진으로 매입 신청
                    <Icon d={ICON.arrow} className="w-4 h-4 shrink-0" />
                  </Link>
                </div>
              </article>
            </div>
          </div>
        </section>

        {/* 5. 10초 카톡·문자 간편 양식 */}
        <section className="bg-hb-canvas py-12 sm:py-16">
          <div className="hb-container space-y-6">
            <AirconQuickTemplatePanel />

            <div className="rounded-md border border-hb-border bg-white p-7 sm:p-10 text-center">
              <p className="text-hb-xs font-semibold text-hb-brand-text tabular-nums">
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
