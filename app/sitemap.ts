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

export const revalidate = 3600; // 1시간마다 sitemap.xml 자동 갱신

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = STORE.url;

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: baseUrl,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 1.0,
    },
    {
      url: `${baseUrl}/gallery`,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/quote`,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 0.85,
    },
    {
      url: `${baseUrl}/llms.txt`,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/llms-full.txt`,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 0.85,
    },
    {
      url: `${baseUrl}/purchase`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.85,
    },
    {
      url: `${baseUrl}/inquiry`,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/guide`,
      lastModified: new Date(),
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
      lastModified: new Date(),
      changeFrequency: "weekly" as const,
      priority: 0.85,
    },
    {
      url: `${baseUrl}/privacy`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.3,
    },
  ];

  const hasSupabaseEnv = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
  const isBuildPhase = process.env.NEXT_PHASE === "phase-production-build";

  if (!hasSupabaseEnv) {
    return staticRoutes;
  }

  const supabase = createAnonServerClient();
  const { data: products, error } = await supabase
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
    return staticRoutes;
  }

  const productRoutes: MetadataRoute.Sitemap = (products ?? [])
    .filter((p) => !isProductPendingReview(p.status))
    .map((p) => {
      const sold = isProductSold(p.status);
      return {
        url: `${baseUrl}/${p.id}`,
        lastModified: p.created_at ? new Date(p.created_at) : new Date(),
        changeFrequency: sold ? ("monthly" as const) : ("daily" as const),
        priority: sold ? 0.4 : 0.8,
      };
    });

  return [...staticRoutes, ...productRoutes];
}
