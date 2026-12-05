// 파일 경로: app/guide/[slug]/page.tsx
import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { supabase } from "../../../lib/supabase";
import {
  STORE,
  isProductPendingReview,
  isProductSold,
  PRODUCT_STATUS,
  normalizeProductCategory,
  telHref,
  toProductCardSummary,
} from "../../../lib/site";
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
import {
  computeTopGuideRanks,
  fetchGuideStatsMap,
} from "../../../lib/guide-stats";
import { resolveGuideThumbnail } from "../../../lib/guides/thumbnails";
import { getGuideConversionContext } from "../../../lib/guides/conversion";
import { GuideShareButton } from "../../../components/guide/guide-share-button";
import { GuideThumbnailImage } from "../../../components/guide/guide-thumbnail-image";

export const revalidate = 1800; // 30분 ISR로 실시간 추천 매물 최신 유지

async function fetchGuideRecommendedProducts(
  categories: readonly string[],
  limit = 4
): Promise<ProductItem[]> {
  try {
    const { data, error } = await supabase
      .from("products")
      .select(
        "id, title, category, description, image_url, price, status, condition_grade, views, created_at"
      )
      .neq("category", "배송인증")
      .neq("status", "판매완료")
      .neq("status", PRODUCT_STATUS.PENDING_REVIEW)
      .order("created_at", { ascending: false })
      .limit(24);

    if (error || !data) {
      return [];
    }

    const activeItems = (data as ProductItem[]).filter(
      (item) => !isProductSold(item.status) && !isProductPendingReview(item.status)
    );

    const picked: ProductItem[] = [];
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

    return picked.map(toProductCardSummary);
  } catch {
    return [];
  }
}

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

  return {
    title: article.title,
    description: article.summary,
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
      description: article.summary,
      publishedTime: article.updatedAt,
      modifiedTime: article.updatedAt,
      images: [
        {
          url: `${STORE.url}${resolvedThumb.src}`,
          width: 1376,
          height: 768,
          alt: resolvedThumb.alt,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: `${article.title} | ${STORE.name}`,
      description: article.summary,
      images: [`${STORE.url}${resolvedThumb.src}`],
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
    fetchGuideRecommendedProducts(recommendedCategories, 4),
    fetchGuideStatsMap(),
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

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Article",
        headline: article.title,
        description: article.summary,
        keywords: article.keywords.join(", "),
        image: [articleImageUrl],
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

      <main id="main-content" className="flex-1 pb-24 lg:pb-16">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
        />

        {/* 상단 아티클 헤더 (에디토리얼 리딩 폭 맞춤) */}
        <header className="border-b border-hb-border bg-white">
          <div className="mx-auto w-full max-w-[1080px] px-4 sm:px-6 lg:px-8 py-7 sm:py-10">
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

            <div className="max-w-[70ch]">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                <div className="flex flex-wrap items-center gap-3 text-hb-xs font-semibold text-hb-text-muted">
                  <span className="font-bold text-hb-ink">
                    {article.category}
                  </span>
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

              <h1 className="hb-fluid-h1 text-hb-ink">{article.title}</h1>

              <p className="mt-4 max-w-[64ch] text-hb-base sm:text-hb-lg text-hb-text-secondary leading-[1.72] [text-wrap:pretty]">
                {article.summary}
              </p>
            </div>
          </div>
        </header>

        {/* 본문(66ch 리딩 컬럼) + 우측 보조 레일 */}
        <div className="mx-auto w-full max-w-[1080px] px-4 sm:px-6 lg:px-8 pt-8 sm:pt-10 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_292px] gap-10 lg:gap-12 items-start">
          {/* 왼쪽 본문 컬럼 (가독성 높은 화이트 에디토리얼 시트) */}
          <article className="min-w-0 max-w-[68ch] space-y-9 rounded-2xl border border-hb-border bg-white p-5 sm:p-8 shadow-2xs">
            <div className="rounded-xl bg-hb-canvas overflow-hidden border border-hb-border">
              <GuideThumbnailImage
                src={resolvedThumb.src}
                alt={resolvedThumb.alt}
                width={1280}
                height={720}
                sizes="(max-width: 1024px) 100vw, 760px"
                baseQuality={85}
                fetchPriority="high"
                loading="eager"
                className="w-full aspect-video object-cover block"
              />
            </div>

            {/* 핵심 기준 3가지 (무박스 서피스 대비 요약 블록) */}
            {article.keyPoints.length > 0 && (
              <div className="rounded-xl bg-hb-canvas border border-hb-border px-5 py-4 sm:px-6 sm:py-5 space-y-2.5">
                <p className="hb-eyebrow text-hb-brand-text">
                  핵심 요약 3가지
                </p>
                <ol className="space-y-2.5 text-hb-sm sm:text-hb-base text-hb-ink leading-[1.68]">
                  {article.keyPoints.map((point, kpIdx) => (
                    <li key={kpIdx} className="flex items-start gap-2.5">
                      <span className="font-bold text-hb-brand-text tabular-nums shrink-0">
                        {kpIdx + 1}.
                      </span>
                      <span className="font-medium break-keep [text-wrap:pretty]">
                        {point}
                      </span>
                    </li>
                  ))}
                </ol>
              </div>
            )}

            {/* 본문 목차 (알약 칩 대신 간결한 앵커 목록) */}
            {article.sections.length > 2 && (
              <nav
                aria-label="본문 목차"
                className="border-y border-hb-border py-4 space-y-2"
              >
                <p className="text-hb-xs font-bold text-hb-text-muted">
                  이 글의 순서
                </p>
                <ol className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5">
                  {article.sections.map((section, idx) => (
                    <li key={section.heading}>
                      <a
                        href={`#section-${idx + 1}`}
                        className="group inline-flex items-baseline gap-2 text-hb-sm font-semibold text-hb-text-secondary hover:text-hb-brand-text transition-colors py-0.5 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink"
                      >
                        <span className="text-hb-xs font-bold text-hb-text-muted group-hover:text-hb-brand-text tabular-nums shrink-0">
                          {idx + 1}.
                        </span>
                        <span className="line-clamp-1">{section.heading}</span>
                      </a>
                    </li>
                  ))}
                </ol>
              </nav>
            )}

            {/* 본문 섹션들 */}
            <div className="space-y-10 sm:space-y-12">
              {article.sections.map((section, sectionIdx) => {
                const tableCaptionId = `guide-table-${article.slug}-${sectionIdx}`;
                return (
                <React.Fragment key={section.heading}>
                <section
                  id={`section-${sectionIdx + 1}`}
                  className="scroll-mt-24 space-y-4 pt-8 border-t border-hb-border first:border-t-0 first:pt-0"
                >
                  <h2 className="text-hb-xl sm:text-hb-2xl font-bold text-hb-ink leading-[1.35] tracking-[-0.02em] break-keep [text-wrap:balance]">
                    {section.heading}
                  </h2>

                  <div className="space-y-4 max-w-[64ch] text-hb-base sm:text-hb-lg text-hb-ink leading-[1.82]">
                    {section.paragraphs.map((p, idx) => (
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
                      className="my-5 overflow-x-auto rounded-xl border border-hb-border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink"
                    >
                      <table className="w-full min-w-[440px] border-collapse text-left text-hb-xs sm:text-hb-sm">
                        <caption
                          id={tableCaptionId}
                          className="bg-hb-canvas px-3.5 py-2.5 text-left text-hb-xs font-bold text-hb-text-secondary border-b border-hb-border"
                        >
                          {section.table.caption}
                        </caption>
                        <thead>
                          <tr className="bg-hb-canvas border-b border-hb-border">
                            {section.table.headers.map((header) => (
                              <th
                                key={header}
                                scope="col"
                                className="px-3.5 py-3 font-bold text-hb-ink [text-wrap:balance]"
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
                              className="hover:bg-hb-canvas transition-colors"
                            >
                              {row.map((cell, cIdx) => (
                                <td
                                  key={cIdx}
                                  className={`px-3.5 py-3.5 align-top leading-[1.62] break-keep ${
                                    cIdx === 0
                                      ? "font-bold text-hb-ink min-w-[110px]"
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
                    <ul className="space-y-3 max-w-[64ch] text-hb-base text-hb-text-secondary leading-[1.75]">
                      {section.bullets.map((bullet, bIdx) => (
                        <li
                          key={bIdx}
                          className="flex items-start gap-2.5 [text-wrap:pretty]"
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
                    <div className="rounded-xl bg-hb-canvas border border-hb-border px-5 py-4 sm:px-6 sm:py-5 space-y-2.5">
                      <p className="text-hb-sm sm:text-hb-base font-bold text-hb-ink">
                        {section.tip.title}
                      </p>
                      <ul className="space-y-2 text-hb-sm sm:text-hb-base text-hb-text-secondary leading-[1.7]">
                        {section.tip.items.map((item, tIdx) => (
                          <li
                            key={tIdx}
                            className="flex items-start gap-2 [text-wrap:pretty]"
                          >
                            <span className="font-bold text-hb-text-muted shrink-0">
                              ·
                            </span>
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </section>
                {sectionIdx === 0 && hasGuideInteractiveTool(article.slug) && (
                  <GuideInteractiveTool slug={article.slug} />
                )}
                </React.Fragment>
                );
              })}
            </div>

            {/* 조회수 및 도움됐어요 피드백 */}
            <GuideEngagementPanel slug={article.slug} initialStat={guideStat} />

            {/* 하단 맞춤 행동 유도 */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5">
                {article.ctas.map((cta) => (
                  <Link
                    key={cta.href + cta.label}
                    href={cta.href}
                    className={`min-h-[44px] px-4 py-2.5 text-hb-sm [touch-action:manipulation] ${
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

            {/* 하단 참고 출처 및 정보 검증 안내 (접힘형 세부 안내로 본문 끝 시선 피로 완화) */}
            {article.verification && (
              <details className="rounded-xl bg-hb-canvas border border-hb-border px-4 py-3.5 text-hb-xs text-hb-text-secondary">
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
                    className="group rounded-xl border border-hb-border bg-hb-canvas p-4 hover:bg-hb-warm hover:border-hb-border-strong transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation]"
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
                    className="group rounded-xl border border-hb-border bg-hb-canvas p-4 hover:bg-hb-warm hover:border-hb-border-strong transition-colors sm:text-right focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation]"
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

          {/* 오른쪽 사이드바: 주제 맞춤 전환 데스크 + 연관 글 */}
          <aside className="space-y-6 lg:sticky lg:top-24">
            <div className="rounded-2xl border border-hb-border bg-white p-5 shadow-2xs space-y-3">
              <p className="hb-eyebrow text-hb-brand-text">
                {conversion.eyebrow}
              </p>
              <h2 className="text-hb-base sm:text-hb-lg font-bold text-hb-ink leading-snug break-keep [text-wrap:balance]">
                {conversion.sidebarTitle}
              </h2>
              <p className="text-hb-xs sm:text-hb-sm text-hb-text-secondary leading-[1.6] break-keep [text-wrap:pretty]">
                {conversion.sidebarDesc}
              </p>
              <div className="flex flex-col gap-2 pt-1">
                <Link
                  href={conversion.primaryCta.href}
                  className="hb-btn-primary min-h-[42px] px-4 py-2 text-hb-sm [touch-action:manipulation]"
                >
                  <Icon
                    d={conversion.intent === "sell" ? ICON.pen : ICON.bag}
                    className="w-4 h-4 text-hb-orange-light"
                  />
                  <span>{conversion.primaryCta.label}</span>
                </Link>
                <a
                  href={STORE.kakaoChat}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hb-btn-kakao min-h-[42px] px-4 py-2 text-hb-sm [touch-action:manipulation]"
                >
                  <Icon d={ICON.chat} className="w-4 h-4" />
                  <span>{conversion.mobileKakaoLabel}</span>
                </a>
                <a
                  href={telHref(STORE.tel)}
                  className="hb-btn-outline min-h-[40px] bg-hb-canvas px-4 py-2 text-hb-sm font-mono font-bold tabular-nums [touch-action:manipulation]"
                >
                  <Icon d={ICON.phone} className="w-4 h-4 text-hb-brand-text" />
                  <span>{STORE.tel}</span>
                </a>
              </div>
              <p className="pt-2.5 border-t border-hb-border text-hb-xs text-hb-text-muted leading-relaxed break-keep">
                {conversion.kakaoTip}
              </p>
            </div>

            <div className="rounded-2xl border border-hb-border bg-white p-5 shadow-2xs space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-hb-sm font-bold text-hb-ink">
                  함께 보면 좋은 글
                </h2>
                <Link
                  href="/guide"
                  className="text-hb-xs font-bold text-hb-brand-text hover:underline underline-offset-2 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink"
                >
                  전체 {INFO_GUIDE_ARTICLES.length}편 보기
                </Link>
              </div>
              <ul className="divide-y divide-hb-border">
                {relatedArticles.map((item) => {
                  const relThumb = resolveGuideThumbnail(item);
                  return (
                    <li key={item.slug} className="py-3 first:pt-1 last:pb-0">
                      <Link
                        href={`/guide/${item.slug}`}
                        className="group flex items-start gap-3 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink focus-visible:ring-offset-1 [touch-action:manipulation]"
                      >
                        <div className="relative h-12 w-16 shrink-0 overflow-hidden rounded-lg border border-hb-border bg-hb-warm">
                          <GuideThumbnailImage
                            src={relThumb.src}
                            alt={relThumb.alt}
                            fill
                            sizes="64px"
                            baseQuality={80}
                            className="object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                        </div>
                        <div className="min-w-0 flex-1 space-y-0.5">
                          <span className="block text-hb-xs font-semibold text-hb-text-muted">
                            {item.category}
                          </span>
                          <p className="text-hb-xs sm:text-hb-sm font-bold text-hb-ink group-hover:text-hb-brand-text transition-colors leading-snug break-keep line-clamp-2">
                            {item.title}
                          </p>
                        </div>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          </aside>
        </div>

        {/* 검색 유입 → 주제 맞춤 전환 섹션 (매입 의도 가이드 vs 실매물 구매 가이드 분기) */}
        <section
          id="guide-recommended-products"
          aria-label={conversion.intent === "sell" ? "방문 매입 바로 신청" : "관련 실매물 안내"}
          className="mx-auto w-full max-w-[1080px] px-4 sm:px-6 lg:px-8 mt-12 scroll-mt-24"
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
                  <p className="inline-flex items-center gap-1.5 text-hb-xs font-bold text-hb-trust">
                    <Icon d={ICON.shieldCheck} className="w-4 h-4 shrink-0" />
                    <span>{conversion.warrantyNote}</span>
                  </p>
                  <div className="pt-2 flex flex-wrap items-center gap-2.5">
                    <Link
                      href={conversion.primaryCta.href}
                      className="hb-btn-accent min-h-[44px] px-5 py-2.5 text-hb-sm [touch-action:manipulation]"
                    >
                      <span>{conversion.primaryCta.label}</span>
                      <Icon d={ICON.arrow} className="w-4 h-4" />
                    </Link>
                    <a
                      href={STORE.kakaoChat}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hb-btn-kakao min-h-[44px] px-4 py-2.5 text-hb-sm [touch-action:manipulation]"
                    >
                      <Icon d={ICON.chat} className="w-4 h-4" />
                      <span>카톡으로 사진 보내기</span>
                    </a>
                    <Link
                      href={conversion.secondaryCta.href}
                      className="hb-btn-outline min-h-[44px] px-4 py-2.5 text-hb-sm [touch-action:manipulation]"
                    >
                      <span>{conversion.secondaryCta.label}</span>
                    </Link>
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
              <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-hb-border">
                <div className="space-y-1.5">
                  <span className="hb-eyebrow">{conversion.eyebrow}</span>
                  <h2 className="text-hb-xl sm:text-hb-2xl font-bold text-hb-ink leading-snug [text-wrap:balance]">
                    {conversion.bottomHeading}
                  </h2>
                  <p className="max-w-[64ch] text-hb-sm sm:text-hb-base text-hb-text-secondary leading-[1.65] [text-wrap:pretty]">
                    {conversion.bottomDescription}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <Link
                    href={conversion.primaryCta.href}
                    className="hb-btn-primary min-h-[42px] px-4 py-2 text-hb-xs sm:text-hb-sm [touch-action:manipulation]"
                  >
                    <span>{conversion.primaryCta.label}</span>
                    <Icon d={ICON.arrow} className="w-4 h-4 text-hb-orange-light" />
                  </Link>
                  <Link
                    href={conversion.secondaryCta.href}
                    className="hb-btn-outline min-h-[42px] px-4 py-2 text-hb-xs sm:text-hb-sm [touch-action:manipulation]"
                  >
                    <span>{conversion.secondaryCta.label}</span>
                  </Link>
                </div>
              </div>

              {recommendedProducts.length > 0 ? (
                <div className="hb-product-grid grid grid-cols-2 md:grid-cols-4 gap-x-4 gap-y-8 sm:gap-x-5 sm:gap-y-10">
                  {recommendedProducts.map((product) => (
                    <ProductCard key={product.id} product={product} />
                  ))}
                </div>
              ) : (
                <div className="rounded-xl border border-hb-border bg-hb-canvas p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <p className="text-hb-sm text-hb-text-secondary">
                    전시장 실시간 재고는 전체 매물 갤러리에서 확인하실 수 있습니다.
                  </p>
                  <Link
                    href={bridge.galleryHref}
                    className="hb-btn-primary min-h-[40px] px-4 py-2 text-hb-sm shrink-0 [touch-action:manipulation]"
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
