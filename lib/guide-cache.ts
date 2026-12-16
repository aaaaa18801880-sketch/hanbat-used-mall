// 파일 경로: lib/guide-cache.ts
// 서버 컴포넌트 전용 가이드 통계·추천 매물 풀 공용 캐시 (69개 정적 빌드·ISR 팬아웃 DB 호출 통합)
import { unstable_cache } from "next/cache";
import { createAnonServerClient } from "./supabase";
import {
  isProductPendingReview,
  isProductSold,
  normalizeProductCategory,
  PRODUCT_STATUS,
  toProductCardSummary,
  type ProductCardSummaryItem,
  type ProductCardSummarySource,
} from "./site";
import { fetchGuideStatsMap, type GuideStatsMap } from "./guide-stats";

export const getCachedGuideStatsMap: () => Promise<GuideStatsMap> =
  unstable_cache(
    async () => fetchGuideStatsMap(),
    ["guide-stats-map-v1"],
    // 클라이언트에서 /api/guides/engagement로 실시간 동기화하므로 서버 ISR은 12시간 주기
    { revalidate: 43200, tags: ["guide-stats"] }
  );

const getCachedGuideProductPool: () => Promise<ProductCardSummaryItem[]> =
  unstable_cache(
    async () => {
      if (
        !process.env.NEXT_PUBLIC_SUPABASE_URL ||
        !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
      ) {
        return [];
      }
      try {
        const supabase = createAnonServerClient();
        const { data, error } = await supabase
          .from("products")
          .select(
            "id, title, category, description, image_url, price, status, condition_grade, created_at"
          )
          .neq("category", "배송인증")
          .neq("status", PRODUCT_STATUS.SOLD)
          .neq("status", PRODUCT_STATUS.PENDING_REVIEW)
          .order("created_at", { ascending: false })
          .limit(80);

        if (error || !data) return [];

        return ((data ?? []) as ProductCardSummarySource[])
          .filter(
            (item) =>
              !isProductSold(item.status) && !isProductPendingReview(item.status)
          )
          .map(toProductCardSummary);
      } catch {
        return [];
      }
    },
    ["guide-recommended-product-pool-v1"],
    // 일반 상품 수정 시 69개 가이드 전체가 일괄 무효화되지 않도록 별도 태그·12시간 주기로 분리
    { revalidate: 43200, tags: ["guide-products"] }
  );

export async function getGuideRecommendedProducts(
  categories: readonly string[],
  limit = 4
): Promise<ProductCardSummaryItem[]> {
  const activeItems = await getCachedGuideProductPool();
  if (activeItems.length === 0) return [];

  const picked: ProductCardSummaryItem[] = [];
  const pickedIds = new Set<string>();

  for (const targetCat of categories) {
    for (const item of activeItems) {
      if (picked.length >= limit) break;
      if (
        !pickedIds.has(item.id) &&
        normalizeProductCategory(item.category) === targetCat
      ) {
        picked.push(item);
        pickedIds.add(item.id);
      }
    }
  }

  for (const item of activeItems) {
    if (picked.length >= limit) break;
    if (!pickedIds.has(item.id)) {
      picked.push(item);
      pickedIds.add(item.id);
    }
  }

  return picked;
}
