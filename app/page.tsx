// 파일 경로: app/page.tsx
import { createAnonServerClient, hasSupabaseEnv } from "../lib/supabase";
import {
  isProductPendingReview,
  isProductSold,
  PRODUCT_STATUS,
  PUBLIC_CATALOG_QUERY_LIMIT,
  toProductCardSummary,
  type ProductCardSummarySource,
} from "../lib/site";
import { INFO_GUIDE_ARTICLES, sortGuidesByPriority } from "../lib/info-guides";
import { resolveGuideThumbnail } from "../lib/guides/thumbnails";
import { hasGuideInteractiveTool } from "../lib/guides/tool-slugs";
import { fetchHomeRecentPublicInquiries } from "../lib/server-inquiries";
import { serializeJsonLd } from "../lib/json-ld";
import { buildHomeFaqJsonLd } from "../lib/seo-schema";
import Home, {
  type GuidePreviewSummary,
  type Review,
} from "../components/home/home-page-client";
import type { ProductItem } from "../components/products/product-card";

// 온디맨드 재검증(revalidatePath)이 상품·문의 변경 시 즉시 호출되므로 시간 기반 ISR은 2시간 주기로 완화
export const revalidate = 7200;

async function loadHomeInitialData(): Promise<{
  initialProducts: ProductItem[] | null;
  initialReviews: Review[] | null;
  initialRecent: Awaited<
    ReturnType<typeof fetchHomeRecentPublicInquiries>
  >["inquiries"] | null;
}> {
  if (!hasSupabaseEnv) {
    return {
      initialProducts: [],
      initialReviews: [],
      initialRecent: [],
    };
  }

  const supabase = createAnonServerClient();
  const [productsResult, reviewsResult, recentResult] = await Promise.all([
    supabase
      .from("products")
      .select(
        "id, title, category, description, image_url, price, status, condition_grade, created_at"
      )
      .neq("category", "배송인증")
      .neq("status", PRODUCT_STATUS.PENDING_REVIEW)
      .neq("status", PRODUCT_STATUS.SOLD)
      .order("created_at", { ascending: false })
      .limit(PUBLIC_CATALOG_QUERY_LIMIT),
    supabase
      .from("products")
      .select("id, title, image_url, created_at")
      .eq("category", "배송인증")
      .order("created_at", { ascending: false })
      .limit(24),
    fetchHomeRecentPublicInquiries(12),
  ]);

  let initialProducts: ProductItem[] | null = null;
  if (!productsResult.error) {
    let rows = ((productsResult.data ?? []) as ProductCardSummarySource[]).filter(
      (p) => !isProductPendingReview(p.status)
    );
    if (rows.length === 0) {
      const soldFallback = await supabase
        .from("products")
        .select(
          "id, title, category, description, image_url, price, status, condition_grade, created_at"
        )
        .neq("category", "배송인증")
        .neq("status", PRODUCT_STATUS.PENDING_REVIEW)
        .order("created_at", { ascending: false })
        .limit(24);
      if (!soldFallback.error) {
        rows = ((soldFallback.data ?? []) as ProductCardSummarySource[]).filter(
          (p) => !isProductPendingReview(p.status)
        );
      }
    }
    rows.sort((a, b) => {
      const soldA = isProductSold(a.status) ? 1 : 0;
      const soldB = isProductSold(b.status) ? 1 : 0;
      return soldA - soldB;
    });
    initialProducts = rows.map(toProductCardSummary);
  }

  const initialReviews: Review[] | null = reviewsResult.error
    ? null
    : ((reviewsResult.data ?? []) as Review[]);

  const initialRecent = recentResult.loaded
    ? recentResult.inquiries
    : process.env.SUPABASE_SERVICE_ROLE_KEY
      ? null
      : [];

  return { initialProducts, initialReviews, initialRecent };
}

export default async function Page() {
  const sortedGuides = sortGuidesByPriority(INFO_GUIDE_ARTICLES);
  const pickedGuides = sortedGuides.slice(0, 3);

  const latestGuides: GuidePreviewSummary[] = pickedGuides.map((article) => {
    const thumb = resolveGuideThumbnail(article);
    return {
      slug: article.slug,
      category: article.category,
      title: article.title,
      summary: article.summary,
      readMinutes: article.readMinutes,
      heroImageSrc: thumb.src,
      heroImageAlt: thumb.alt,
      hasTool: hasGuideInteractiveTool(article.slug),
    };
  });
  const guideTotalCount = INFO_GUIDE_ARTICLES.length;

  const { initialProducts, initialReviews, initialRecent } =
    await loadHomeInitialData();

  const faqJsonLd = buildHomeFaqJsonLd();

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(faqJsonLd) }}
      />
      <Home
        initialProducts={initialProducts}
        initialReviews={initialReviews}
        initialRecent={initialRecent}
        guideTotalCount={guideTotalCount}
        latestGuides={latestGuides}
      />
    </>
  );
}
