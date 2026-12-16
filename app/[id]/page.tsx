// 파일 경로: app/[id]/page.tsx
import type { Metadata } from "next";
import { cache, Suspense } from "react";
import Link from "next/link";
import Image from "next/image";
import dynamic from "next/dynamic";
import { notFound } from "next/navigation";
import { createAnonServerClient } from "../../lib/supabase";
import { serializeJsonLd } from "../../lib/json-ld";
import { resolveGuideThumbnail } from "../../lib/guides/thumbnails";
import {
  STORE,
  STORE_SHIPPING_POLICY,
  splitImages,
  isValidProductRouteId,
  isProductPendingReview,
  isProductSold,
  PRODUCT_STATUS,
  getCategoryWarrantyInfo,
  normalizeProductCategory,
  formatOfferPriceValidUntil,
  formatProductPrice,
  hasProductPrice,
  extractManufacturerBrand,
  extractModelName,
  extractSpecCapsules,
  extractWidthMmFromText,
  getCategoryFaqs,
  mightHaveRefrigeratorDiagram,
  toProductCardSummary,
  type ProductCardSummarySource,
} from "../../lib/site";
import {
  SiteHeader,
  SiteFooter,
  MobileCtaBar,
} from "../../lib/ui";
import { Icon, ICON } from "../../lib/icons";
import {
  ProductDetailGallery,
  ProductViewCount,
  CopyProductLinkButton,
  CopyPromoPostButton,
  InteractiveChecklistAndCta,
} from "../../components/products/product-detail-gallery";
import {
  ProductCard,
  type ProductItem,
} from "../../components/products/product-card";
import { CategoryNoticeGuideBanner } from "../../components/products/notice-guide-banner";
import { ProductStructuredDescription } from "../../components/products/product-structured-description";
import { RecentViewedStrip } from "../../components/products/recent-viewed-strip";
import { V2SpatialFitPlanner } from "../../components/products/v2-spatial-fit-planner";
import { DetailCollapsibleSection } from "../../components/products/detail-collapsible-section";
import { getInfoGuidesForProductCategory } from "../../lib/info-guides";

const RefrigeratorCompartmentDiagram = dynamic(() =>
  import("../../components/products/refrigerator-compartment-diagram").then(
    (m) => m.RefrigeratorCompartmentDiagram
  )
);

// 관리자 수정·상태 변경 시 온디맨드 재검증이 호출되므로 개별 상세 페이지는 4시간 주기로 완화
export const revalidate = 14400;

const PRODUCT_DETAIL_COLUMNS =
  "id, title, category, description, image_url, price, status, condition_grade, views, created_at";

const getProductById = cache(async (id: string) => {
  const supabase = createAnonServerClient();
  const { data: product, error } = await supabase
    .from("products")
    .select(PRODUCT_DETAIL_COLUMNS)
    .eq("id", id)
    .single();
  return { product, error };
});

async function RelatedProductsSection({
  excludeId,
  rawCategory,
  categoryLabel,
}: {
  excludeId: string;
  rawCategory: string | null;
  categoryLabel: string;
}) {
  if (!rawCategory) return null;
  const supabase = createAnonServerClient();
  const { data: relatedRows } = await supabase
    .from("products")
    .select(
      "id, title, category, description, image_url, price, status, condition_grade, created_at"
    )
    .neq("category", "배송인증")
    .neq("status", PRODUCT_STATUS.PENDING_REVIEW)
    .neq("status", PRODUCT_STATUS.SOLD)
    .neq("id", excludeId)
    .eq("category", rawCategory)
    .order("created_at", { ascending: false })
    .limit(4);

  const relatedProducts = ((relatedRows ?? []) as ProductCardSummarySource[]).map(
    toProductCardSummary
  );

  if (relatedProducts.length === 0) return null;

  return (
    <section className="mt-9 pt-7 border-t border-hb-border">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-hb-lg sm:text-hb-xl font-bold text-hb-ink">
          같은 카테고리의 다른 실매물
        </h2>
        <Link
          href={`/gallery?category=${encodeURIComponent(categoryLabel)}`}
          className="text-hb-xs sm:text-hb-sm font-bold text-hb-ink hover:text-hb-brand-text underline underline-offset-4 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink"
        >
          {categoryLabel} 전체 보기 →
        </Link>
      </div>
      <div className="hb-product-grid grid grid-cols-2 md:grid-cols-4 gap-x-4 gap-y-8 sm:gap-x-5 sm:gap-y-10">
        {relatedProducts.map((rel) => (
          <ProductCard key={rel.id} product={rel as ProductItem} />
        ))}
      </div>
    </section>
  );
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;

  if (!isValidProductRouteId(id)) {
    return {
      title: "상품을 찾을 수 없습니다",
      robots: { index: false, follow: false },
    };
  }

  const { product } = await getProductById(id);

  if (!product || product.category === "배송인증" || isProductPendingReview(product.status)) {
    return {
      title: "상품을 찾을 수 없습니다",
      robots: { index: false, follow: false },
    };
  }

  const categoryLabel = normalizeProductCategory(product.category);
  const sold = isProductSold(product.status);
  const priceLabel = sold
    ? "판매완료"
    : formatProductPrice(product.price, categoryLabel);
  const warrantyLabel = getCategoryWarrantyInfo(categoryLabel).compactLabel;
  const modelName = extractModelName(product.description, product.title);
  const capsules = extractSpecCapsules(
    product.title,
    product.description,
    3,
    product.category
  );
  const images = splitImages(product.image_url);
  const canonicalUrl = `${STORE.url}/${product.id}`;

  const cleanDesc = (product.description ?? "")
    .replace(/\[[^\]]+\]/g, "")
    .replace(/[•\-*]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 110);

  // CTR 유도형 타이틀: 상품명 + [판매가 · 무상A/S 보증]
  const ctrHook = sold
    ? `(판매완료 · 유사매물 문의)`
    : `[${priceLabel} · ${warrantyLabel}]`;

  const metaDescription = [
    `[${STORE.name} 실매물 · ${warrantyLabel}]`,
    `${product.title}${modelName ? ` (모델명: ${modelName})` : ""}`,
    capsules.length > 0 ? `핵심규격: ${capsules.join("/")}.` : "",
    cleanDesc ||
      `고압세척 및 배송 전 작동 점검 완료. ${STORE.name} 대전 직영 매장 실물 확인 및 충청권 직배송·설치·세금계산서 발행 가능.`,
  ]
    .filter(Boolean)
    .join(" ")
    .slice(0, 160);

  const ogImageUrl =
    images.length > 0
      ? images[0].startsWith("http")
        ? images[0]
        : `${STORE.url}${images[0].startsWith("/") ? "" : "/"}${images[0]}`
      : `${STORE.url}/og-image.jpg`;

  return {
    title: `${product.title} ${ctrHook}`,
    description: metaDescription,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      type: "website",
      locale: "ko_KR",
      url: canonicalUrl,
      siteName: STORE.name,
      title: `${product.title} ${ctrHook} | ${STORE.name}`,
      description: metaDescription,
      images: [
        {
          url: ogImageUrl,
          alt: product.title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: `${product.title} ${ctrHook} | ${STORE.name}`,
      description: metaDescription,
      images: [ogImageUrl],
    },
  };
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  if (!isValidProductRouteId(id)) {
    notFound();
  }

  const { product, error } = await getProductById(id);

  if (
    error ||
    !product ||
    product.category === "배송인증" ||
    isProductPendingReview(product.status)
  ) {
    notFound();
  }

  const images = splitImages(product.image_url);
  const sold = isProductSold(product.status);
  const categoryLabel = normalizeProductCategory(product.category);
  const isB2B = categoryLabel === "업소용기기" || categoryLabel === "에어컨/냉난방기";
  const priced = hasProductPrice(product.price);
  const priceDisplay = sold
    ? "판매완료"
    : formatProductPrice(product.price, categoryLabel);

  const modelName = extractModelName(product.description, product.title);
  const detectedBrand = extractManufacturerBrand(product.title, product.description);
  const specCapsules = extractSpecCapsules(
    product.title,
    product.description,
    4,
    product.category
  );
  const createdDate = product.created_at
    ? new Date(product.created_at).toLocaleDateString("ko-KR", {
        timeZone: "Asia/Seoul",
      })
    : null;
  const combinedSpecText = `${product.title || ""}\n${product.description || ""}`;
  const isThreePhase = /삼상|3\s*상|380\s*V/i.test(combinedSpecText);
  const tripleSizeMatch = combinedSpecText.match(
    /\b(\d{3,4})\s*[x×*]\s*(\d{3,4})\s*[x×*]\s*(\d{3,4})\b/i
  );
  const widthCmMatch = combinedSpecText.match(/(?:가로|폭)\s*[:：]?\s*(\d{2,3})\s*cm/i);
  const estimatedWidthMm = (() => {
    if (tripleSizeMatch) {
      const w = Number(tripleSizeMatch[1]);
      if (w >= 350 && w <= 3000) return w;
    }
    if (widthCmMatch) return Number(widthCmMatch[1]) * 10;
    return extractWidthMmFromText(combinedSpecText);
  })();

  const warrantySummary = getCategoryWarrantyInfo(categoryLabel).detailLabel;

  const categoryFaqs = getCategoryFaqs(categoryLabel, sold);
  const priceValidUntil = formatOfferPriceValidUntil(product.created_at);

  const productJsonLd: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: STORE.name,
            item: STORE.url,
          },
          {
            "@type": "ListItem",
            position: 2,
            name: "판매 제품 갤러리",
            item: `${STORE.url}/gallery`,
          },
          {
            "@type": "ListItem",
            position: 3,
            name: categoryLabel,
            item: `${STORE.url}/gallery?category=${encodeURIComponent(
              categoryLabel
            )}`,
          },
          {
            "@type": "ListItem",
            position: 4,
            name: product.title,
            item: `${STORE.url}/${product.id}`,
          },
        ],
      },
      {
        "@type": "Product",
        "@id": `${STORE.url}/${product.id}#product`,
        name: product.title,
        sku: String(product.id),
        ...(modelName ? { model: modelName, mpn: modelName } : {}),
        category: categoryLabel,
        description:
          product.description ||
          `${STORE.name} ${categoryLabel} ${product.title} (작동 검수 완료 · ${warrantySummary})`,
        image: images.length > 0 ? images : [`${STORE.url}/og-image.jpg`],
        itemCondition: "https://schema.org/UsedCondition",
        brand: detectedBrand
          ? {
              "@type": "Brand",
              name: detectedBrand,
            }
          : {
              "@type": "Organization",
              name: STORE.name,
            },
        ...(specCapsules.length > 0
          ? {
              additionalProperty: specCapsules.map((tag) => ({
                "@type": "PropertyValue",
                name: "핵심규격",
                value: tag,
              })),
            }
          : {}),
        offers: {
          "@type": "Offer",
          url: `${STORE.url}/${product.id}`,
          priceCurrency: "KRW",
          ...(priced ? { price: Number(product.price), priceValidUntil } : {}),
          availability: sold
            ? "https://schema.org/OutOfStock"
            : "https://schema.org/InStock",
          itemCondition: "https://schema.org/UsedCondition",
          warranty: warrantySummary,
          shippingDetails: {
            "@type": "OfferShippingDetails",
            shippingRate: {
              "@type": "MonetaryAmount",
              value: STORE_SHIPPING_POLICY.rate,
              currency: STORE_SHIPPING_POLICY.currency,
            },
            shippingDestination: {
              "@type": "DefinedRegion",
              addressCountry: STORE_SHIPPING_POLICY.destinationCountry,
            },
            deliveryTime: {
              "@type": "ShippingDeliveryTime",
              handlingTime: {
                "@type": "QuantitativeValue",
                minValue: STORE_SHIPPING_POLICY.minHandlingDays,
                maxValue: STORE_SHIPPING_POLICY.maxHandlingDays,
                unitCode: "d",
              },
              transitTime: {
                "@type": "QuantitativeValue",
                minValue: STORE_SHIPPING_POLICY.minTransitDays,
                maxValue: STORE_SHIPPING_POLICY.maxTransitDays,
                unitCode: "d",
              },
            },
          },
          seller: {
            "@type": "ElectronicsStore",
            name: STORE.name,
            telephone: STORE.tel,
            address: STORE.roadAddress,
          },
        },
      },
      ...(categoryFaqs.length > 0
        ? [
            {
              "@type": "FAQPage",
              "@id": `${STORE.url}/${product.id}#faq`,
              mainEntity: categoryFaqs.map((faq) => ({
                "@type": "Question",
                name: faq.q,
                acceptedAnswer: {
                  "@type": "Answer",
                  text: faq.a,
                },
              })),
            },
          ]
        : []),
    ],
  };

  return (
    <div className="min-h-screen bg-hb-canvas font-sans text-hb-ink flex flex-col">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(productJsonLd) }}
      />

      <SiteHeader />

      <main id="main-content" tabIndex={-1} className="hb-container py-5 sm:py-8 flex-1 focus:outline-none">
        {/* 상단 브레드크럼 및 공유 액션 */}
        <nav
          aria-label="경로 이동"
          className="mb-4 sm:mb-5 flex flex-wrap items-center justify-between gap-3"
        >
          <div className="flex flex-wrap items-center gap-2 text-hb-sm font-bold text-hb-text-secondary min-w-0">
            <Link
              href="/gallery"
              className="inline-flex items-center gap-1.5 text-hb-ink hover:text-hb-brand-text transition-colors shrink-0 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink"
            >
              <Icon d={ICON.left} className="h-4 w-4" />
              <span>전체 제품 갤러리</span>
            </Link>
            <span className="text-hb-border-strong" aria-hidden="true">/</span>
            <Link
              href={`/gallery?category=${encodeURIComponent(categoryLabel)}`}
              className="hover:text-hb-ink underline underline-offset-4 shrink-0 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink"
            >
              {categoryLabel}
            </Link>
            <span className="hidden md:inline text-hb-border-strong" aria-hidden="true">/</span>
            <span className="hidden md:inline truncate max-w-[280px] text-hb-text-muted font-medium">
              {product.title}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <CopyPromoPostButton
              product={{
                id: String(product.id),
                title: product.title,
                category: product.category,
                price: product.price,
                status: product.status,
                condition_grade: product.condition_grade,
              }}
            />
            <CopyProductLinkButton productTitle={product.title} />
          </div>
        </nav>

        {/* 쇼룸 2컬럼 아키텍처 레이아웃: 모바일(사진 -> BuyBox -> 구조도/제원서) / 데스크톱(좌측 상단 사진, 좌측 하단 제원서, 우측 5컬럼 Sticky BuyBox) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-7 lg:gap-9 items-start">
          {/* 블록 1: 스튜디오 사진 갤러리 (모바일 1번째 노출, 데스크톱 좌측 상단) */}
          <div className="lg:col-start-1 lg:col-span-7 min-w-0">
            <ProductDetailGallery
              id={String(product.id)}
              title={product.title}
              category={categoryLabel}
              price={product.price}
              modelName={modelName}
              conditionGrade={product.condition_grade}
              images={images}
              status={product.status}
              createdAt={product.created_at}
            />
          </div>

          {/* 블록 2: 구매·문의 콘솔 BuyBox (모바일에서 사진 바로 다음 2번째로 즉시 노출, 데스크톱에서는 우측 5컬럼 Sticky) */}
          <div className="lg:col-start-8 lg:col-span-5 lg:row-start-1 lg:row-span-2 min-w-0 self-start lg:sticky lg:top-24">
            <div className="rounded-2xl border border-hb-border bg-white p-5 sm:p-7 shadow-2xs">
              {/* 상단 카테고리 · 상태 · 등록일 헤더 (무박스 에디토리얼 메타) */}
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <Link
                  href={`/gallery?category=${encodeURIComponent(categoryLabel)}`}
                  className={`text-hb-xs font-bold hover:underline transition-colors rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink ${
                    isB2B ? "text-hb-brand-text" : "text-hb-trust"
                  }`}
                >
                  {categoryLabel}
                </Link>
                <span className="text-hb-border-strong" aria-hidden="true">
                  ·
                </span>
                <span
                  className={`text-hb-xs font-semibold ${
                    sold ? "text-hb-text-muted" : "text-hb-trust"
                  }`}
                >
                  {sold ? "판매완료" : product.status === "예약중" ? "예약중" : "판매중"}
                </span>
                <div className="ml-auto flex items-center gap-2.5 text-hb-xs text-hb-text-muted tabular-nums">
                  {createdDate && <span>등록 {createdDate}</span>}
                  {typeof product.views === "number" && (
                    <ProductViewCount
                      productId={String(product.id)}
                      initialViews={product.views}
                    />
                  )}
                </div>
              </div>

              {/* 2. 상품명 */}
              <h1 className="mt-2.5 text-hb-xl sm:text-hb-2xl font-bold leading-[1.3] tracking-[-0.025em] text-hb-ink break-keep [text-wrap:balance]">
                {product.title}
              </h1>

              {/* 가격 및 기본 보증·증빙 요약 (내부 중첩 박스 제거 → 여백과 헤어라인) */}
              <div className="mt-4 pb-4 border-b border-hb-border-warm">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    {sold ? (
                      <span className="text-hb-xl sm:text-hb-2xl font-bold text-hb-text-secondary">
                        판매완료 · 유사 매물 상담 가능
                      </span>
                    ) : priced ? (
                      <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                        <span className="text-hb-2xl sm:text-hb-3xl font-bold text-hb-ink tabular-nums tracking-[-0.03em]">
                          {priceDisplay}
                        </span>
                        <span className="text-hb-xs font-semibold text-hb-brand-text">
                          수량별·세트 할인 문의 가능
                        </span>
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                        <span className="text-hb-xl sm:text-hb-2xl font-bold text-hb-brand-text tabular-nums">
                          {priceDisplay}
                        </span>
                        <span className="text-hb-xs font-semibold text-hb-trust">
                          설치 환경·배송 거리에 따라 맞춤 안내 · 전화/카톡 1분 확인
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-hb-xs text-hb-text-muted">
                  <span className="font-semibold text-hb-trust">
                    고압세척·작동 점검 완료
                  </span>
                  <span className="text-hb-border-strong" aria-hidden="true">
                    ·
                  </span>
                  <span>세금계산서 · 현금영수증 · 카드결제 정식 발행</span>
                </div>
              </div>

              {/* 3, 4, 5. 상태 및 모델명 · 외관 상태 및 검수 정보 · 핵심 스펙 요약 */}
              <dl className="border-b border-hb-border-warm divide-y divide-hb-border-warm text-hb-xs sm:text-hb-sm">
                <div className="flex items-center justify-between gap-3 py-3">
                  <dt className="font-medium text-hb-text-muted shrink-0">
                    모델명 / 코드
                  </dt>
                  <dd className="font-mono font-semibold text-hb-ink text-right truncate tabular-nums">
                    {modelName || "매장 실물 확인 (상세 사진 참조)"}
                  </dd>
                </div>

                <div className="flex items-center justify-between gap-3 py-3">
                  <dt className="font-medium text-hb-text-muted shrink-0">
                    외관 · 상태 등급
                  </dt>
                  <dd className="font-semibold text-hb-ink text-right">
                    {product.condition_grade
                      ? `${product.condition_grade} · 작동 점검 완료`
                      : "작동 점검·세척 완료"}
                  </dd>
                </div>

                <div className="flex items-center justify-between gap-3 py-3">
                  <dt className="font-medium text-hb-text-muted shrink-0">
                    검수 · 보증 기준
                  </dt>
                  <dd className="font-semibold text-hb-ink text-right tabular-nums">
                    {warrantySummary}
                  </dd>
                </div>

                {specCapsules.length > 0 && (
                  <div className="flex items-center justify-between gap-3 py-3">
                    <dt className="font-medium text-hb-text-muted shrink-0">
                      핵심 스펙 요약
                    </dt>
                    <dd className="text-right text-hb-xs font-semibold text-hb-ink tabular-nums">
                      {specCapsules.join(" · ")}
                    </dd>
                  </div>
                )}
              </dl>

              {/* 6 & 7. 배송/설치 체크 정보 + 주요 문의 버튼 */}
              <InteractiveChecklistAndCta
                product={{
                  id: String(product.id),
                  title: product.title,
                  price: product.price,
                  status: product.status,
                  condition_grade: product.condition_grade,
                }}
                specSummary={specCapsules.join(" · ")}
                categoryLabel={categoryLabel}
                sold={sold}
                modelName={modelName}
                firstImageUrl={images[0] || null}
              />
            </div>
          </div>

          {/* 블록 3: 도어 구조도 + 상세 제원서 + 에어컨 안내 (모바일 3번째 노출, 데스크톱 좌측 갤러리 바로 아래) */}
          <div className="lg:col-start-1 lg:col-span-7 min-w-0 space-y-6 sm:space-y-7">
            {/* 냉장고/냉동고 도어 구조 및 칸별 역할 원장 모형 (냉장/냉동/쇼케이스/김치 품목에만 조건부 로드) */}
            {mightHaveRefrigeratorDiagram(
              product.title,
              product.description,
              categoryLabel
            ) && (
              <RefrigeratorCompartmentDiagram
                title={product.title}
                description={product.description}
                category={categoryLabel}
              />
            )}

            {/* 상세 제원 사양표 (좌측 하단 배치로 우측 상담 콘솔의 첫 화면 시인성 확보) */}
            <ProductStructuredDescription
              description={product.description}
              title={product.title}
              category={categoryLabel}
            />

            {/* 설치·반입 5초 간단 확인 (2×2 간결 선택형) */}
            <V2SpatialFitPlanner
              productId={String(product.id)}
              title={product.title}
              category={categoryLabel}
              overrideWidthMm={estimatedWidthMm}
              isThreePhaseOverride={isThreePhase}
            />

            <CategoryNoticeGuideBanner
              category={categoryLabel}
              variant="card"
            />
          </div>
        </div>

        {/* 동일 카테고리 추천 매물 4선 (독립 Suspense 스트리밍) */}
        <Suspense
          fallback={
            <section className="mt-9 pt-7 border-t border-hb-border">
              <div className="h-6 w-48 rounded bg-hb-canvas animate-pulse mb-4" />
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-5">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div
                    key={i}
                    className="aspect-[4/5] rounded-xl bg-hb-canvas animate-pulse"
                  />
                ))}
              </div>
            </section>
          }
        >
          <RelatedProductsSection
            excludeId={id}
            rawCategory={product.category}
            categoryLabel={categoryLabel}
          />
        </Suspense>

        {/* [기능 8] 해당 품목 구매·설치 관련 자주 묻는 질문 (FAQ — DOM 보존형 접기/펼치기) */}
        <DetailCollapsibleSection
          ariaLabel={`${categoryLabel} 자주 묻는 질문`}
          badge={`FAQ ${categoryFaqs.length}건`}
          title={`${categoryLabel} 구매 · 설치 자주 묻는 질문`}
          subtitle="배송·설치비, 보증 기간, 기존 가전 수거 기준을 한눈에 확인하세요."
          className="mt-8"
        >
          <dl className="grid gap-3">
            {categoryFaqs.map((faq) => (
              <div
                key={faq.q}
                className="rounded-xl border border-hb-border bg-white p-4 shadow-2xs"
              >
                <dt className="flex items-start gap-2 text-hb-sm sm:text-hb-base font-bold text-hb-ink">
                  <span className="text-hb-brand-text font-bold">Q.</span>
                  <span>{faq.q}</span>
                </dt>
                <dd className="mt-1.5 pl-6 text-hb-xs sm:text-hb-sm leading-relaxed text-hb-text-secondary break-keep">
                  {faq.a}
                </dd>
              </div>
            ))}
          </dl>
          <div className="mt-3.5 text-right">
            <Link
              href="/#faq-section"
              className="text-hb-xs font-bold text-hb-text-secondary hover:text-hb-ink underline underline-offset-4 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink"
            >
              전체 FAQ 보기 →
            </Link>
          </div>
        </DetailCollapsibleSection>

        {/* 구매 전 함께 확인하는 현장 실무 가이드 (상품-정보 게시판 비주얼 연결) */}
        <section
          aria-label="구매 전 확인해야 할 현장 실무 가이드"
          className="mt-8 pt-7 border-t border-hb-border"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div className="space-y-1">
              <h2 className="text-hb-lg sm:text-hb-xl font-bold text-hb-ink">
                {categoryLabel} 구매 전 꼭 보고 가시는 현장 실무 가이드
              </h2>
              <p className="text-hb-xs text-hb-text-muted">
                전압·출입구 문폭·설치 기준을 미리 확인하시면 반품이나 추가 공사비 없이 안전하게 설치할 수 있습니다.
              </p>
            </div>
            <Link
              href="/guide"
              className="text-hb-xs sm:text-hb-sm font-bold text-hb-ink hover:text-hb-brand-text underline underline-offset-4 shrink-0 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink"
            >
              정보 게시판 전체 보기 →
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {getInfoGuidesForProductCategory(categoryLabel, 3).map((guide) => {
              const thumb = resolveGuideThumbnail(guide);
              return (
                <Link
                  key={guide.slug}
                  href={`/guide/${guide.slug}`}
                  prefetch={false}
                  className="group overflow-hidden rounded-2xl border border-hb-border bg-white shadow-2xs hover:border-hb-ink transition-colors flex flex-col focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink"
                >
                  <div className="relative aspect-video w-full overflow-hidden bg-hb-warm">
                    <Image
                      src={thumb.src}
                      alt={thumb.alt}
                      fill
                      sizes="(max-width: 768px) 100vw, 360px"
                      referrerPolicy="no-referrer"
                      className="object-cover transition-transform duration-300 group-hover:scale-[1.04]"
                    />
                  </div>
                  <div className="flex flex-1 flex-col justify-between gap-2.5 p-4">
                    <div>
                      <span className="mb-1 block text-hb-xs font-bold text-hb-text-muted">
                        {guide.category}
                      </span>
                      <h3 className="text-hb-sm sm:text-hb-base font-bold text-hb-ink group-hover:text-hb-brand-text transition-colors leading-snug break-keep line-clamp-2">
                        {guide.title}
                      </h3>
                      <p className="mt-1.5 text-hb-xs text-hb-text-secondary leading-[1.55] line-clamp-2">
                        {guide.summary}
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1 text-hb-xs font-bold text-hb-ink group-hover:text-hb-brand-text">
                      <span>가이드 읽기</span>
                      <Icon d={ICON.arrow} className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        {/* [기능 4] 비로그인 최근 본 매물 스트립 */}
        <RecentViewedStrip excludeId={String(product.id)} className="mt-8" />
      </main>

      <SiteFooter />
      <MobileCtaBar
        productContext={{
          id: String(product.id),
          title: product.title,
          category: categoryLabel,
          price: product.price,
          status: product.status,
          modelName,
        }}
      />
    </div>
  );
}
