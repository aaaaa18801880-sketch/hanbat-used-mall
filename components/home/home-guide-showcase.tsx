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
      className="hb-section-deferred-compact border-b border-hb-border bg-hb-canvas py-14 sm:py-20"
    >
      <div className="hb-container">
        <ScrollReveal>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="min-w-0">
              <p className="mb-2 inline-flex items-center gap-2 text-hb-xs font-bold tracking-[0.04em] text-hb-brand-text">
                <span aria-hidden="true" className="h-[1px] w-4 shrink-0 bg-hb-brand" />
                <span>가전 · 전기 · 설치 현장 백과 ({totalCount}편)</span>
              </p>
              <h2
                id="home-guide-heading"
                className="text-hb-2xl sm:text-hb-3xl font-extrabold leading-[1.2] tracking-[-0.032em] text-hb-ink break-keep [text-wrap:balance]"
              >
                구매 전 확인하면 좋은 정보게시판
              </h2>
            </div>

            <Link
              href="/guide"
              onClick={() =>
                trackEvent("click_guide_tool_action", {
                  location: "home_guide_showcase_all",
                })
              }
              className="hb-btn-primary hb-btn-pill min-h-[44px] h-11 px-5 text-hb-xs sm:text-hb-sm font-bold shrink-0 self-start sm:self-auto whitespace-nowrap [touch-action:manipulation]"
            >
              <span>정보 게시판 전체 보기 ({totalCount}편)</span>
              <Icon d={ICON.arrow} className="h-4 w-4 text-hb-orange-light" />
            </Link>
          </div>
        </ScrollReveal>

        {/* 3열 아키텍처 헤어라인 브로드시트 (반복 카드 박스 제거) */}
        <div className="mt-8 grid grid-cols-1 md:grid-cols-3 border-y border-hb-ink/15 divide-y md:divide-y-0 md:divide-x divide-hb-border bg-white">
          {compactGuides.map((article, index) => (
            <ScrollReveal
              key={article.slug}
              delayMs={index * 75}
              variant="up"
              className="flex"
            >
              <Link
                href={`/guide/${article.slug}`}
                prefetch={false}
                className="group relative flex w-full flex-col justify-between p-6 sm:p-8 hover:bg-hb-canvas/60 transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-hb-ink [touch-action:manipulation]"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-hb-xs">
                    <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 font-semibold text-hb-text-muted">
                      <span className="text-hb-brand-text font-bold">
                        {article.category}
                      </span>
                      {article.hasTool && (
                        <>
                          <span className="text-hb-border-strong" aria-hidden="true">
                            ·
                          </span>
                          <span className="font-bold text-hb-trust">
                            계산기 포함
                          </span>
                        </>
                      )}
                    </div>
                    <span className="font-mono text-hb-xs font-bold text-hb-text-muted tabular-nums shrink-0">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                  </div>

                  <h3 className="mt-3.5 text-hb-lg sm:text-hb-xl font-extrabold tracking-[-0.024em] text-hb-ink group-hover:text-hb-brand-text transition-colors leading-[1.32] line-clamp-2 break-keep">
                    {article.title}
                  </h3>
                  <p className="mt-3 text-hb-sm text-hb-text-secondary leading-[1.62] line-clamp-2 break-keep">
                    {article.summary}
                  </p>
                </div>

                <div className="mt-7 pt-4 border-t border-hb-border flex items-center justify-between text-hb-xs sm:text-hb-sm">
                  <span className="font-mono font-semibold text-hb-text-muted tabular-nums">
                    {article.readMinutes}분 읽기
                  </span>
                  <span className="inline-flex items-center gap-1 font-bold text-hb-ink group-hover:text-hb-brand-text transition-colors">
                    <span>읽어보기</span>
                    <Icon
                      d={ICON.right}
                      className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                    />
                  </span>
                </div>
              </Link>
            </ScrollReveal>
          ))}
        </div>
      </div>
    </section>
  );
}
