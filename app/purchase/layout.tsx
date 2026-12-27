// 파일 경로: app/purchase/layout.tsx
import type { Metadata } from "next";
import { STORE } from "../../lib/site";
import { serializeJsonLd } from "../../lib/json-ld";
import {
  buildBreadcrumbJsonLd,
  buildBuybackServiceJsonLd,
} from "../../lib/seo-schema";

export const metadata: Metadata = {
  title: "중고가전·에어컨 방문 매입, 사진 2장으로 사전 시세 확인",
  description:
    "이사 가전 처분이나 식당·카페 폐업 정리, 헐값·현장 감가 걱정 없이 정리하세요. 제품 정면과 명판 사진만 보내주시면 사전 매입 시세를 먼저 안내하고, 방문 수거 후 현장에서 바로 정산해 드립니다.",
  keywords: [
    "대전 중고가전 매입",
    "세종 중고가전 매입",
    "대전 식당 폐업 정리",
    "대전 업소용 냉장고 매입",
    "중고 에어컨 매입 철거",
    "한밭중고전자 매입",
  ],
  alternates: {
    canonical: `${STORE.url}/purchase`,
  },
  openGraph: {
    type: "website",
    locale: "ko_KR",
    url: `${STORE.url}/purchase`,
    siteName: STORE.name,
    title: `중고가전·에어컨 방문 매입, 사진 2장으로 사전 시세 확인 | ${STORE.name}`,
    description:
      "이사 가전 처분이나 식당·카페 폐업 정리, 헐값·현장 감가 걱정 없이 정리하세요. 제품 정면과 명판 사진만 보내주시면 사전 매입 시세를 먼저 안내하고, 방문 수거 후 현장에서 바로 정산해 드립니다.",
    images: [
      {
        url: `${STORE.url}/images/guide/buyback-appraisal.jpg`,
        width: 1200,
        height: 675,
        alt: `${STORE.name} 중고가전·폐업 설비 현장 방문 매입`,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `중고가전·에어컨 방문 매입, 사진 2장으로 사전 시세 확인 | ${STORE.name}`,
    description:
      "이사 가전 처분이나 식당·카페 폐업 정리, 헐값·현장 감가 걱정 없이 정리하세요. 제품 정면과 명판 사진만 보내주시면 사전 매입 시세를 먼저 안내하고, 방문 수거 후 현장에서 바로 정산해 드립니다.",
    images: [`${STORE.url}/images/guide/buyback-appraisal.jpg`],
  },
};

export default function PurchaseLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: "홈", path: "/" },
    { name: "가전 방문 매입", path: "/purchase" },
  ]);
  const serviceJsonLd = buildBuybackServiceJsonLd();

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(serviceJsonLd) }}
      />
      {children}
    </>
  );
}