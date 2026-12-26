// 파일 경로: app/guide/[slug]/page.tsx
import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { STORE } from "../../../lib/site";
import { serializeJsonLd } from "../../../lib/json-ld";
import {
  GUIDE_GOVERNANCE_DISCLAIMER,
  INFO_GUIDE_ARTICLES,
  getAdjacentInfoGuides,
  getGuideCommerceBridge,
  getInfoGuideBySlug,
  getRecommendedProductCategories,
  getRelatedInfoGuides,
} from "../../../lib/info-guides";
import {
  SiteHeader,
  SiteFooter,
  MobileCtaBar,
} from "../../../lib/ui";
import { Icon, ICON } from "../../../lib/icons";
import {
  ProductCard,
  type ProductItem,
} from "../../../components/products/product-card";
import { GuideSectionDiagram } from "../../../components/guide/guide-diagrams";
import dynamic from "next/dynamic";
import { hasGuideInteractiveTool } from "../../../lib/guides/tool-slugs";

const GuideInteractiveTool = dynamic(() =>
  import("../../../components/guide/guide-interactive-tools").then(
    (m) => m.GuideInteractiveTool
  )
);
import {
  GuideEngagementHeaderMeta,
  GuideEngagementPanel,
} from "../../../components/guide/guide-engagement-panel";
import { computeTopGuideRanks } from "../../../lib/guide-stats";
import {
  getCachedGuideStatsMap,
  getGuideRecommendedProducts,
} from "../../../lib/guide-cache";
import { resolveGuideThumbnail } from "../../../lib/guides/thumbnails";
import {
  buildGuideMetaDescription,
  splitReadableParagraphs,
} from "../../../lib/guides/meta";
import { getGuideConversionContext } from "../../../lib/guides/conversion";
import { GuideShareButton } from "../../../components/guide/guide-share-button";
import { GuideThumbnailImage } from "../../../components/guide/guide-thumbnail-image";
import { GuideReadingProgress } from "../../../components/guide/guide-reading-progress";
import {
  TrackedExternalLink,
  TrackedLink,
} from "../../../components/ui/tracked-link";

// 72편 정적 가이드의 시간 기반 ISR Write 폭증 방지를 위해 12시간 주기로 완화
export const revalidate = 43200;

export function generateStaticParams() {
  return INFO_GUIDE_ARTICLES.map((article) => ({ slug: article.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const article = getInfoGuideBySlug(slug);

  if (!article) {
    return {
      title: "게시글을 찾을 수 없습니다",
      robots: { index: false, follow: false },
    };
  }

  const canonicalUrl = `${STORE.url}/guide/${article.slug}`;
  const resolvedThumb = resolveGuideThumbnail(article);
  const metaDescription = buildGuideMetaDescription(article);

  return {
    title: article.title,
    description: metaDescription,
    keywords: [...article.keywords, STORE.name],
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-snippet": -1,
        "max-image-preview": "large",
        "max-video-preview": -1,
      },
    },
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      type: "article",
      locale: "ko_KR",
      url: canonicalUrl,
      siteName: STORE.name,
      title: `${article.title} | ${STORE.name}`,
      description: metaDescription,
      publishedTime: article.updatedAt,
      modifiedTime: article.updatedAt,
      images: [
        {
          url: `${STORE.url}${resolvedThumb.ogSrc}`,
          width: 1200,
          height: 630,
          alt: `${article.title} - ${STORE.name} 정보 가이드`,
          type: "image/jpeg",
        },
        {
          url: `${STORE.url}${resolvedThumb.src}`,
          width: 1280,
          height: 720,
          alt: resolvedThumb.alt,
          type: "image/jpeg",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: `${article.title} | ${STORE.name}`,
      description: metaDescription,
      images: [`${STORE.url}${resolvedThumb.ogSrc}`],
    },
  };
}

export default async function GuideDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const article = getInfoGuideBySlug(slug);

  if (!article) {
    notFound();
  }

  const { prev, next } = getAdjacentInfoGuides(article.slug);
  const relatedArticles = getRelatedInfoGuides(article, 3);
  const recommendedCategories = getRecommendedProductCategories(article);
  const bridge = getGuideCommerceBridge(article);
  const conversion = getGuideConversionContext(article);
  const resolvedThumb = resolveGuideThumbnail(article);
  const [recommendedProducts, statsMap] = await Promise.all([
    conversion.intent === "sell"
      ? Promise.resolve<ProductItem[]>([])
      : getGuideRecommendedProducts(recommendedCategories, 4).then(
          (items) => items as ProductItem[]
        ),
    getCachedGuideStatsMap(),
  ]);
  const guideStat = statsMap[article.slug] ?? {
    slug: article.slug,
    views: 0,
    helpfulCount: 0,
  };
  const topRanks = computeTopGuideRanks(statsMap, 3);
  const articleTopRank = topRanks[article.slug];
  const canonicalUrl = `${STORE.url}/guide/${article.slug}`;
  const articleImageUrl = `${STORE.url}${resolvedThumb.src}`;
  const articleSquareImageUrl = `${STORE.url}${resolvedThumb.squareSrc}`;
  const articleOgImageUrl = `${STORE.url}${resolvedThumb.ogSrc}`;
  const metaDescription = buildGuideMetaDescription(article);

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Article",
        headline: article.title,
        description: metaDescription,
        keywords: article.keywords.join(", "),
        image: [
          {
            "@type": "ImageObject",
            url: articleImageUrl,
            width: 1280,
            height: 720,
          },
          {
            "@type": "ImageObject",
            url: articleSquareImageUrl,
            width: 800,
            height: 800,
          },
          {
            "@type": "ImageObject",
            url: articleOgImageUrl,
            width: 1200,
            height: 630,
          },
        ],
        datePublished: article.updatedAt,
        dateModified: article.updatedAt,
        articleSection: article.category,
        inLanguage: "ko-KR",
        mainEntityOfPage: {
          "@type": "WebPage",
          "@id": canonicalUrl,
        },
        author: {
          "@type": "Organization",
          name: STORE.name,
          url: STORE.url,
        },
        publisher: {
          "@type": "Organization",
          name: STORE.name,
          url: STORE.url,
          logo: {
            "@type": "ImageObject",
            url: `${STORE.url}/icon-512.png`,
          },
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
          {
            "@type": "ListItem",
            position: 3,
            name: article.title,
            item: canonicalUrl,
          },
        ],
      },
      {
        "@type": "FAQPage",
        mainEntity: [
          {
            "@type": "Question",
            name: article.title,
            acceptedAnswer: {
              "@type": "Answer",
              text: article.summary,
            },
          },
          ...article.sections.slice(0, 3).map((sec) => ({
            "@type": "Question",
            name: sec.heading.replace(/^\d+\.\s*/, ""),
            acceptedAnswer: {
              "@type": "Answer",
              text: sec.paragraphs.slice(0, 2).join(" "),
            },
          })),
        ],
      },
    ],
  };

  return (
    <div className="min-h-screen flex flex-col bg-hb-canvas">
      <SiteHeader />
      <GuideReadingProgress />

      <main id="main-content" className="flex-1 pb-24 lg:pb-16">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
        />

        {/* 상단 아티클 헤더 (NN/g · KRDS 저피로 중앙 집중 리딩 레이아웃) */}
        <header className="hb-guide-font border-b border-hb-border bg-white">
          <div className="hb-guide-container px-4 sm:px-6 lg:px-8 py-7 sm:py-10">
            <nav
              aria-label="페이지 경로"
              className="flex flex-wrap items-center gap-1.5 text-hb-xs font-medium text-hb-text-muted mb-5"
            >
              <Link
                href="/"
                className="hover:text-hb-ink transition-colors rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink"
              >
                홈
              </Link>
              <Icon d={ICON.right} className="w-3.5 h-3.5 text-hb-border-strong" />
              <Link
                href="/guide"
                className="hover:text-hb-ink transition-colors rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink"
              >
                정보 게시판
              </Link>
              <Icon d={ICON.right} className="w-3.5 h-3.5 text-hb-border-strong" />
              <Link
                href={`/guide?category=${encodeURIComponent(article.category)}`}
                className="font-bold text-hb-brand-text hover:underline underline-offset-2 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink"
              >
                {article.category}
              </Link>
            </nav>

            <div className="space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2.5 text-hb-xs font-medium text-hb-text-muted">
                  <span className="inline-flex h-6 items-center rounded-full bg-hb-canvas border border-hb-border px-2.5 font-bold text-hb-ink">
                    {article.category}
                  </span>
                  <span className="tabular-nums">약 {article.readMinutes}분 읽기</span>
                  <span aria-hidden="true" className="text-hb-border-strong">·</span>
                  <time dateTime={article.updatedAt} className="font-mono tabular-nums">
                    {article.updatedAt}
                  </time>
                  <GuideEngagementHeaderMeta
                    slug={article.slug}
                    initialStat={guideStat}
                    topRank={articleTopRank}
                  />
                </div>
                <GuideShareButton slug={article.slug} title={article.title} />
              </div>

              <h1 className="font-display text-hb-2xl sm:text-hb-3xl font-bold text-hb-ink leading-[1.28] tracking-[-0.03em] break-keep [text-wrap:balance]">
                {article.title}
              </h1>

              <p className="hb-guide-prose text-hb-base text-hb-text-secondary [text-wrap:pretty]">
                {article.summary}
              </p>
            </div>
          </div>
        </header>

        {/* 중앙 단일 에디토리얼 리딩 시트 (우측 사이드바 제거 · 한글 최적 줄길이/행간/문단 여백 적용) */}
        <div className="hb-guide-container px-4 sm:px-6 lg:px-8 pt-7 sm:pt-9">
          <article className="hb-guide-font rounded-2xl border border-hb-border bg-white px-5 py-6 sm:px-10 sm:py-10 lg:px-12 lg:py-12 shadow-2xs space-y-9 sm:space-y-11">
            {/* 대표 이미지 (실사는 풀블리드 16:9, 도표는 캔버스 매트 프레임) */}
            <div
              className={`rounded-xl bg-hb-canvas overflow-hidden border border-hb-border ${
                resolvedThumb.kind === "diagram" ? "p-3 sm:p-4" : ""
              }`}
            >
              <div
                className={
                  resolvedThumb.kind === "diagram"
                    ? "overflow-hidden rounded-lg border border-hb-border/80 bg-white"
                    : "overflow-hidden"
                }
              >
                <GuideThumbnailImage
                  src={resolvedThumb.src}
                  alt={resolvedThumb.alt}
                  width={1280}
                  height={720}
                  sizes="(max-width: 960px) 100vw, 824px"
                  baseQuality={85}
                  fetchPriority="high"
                  loading="eager"
                  className={`w-full aspect-video block ${
                    resolvedThumb.kind === "diagram"
                      ? "object-contain bg-white"
                      : "object-cover"
                  }`}
                />
              </div>
            </div>

            {/* 핵심 요약 3가지 (빠른 스캔용 경량 콜아웃) */}
            {article.keyPoints.length > 0 && (
              <div className="rounded-xl bg-hb-canvas/85 border border-hb-border px-5 py-5 sm:px-7 sm:py-6 space-y-3">
                <p className="text-hb-xs font-bold tracking-[0.02em] text-hb-brand-text">
                  핵심 요약 3가지
                </p>
                <ol className="space-y-3 text-hb-sm sm:text-hb-base text-hb-ink leading-[1.78] tracking-normal tabular-nums">
                  {article.keyPoints.map((point, kpIdx) => (
                    <li key={kpIdx} className="flex items-baseline gap-3">
                      <span className="w-5 shrink-0 font-mono text-hb-xs font-bold text-hb-brand-text tabular-nums">
                        {String(kpIdx + 1).padStart(2, "0")}
                      </span>
                      <span className="font-medium break-keep [text-wrap:pretty]">
                        {point}
                      </span>
                    </li>
                  ))}
                </ol>
              </div>
            )}

            {/* 본문 목차 (1열 전체 표기로 말줄임 없이 명확한 탐색) */}
            {article.sections.length >= 2 && (
              <nav
                aria-label="본문 목차"
                className="border-y border-hb-border py-5 space-y-2.5"
              >
                <p className="text-hb-xs font-bold text-hb-text-muted">
                  이 글의 순서
                </p>
                <ol className="space-y-2">
                  {article.sections.map((section, idx) => (
                    <li key={section.heading}>
                      <a
                        href={`#section-${idx + 1}`}
                        className="group inline-flex items-baseline gap-2.5 text-hb-sm font-semibold text-hb-text-secondary hover:text-hb-brand-text transition-colors py-0.5 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink"
                      >
                        <span className="font-mono text-hb-xs font-bold text-hb-text-muted group-hover:text-hb-brand-text tabular-nums shrink-0">
                          {String(idx + 1).padStart(2, "0")}
                        </span>
                        <span className="break-keep">{section.heading}</span>
                      </a>
                    </li>
                  ))}
                </ol>
              </nav>
            )}

            {/* 본문 섹션들 (16px KRDS 본문 · 행간 1.88 · 자동 문단 청킹 · 눈부심 없는 소프트 잉크) */}
            <div className="space-y-12 sm:space-y-14">
              {article.sections.map((section, sectionIdx) => {
                const tableCaptionId = `guide-table-${article.slug}-${sectionIdx}`;
                const readableParagraphs = section.paragraphs.flatMap(
                  splitReadableParagraphs
                );
                return (
                <section
                  key={section.heading}
                  id={`section-${sectionIdx + 1}`}
                  className="scroll-mt-24 space-y-5 pt-9 border-t border-hb-border first:border-t-0 first:pt-0"
                >
                  <div className="space-y-1.5">
                    <span className="block font-mono text-hb-xs font-bold text-hb-brand-text tabular-nums">
                      {String(sectionIdx + 1).padStart(2, "0")}
                    </span>
                    <h2 className="font-display text-hb-lg sm:text-hb-xl font-bold text-hb-ink leading-[1.38] tracking-[-0.025em] break-keep [text-wrap:balance]">
                      {section.heading}
                    </h2>
                  </div>

                  <div className="hb-guide-prose space-y-5 text-hb-base text-hb-text-secondary">
                    {readableParagraphs.map((p, idx) => (
                      <p key={idx} className="[text-wrap:pretty]">
                        {p}
                      </p>
                    ))}
                  </div>

                  {section.diagram && (
                    <GuideSectionDiagram id={section.diagram} />
                  )}

                  {section.table && (
                    <div
                      tabIndex={0}
                      role="region"
                      aria-labelledby={tableCaptionId}
                      className="my-6 overflow-x-auto rounded-xl border border-hb-border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink"
                    >
                      <table className="w-full min-w-[480px] border-collapse text-left text-hb-xs sm:text-hb-sm tracking-normal tabular-nums">
                        <caption
                          id={tableCaptionId}
                          className="bg-hb-canvas px-4 py-3 text-left text-hb-xs font-bold text-hb-text-secondary border-b border-hb-border"
                        >
                          {section.table.caption}
                        </caption>
                        <thead>
                          <tr className="bg-hb-canvas/70 border-b border-hb-border">
                            {section.table.headers.map((header) => (
                              <th
                                key={header}
                                scope="col"
                                className="px-4 py-3 font-bold text-hb-ink [text-wrap:balance]"
                              >
                                {header}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-hb-border bg-white">
                          {section.table.rows.map((row, rIdx) => (
                            <tr
                              key={rIdx}
                              className="hover:bg-hb-canvas/60 transition-colors"
                            >
                              {row.map((cell, cIdx) => (
                                <td
                                  key={cIdx}
                                  className={`px-4 py-3.5 align-top leading-[1.68] break-keep ${
                                    cIdx === 0
                                      ? "font-bold text-hb-ink min-w-[120px]"
                                      : "text-hb-text-secondary"
                                  }`}
                                >
                                  {cell}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {section.bullets && section.bullets.length > 0 && (
                    <ul className="hb-guide-prose space-y-3.5 text-hb-base text-hb-text-secondary">
                      {section.bullets.map((bullet, bIdx) => (
                        <li
                          key={bIdx}
                          className="flex items-start gap-2.5 break-keep [text-wrap:pretty]"
                        >
                          <Icon
                            d={ICON.check}
                            className="w-4 h-4 text-hb-brand-text shrink-0 mt-1.5"
                          />
                          <span>{bullet}</span>
                        </li>
                      ))}
                    </ul>
                  )}

                  {section.tip && (
                    <div className="rounded-xl bg-hb-canvas/85 border border-hb-border px-5 py-5 sm:px-7 sm:py-6 space-y-3">
                      <p className="text-hb-sm sm:text-hb-base font-bold text-hb-ink">
                        {section.tip.title}
                      </p>
                      <ul className="space-y-2.5 text-hb-sm sm:text-hb-base text-hb-text-secondary leading-[1.82] tracking-normal tabular-nums">
                        {section.tip.items.map((item, tIdx) => (
                          <li
                            key={tIdx}
                            className="flex items-start gap-2.5 break-keep [text-wrap:pretty]"
                          >
                            <Icon
                              d={ICON.check}
                              className="w-4 h-4 text-hb-trust shrink-0 mt-1"
                            />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* 본문 중간 맥락 전환 바 (1번 섹션 직후 핵심 해답 확인 시점에 저피로 1행 행동 연결) */}
                  {sectionIdx === 0 && article.sections.length >= 2 && (
                    <aside
                      aria-label="관련 상담 및 매물 바로가기"
                      className="mt-2 rounded-xl border border-hb-border bg-hb-canvas/85 px-4 py-4 sm:px-5 sm:py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5"
                    >
                      <div className="space-y-0.5 min-w-0">
                        <p className="text-hb-sm font-bold text-hb-ink leading-snug break-keep">
                          {conversion.midBarTitle}
                        </p>
                        <p className="text-hb-xs text-hb-text-secondary leading-relaxed break-keep">
                          {conversion.midBarDesc}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <TrackedLink
                          href={conversion.midBarActionHref}
                          eventName={
                            conversion.intent === "sell"
                              ? "begin_buyback_inquiry"
                              : conversion.midBarActionHref.includes("type=bulk")
                              ? "begin_bulk_inquiry"
                              : "begin_buy_inquiry"
                          }
                          eventParams={{
                            location: "guide_mid_bar",
                            slug: article.slug,
                            category: article.category,
                          }}
                          className={`min-h-[40px] rounded-full px-4 py-2 text-hb-xs sm:text-hb-sm whitespace-nowrap [touch-action:manipulation] ${
                            conversion.intent === "sell"
                              ? "hb-btn-accent"
                              : "hb-btn-primary"
                          }`}
                        >
                          <span>{conversion.midBarActionLabel}</span>
                          <Icon d={ICON.arrow} className="w-3.5 h-3.5" />
                        </TrackedLink>
                        <TrackedExternalLink
                          href={STORE.kakaoChat}
                          target="_blank"
                          rel="noopener noreferrer"
                          eventName="click_kakao_consult"
                          eventParams={{
                            location: "guide_mid_bar",
                            slug: article.slug,
                            category: article.category,
                          }}
                          className="hb-btn-kakao min-h-[40px] rounded-full px-3.5 py-2 text-hb-xs sm:text-hb-sm whitespace-nowrap [touch-action:manipulation]"
                        >
                          <Icon d={ICON.chat} className="w-3.5 h-3.5" />
                          <span>카톡 상담</span>
                        </TrackedExternalLink>
                      </div>
                    </aside>
                  )}
                </section>
                );
              })}
            </div>

            {/* 인터랙티브 계산기·시뮬레이터 (본문 읽기 방해 방지를 위해 모든 섹션 하단에 배치) */}
            {hasGuideInteractiveTool(article.slug) && (
              <div className="pt-4 border-t border-hb-border">
                <GuideInteractiveTool slug={article.slug} />
              </div>
            )}

            {/* 조회수 및 도움됐어요 피드백 */}
            <GuideEngagementPanel slug={article.slug} initialStat={guideStat} />

            {/* 하단 맞춤 행동 유도 */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5">
                {article.ctas.map((cta) => (
                  <Link
                    key={cta.href + cta.label}
                    href={cta.href}
                    className={`min-h-[44px] rounded-full px-5 py-2.5 text-hb-sm [touch-action:manipulation] ${
                      cta.variant === "accent"
                        ? "hb-btn-accent"
                        : cta.variant === "outline"
                        ? "hb-btn-outline"
                        : "hb-btn-primary"
                    }`}
                  >
                    <span>{cta.label}</span>
                    <Icon d={ICON.arrow} className="w-4 h-4" />
                  </Link>
                ))}
              </div>

              <Link
                href="/guide"
                className="inline-flex items-center gap-1.5 text-hb-sm font-bold text-hb-text-secondary hover:text-hb-ink underline underline-offset-4 py-2 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink"
              >
                <Icon d={ICON.left} className="w-4 h-4" />
                <span>정보 게시판 목록으로</span>
              </Link>
            </div>

            {/* 하단 참고 출처 및 정보 검증 안내 */}
            {article.verification && (
              <details className="rounded-xl bg-hb-canvas/85 border border-hb-border px-5 py-4 text-hb-xs text-hb-text-secondary">
                <summary className="cursor-pointer font-semibold text-hb-text-secondary hover:text-hb-ink select-none flex flex-wrap items-center justify-between gap-2 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation]">
                  <span className="inline-flex items-center gap-1.5">
                    <Icon
                      d={ICON.shieldCheck}
                      className="w-4 h-4 text-hb-trust shrink-0"
                    />
                    <span>참고 기준 및 출처 확인 ({article.verification.verifiedAt})</span>
                  </span>
                  <span className="text-hb-text-muted font-normal">
                    {article.verification.riskLevel} · 자세히 보기
                  </span>
                </summary>
                <div className="mt-3 pt-3 border-t border-hb-border space-y-3">
                  <ul className="space-y-2.5">
                    {article.verification.primarySources.map((src, sIdx) => (
                      <li key={sIdx} className="space-y-0.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-bold text-hb-ink">
                            {src.org}
                            {src.date ? ` (${src.date})` : ""}
                          </span>
                          {src.url && (
                            <a
                              href={src.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 font-semibold text-hb-trust hover:underline shrink-0 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink"
                            >
                              <span>공식 사이트</span>
                              <Icon d={ICON.external} className="w-3 h-3" />
                            </a>
                          )}
                        </div>
                        <p className="font-medium text-hb-text-secondary">
                          {src.title}
                        </p>
                        <p className="text-hb-text-muted">활용: {src.usedFor}</p>
                      </li>
                    ))}
                  </ul>
                  <div className="border-t border-hb-border pt-2.5 space-y-1 leading-[1.6]">
                    <p>
                      <strong className="text-hb-ink">기준 · 현장 구분:</strong>{" "}
                      {article.verification.fieldNote}
                    </p>
                    <p className="text-hb-text-muted">{GUIDE_GOVERNANCE_DISCLAIMER}</p>
                  </div>
                </div>
              </details>
            )}

            {/* 이전 글 / 다음 글 */}
            {(prev || next) && (
              <nav
                aria-label="이전 글 및 다음 글"
                className="pt-6 border-t border-hb-border grid grid-cols-1 sm:grid-cols-2 gap-4"
              >
                {prev ? (
                  <Link
                    href={`/guide/${prev.slug}`}
                    prefetch={false}
                    className="group rounded-xl border border-hb-border bg-hb-canvas/70 p-4 hover:bg-hb-warm hover:border-hb-border-strong transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation]"
                  >
                    <p className="text-hb-xs font-bold text-hb-text-muted flex items-center gap-1">
                      <Icon d={ICON.left} className="w-3.5 h-3.5" />
                      <span>이전 글</span>
                    </p>
                    <p className="mt-1 text-hb-sm font-bold text-hb-ink group-hover:text-hb-brand-text line-clamp-1">
                      {prev.title}
                    </p>
                  </Link>
                ) : (
                  <div className="hidden sm:block" />
                )}

                {next && (
                  <Link
                    href={`/guide/${next.slug}`}
                    prefetch={false}
                    className="group rounded-xl border border-hb-border bg-hb-canvas/70 p-4 hover:bg-hb-warm hover:border-hb-border-strong transition-colors sm:text-right focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation]"
                  >
                    <p className="text-hb-xs font-bold text-hb-text-muted flex items-center sm:justify-end gap-1">
                      <span>다음 글</span>
                      <Icon d={ICON.right} className="w-3.5 h-3.5" />
                    </p>
                    <p className="mt-1 text-hb-sm font-bold text-hb-ink group-hover:text-hb-brand-text line-clamp-1">
                      {next.title}
                    </p>
                  </Link>
                )}
              </nav>
            )}
          </article>
        </div>

        {/* 함께 보면 좋은 글 (본문 방해 없이 하단 3열 가로 배치) */}
        {relatedArticles.length > 0 && (
          <section
            aria-label="함께 보면 좋은 글"
            className="hb-guide-container px-4 sm:px-6 lg:px-8 mt-10"
          >
            <div className="flex items-center justify-between gap-3 mb-4">
              <h2 className="font-display text-hb-lg sm:text-hb-xl font-bold tracking-[-0.025em] text-hb-ink">
                함께 보면 좋은 글
              </h2>
              <Link
                href="/guide"
                className="inline-flex h-8 items-center gap-1 rounded-full border border-hb-border-strong bg-white px-3.5 text-hb-xs font-semibold text-hb-ink hover:border-hb-ink transition-colors whitespace-nowrap"
              >
                <span>전체 {INFO_GUIDE_ARTICLES.length}편</span>
                <Icon d={ICON.arrow} className="w-3 h-3 text-hb-brand-text" />
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {relatedArticles.map((item) => {
                const relThumb = resolveGuideThumbnail(item);
                const isRelDiagram = relThumb.kind === "diagram";
                return (
                  <Link
                    key={item.slug}
                    href={`/guide/${item.slug}`}
                    prefetch={false}
                    className="group overflow-hidden rounded-xl border border-hb-border bg-white shadow-2xs hover:-translate-y-0.5 hover:border-hb-border-strong hover:shadow-card-hover transition-[transform,box-shadow,border-color] duration-200 flex flex-col focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink"
                  >
                    <div
                      className={`relative aspect-[16/9] w-full overflow-hidden border-b border-hb-border bg-hb-canvas ${
                        isRelDiagram ? "p-2" : ""
                      }`}
                    >
                      <div
                        className={
                          isRelDiagram
                            ? "relative h-full w-full overflow-hidden rounded-md border border-hb-border/80 bg-white"
                            : "relative h-full w-full overflow-hidden"
                        }
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={relThumb.thumb760Src}
                          srcSet={`${relThumb.thumb400Src} 400w, ${relThumb.thumb760Src} 760w, ${relThumb.src} 1280w`}
                          sizes="(max-width: 640px) 100vw, 290px"
                          alt={relThumb.alt}
                          width={760}
                          height={428}
                          loading="lazy"
                          decoding="async"
                          referrerPolicy="no-referrer"
                          className={`h-full w-full transition-transform duration-300 ${
                            isRelDiagram
                              ? "object-contain bg-white group-hover:scale-[1.02]"
                              : "object-cover object-center group-hover:scale-105"
                          }`}
                        />
                      </div>
                    </div>
                    <div className="p-4 space-y-1">
                      <span className="block text-hb-xs font-semibold text-hb-brand-text">
                        {item.category}
                      </span>
                      <p className="text-hb-sm font-bold text-hb-ink group-hover:text-hb-brand-text transition-colors leading-snug break-keep line-clamp-2">
                        {item.title}
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        )}

        {/* 검색 유입 → 주제 맞춤 전환 섹션 (매입 의도 가이드 vs 실매물 구매 가이드 분기) */}
        <section
          id="guide-recommended-products"
          aria-label={conversion.intent === "sell" ? "방문 매입 바로 신청" : "관련 실매물 안내"}
          className="hb-guide-container px-4 sm:px-6 lg:px-8 mt-10 scroll-mt-24"
        >
          {conversion.intent === "sell" ? (
            <div className="rounded-2xl border border-hb-border bg-white overflow-hidden shadow-2xs">
              <div className="grid grid-cols-1 lg:grid-cols-12 items-center">
                <div className="p-6 sm:p-8 lg:col-span-7 space-y-3">
                  <span className="hb-eyebrow">{conversion.eyebrow}</span>
                  <h2 className="text-hb-xl sm:text-hb-2xl font-bold text-hb-ink leading-snug break-keep [text-wrap:balance]">
                    {conversion.bottomHeading}
                  </h2>
                  <p className="text-hb-sm sm:text-hb-base text-hb-text-secondary leading-[1.7] break-keep [text-wrap:pretty]">
                    {conversion.bottomDescription}
                  </p>
                  <div className="pt-2 flex flex-wrap items-center gap-2.5">
                    <TrackedLink
                      href={conversion.primaryCta.href}
                      eventName="begin_buyback_inquiry"
                      eventParams={{
                        location: "guide_bottom_sell",
                        slug: article.slug,
                      }}
                      className="hb-btn-accent min-h-[44px] rounded-full px-5 py-2.5 text-hb-sm [touch-action:manipulation]"
                    >
                      <span>{conversion.primaryCta.label}</span>
                      <Icon d={ICON.arrow} className="w-4 h-4" />
                    </TrackedLink>
                    <TrackedExternalLink
                      href={STORE.kakaoChat}
                      target="_blank"
                      rel="noopener noreferrer"
                      eventName="click_kakao_consult"
                      eventParams={{
                        location: "guide_bottom_sell",
                        slug: article.slug,
                      }}
                      className="hb-btn-kakao min-h-[44px] rounded-full px-4 py-2.5 text-hb-sm [touch-action:manipulation]"
                    >
                      <Icon d={ICON.chat} className="w-4 h-4" />
                      <span>카톡으로 사진 보내기</span>
                    </TrackedExternalLink>
                    <TrackedLink
                      href={conversion.secondaryCta.href}
                      eventName="begin_buy_inquiry"
                      eventParams={{
                        location: "guide_bottom_sell_gallery",
                        slug: article.slug,
                      }}
                      className="hb-btn-outline min-h-[44px] rounded-full px-4 py-2.5 text-hb-sm [touch-action:manipulation]"
                    >
                      <span>{conversion.secondaryCta.label}</span>
                    </TrackedLink>
                  </div>
                </div>
                <div className="relative aspect-[16/10] lg:aspect-auto lg:h-full lg:col-span-5 bg-hb-ink">
                  <Image
                    src="/images/guide/photos/appliance-buyback-no-deduction-guide.jpg"
                    alt="가전 정면과 명판을 촬영해 방문 매입 견적을 확인하는 현장 참고 사진"
                    fill
                    sizes="(max-width: 1024px) 100vw, 440px"
                    referrerPolicy="no-referrer"
                    className="object-cover"
                  />
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-hb-border bg-white p-5 sm:p-8 shadow-2xs space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-hb-border">
                <div className="space-y-1.5">
                  <h2 className="font-display text-hb-lg sm:text-hb-xl font-bold text-hb-ink leading-snug [text-wrap:balance]">
                    {conversion.bottomHeading}
                  </h2>
                  <p className="max-w-[60ch] text-hb-sm text-hb-text-secondary leading-[1.65] [text-wrap:pretty]">
                    {conversion.bottomDescription}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <TrackedLink
                    href={conversion.primaryCta.href}
                    eventName="begin_buy_inquiry"
                    eventParams={{
                      location: "guide_bottom_buy_primary",
                      slug: article.slug,
                    }}
                    className="hb-btn-primary min-h-[40px] rounded-full px-4 py-2 text-hb-xs sm:text-hb-sm [touch-action:manipulation]"
                  >
                    <span>{conversion.primaryCta.label}</span>
                    <Icon d={ICON.arrow} className="w-4 h-4 text-hb-orange-light" />
                  </TrackedLink>
                  <TrackedLink
                    href={conversion.secondaryCta.href}
                    eventName={
                      conversion.secondaryCta.href.includes("type=bulk")
                        ? "begin_bulk_inquiry"
                        : "begin_buy_inquiry"
                    }
                    eventParams={{
                      location: "guide_bottom_buy_secondary",
                      slug: article.slug,
                    }}
                    className="hb-btn-outline min-h-[40px] rounded-full px-4 py-2 text-hb-xs sm:text-hb-sm [touch-action:manipulation]"
                  >
                    <span>{conversion.secondaryCta.label}</span>
                  </TrackedLink>
                </div>
              </div>

              {recommendedProducts.length > 0 ? (
                <div className="hb-product-grid hb-product-grid-minimal grid grid-cols-2 md:grid-cols-4">
                  {recommendedProducts.map((product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      variant="minimal"
                    />
                  ))}
                </div>
              ) : (
                <div className="rounded-xl border border-hb-border bg-hb-canvas p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <p className="text-hb-sm text-hb-text-secondary">
                    전시장 보유 재고는 판매 제품 전체보기에서 확인하실 수 있습니다.
                  </p>
                  <Link
                    href={bridge.galleryHref}
                    className="hb-btn-primary min-h-[40px] rounded-full px-4 py-2 text-hb-sm shrink-0 [touch-action:manipulation]"
                  >
                    <span>전체 매물 보러가기</span>
                  </Link>
                </div>
              )}
            </div>
          )}
        </section>
      </main>

      <SiteFooter />
      <MobileCtaBar
        primaryActionLabel={conversion.mobilePrimaryLabel}
        primaryActionHref={conversion.mobilePrimaryHref}
        kakaoLabel={conversion.mobileKakaoLabel}
        accentPrimary={conversion.intent === "sell"}
      />
    </div>
  );
}
