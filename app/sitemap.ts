// 파일 경로: app/sitemap.ts
import { MetadataRoute } from "next";
import { createAnonServerClient } from "../lib/supabase";
import {
  STORE,
  PRODUCT_STATUS,
  isProductPendingReview,
  isProductSold,
} from "../lib/site";
import { INFO_GUIDE_ARTICLES } from "../lib/info-guides";
import { getCurrentSeasonSlug } from "../lib/seasonal-events";

// 결정적 lastModified와 6시간 ISR 주기로 변경 없는 sitemap 재생성(ISR Write) 방지
export const revalidate = 21600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = STORE.url;
  const latestGuideUpdatedAt = INFO_GUIDE_ARTICLES.reduce(
    (latest, article) =>
      article.updatedAt > latest ? article.updatedAt : latest,
    "2026-01-01"
  );
  const guideBaselineDate = new Date(`${latestGuideUpdatedAt}T09:00:00+09:00`);

  const hasSupabaseEnv = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
  const isBuildPhase = process.env.NEXT_PHASE === "phase-production-build";

  let products: Array<{
    id: string;
    created_at?: string | null;
    status?: string | null;
  }> = [];

  if (hasSupabaseEnv) {
    const supabase = createAnonServerClient();
    const { data, error } = await supabase
      .from("products")
      .select("id, created_at, status")
      .neq("category", "배송인증")
      .neq("status", PRODUCT_STATUS.PENDING_REVIEW)
      .order("created_at", { ascending: false })
      .limit(1000);

    if (error) {
      console.error("[sitemap] 상품 조회 실패:", error.message);
      if (!isBuildPhase) {
        throw new Error(`[sitemap] 상품 조회 실패: ${error.message}`);
      }
    } else {
      products = (data ?? []) as typeof products;
    }
  }

  const latestProductTimestamp = products.reduce((maxTs, p) => {
    if (!p.created_at) return maxTs;
    const ts = new Date(p.created_at).getTime();
    return Number.isFinite(ts) && ts > maxTs ? ts : maxTs;
  }, 0);
  const catalogLastModified =
    latestProductTimestamp > 0
      ? new Date(latestProductTimestamp)
      : guideBaselineDate;

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: baseUrl,
      lastModified: catalogLastModified,
      changeFrequency: "daily",
      priority: 1.0,
    },
    {
      url: `${baseUrl}/aircon`,
      lastModified: catalogLastModified,
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/gallery`,
      lastModified: catalogLastModified,
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/quote`,
      lastModified: catalogLastModified,
      changeFrequency: "daily",
      priority: 0.85,
    },
    {
      url: `${baseUrl}/llms.txt`,
      lastModified: catalogLastModified,
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/llms-full.txt`,
      lastModified: catalogLastModified,
      changeFrequency: "daily",
      priority: 0.85,
    },
    {
      url: `${baseUrl}/purchase`,
      lastModified: guideBaselineDate,
      changeFrequency: "weekly",
      priority: 0.85,
    },
    {
      url: `${baseUrl}/inquiry`,
      lastModified: catalogLastModified,
      changeFrequency: "daily",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/guide`,
      lastModified: guideBaselineDate,
      changeFrequency: "weekly",
      priority: 0.85,
    },
    ...INFO_GUIDE_ARTICLES.map((article) => ({
      url: `${baseUrl}/guide/${article.slug}`,
      lastModified: new Date(article.updatedAt),
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
    {
      url: `${baseUrl}/event/${getCurrentSeasonSlug()}`,
      lastModified: guideBaselineDate,
      changeFrequency: "weekly" as const,
      priority: 0.85,
    },
    {
      url: `${baseUrl}/privacy`,
      lastModified: guideBaselineDate,
      changeFrequency: "monthly",
      priority: 0.3,
    },
  ];

  const productRoutes: MetadataRoute.Sitemap = products
    .filter((p) => !isProductPendingReview(p.status))
    .map((p) => {
      const sold = isProductSold(p.status);
      return {
        url: `${baseUrl}/${p.id}`,
        lastModified: p.created_at
          ? new Date(p.created_at)
          : catalogLastModified,
        changeFrequency: sold ? ("monthly" as const) : ("daily" as const),
        priority: sold ? 0.4 : 0.8,
      };
    });

  return [...staticRoutes, ...productRoutes];
}
