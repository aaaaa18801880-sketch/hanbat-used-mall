// 파일 경로: app/gallery/layout.tsx
import type { Metadata } from "next";
import {
  STORE,
  isProductPendingReview,
  PRODUCT_STATUS,
  PUBLIC_CATALOG_QUERY_LIMIT,
  type ProductCardSummarySource,
} from "../../lib/site";
import { toGalleryListSummary } from "../../lib/gallery-filter";
import { createAnonServerClient } from "../../lib/supabase";
import { serializeJsonLd } from "../../lib/json-ld";
import { buildBreadcrumbJsonLd } from "../../lib/seo-schema";
import { GalleryInitialDataProvider } from "../../components/gallery/gallery-initial-data";
import type { ProductItem } from "../../components/products/product-card";

// 관리자 상품 등록/수정/상태 변경 시 즉시 revalidatePath("/gallery")가 호출되므로 시간 기반 ISR은 2시간 주기로 완화
export const revalidate = 7200;

export const metadata: Metadata = {
  title: "중고가전 · 업소용 판매 제품",
  description:
    `${STORE.name} 직영 전시장의 에어컨·냉난방기, 냉장고, 세탁기, TV, 업소용 주방기기 보유 매물을 확인하실 수 있습니다. 대전·세종·충청 직배송 및 전국 상담 가능.`,
  alternates: {
    canonical: `${STORE.url}/gallery`,
  },
  openGraph: {
    type: "website",
    locale: "ko_KR",
    url: `${STORE.url}/gallery`,
    siteName: STORE.name,
    title: `중고가전 · 업소용 판매 제품 | ${STORE.name}`,
    description:
      `${STORE.name} 직영 전시장의 가정용 중고가전·업소용 주방기기 보유 매물 안내. 대전·세종·충청 직배송 및 전국 상담 가능.`,
    images: [
      {
        url: `${STORE.url}/store-exterior.jpg`,
        width: 1024,
        height: 576,
        alt: `${STORE.name} 직영 전시장`,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `중고가전 · 업소용 판매 제품 | ${STORE.name}`,
    description:
      `${STORE.name} 직영 전시장의 가정용 중고가전·업소용 주방기기 보유 매물 안내.`,
    images: [`${STORE.url}/store-exterior.jpg`],
  },
};

export default async function GalleryLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  let initialProducts: ProductItem[] | null = null;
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
        "id, title, category, description, image_url, price, status, condition_grade, views, created_at"
      )
      .neq("category", "배송인증")
      .neq("status", PRODUCT_STATUS.PENDING_REVIEW)
      .order("created_at", { ascending: false })
      .limit(PUBLIC_CATALOG_QUERY_LIMIT);

    if (error) {
      console.error("[gallery/layout] SSR 상품 조회 실패:", error.message);
      if (!isBuildPhase) {
        throw new Error(`[gallery/layout] SSR 상품 조회 실패: ${error.message}`);
      }
    } else {
      initialProducts = ((data ?? []) as ProductCardSummarySource[])
        .filter((p) => !isProductPendingReview(p.status))
        .map(toGalleryListSummary);
    }
  }

  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: "홈", path: "/" },
    { name: "판매 제품", path: "/gallery" },
  ]);

  return (
    <GalleryInitialDataProvider products={initialProducts}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbJsonLd) }}
      />
      {children}
    </GalleryInitialDataProvider>
  );
}