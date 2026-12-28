// 파일 경로: app/quote/page.tsx
import type { Metadata } from "next";
import { createAnonServerClient } from "../../lib/supabase";
import {
  PRODUCT_STATUS,
  PUBLIC_CATALOG_QUERY_LIMIT,
  STORE,
  isProductPendingReview,
  isProductSold,
  normalizeProductCategory,
  splitImages,
  toProductCardSummary,
  type ProductCardSummaryItem,
  type ProductCardSummarySource,
} from "../../lib/site";
import { isEligibleForSelfQuoteList } from "../../lib/product-card-meta";
import { serializeJsonLd } from "../../lib/json-ld";
import { buildBreadcrumbJsonLd } from "../../lib/seo-schema";
import { SiteHeader, SiteFooter } from "../../lib/ui";
import {
  QuoteMobileCtaBar,
  SelfQuoteClient,
} from "../../components/quote/self-quote-client";

// 관리자 상품 변경 시 온디맨드 재검증이 수행되므로 시간 기반 ISR은 2시간 주기로 완화
export const revalidate = 7200;

export const metadata: Metadata = {
  title: "온라인 셀프견적 · PDF 견적서 발급",
  description: `대전 ${STORE.name}(${STORE.since}년 개업) 직영 매장의 가정용·업소용 중고가전 실매물을 직접 담아 온라인 견적서를 즉시 만들고, PDF 다운로드·인쇄·카카오톡·문자 전송 및 사업자 전자세금계산서 상담까지 한 번에 진행하세요.`,
  alternates: {
    canonical: `${STORE.url}/quote`,
  },
  openGraph: {
    type: "website",
    locale: "ko_KR",
    url: `${STORE.url}/quote`,
    siteName: STORE.name,
    title: `온라인 셀프견적 · PDF 견적서 발급 | ${STORE.name}`,
    description: `대전 ${STORE.name} 직영 매장 실매물을 담아 온라인 견적서를 즉시 생성하고 PDF 다운로드·인쇄·카카오톡·문자 전송 및 전자세금계산서 상담까지 한 번에 진행하세요.`,
    images: [
      {
        url: `${STORE.url}/store-exterior.jpg`,
        width: 1024,
        height: 576,
        alt: `${STORE.name} 온라인 셀프견적`,
      },
    ],
  },
};

export default async function QuotePage() {
  let initialProducts: ProductCardSummaryItem[] = [];
  const hasSupabaseEnv = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
  const isBuildPhase = process.env.NEXT_PHASE === "phase-production-build";

  if (hasSupabaseEnv) {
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
      console.error("[quote/page] SSR 상품 조회 실패:", error.message);
      if (!isBuildPhase) {
        throw new Error(`[quote/page] SSR 상품 조회 실패: ${error.message}`);
      }
    } else {
      initialProducts = ((data ?? []) as ProductCardSummarySource[])
        .filter(
          (p) => !isProductPendingReview(p.status) && !isProductSold(p.status)
        )
        .map((p) => {
          const summary = toProductCardSummary(p);
          const firstImg = splitImages(summary.image_url)[0] ?? null;
          return {
            ...summary,
            image_url: firstImg,
            views: null,
            commercial_hint: null,
          };
        })
        .filter((product) =>
          isEligibleForSelfQuoteList({
            title: product.title,
            category: normalizeProductCategory(product.category),
            modelName: product.model_name,
          })
        );
    }
  }

  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: "홈", path: "/" },
    { name: "셀프견적", path: "/quote" },
  ]);

  return (
    <div className="min-h-screen flex flex-col bg-white text-hb-text-primary">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbJsonLd) }}
      />
      <SiteHeader />
      <main id="main-content" tabIndex={-1} className="flex-1 focus:outline-none">
        <SelfQuoteClient initialProducts={initialProducts} />
      </main>
      <SiteFooter />
      <QuoteMobileCtaBar />
    </div>
  );
}
