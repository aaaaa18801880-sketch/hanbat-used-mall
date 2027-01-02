// 파일 경로: app/[id]/page.tsx
import type { Metadata } from "next";
import { cache, Suspense } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { notFound } from "next/navigation";
import { createAnonServerClient } from "../../lib/supabase";
import { serializeJsonLd } from "../../lib/json-ld";
import { resolveGuideThumbnail } from "../../lib/guides/thumbnails";
import { buildProductDetailJsonLd } from "../../lib/seo-schema";
import {
  STORE,
  splitImages,
  isValidProductRouteId,
  isProductPendingReview,
  isProductSold,
  PRODUCT_STATUS,
  normalizeProductCategory,
  formatProductPrice,
  hasProductPrice,
  extractManufacturerBrand,
  extractModelName,
  extractSpecCapsules,
  getCategoryWarrantyInfo,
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
import { ProductDetailInfoTabs } from "../../components/products/product-detail-tabs";
import {
  ProductCard,
  type ProductItem,
} from "../../components/products/product-card";
import { ProductStructuredDescription } from "../../components/products/product-structured-description";
import {
  ProductSummaryCard,
  type ProductSummarySpecRow,
} from "../../components/products/product-summary-card";
import { getInfoGuidesForProductCategory } from "../../lib/info-guides";
import {
  formatQuoteListProductTitle,
  splitCardPriceDisplay,
} from "../../lib/product-card-meta";
import { buildProductSpecBrochure } from "../../lib/product-spec-visual";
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
  const categoryDisplayLabel =
    categoryLabel === "기타" ? "TV·소형가전·기타" : categoryLabel;
  const specBrochureMeta = buildProductSpecBrochure(product.description, {
    title: product.title,
    category: categoryLabel,
  });
  const warrantyInfo = getCategoryWarrantyInfo(categoryLabel);
  const policyRows: ReadonlyArray<{ label: string; value: string }> = [
    { label: "무상 보증", value: warrantyInfo.detailLabel },
    { label: "전시장 위치", value: STORE.address },
    { label: "운영 시간", value: `${STORE.hours} (${STORE.closed})` },
    { label: "대표 · 직통", value: `${STORE.tel} · ${STORE.mobile}` },
    {
      label: "배송 · 설치",
      value: "대전·세종·충청권 매장 기사 직접 배송 및 수평·기본 설치",
    },
    {
      label: "결제 · 증빙",
      value: "계좌이체 · 신용카드 · 현금영수증 · 전자세금계산서",
    },
  ];
  const createdDate = product.created_at
    ? new Date(product.created_at).toLocaleDateString("ko-KR", {
        timeZone: "Asia/Seoul",
      })
    : null;

  /* 제품 요약 카드용 사실 기반 요약·특징·사양 구성 */
  const brandRoot = detectedBrand
    ? detectedBrand.replace(/전자$/, "").trim().toLowerCase()
    : "";
  const titleAlreadyHasBrand =
    Boolean(brandRoot) &&
    cleanDisplayTitle.toLowerCase().includes(brandRoot);
  const summaryLeadParts = [
    detectedBrand && !titleAlreadyHasBrand ? `${detectedBrand}의` : null,
    `${cleanDisplayTitle}${displayModelCode ? `(${displayModelCode})` : ""}`,
    "대전 매장 실매물입니다.",
  ].filter(Boolean);
  const summaryLeadText =
    specCapsules.length > 0
      ? `${summaryLeadParts.join(" ")} 주요 구성은 ${specCapsules.join(", ")}입니다.`
      : summaryLeadParts.join(" ");

  const summaryFeatures: string[] = [];
  const pushUniqueFeature = (line: string | null | undefined) => {
    const t = (line ?? "").trim();
    if (!t) return;
    const norm = t.replace(/\s+/g, "").toLowerCase();
    // 에너지 등급 중복 및 부분 포함 중복 제거
    const isEnergyLine = /에너지.*등급|^\d등급$/.test(norm);
    if (
      isEnergyLine &&
      summaryFeatures.some((f) =>
        /에너지.*등급|^\d등급$/.test(f.replace(/\s+/g, "").toLowerCase())
      )
    ) {
      return;
    }
    if (
      summaryFeatures.some((f) => {
        const fn = f.replace(/\s+/g, "").toLowerCase();
        return fn === norm || fn.includes(norm) || norm.includes(fn);
      })
    ) {
      return;
    }
    summaryFeatures.push(t);
  };
  for (const feat of specBrochureMeta.features) {
    if (summaryFeatures.length >= 5) break;
    pushUniqueFeature(feat);
  }
  for (const cap of specCapsules) {
    if (summaryFeatures.length >= 5) break;
    pushUniqueFeature(cap);
  }
  if (specBrochureMeta.energy?.coolingType) {
    pushUniqueFeature(`냉각 방식: ${specBrochureMeta.energy.coolingType}`);
  }
  if (specBrochureMeta.energy?.energyGrade) {
    pushUniqueFeature(
      `에너지 소비효율 ${specBrochureMeta.energy.energyGrade}등급`
    );
  }
  const isWashableAppliance =
    categoryLabel === "에어컨/냉난방기" ||
    categoryLabel === "냉장고" ||
    categoryLabel === "세탁기/건조기";
  pushUniqueFeature(
    isWashableAppliance
      ? `출고 전 고압세척·작동 점검 및 ${warrantyInfo.detailLabel}`
      : `출고 전 내·외부 세척·작동 점검 및 ${warrantyInfo.detailLabel}`
  );
  pushUniqueFeature("대전·세종·충청권 매장 기사 직접 배송·설치 상담");

  const summarySpecRows: ProductSummarySpecRow[] = [];
  const seenSpecLabels = new Set<string>();
  const pushUniqueSpec = (label: string, value?: string | null) => {
    const v = (value ?? "").trim();
    const key = label.replace(/\s+/g, "").toLowerCase();
    if (!v || seenSpecLabels.has(key)) return;
    if (key === "제조사" && seenSpecLabels.has("브랜드")) return;
    seenSpecLabels.add(key);
    summarySpecRows.push({ label, value: v });
  };

  pushUniqueSpec("브랜드", detectedBrand);
  pushUniqueSpec("모델명", displayModelCode);
  pushUniqueSpec("품목", categoryDisplayLabel);
  for (const item of [
    ...specBrochureMeta.basicItems,
    ...specBrochureMeta.installItems,
  ]) {
    if (
      /무상\s*보증|무상\s*A\/S|실외기\s*세트\s*구성/i.test(
        `${item.label} ${item.value}`
      )
    ) {
      continue;
    }
    pushUniqueSpec(item.label, item.value);
  }
  if (createdDate) {
    pushUniqueSpec("등록일", createdDate);
  }
  pushUniqueSpec("판매처", `${STORE.name} (${STORE.addressNote})`);
  pushUniqueSpec("배송·설치", "대전·세종·충청 직영 기사 배송 및 기본 설치 상담");
  pushUniqueSpec("보증 안내", warrantyInfo.detailLabel);
  pushUniqueSpec("결제·증빙", "계좌이체 · 신용카드 · 현금영수증 · 전자세금계산서");
  const productJsonLd = buildProductDetailJsonLd({
    id: String(product.id),
    title: product.title,
    categoryLabel,
    description: product.description,
    images,
    price: product.price,
    sold,
    modelName,
    detectedBrand,
    specCapsules,
    createdAt: product.created_at,
  });

  const relatedGuides = getInfoGuidesForProductCategory(categoryLabel, 3);

  return (
    <div className="min-h-screen bg-white font-sans text-hb-ink flex flex-col">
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
              {categoryDisplayLabel}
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

        {/* 1. 상단 2컬럼 (좌 썸네일 레일 + 단일 메인 사진 / 우 제목·CTA + 사진 높이에 맞춘 제품 요약 카드) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 lg:items-stretch">
          {/* 좌측: 썸네일 레일 + 단일 메인 실물 갤러리 */}
          <div className="lg:col-span-6 xl:col-span-7 min-w-0">
            <div className="lg:sticky lg:top-24">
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
          </div>

          {/* 우측: 제목·CTA 상단 배치 + 제품 요약 카드를 좌측 사진 높이에 맞춰 빈공간 없이 하단 정렬 */}
          <div className="lg:col-span-6 xl:col-span-5 min-w-0 flex flex-col gap-4 lg:min-h-[560px] lg:h-[min(70vh,650px)] lg:has-[[data-summary-expanded='true']]:h-auto">
            <div className="space-y-2.5 shrink-0">
              {/* 상단 상태 · 모델명 복사 · 등록일 · 조회수 */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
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
                  {displayModelCode && (
                    <>
                      <span aria-hidden="true" className="text-hb-border-strong">
                        ·
                      </span>
                      <CopyModelCodeButton modelCode={displayModelCode} />
                    </>
                  )}
                  {product.condition_grade && (
                    <>
                      <span aria-hidden="true" className="text-hb-border-strong">
                        ·
                      </span>
                      <span className="text-hb-xs font-medium text-hb-text-secondary">
                        {product.condition_grade}
                      </span>
                    </>
                  )}
                </div>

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
              <h1 className="text-hb-2xl sm:text-hb-3xl font-semibold leading-[1.25] tracking-[-0.025em] text-hb-ink break-keep [text-wrap:balance]">
                {cleanDisplayTitle}
              </h1>

              {/* 가격 (가격이 등록되었거나 판매완료인 경우에만 표기) */}
              {priceDisplay && (
                <div>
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
                  ) : null}
                </div>
              )}
            </div>

            {/* 슬림 상담 · 견적 CTA (상단 배치) */}
            <div className="shrink-0">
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

            {/* 제품 요약 카드 (좌측 사진 높이에 맞춰 하단 더보기 정렬) */}
            <ProductSummaryCard
              className="flex-1"
              leadSummary={summaryLeadText}
              features={summaryFeatures}
              specRows={summarySpecRows}
              officialSearchUrl={specBrochureMeta.officialSearchUrl}
              officialSearchLabel={specBrochureMeta.officialSearchLabel}
              extraDetailContent={
                <ProductDetailInfoTabs
                  officialSearchUrl={specBrochureMeta.officialSearchUrl}
                  officialSearchLabel={specBrochureMeta.officialSearchLabel}
                  specContent={
                    <ProductStructuredDescription
                      variant="bosch"
                      description={product.description}
                      title={product.title}
                      category={categoryLabel}
                      sectionId="detail-info"
                    />
                  }
                  refurbishContent={
                    <div className="grid grid-cols-2 gap-3.5">
                      {REFURBISH_STEPS.map((step) => (
                        <div key={step.id} className="space-y-2">
                          <div className="relative aspect-[4/3] w-full overflow-hidden rounded-lg bg-hb-canvas">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={step.imageSrc}
                              alt={step.imageAlt}
                              loading="lazy"
                              decoding="async"
                              referrerPolicy="no-referrer"
                              className="h-full w-full object-cover object-center"
                            />
                            <span className="absolute left-2 top-2 inline-flex h-5 items-center rounded bg-hb-ink/75 px-1.5 font-mono text-hb-xs font-medium text-white tabular-nums backdrop-blur-sm">
                              {step.stepNumber}
                            </span>
                          </div>
                          <div className="space-y-0.5">
                            <p className="text-hb-xs sm:text-hb-sm font-semibold text-hb-ink leading-snug">
                              {step.shortTitle}
                            </p>
                            <p className="text-hb-xs leading-snug text-hb-text-muted break-keep">
                              {step.focusTag}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  }
                  policyContent={
                    <dl className="divide-y divide-hb-border/50">
                      {policyRows.map((row) => (
                        <div
                          key={row.label}
                          className="grid grid-cols-[minmax(96px,36%)_1fr] gap-4 px-3 py-3 odd:bg-white even:bg-hb-canvas/85 text-hb-xs sm:text-hb-sm"
                        >
                          <dt className="font-medium text-hb-text-secondary break-keep">
                            {row.label}
                          </dt>
                          <dd className="min-w-0 font-semibold text-hb-ink tabular-nums break-keep">
                            {row.value}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  }
                />
              }
            />
          </div>
        </div>

        {/* 냉장고 칸별 구조도 (냉장고·업소용 냉장 품목에만 노출) */}
        {mightHaveRefrigeratorDiagram(
          product.title,
          product.description,
          categoryLabel
        ) && (
          <div className="mt-8">
            <RefrigeratorCompartmentDiagram
              title={product.title}
              description={product.description}
              category={categoryLabel}
            />
          </div>
        )}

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
