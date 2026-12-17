// 파일 경로: app/gallery/layout.tsx
import type { Metadata } from "next";
import {
  STORE,
  getCategoryWarrantyInfo,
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

const AIRCON_WARRANTY = getCategoryWarrantyInfo("에어컨/냉난방기");
const MAJOR_WARRANTY = getCategoryWarrantyInfo("냉장고");

export const metadata: Metadata = {
  title:
    `실시간 판매 제품 갤러리 (가격 문의 · 에어컨 ${AIRCON_WARRANTY.compactLabel}) — 중고가전·업소용 주방기기`,
  description:
    `[고압세척 · 배송 전 작동 점검 완료 실매물] 대전 ${STORE.name} 직영 매장에서 판매 중인 에어컨·냉난방기(${AIRCON_WARRANTY.compactLabel}), 냉장고, 세탁기(${MAJOR_WARRANTY.compactLabel}), TV 및 업소용 설비 실시간 재고를 확인하고 가격은 전화·카톡으로 문의하세요.`,
  alternates: {
    canonical: `${STORE.url}/gallery`,
  },
  openGraph: {
    type: "website",
    locale: "ko_KR",
    url: `${STORE.url}/gallery`,
    siteName: STORE.name,
    title: `실시간 판매 제품 갤러리 (${AIRCON_WARRANTY.compactLabel} · 실매물 가격 문의) | ${STORE.name}`,
    description:
      "가정용 중고가전부터 식당·카페 업소용 설비까지 고압세척·작동 점검 완료 실매물 갤러리. 전자세금계산서 100% 발행.",
    images: [
      {
        url: `${STORE.url}/store-exterior.jpg`,
        width: 1024,
        height: 576,
        alt: `${STORE.name} 실매물 전시장`,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `실시간 판매 제품 갤러리 | ${STORE.name}`,
    description:
      "고압세척·배송 전 작동 점검 완료 가정용·업소용 실매물 갤러리.",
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
    { name: "판매 제품 갤러리", path: "/gallery" },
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