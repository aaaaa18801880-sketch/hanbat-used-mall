import React, { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { STORE } from "../../lib/site";
import {
  INFO_GUIDE_ARTICLES,
  sortGuidesByPriority,
  toGuideBoardSummary,
} from "../../lib/info-guides";
import { serializeJsonLd } from "../../lib/json-ld";
import { SiteHeader, SiteFooter, MobileCtaBar } from "../../lib/ui";
import { Icon, ICON } from "../../lib/icons";
import { GuideBoardClient } from "../../components/guide/guide-board-client";
import { GuideThumbnailImage } from "../../components/guide/guide-thumbnail-image";
import { fetchGuideStatsMap } from "../../lib/guide-stats";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "가전 · 전기 · 설치 정보 게시판",
  description:
    "에어컨 설치·고장 원인, 220V·380V 전기 구분, 창·폐업 준비와 사다리차·가전 관리 기준을 매장 현장 경험으로 정리한 게시판입니다.",
  keywords: [
    "한밭중고전자 정보 게시판",
    "대전 중고가전 가이드",
    "대전 에어컨 설치 고장 정보",
    "220V 380V 차이",
    "사다리차 출입구 실측",
    "업소용 냉장고 제빙기 관리",
  ],
  alternates: {
    canonical: `${STORE.url}/guide`,
  },
  openGraph: {
    type: "website",
    locale: "ko_KR",
    url: `${STORE.url}/guide`,
    siteName: STORE.name,
    title: `가전 · 전기 · 설치 정보 게시판 | ${STORE.name}`,
    description:
      "에어컨·냉장고·세탁기·업소용 주방설비를 들이거나 수리하기 전 확인해 두면 좋은 현장 기준을 모았습니다.",
    images: [
      {
        url: `${STORE.url}/og-image.jpg`,
        width: 1200,
        height: 630,
        alt: `${STORE.name} 가전·전기 정보 게시판`,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `가전 · 전기 · 설치 정보 게시판 | ${STORE.name}`,
    description:
      "에어컨·냉장고·세탁기·업소용 주방설비 설치·전기·고장 현장 실전 가이드를 모았습니다.",
    images: [`${STORE.url}/og-image.jpg`],
  },
};

function GuideBoardStaticFallback() {
  const prioritized = sortGuidesByPriority(INFO_GUIDE_ARTICLES).map(
    toGuideBoardSummary
  );

  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {prioritized.slice(0, 12).map((article) => (
        <Link
          key={article.slug}
          href={`/guide/${article.slug}`}
          className="group flex flex-col overflow-hidden rounded-2xl border border-[#E6E1D6] bg-white transition-colors hover:border-[#141A23]"
        >
          <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#F3EFE7] border-b border-[#ECE7DC]">
            <GuideThumbnailImage
              src={article.thumbnailSrc}
              alt={article.thumbnailAlt}
              fill
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 380px"
              baseQuality={85}
              className="object-cover object-center"
            />
          </div>
          <div className="p-4 sm:p-5">
            <div className="flex items-center gap-1.5 text-hb-xs text-[#64748B]">
              <span className="font-semibold text-[#C84312]">
                {article.category}
              </span>
              <span aria-hidden="true" className="text-[#CBD2DC]">
                ·
              </span>
              <span className="font-mono tabular-nums">
                {article.readMinutes}분
              </span>
            </div>
            <h2 className="mt-2 text-hb-base font-bold text-[#141A23] group-hover:text-[#C84312] transition-colors break-keep line-clamp-2">
              {article.title}
            </h2>
            <p className="mt-1.5 line-clamp-2 text-hb-xs sm:text-hb-sm text-[#4E5968] leading-[1.6]">
              {article.summary}
            </p>
          </div>
        </Link>
      ))}
    </div>
  );
}

export default async function GuideBoardPage() {
  const initialStats = await fetchGuideStatsMap();
  const articleSummaries = INFO_GUIDE_ARTICLES.map(toGuideBoardSummary);
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        name: `가전 · 전기 · 설치 정보 게시판 | ${STORE.name}`,
        description:
          "대전 한밭중고전자 매장에서 직접 설치·점검하며 정리한 에어컨 A/S, 전기 용량, 사다리차, 가전 관리 안내",
        url: `${STORE.url}/guide`,
        mainEntity: {
          "@type": "ItemList",
          numberOfItems: INFO_GUIDE_ARTICLES.length,
          itemListElement: INFO_GUIDE_ARTICLES.map((article, index) => ({
            "@type": "ListItem",
            position: index + 1,
            name: article.title,
            url: `${STORE.url}/guide/${article.slug}`,
          })),
        },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "홈",
            item: STORE.url,
          },
          {
            "@type": "ListItem",
            position: 2,
            name: "정보 게시판",
            item: `${STORE.url}/guide`,
          },
        ],
      },
    ],
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F6] text-[#141A23] font-sans">
      <SiteHeader />

      {/* 슬림 마스트헤드 */}
      <section className="border-b border-[#E6E1D6] bg-white">
        <div className="hb-container py-5 sm:py-6">
          <nav
            aria-label="페이지 경로"
            className="flex items-center gap-1.5 text-hb-xs font-medium text-[#64748B] mb-2.5"
          >
            <Link href="/" className="hover:text-[#141A23] transition-colors">
              홈
            </Link>
            <Icon d={ICON.right} className="w-3.5 h-3.5 text-[#94A3B8]" />
            <span className="font-bold text-[#141A23]" aria-current="page">
              정보 게시판
            </span>
          </nav>

          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div className="space-y-1 max-w-2xl">
              <h1 className="text-hb-2xl sm:text-hb-3xl font-bold text-[#141A23] tracking-[-0.03em] leading-[1.2] break-keep [text-wrap:balance]">
                정보 게시판
              </h1>
              <p className="text-hb-sm sm:text-hb-base text-[#4E5968] leading-relaxed break-keep">
                에어컨·냉장고·세탁기·업소용 설비 설치와 관리에 필요한 현장 정보를 정리했습니다.
              </p>
            </div>
            <p className="text-hb-xs sm:text-hb-sm font-mono font-semibold text-[#64748B] tabular-nums shrink-0">
              전체 {INFO_GUIDE_ARTICLES.length}편
            </p>
          </div>
        </div>
      </section>

      <main
        id="main-content"
        tabIndex={-1}
        className="hb-container py-6 sm:py-8 flex-1 w-full focus:outline-none"
      >
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
        />

        <Suspense fallback={<GuideBoardStaticFallback />}>
          <GuideBoardClient
            articles={articleSummaries}
            initialStats={initialStats}
          />
        </Suspense>
      </main>

      <SiteFooter />
      <MobileCtaBar
        primaryActionLabel="실매물 보기"
        primaryActionHref="/gallery"
      />
    </div>
  );
}
