// 파일 경로: components/home/home-guide-showcase.tsx
"use client";

import React from "react";
import Link from "next/link";
import { Icon, ICON } from "../../lib/icons";
import { trackEvent } from "../../lib/site";
import { ScrollReveal } from "../motion/showroom-motion";

export interface HomeGuidePreviewItem {
  slug: string;
  category: string;
  title: string;
  summary: string;
  readMinutes: number;
  priorityRole?: string;
  heroImageSrc?: string | null;
  heroImageAlt?: string;
  hasTool?: boolean;
}

function resolveGuideHomeThumbUrls(thumbnailSrc?: string | null): {
  src400: string;
  src760: string;
} | null {
  if (!thumbnailSrc) return null;
  const match = thumbnailSrc.match(
    /^\/images\/guide\/photos\/([^/?#]+)\.(?:jpg|jpeg|png|webp)$/i
  );
  if (!match?.[1]) return null;
  const base = match[1];
  return {
    src400: `/images/guide/thumbs/${base}-400w.webp`,
    src760: `/images/guide/thumbs/${base}-760w.webp`,
  };
}

export function HomeGuideShowcase({
  guides,
  totalCount,
}: {
  guides: HomeGuidePreviewItem[];
  totalCount: number;
}) {
  if (!guides || guides.length === 0) return null;

  const compactGuides = guides.slice(0, 3);

  return (
    <section
      id="home-guide-section"
      aria-labelledby="home-guide-heading"
      className="hb-section-deferred-compact border-b border-hb-border bg-white py-14 sm:py-20"
    >
      <div className="hb-container">
        <ScrollReveal>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between pb-5 border-b border-hb-border">
            <div className="min-w-0">
              <h2
                id="home-guide-heading"
                className="text-hb-2xl sm:text-hb-3xl font-bold leading-[1.2] tracking-[-0.032em] text-hb-ink break-keep [text-wrap:balance]"
              >
                구매 전 확인하면 좋은{" "}
                <span className="hb-heading-accent">정보게시판</span>
              </h2>
            </div>

            <Link
              href="/guide"
              onClick={() =>
                trackEvent("click_guide_tool_action", {
                  location: "home_guide_showcase_all",
                })
              }
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-hb-ink hover:bg-hb-navy-hover text-white px-4 text-hb-xs sm:text-hb-sm font-semibold transition-colors shrink-0 self-start sm:self-auto whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink focus-visible:ring-offset-2 [touch-action:manipulation]"
            >
              <span>정보 게시판 전체 보기 ({totalCount}편)</span>
              <Icon d={ICON.arrow} className="h-3.5 w-3.5 text-white/80" />
            </Link>
          </div>
        </ScrollReveal>

        {/* 3열 비주얼 에디토리얼 카드 (/guide 게시판과 동일한 16:9 실사 썸네일 톤 통일) */}
        <div className="mt-7 grid grid-cols-1 md:grid-cols-3 gap-5">
          {compactGuides.map((article, index) => {
            const preScaled = resolveGuideHomeThumbUrls(article.heroImageSrc);
            const fallbackSrc = article.heroImageSrc ?? null;

            return (
              <ScrollReveal
                key={article.slug}
                delayMs={index * 75}
                variant="up"
                className="flex"
              >
                <Link
                  href={`/guide/${article.slug}`}
                  prefetch={false}
                  className="group flex w-full flex-col overflow-hidden rounded-xl border border-hb-border bg-white shadow-2xs transition-[transform,box-shadow,border-color] duration-200 hover:-translate-y-0.5 hover:border-hb-border-strong hover:shadow-card-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink focus-visible:ring-offset-2 [touch-action:manipulation]"
                >
                  {fallbackSrc && (
                    <div className="relative aspect-[16/9] w-full overflow-hidden border-b border-hb-border bg-hb-canvas">
                      {preScaled ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={preScaled.src760}
                          srcSet={`${preScaled.src400} 400w, ${preScaled.src760} 760w`}
                          sizes="(max-width: 768px) 100vw, 440px"
                          alt={article.heroImageAlt || article.title}
                          width={760}
                          height={428}
                          loading="lazy"
                          decoding="async"
                          referrerPolicy="no-referrer"
                          onError={(e) => {
                            const img = e.currentTarget;
                            if (img.dataset.fallbackApplied) return;
                            img.dataset.fallbackApplied = "1";
                            img.removeAttribute("srcset");
                            img.src = fallbackSrc;
                          }}
                          className="h-full w-full object-cover object-center transition-transform duration-300 ease-out group-hover:scale-[1.03]"
                        />
                      ) : (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={fallbackSrc}
                          alt={article.heroImageAlt || article.title}
                          loading="lazy"
                          decoding="async"
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover object-center transition-transform duration-300 ease-out group-hover:scale-[1.03]"
                        />
                      )}
                    </div>
                  )}

                  <div className="flex flex-1 flex-col justify-between p-5 sm:p-6">
                    <div>
                      <div className="flex items-center justify-between gap-2 text-hb-xs">
                        <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 font-semibold text-hb-text-muted">
                          <span className="text-hb-brand-text font-bold">
                            {article.category}
                          </span>
                          {article.hasTool && (
                            <>
                              <span
                                className="text-hb-border-strong"
                                aria-hidden="true"
                              >
                                ·
                              </span>
                              <span className="font-bold text-hb-trust">
                                계산기 포함
                              </span>
                            </>
                          )}
                        </div>
                        <span className="font-mono text-hb-xs font-bold text-hb-text-muted tabular-nums shrink-0">
                          {article.readMinutes}분
                        </span>
                      </div>

                      <h3 className="mt-2.5 text-hb-base sm:text-hb-lg font-bold tracking-[-0.024em] text-hb-ink group-hover:text-hb-brand-text transition-colors leading-[1.36] line-clamp-2 break-keep">
                        {article.title}
                      </h3>
                      <p className="mt-2 text-hb-xs sm:text-hb-sm text-hb-text-secondary leading-[1.6] line-clamp-2 break-keep">
                        {article.summary}
                      </p>
                    </div>

                    <div className="mt-5 pt-3.5 border-t border-hb-border flex items-center justify-end text-hb-xs sm:text-hb-sm">
                      <span className="inline-flex items-center gap-1 font-bold text-hb-ink group-hover:text-hb-brand-text transition-colors">
                        <span>자세히 보기</span>
                        <Icon
                          d={ICON.right}
                          className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                        />
                      </span>
                    </div>
                  </div>
                </Link>
              </ScrollReveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
