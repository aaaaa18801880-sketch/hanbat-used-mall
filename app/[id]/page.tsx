// 파일 경로: app/[id]/page.tsx
import type { Metadata } from "next";
import { cache, Fragment, Suspense } from "react";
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
import {
  formatQuoteListProductTitle,
  splitCardPriceDisplay,
} from "../../lib/product-card-meta";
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
        <h2 className="text-hb-xl sm:text-hb-2xl font-semibold tracking-[-0.025em] text-hb-ink">
          {headingLabel}
        </h2>
        <Link
          href={`/gallery?category=${encodeURIComponent(categoryLabel)}`}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-hb-border-strong bg-white px-3.5 text-hb-xs sm:text-hb-sm font-medium text-hb-ink hover:border-hb-ink transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink"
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
  const heroPriceParts =
    !sold && priced && priceDisplay ? splitCardPriceDisplay(priceDisplay) : null;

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
    { id: "detail-service", label: "출고 점검 공정" },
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
            <div className="hb-card-elevated flex w-full flex-col justify-between rounded-2xl bg-white p-5 sm:p-6 xl:p-7">
              <div>
                {/* 상단 상태 · 등록일 · 조회수 */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className={`text-hb-xs font-semibold ${
                      sold
                        ? "text-hb-text-muted"
                        : product.status === "예약중"
                        ? "text-hb-brand-text"
                        : "text-hb-trust"
                    }`}
                  >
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
                <h1 className="mt-3 text-hb-xl sm:text-hb-2xl font-semibold leading-[1.3] tracking-[-0.025em] text-hb-ink break-keep [text-wrap:balance]">
                  {cleanDisplayTitle}
                </h1>

                {/* 모델명 원클릭 복사 + 상태 표기 */}
                {(displayModelCode || product.condition_grade) && (
                  <div className="mt-2.5 flex flex-wrap items-center gap-2">
                    {displayModelCode && (
                      <CopyModelCodeButton modelCode={displayModelCode} />
                    )}
                    {displayModelCode && product.condition_grade && (
                      <span aria-hidden="true" className="text-hb-border-strong">
                        ·
                      </span>
                    )}
                    {product.condition_grade && (
                      <span className="text-hb-xs font-medium text-hb-text-secondary">
                        {product.condition_grade}
                      </span>
                    )}
                  </div>
                )}

                {/* 가격 (가격이 등록되었거나 판매완료인 경우에만 표기) */}
                {priceDisplay && (
                  <div className="mt-4">
                    {sold ? (
                      <span className="text-hb-2xl sm:text-hb-3xl font-semibold tracking-[-0.025em] text-hb-text-muted">
                        판매완료
                      </span>
                    ) : heroPriceParts ? (
                      <span className="inline-flex items-baseline gap-1 text-hb-ink tabular-nums">
                        <span className="text-hb-2xl sm:text-hb-3xl font-bold tracking-[-0.03em]">
                          {heroPriceParts.amount}
                        </span>
                        {heroPriceParts.suffix && (
                          <span className="text-hb-base sm:text-hb-lg font-medium text-hb-text-secondary">
                            {heroPriceParts.suffix}
                          </span>
                        )}
                      </span>
                    ) : (
                      <span className="text-hb-2xl sm:text-hb-3xl font-bold tabular-nums tracking-[-0.03em] text-hb-ink">
                        {priceDisplay}
                      </span>
                    )}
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
                    <p className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 text-hb-xs font-medium text-hb-text-secondary tabular-nums">
                      {specCapsules.map((tag, idx) => (
                        <Fragment key={tag}>
                          {idx > 0 && (
                            <span
                              aria-hidden="true"
                              className="text-hb-border-strong"
                            >
                              ·
                            </span>
                          )}
                          <span>{tag}</span>
                        </Fragment>
                      ))}
                    </p>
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

          {/* 출고 전 4단계 점검 공정 (실제 출고 4단계 실사 스트립) */}
          <section
            id="detail-service"
            tabIndex={-1}
            aria-label="출고 전 4단계 점검 공정"
            className="scroll-mt-36 hb-card-elevated rounded-2xl bg-white p-6 sm:p-8 lg:p-10 focus:outline-none space-y-6"
          >
            <h2 className="text-hb-lg sm:text-hb-xl font-semibold tracking-[-0.025em] text-hb-ink">
              출고 전 4단계 점검 공정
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
                    <span className="absolute left-2.5 top-2.5 inline-flex h-5 items-center rounded-md bg-hb-ink/75 px-2 font-mono text-hb-xs font-medium text-white tabular-nums backdrop-blur-sm">
                      {step.stepNumber}
                    </span>
                  </div>
                  <div className="space-y-0.5 px-0.5">
                    <p className="text-hb-sm font-semibold text-hb-ink leading-snug">
                      {step.shortTitle}
                    </p>
                    <p className="text-hb-xs leading-snug text-hb-text-muted break-keep">
                      {step.focusTag}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* 동일 세부 품목 우선 추천 실매물 4선 (스탠드→스탠드, 벽걸이→벽걸이 등) */}
        <Suspense
          fallback={
            <section className="mt-12 pt-8 border-t border-hb-border">
              <div className="h-7 w-48 rounded-lg bg-hb-warm animate-pulse mb-5" />
              <div className="hb-product-grid hb-product-grid-minimal grid grid-cols-2 md:grid-cols-4">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div
                    key={i}
                    className="overflow-hidden rounded-2xl bg-white shadow-card ring-1 ring-hb-ink/5"
                  >
                    <div className="aspect-[4/5] w-full bg-hb-warm animate-pulse" />
                    <div className="p-3.5 sm:p-5 space-y-2.5">
                      <div className="h-3 w-16 rounded bg-hb-warm animate-pulse" />
                      <div className="h-4 w-full rounded bg-hb-warm animate-pulse" />
                      <div className="h-4 w-2/3 rounded bg-hb-warm animate-pulse" />
                      <div className="pt-2 h-5 w-24 rounded bg-hb-warm animate-pulse" />
                    </div>
                  </div>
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
              <h2 className="text-hb-xl sm:text-hb-2xl font-semibold tracking-[-0.025em] text-hb-ink">
                관련 정보게시판
              </h2>
              <Link
                href="/guide"
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-hb-border-strong bg-white px-3.5 text-hb-xs sm:text-hb-sm font-medium text-hb-ink hover:border-hb-ink transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink"
              >
                <span>정보 게시판 전체 보기</span>
                <Icon d={ICON.arrow} className="w-3.5 h-3.5 text-hb-brand-text" />
              </Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {relatedGuides.map((guide) => {
                const thumb = resolveGuideThumbnail(guide);
                const isDiagram = thumb.kind === "diagram";
                return (
                  <Link
                    key={guide.slug}
                    href={`/guide/${guide.slug}`}
                    prefetch={false}
                    className="group hb-card-elevated rounded-2xl overflow-hidden bg-white hover:-translate-y-0.5 transition-[transform,box-shadow] duration-200 flex flex-col focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink"
                  >
                    <div
                      className={`relative aspect-[16/9] w-full overflow-hidden border-b border-hb-border/70 bg-hb-canvas ${
                        isDiagram ? "p-2.5" : ""
                      }`}
                    >
                      <div
                        className={
                          isDiagram
                            ? "relative h-full w-full overflow-hidden rounded-lg bg-white"
                            : "relative h-full w-full overflow-hidden"
                        }
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={thumb.thumb760Src}
                          srcSet={`${thumb.thumb400Src} 400w, ${thumb.thumb760Src} 760w, ${thumb.src} 1280w`}
                          sizes="(max-width: 768px) 100vw, 440px"
                          alt={thumb.alt}
                          width={760}
                          height={428}
                          loading="lazy"
                          decoding="async"
                          referrerPolicy="no-referrer"
                          className={`h-full w-full transition-transform duration-300 ${
                            isDiagram
                              ? "object-contain bg-white group-hover:scale-[1.02]"
                              : "object-cover object-center group-hover:scale-[1.03]"
                          }`}
                        />
                      </div>
                    </div>
                    <div className="flex flex-1 flex-col justify-between gap-3 p-5">
                      <div>
                        <span className="text-hb-xs font-medium text-hb-brand-text">
                          {guide.category}
                        </span>
                        <h3 className="mt-1.5 text-hb-base font-semibold text-hb-ink group-hover:text-hb-brand-text transition-colors leading-snug break-keep line-clamp-2">
                          {guide.title}
                        </h3>
                        <p className="mt-1.5 text-hb-xs text-hb-text-secondary leading-[1.6] line-clamp-2 break-keep">
                          {guide.summary}
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1 text-hb-xs font-medium text-hb-ink group-hover:text-hb-brand-text">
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
