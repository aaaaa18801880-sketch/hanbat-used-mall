// 파일 경로: components/home/home-guide-showcase.tsx
"use client";

import React from "react";
import Link from "next/link";
import { Icon, ICON } from "../../lib/icons";
import { trackEvent } from "../../lib/site";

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
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <span className="hb-eyebrow">
              가전 · 전기 · 설치 현장 백과 ({totalCount}편)
            </span>
            <h2
              id="home-guide-heading"
              className="mt-1.5 text-hb-xl sm:text-hb-2xl font-extrabold leading-[1.24] tracking-[-0.028em] text-hb-ink break-keep [text-wrap:balance]"
            >
              구매·창업 전 꼭 확인하는 실전 가이드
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

        {/* 3열 텍스트 우선 컴팩트 요약 카드 */}
        <div className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-3">
          {compactGuides.map((article) => (
            <Link
              key={article.slug}
              href={`/guide/${article.slug}`}
              className="group flex flex-col justify-between rounded-2xl border border-hb-border bg-white p-4 sm:p-5 shadow-2xs hover:border-hb-ink hover:shadow-card transition-[border-color,box-shadow,transform] duration-150 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink focus-visible:ring-offset-2 [touch-action:manipulation]"
            >
              <div>
                <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-hb-xs font-semibold text-hb-text-muted">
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
                <h3 className="mt-1.5 text-hb-base font-bold text-hb-ink group-hover:text-hb-brand-text transition-colors leading-snug line-clamp-2 break-keep">
                  {article.title}
                </h3>
                <p className="mt-1.5 text-hb-xs text-hb-text-secondary leading-relaxed line-clamp-2 break-keep">
                  {article.summary}
                </p>
              </div>

              <div className="mt-3.5 pt-2.5 border-t border-hb-border flex items-center justify-between text-hb-xs">
                <span className="font-mono font-semibold text-hb-text-muted tabular-nums">
                  {article.readMinutes}분 읽기
                </span>
                <span className="inline-flex items-center gap-1 font-bold text-hb-ink group-hover:text-hb-brand-text transition-colors">
                  <span>읽어보기</span>
                  <Icon
                    d={ICON.right}
                    className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                  />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
