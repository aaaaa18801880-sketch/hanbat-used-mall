// 파일 경로: app/[id]/page.tsx
import type { Metadata } from "next";
import { cache, Suspense } from "react";
import Link from "next/link";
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
  normalizeProductCategory,
  formatOfferPriceValidUntil,
  formatProductPrice,
  hasProductPrice,
  extractManufacturerBrand,
  extractModelName,
  extractSpecCapsules,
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
  CopyModelCodeButton,
  CopyPromoPostButton,
  InteractiveChecklistAndCta,
} from "../../components/products/product-detail-gallery";
import { ProductDetailNav } from "../../components/products/product-detail-nav";
import {
  ProductCard,
  type ProductItem,
} from "../../components/products/product-card";
import { ProductStructuredDescription } from "../../components/products/product-structured-description";
import { RecentViewedStrip } from "../../components/products/recent-viewed-strip";
import { getInfoGuidesForProductCategory } from "../../lib/info-guides";
import { formatQuoteListProductTitle } from "../../lib/product-card-meta";
import { buildProductSpecMatrix } from "../../lib/product-spec-matrix";
import { REFURBISH_STEPS } from "../../lib/refurbish-process";
import { selectRelatedProducts } from "../../lib/related-products";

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

function resolveGuideThumbWebp(thumbnailSrc: string): {
  src400: string;
  src760: string;
} | null {
  const match = thumbnailSrc.match(
    /^\/images\/guide\/photos\/([^/?#]+)\.(?:jpg|jpeg|png|webp)$/i
  );
  if (!match?.[1]) return null;
  const base = match[1];
  return {
    src400: `/images/guide/thumbs/${base}-400w.webp`,
    src760: `/images/guide/thumbs/${base}-760w.webp`,
  };
}

async function RelatedProductsSection({
  currentProduct,
  rawCategory,
  categoryLabel,
}: {
  currentProduct: {
    id: string;
    title: string;
    category: string | null;
    description: string | null;
  };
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
    .neq("id", currentProduct.id)
    .eq("category", rawCategory)
    .order("created_at", { ascending: false })
    .limit(48);

  const candidates = (relatedRows ?? []) as ProductCardSummarySource[];
  const { items: rankedRaw, headingLabel } = selectRelatedProducts(
    currentProduct,
    candidates,
    4
  );

  const relatedProducts = rankedRaw.map(toProductCardSummary);

  if (relatedProducts.length === 0) return null;

  return (
    <section
      id="detail-related"
      tabIndex={-1}
      className="scroll-mt-36 mt-12 pt-8 border-t border-hb-border focus:outline-none"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <h2 className="font-display text-hb-xl sm:text-hb-2xl font-bold tracking-[-0.025em] text-hb-ink">
          {headingLabel}
        </h2>
        <Link
          href={`/gallery?category=${encodeURIComponent(categoryLabel)}`}
          className="inline-flex h-9 items-center gap-1.5 rounded-full border border-hb-border-strong bg-white px-4 text-hb-xs sm:text-hb-sm font-semibold text-hb-ink hover:border-hb-ink transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink"
        >
          <span>{categoryLabel} 전체 보기</span>
          <Icon d={ICON.arrow} className="w-3.5 h-3.5 text-hb-brand-text" />
        </Link>
      </div>
      <div className="hb-product-grid hb-product-grid-minimal grid grid-cols-2 md:grid-cols-4">
        {relatedProducts.map((rel) => (
          <ProductCard
            key={rel.id}
            product={rel as ProductItem}
            variant="minimal"
          />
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

  if (
    !product ||
    product.category === "배송인증" ||
    isProductPendingReview(product.status)
  ) {
    return {
      title: "상품을 찾을 수 없습니다",
      robots: { index: false, follow: false },
    };
  }

  const categoryLabel = normalizeProductCategory(product.category);
  const sold = isProductSold(product.status);
  const priced = hasProductPrice(product.price);
  const priceLabel = priced ? formatProductPrice(product.price, categoryLabel) : null;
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

  const pageTitle = sold
    ? `${product.title} (판매완료)`
    : priceLabel
    ? `${product.title} · ${priceLabel}`
    : product.title;

  const metaDescription = [
    `${STORE.name} ${categoryLabel} 실매물`,
    `${product.title}${modelName ? ` (${modelName})` : ""}`,
    capsules.length > 0 ? capsules.join(" · ") : "",
    cleanDesc ||
      `${STORE.name} 대전 직영 전시장 실물 확인 및 충청권 직배송·설치 상담.`,
  ]
    .filter(Boolean)
    .join(" — ")
    .slice(0, 160);

  const ogImageUrl =
    images.length > 0
      ? images[0].startsWith("http")
        ? images[0]
        : `${STORE.url}${images[0].startsWith("/") ? "" : "/"}${images[0]}`
      : `${STORE.url}/og-image.jpg`;

  return {
    title: pageTitle,
    description: metaDescription,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      type: "website",
      locale: "ko_KR",
      url: canonicalUrl,
      siteName: STORE.name,
      title: `${pageTitle} | ${STORE.name}`,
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
      title: `${pageTitle} | ${STORE.name}`,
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
  const priced = hasProductPrice(product.price);
  const priceDisplay = sold
    ? "판매완료"
    : priced
    ? formatProductPrice(product.price, categoryLabel)
    : null;

  const modelName = extractModelName(product.description, product.title);
  const detectedBrand = extractManufacturerBrand(product.title, product.description);
  const titleDisplay = formatQuoteListProductTitle(product.title, modelName);
  const cleanDisplayTitle = titleDisplay.shortTitle || product.title;
  const displayModelCode = titleDisplay.modelCode || modelName;
  const specCapsules = extractSpecCapsules(
    product.title,
    product.description,
    4,
    product.category
  );
  const heroKeySpecs = (() => {
    const { sections } = buildProductSpecMatrix(product.description, {
      title: product.title,
      category: categoryLabel,
    });
    const basic = sections.find((s) => s.id === "basic")?.items ?? [];
    return basic
      .filter((item) => {
        if (item.label === "모델명" && displayModelCode) return false;
        if (
          item.label === "제조사" &&
          detectedBrand &&
          cleanDisplayTitle.includes(detectedBrand.replace(/전자$/, ""))
        ) {
          return false;
        }
        return true;
      })
      .slice(0, 4);
  })();
  const sectionNavLinks = [
    { id: "detail-info", label: "주요 제원" },
    { id: "detail-service", label: "점검 · 배송 · 매장" },
    { id: "detail-related", label: "비슷한 매물" },
  ] as const;
  const createdDate = product.created_at
    ? new Date(product.created_at).toLocaleDateString("ko-KR", {
        timeZone: "Asia/Seoul",
      })
    : null;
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
            name: "판매 제품",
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
          `${STORE.name} ${categoryLabel} ${product.title}`,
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
    ],
  };

  const relatedGuides = getInfoGuidesForProductCategory(categoryLabel, 3);

  return (
    <div className="min-h-screen bg-hb-canvas font-sans text-hb-ink flex flex-col">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(productJsonLd) }}
      />

      <SiteHeader />

      <main
        id="main-content"
        tabIndex={-1}
        className="hb-container py-5 sm:py-8 flex-1 focus:outline-none"
      >
        {/* 상단 브레드크럼 및 공유 액션 */}
        <nav
          aria-label="경로 이동"
          className="mb-5 flex flex-wrap items-center justify-between gap-3"
        >
          <div className="flex flex-wrap items-center gap-2 text-hb-xs sm:text-hb-sm font-medium text-hb-text-muted min-w-0">
            <Link
              href="/gallery"
              className="inline-flex items-center gap-1 font-semibold text-hb-ink hover:text-hb-brand-text transition-colors shrink-0 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink"
            >
              <Icon d={ICON.left} className="h-4 w-4" />
              <span>판매 제품</span>
            </Link>
            <span className="text-hb-border-strong" aria-hidden="true">
              /
            </span>
            <Link
              href={`/gallery?category=${encodeURIComponent(categoryLabel)}`}
              className="font-semibold text-hb-text-secondary hover:text-hb-ink transition-colors shrink-0 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink"
            >
              {categoryLabel}
            </Link>
            <span
              className="hidden md:inline text-hb-border-strong"
              aria-hidden="true"
            >
              /
            </span>
            <span className="hidden md:inline truncate max-w-[300px] text-hb-text-muted">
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

        {/* 1. 상단 히어로 2컬럼 (좌 7컬럼 2-Up 실물 갤러리 / 우 5컬럼 결정 콘솔 — 동일 높이 정렬로 빈공간 제로) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
          {/* 좌측 7컬럼: 2-Up 실물 갤러리 */}
          <div className="lg:col-span-7 min-w-0">
            <ProductDetailGallery
              id={String(product.id)}
              title={product.title}
              category={categoryLabel}
              price={product.price}
              modelName={displayModelCode}
              conditionGrade={product.condition_grade}
              images={images}
              status={product.status}
              createdAt={product.created_at}
            />
          </div>

          {/* 우측 5컬럼: 필수 정보 중심 구매·문의 콘솔 (중복·상투어 제거) */}
          <div className="lg:col-span-5 min-w-0 flex">
            <div className="flex w-full flex-col justify-between rounded-2xl border border-hb-border bg-white p-5 sm:p-6 xl:p-7 shadow-card">
              <div>
                {/* 상단 상태 · 등록일 · 조회수 */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 text-hb-xs font-bold ${
                      sold
                        ? "text-hb-text-muted"
                        : product.status === "예약중"
                        ? "text-hb-brand-text"
                        : "text-hb-trust"
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`h-1.5 w-1.5 rounded-full ${
                        sold
                          ? "bg-hb-text-muted"
                          : product.status === "예약중"
                          ? "bg-hb-orange"
                          : "bg-hb-trust"
                      }`}
                    />
                    {sold
                      ? "판매완료"
                      : product.status === "예약중"
                      ? "예약중"
                      : "판매중"}
                  </span>

                  <div className="flex items-center gap-1.5 text-hb-xs text-hb-text-muted tabular-nums">
                    {createdDate && <span>{createdDate}</span>}
                    {typeof product.views === "number" && (
                      <>
                        <span aria-hidden="true" className="text-hb-border-strong">
                          ·
                        </span>
                        <ProductViewCount
                          productId={String(product.id)}
                          initialViews={product.views}
                        />
                      </>
                    )}
                  </div>
                </div>

                {/* 제품명 */}
                <h1 className="mt-3 font-display text-hb-xl sm:text-hb-2xl font-bold leading-[1.28] tracking-[-0.03em] text-hb-ink break-keep [text-wrap:balance]">
                  {cleanDisplayTitle}
                </h1>

                {/* 모델명 원클릭 복사 + 상태 표기 */}
                {(displayModelCode || product.condition_grade) && (
                  <div className="mt-2.5 flex flex-wrap items-center gap-2">
                    {displayModelCode && (
                      <CopyModelCodeButton modelCode={displayModelCode} />
                    )}
                    {product.condition_grade && (
                      <span className="inline-flex h-6 items-center rounded-full border border-hb-border bg-white px-2.5 text-hb-xs font-semibold text-hb-text-secondary">
                        {product.condition_grade}
                      </span>
                    )}
                  </div>
                )}

                {/* 가격 (가격이 등록되었거나 판매완료인 경우에만 표기) */}
                {priceDisplay && (
                  <div className="mt-4">
                    <span
                      className={`font-display text-hb-2xl sm:text-hb-3xl font-bold tabular-nums tracking-[-0.03em] ${
                        sold ? "text-hb-text-muted" : "text-hb-ink"
                      }`}
                    >
                      {priceDisplay}
                    </span>
                  </div>
                )}

                {/* 이 제품 고유 핵심 제원 (상투어 없이 실물 사양만 노출) */}
                {heroKeySpecs.length > 0 ? (
                  <dl className="mt-5 border-y border-hb-border divide-y divide-hb-border text-hb-xs sm:text-hb-sm">
                    {heroKeySpecs.map((spec) => (
                      <div
                        key={`hero-spec-${spec.label}`}
                        className="flex items-baseline justify-between gap-4 py-2.5"
                      >
                        <dt className="font-medium text-hb-text-muted shrink-0">
                          {spec.label}
                        </dt>
                        <dd className="min-w-0 text-right font-semibold text-hb-ink tabular-nums break-keep">
                          <span>{spec.value}</span>
                          {spec.note && (
                            <span className="ml-1 text-hb-xs font-normal text-hb-text-muted">
                              ({spec.note})
                            </span>
                          )}
                        </dd>
                      </div>
                    ))}
                  </dl>
                ) : (
                  specCapsules.length > 0 && (
                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {specCapsules.map((tag) => (
                        <span
                          key={tag}
                          className="inline-flex h-7 items-center rounded-full border border-hb-border bg-hb-canvas px-3 text-hb-xs font-semibold text-hb-ink tabular-nums"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  )
                )}
              </div>

              {/* 상담 · 견적 CTA (카드 하단 정렬) */}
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
                modelName={displayModelCode}
                firstImageUrl={images[0] || null}
              />
            </div>
          </div>
        </div>

        {/* 2. 풀와이드 Sticky 섹션 바 + 스크롤 미니 상담 바 (<main> 직계 자식으로 배치해 전체 본문 스크롤 동안 고정 유지) */}
        <ProductDetailNav
          className="mt-6 sm:mt-7"
          sections={sectionNavLinks}
          productContext={{
            id: String(product.id),
            shortTitle: cleanDisplayTitle,
            fullTitle: product.title,
            category: categoryLabel,
            price: product.price,
            status: product.status,
            modelName: displayModelCode,
            sold,
          }}
        />

        {/* 3. 풀와이드 12컬럼 상세 콘텐츠 (화면 100% 활용) */}
        <div className="mt-4 space-y-6">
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

          <ProductStructuredDescription
            description={product.description}
            title={product.title}
            category={categoryLabel}
            sectionId="detail-info"
          />

          {/* 전시장 검수 · 배송 · 매장 안내 (중첩 회색 박스 제거, 깔끔한 사진 + 헤어라인 실무 안내) */}
          <section
            id="detail-service"
            tabIndex={-1}
            aria-label="점검 · 배송 · 매장 안내"
            className="scroll-mt-36 rounded-2xl border border-hb-border bg-white p-6 sm:p-8 lg:p-10 shadow-2xs focus:outline-none space-y-7"
          >
            <h2 className="font-display text-hb-lg sm:text-hb-xl font-bold tracking-[-0.025em] text-hb-ink">
              점검 · 배송 · 매장 안내
            </h2>

            {/* 실제 출고 4단계 실사 스트립 */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
              {REFURBISH_STEPS.map((step) => (
                <div key={step.id} className="space-y-2.5">
                  <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-hb-warm">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={step.imageSrc}
                      alt={step.imageAlt}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover object-center"
                    />
                    <span className="absolute left-2.5 top-2.5 inline-flex h-5 items-center rounded-full bg-hb-ink/80 px-2 font-mono text-hb-xs font-bold text-white tabular-nums backdrop-blur-sm">
                      {step.stepNumber}
                    </span>
                  </div>
                  <div className="space-y-0.5 px-0.5">
                    <p className="text-hb-sm font-bold text-hb-ink leading-snug">
                      {step.shortTitle}
                    </p>
                    <p className="text-hb-xs leading-snug text-hb-text-muted break-keep">
                      {step.focusTag}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            {/* 배송 · 방문 확인 · 결제/A/S 헤어라인 3열 안내 */}
            <dl className="grid grid-cols-1 md:grid-cols-3 gap-6 border-t border-hb-border pt-6">
              <div className="space-y-1">
                <dt className="text-hb-sm font-bold text-hb-ink">
                  직접 배송 · 설치
                </dt>
                <dd className="text-hb-xs sm:text-hb-sm leading-relaxed text-hb-text-secondary break-keep">
                  대전·세종·충청권 매장 기사가 직접 운반해 배치·수평·기본 설치를 지원합니다.
                </dd>
              </div>

              <div className="space-y-1">
                <dt className="text-hb-sm font-bold text-hb-ink">
                  전시장 실물 확인
                </dt>
                <dd className="text-hb-xs sm:text-hb-sm leading-relaxed text-hb-text-secondary break-keep">
                  {STORE.roadAddress} 직영 전시장({STORE.hours})에서 외관과 작동을 직접 확인할 수 있습니다.
                </dd>
              </div>

              <div className="space-y-1">
                <dt className="text-hb-sm font-bold text-hb-ink">
                  결제 · 증빙 · A/S
                </dt>
                <dd className="text-hb-xs sm:text-hb-sm leading-relaxed text-hb-text-secondary break-keep">
                  카드·현금영수증·전자세금계산서 발행 및 사용 중 이상 시 대표번호({STORE.tel}) 직접 지원.
                </dd>
              </div>
            </dl>
          </section>
        </div>

        {/* 동일 세부 품목 우선 추천 실매물 4선 (스탠드→스탠드, 벽걸이→벽걸이 등) */}
        <Suspense
          fallback={
            <section className="mt-12 pt-8 border-t border-hb-border">
              <div className="h-6 w-48 rounded bg-hb-warm animate-pulse mb-5" />
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-5">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div
                    key={i}
                    className="aspect-[4/5] rounded-xl bg-hb-warm animate-pulse"
                  />
                ))}
              </div>
            </section>
          }
        >
          <RelatedProductsSection
            currentProduct={{
              id: String(product.id),
              title: product.title,
              category: product.category,
              description: product.description,
            }}
            rawCategory={product.category}
            categoryLabel={categoryLabel}
          />
        </Suspense>

        {/* 관련 정보게시판 (메인 정보게시판과 동일한 16:9 WebP 카드) */}
        {relatedGuides.length > 0 && (
          <section
            aria-label="관련 정보게시판"
            className="mt-12 pt-8 border-t border-hb-border"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
              <h2 className="font-display text-hb-xl sm:text-hb-2xl font-bold tracking-[-0.025em] text-hb-ink">
                관련 정보게시판
              </h2>
              <Link
                href="/guide"
                className="inline-flex h-9 items-center gap-1.5 rounded-full border border-hb-border-strong bg-white px-4 text-hb-xs sm:text-hb-sm font-semibold text-hb-ink hover:border-hb-ink transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink"
              >
                <span>정보 게시판 전체 보기</span>
                <Icon d={ICON.arrow} className="w-3.5 h-3.5 text-hb-brand-text" />
              </Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {relatedGuides.map((guide) => {
                const thumb = resolveGuideThumbnail(guide);
                const preScaled = resolveGuideThumbWebp(thumb.src);
                return (
                  <Link
                    key={guide.slug}
                    href={`/guide/${guide.slug}`}
                    prefetch={false}
                    className="group overflow-hidden rounded-xl border border-hb-border bg-white shadow-2xs hover:-translate-y-0.5 hover:border-hb-border-strong hover:shadow-card-hover transition-[transform,box-shadow,border-color] duration-200 flex flex-col focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink"
                  >
                    <div className="relative aspect-[16/9] w-full overflow-hidden border-b border-hb-border bg-hb-canvas">
                      {preScaled ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={preScaled.src760}
                          srcSet={`${preScaled.src400} 400w, ${preScaled.src760} 760w`}
                          sizes="(max-width: 768px) 100vw, 440px"
                          alt={thumb.alt}
                          width={760}
                          height={428}
                          loading="lazy"
                          decoding="async"
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover object-center transition-transform duration-300 group-hover:scale-[1.03]"
                        />
                      ) : (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={thumb.src}
                          alt={thumb.alt}
                          loading="lazy"
                          decoding="async"
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover object-center transition-transform duration-300 group-hover:scale-[1.03]"
                        />
                      )}
                    </div>
                    <div className="flex flex-1 flex-col justify-between gap-3 p-5">
                      <div>
                        <span className="text-hb-xs font-bold text-hb-brand-text">
                          {guide.category}
                        </span>
                        <h3 className="mt-1.5 text-hb-base font-bold text-hb-ink group-hover:text-hb-brand-text transition-colors leading-snug break-keep line-clamp-2">
                          {guide.title}
                        </h3>
                        <p className="mt-1.5 text-hb-xs text-hb-text-secondary leading-[1.6] line-clamp-2 break-keep">
                          {guide.summary}
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1 text-hb-xs font-bold text-hb-ink group-hover:text-hb-brand-text">
                        <span>자세히 보기</span>
                        <Icon d={ICON.right} className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        )}

        {/* 최근 본 매물 */}
        <RecentViewedStrip excludeId={String(product.id)} className="mt-10" />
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
