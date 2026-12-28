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
import { GuideBoardClient } from "../../components/guide/guide-board-client";
import {
  GUIDE_BOARD_OG_IMAGE_SRC,
  buildGuideThumbnailVariantPaths,
} from "../../lib/guides/thumbnails";
import { getCachedGuideStatsMap } from "../../lib/guide-cache";

// 정적 가이드 목록이므로 6시간 주기로 완화 (조회/도움됨 수치는 클라이언트에서 실시간 동기화)
export const revalidate = 21600;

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
        url: `${STORE.url}${GUIDE_BOARD_OG_IMAGE_SRC}`,
        width: 1200,
        height: 630,
        alt: `${STORE.name} 가전·전기·설치 정보 게시판 대표 카드`,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `가전 · 전기 · 설치 정보 게시판 | ${STORE.name}`,
    description:
      "에어컨·냉장고·세탁기·업소용 주방설비 설치·전기·고장 현장 실전 가이드를 모았습니다.",
    images: [`${STORE.url}${GUIDE_BOARD_OG_IMAGE_SRC}`],
  },
};

function GuideBoardStaticFallback() {
  const prioritized = sortGuidesByPriority(INFO_GUIDE_ARTICLES).map(
    toGuideBoardSummary
  );

  return (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:gap-7">
      {prioritized.slice(0, 12).map((article) => {
        const variants = buildGuideThumbnailVariantPaths(article.slug);
        const isDiagram = article.thumbnailKind === "diagram";
        return (
          <Link
            key={article.slug}
            href={`/guide/${article.slug}`}
            prefetch={false}
            className="hb-card-elevated group flex flex-col overflow-hidden rounded-2xl bg-white transition-[transform,box-shadow] duration-200 hover:-translate-y-0.5"
          >
            <div
              className={`relative aspect-[16/9] w-full overflow-hidden bg-hb-canvas border-b border-hb-border/60 ${
                isDiagram ? "p-2.5 sm:p-3.5" : ""
              }`}
            >
              <div
                className={
                  isDiagram
                    ? "relative h-full w-full overflow-hidden rounded-xl bg-white"
                    : "relative h-full w-full overflow-hidden"
                }
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={article.thumbnailSrc}
                  srcSet={`${variants.thumb400Src} 400w, ${variants.thumb760Src} 760w, ${article.thumbnailSrc} 1280w`}
                  sizes="(max-width: 640px) 100vw, (max-width: 1440px) 48vw, 660px"
                  alt={article.thumbnailAlt}
                  width={1280}
                  height={720}
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className={`h-full w-full ${
                    isDiagram ? "object-contain bg-white" : "object-cover object-center"
                  }`}
                />
              </div>
            </div>
            <div className="p-5 sm:p-6">
              <div className="flex items-center gap-1.5 text-hb-xs text-hb-text-muted">
                <span className="font-medium text-hb-brand-text">
                  {article.category}
                </span>
                <span aria-hidden="true" className="text-hb-border-strong">
                  ·
                </span>
                <span className="tabular-nums">
                  {article.readMinutes}분
                </span>
              </div>
              <h2 className="mt-2.5 text-hb-base sm:text-hb-xl font-semibold text-hb-ink group-hover:text-hb-brand-text transition-colors break-keep line-clamp-2">
                {article.title}
              </h2>
              <p className="mt-2 line-clamp-2 text-hb-sm sm:text-hb-base text-hb-text-secondary leading-[1.68]">
                {article.summary}
              </p>
            </div>
          </Link>
        );
      })}
    </div>
  );
}

export default async function GuideBoardPage() {
  const initialStats = await getCachedGuideStatsMap();
  const articleSummaries = INFO_GUIDE_ARTICLES.map(toGuideBoardSummary);
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        name: `가전 · 전기 · 설치 정보 게시판 | ${STORE.name}`,
        description:
          `${STORE.name} 현장에서 직접 설치·점검하며 정리한 에어컨 A/S, 전기 용량, 사다리차, 가전 관리 안내`,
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
    <div className="min-h-screen flex flex-col bg-hb-canvas/45 text-hb-ink font-sans">
      <SiteHeader />

      {/* 상단 에디토리얼 헤더 밴드 (갤러리·셀프견적·문의와 톤 통일) */}
      <section className="border-b border-hb-border bg-hb-canvas pt-4 pb-4 sm:pt-5 sm:pb-5">
        <div className="hb-container">
          <nav
            aria-label="페이지 경로"
            className="flex items-center gap-1.5 text-hb-xs text-hb-text-muted mb-1.5"
          >
            <Link
              href="/"
              className="hover:text-hb-ink transition-colors rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink"
            >
              홈
            </Link>
            <span aria-hidden="true">/</span>
            <span className="font-medium text-hb-text-secondary" aria-current="page">
              정보 게시판
            </span>
          </nav>

          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div className="min-w-0 max-w-2xl">
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <h1 className="text-hb-xl sm:text-hb-2xl font-semibold text-hb-ink tracking-[-0.025em] leading-[1.2] break-keep [text-wrap:balance]">
                  정보 게시판
                </h1>
                <span className="text-hb-sm text-hb-text-muted tabular-nums">
                  전체 {INFO_GUIDE_ARTICLES.length}편
                </span>
              </div>
              <p className="mt-1 text-hb-xs sm:text-hb-sm text-hb-text-secondary leading-relaxed break-keep [text-wrap:pretty]">
                에어컨·냉장고·세탁기·업소용 설비 설치와 관리에 필요한 현장 정보를 정리했습니다.
              </p>
            </div>
          </div>
        </div>
      </section>

      <main
        id="main-content"
        tabIndex={-1}
        className="hb-container py-5 sm:py-7 pb-16 sm:pb-20 flex-1 w-full focus:outline-none"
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
