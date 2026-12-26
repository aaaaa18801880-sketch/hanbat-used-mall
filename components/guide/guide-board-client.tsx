"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { GuideThumbnailImage } from "./guide-thumbnail-image";
import {
  INFO_GUIDE_CATEGORY_LIST,
  type GuideBoardSummaryItem,
  type InfoGuideFilterCategory,
} from "../../lib/guides/meta";
import {
  buildGuidePageWindow,
  countGuidesByCategory,
  filterAndSortGuides,
  parseGuideCategoryParam,
  parseGuidePageParam,
  parseGuideSortParam,
  type GuideSortMode,
} from "../../lib/guides/board";
import {
  computeTopGuideRanks,
  type GuideStatsMap,
  type GuideTopRank,
} from "../../lib/guide-stats";
import { hasGuideInteractiveTool } from "../../lib/guides/tool-slugs";
import { ICON, Icon } from "../../lib/icons";

const PAGE_SIZE = 12;

function resolveGuideBoardThumbUrls(thumbnailSrc: string): {
  src400: string;
  src760: string;
} | null {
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

function GuideCard({
  article,
  views = 0,
  topRank,
  eager = false,
}: {
  article: GuideBoardSummaryItem;
  views?: number;
  topRank?: GuideTopRank;
  eager?: boolean;
}) {
  const hasTool = hasGuideInteractiveTool(article.slug);
  const preScaled = resolveGuideBoardThumbUrls(article.thumbnailSrc);

  return (
    <li className="h-full">
      <Link
        href={`/guide/${article.slug}`}
        prefetch={false}
        className="hb-guide-font group flex h-full flex-col overflow-hidden rounded-xl border border-hb-border bg-white shadow-2xs transition-[border-color,box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:border-hb-border-strong hover:shadow-card-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink focus-visible:ring-offset-2 [touch-action:manipulation]"
      >
        <div
          className={`relative aspect-[16/9] w-full overflow-hidden bg-hb-canvas border-b border-hb-border ${
            article.thumbnailKind === "diagram" ? "p-2 sm:p-3" : ""
          }`}
        >
          <div
            className={
              article.thumbnailKind === "diagram"
                ? "relative h-full w-full overflow-hidden rounded-lg border border-hb-border/80 bg-white"
                : "relative h-full w-full overflow-hidden"
            }
          >
            {preScaled ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={article.thumbnailSrc}
                srcSet={`${preScaled.src400} 400w, ${preScaled.src760} 760w, ${article.thumbnailSrc} 1280w`}
                sizes="(max-width: 640px) 100vw, (max-width: 1440px) 48vw, 660px"
                alt={article.thumbnailAlt}
                width={1280}
                height={720}
                loading={eager ? "eager" : "lazy"}
                decoding="async"
                referrerPolicy="no-referrer"
                onError={(e) => {
                  const img = e.currentTarget;
                  if (img.dataset.fallbackApplied) return;
                  img.dataset.fallbackApplied = "1";
                  img.removeAttribute("srcset");
                  img.src = article.thumbnailSrc;
                }}
                className={`h-full w-full ${
                  article.thumbnailKind === "diagram"
                    ? "object-contain bg-white transition-transform duration-300 group-hover:scale-[1.015]"
                    : "object-cover object-center transition-transform duration-300 group-hover:scale-[1.02]"
                }`}
              />
            ) : (
              <GuideThumbnailImage
                src={article.thumbnailSrc}
                alt={article.thumbnailAlt}
                fill
                loading={eager ? "eager" : "lazy"}
                sizes="(max-width: 640px) 100vw, (max-width: 1440px) 48vw, 660px"
                baseQuality={85}
                className={
                  article.thumbnailKind === "diagram"
                    ? "object-contain bg-white transition-transform duration-300 group-hover:scale-[1.015]"
                    : "object-cover object-center transition-transform duration-300 group-hover:scale-[1.02]"
                }
              />
            )}
          </div>
          {topRank && (
            <span className="absolute left-3 top-3 inline-flex h-6 items-center rounded-full bg-hb-ink/85 px-2.5 text-hb-xs font-bold text-white tabular-nums backdrop-blur-sm">
              인기 {topRank}위
            </span>
          )}
        </div>

        <div className="flex flex-1 flex-col justify-between p-5 sm:p-6">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-hb-xs text-hb-text-muted">
              <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                <span className="font-semibold text-hb-brand-text">
                  {article.category}
                </span>
                <span aria-hidden="true" className="text-hb-border-strong">
                  ·
                </span>
                <span className="font-mono tabular-nums">
                  {article.readMinutes}분
                </span>
                {hasTool && (
                  <>
                    <span aria-hidden="true" className="text-hb-border-strong">
                      ·
                    </span>
                    <span className="font-semibold text-hb-trust">계산기</span>
                  </>
                )}
              </div>
              {views > 0 && (
                <span className="font-mono text-hb-xs text-hb-text-muted tabular-nums">
                  조회 {views.toLocaleString()}
                </span>
              )}
            </div>

            <h2 className="mt-2.5 font-display text-hb-base sm:text-hb-xl font-bold leading-[1.36] tracking-[-0.025em] text-hb-ink break-keep [text-wrap:balance] transition-colors group-hover:text-hb-brand-text line-clamp-2">
              {article.title}
            </h2>

            <p className="mt-2 line-clamp-2 text-hb-sm sm:text-hb-base leading-[1.68] text-hb-text-secondary break-keep">
              {article.summary}
            </p>
          </div>
        </div>
      </Link>
    </li>
  );
}

function PaginationBar({
  currentPage,
  totalPages,
  onPageChange,
}: {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}) {
  if (totalPages <= 1) return null;

  return (
    <nav
      aria-label="페이지 이동"
      className="mt-9 flex items-center justify-center gap-1.5"
    >
      <button
        type="button"
        onClick={() => onPageChange(currentPage - 1)}
        disabled={currentPage <= 1}
        aria-label="이전 페이지"
        className="w-9 h-9 flex items-center justify-center rounded-full border border-hb-border bg-white text-hb-text-secondary hover:border-hb-ink hover:text-hb-ink disabled:opacity-30 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink focus-visible:ring-offset-1 [touch-action:manipulation]"
      >
        <Icon d={ICON.left} className="w-4 h-4" />
      </button>

      {buildGuidePageWindow(currentPage, totalPages).map((item, idx) =>
        item === "…" ? (
          <span
            key={`e-${idx}`}
            className="w-6 text-center text-hb-text-muted"
          >
            …
          </span>
        ) : (
          <button
            key={item}
            type="button"
            onClick={() => onPageChange(item)}
            aria-current={item === currentPage ? "page" : undefined}
            className={`w-9 h-9 rounded-full text-hb-sm font-semibold tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink focus-visible:ring-offset-1 [touch-action:manipulation] ${
              item === currentPage
                ? "bg-hb-ink text-white"
                : "border border-hb-border bg-white text-hb-text-secondary hover:border-hb-ink hover:text-hb-ink"
            }`}
          >
            {item}
          </button>
        )
      )}

      <button
        type="button"
        onClick={() => onPageChange(currentPage + 1)}
        disabled={currentPage >= totalPages}
        aria-label="다음 페이지"
        className="w-9 h-9 flex items-center justify-center rounded-full border border-hb-border bg-white text-hb-text-secondary hover:border-hb-ink hover:text-hb-ink disabled:opacity-30 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink focus-visible:ring-offset-1 [touch-action:manipulation]"
      >
        <Icon d={ICON.right} className="w-4 h-4" />
      </button>
    </nav>
  );
}

export function GuideBoardClient({
  articles,
  initialStats = {},
}: {
  articles: readonly GuideBoardSummaryItem[];
  initialStats?: GuideStatsMap;
}) {
  const searchParams = useSearchParams();
  const rawQueryKey = searchParams.toString();

  const [liveStats, setLiveStats] = useState<GuideStatsMap>(initialStats);
  const [sortMode, setSortMode] = useState<GuideSortMode>(() =>
    parseGuideSortParam(searchParams.get("sort"))
  );
  const [selectedCategory, setSelectedCategory] =
    useState<InfoGuideFilterCategory>(() =>
      parseGuideCategoryParam(searchParams.get("category"))
    );
  const [searchQuery, setSearchQuery] = useState(
    () => searchParams.get("q")?.trim() ?? ""
  );
  const [currentPage, setCurrentPage] = useState(() =>
    parseGuidePageParam(searchParams.get("page"))
  );

  const [prevRawQueryKey, setPrevRawQueryKey] = useState(rawQueryKey);
  if (prevRawQueryKey !== rawQueryKey) {
    setPrevRawQueryKey(rawQueryKey);
    setSortMode(parseGuideSortParam(searchParams.get("sort")));
    setSelectedCategory(parseGuideCategoryParam(searchParams.get("category")));
    const nextQ = searchParams.get("q")?.trim() ?? "";
    setSearchQuery((prev) => (prev.trim() === nextQ ? prev : nextQ));
    setCurrentPage(parseGuidePageParam(searchParams.get("page")));
  }

  const listTopRef = useRef<HTMLElement | null>(null);
  const lastRefreshAtRef = useRef<number>(0);

  useEffect(() => {
    let mounted = true;
    const hasInitialStats = Object.keys(initialStats).length > 0;
    if (hasInitialStats && lastRefreshAtRef.current === 0) {
      lastRefreshAtRef.current = Date.now();
    }

    const refreshStats = async () => {
      const now = Date.now();
      if (now - lastRefreshAtRef.current < 15000) return;
      lastRefreshAtRef.current = now;
      try {
        const res = await fetch("/api/guides/engagement");
        if (!res.ok || !mounted) return;
        const data = (await res.json()) as { stats?: GuideStatsMap };
        if (data.stats && mounted) {
          setLiveStats(data.stats);
        }
      } catch {
        // 초기 통계 유지
      }
    };

    if (!hasInitialStats) {
      void refreshStats();
    }
    window.addEventListener("focus", refreshStats);
    return () => {
      mounted = false;
      window.removeEventListener("focus", refreshStats);
    };
  }, [initialStats]);

  const categoryCounts = useMemo(
    () => countGuidesByCategory(articles),
    [articles]
  );

  const topRanks = useMemo(
    () => computeTopGuideRanks(liveStats, 3),
    [liveStats]
  );

  const hasActiveFilter =
    selectedCategory !== "전체" || searchQuery.trim() !== "";

  const filteredArticles = useMemo(
    () =>
      filterAndSortGuides(articles, {
        category: selectedCategory,
        query: searchQuery,
        sortMode,
        stats: liveStats,
      }),
    [articles, selectedCategory, searchQuery, sortMode, liveStats]
  );

  const totalPages = Math.max(
    1,
    Math.ceil(filteredArticles.length / PAGE_SIZE)
  );
  const safePage = Math.min(currentPage, totalPages);
  const pagedArticles = useMemo(() => {
    const startIndex = (safePage - 1) * PAGE_SIZE;
    return filteredArticles.slice(startIndex, startIndex + PAGE_SIZE);
  }, [filteredArticles, safePage]);

  const syncUrlParams = (
    nextCategory: InfoGuideFilterCategory,
    nextQuery: string,
    nextSort: GuideSortMode,
    nextPage: number
  ) => {
    if (typeof window === "undefined") return;
    const url = new URL(window.location.href);
    url.searchParams.delete("view");

    if (nextCategory === "전체") url.searchParams.delete("category");
    else url.searchParams.set("category", nextCategory);

    if (nextQuery.trim()) url.searchParams.set("q", nextQuery.trim());
    else url.searchParams.delete("q");

    if (nextSort === "recommended") url.searchParams.delete("sort");
    else url.searchParams.set("sort", nextSort);

    if (nextPage <= 1) url.searchParams.delete("page");
    else url.searchParams.set("page", String(nextPage));

    window.history.replaceState(null, "", url.toString());
  };

  const handleCategoryChange = (category: InfoGuideFilterCategory) => {
    setSelectedCategory(category);
    setCurrentPage(1);
    syncUrlParams(category, searchQuery, sortMode, 1);
  };

  const handleSortChange = (nextSort: GuideSortMode) => {
    setSortMode(nextSort);
    setCurrentPage(1);
    syncUrlParams(selectedCategory, searchQuery, nextSort, 1);
  };

  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    setCurrentPage(1);
    syncUrlParams(selectedCategory, value, sortMode, 1);
  };

  const handlePageChange = (nextPage: number) => {
    const clamped = Math.max(1, Math.min(totalPages, nextPage));
    if (clamped === safePage) return;
    setCurrentPage(clamped);
    syncUrlParams(selectedCategory, searchQuery, sortMode, clamped);

    const listEl = listTopRef.current;
    if (listEl) {
      const rect = listEl.getBoundingClientRect();
      if (rect.top < 84) {
        const reducedMotion = window.matchMedia(
          "(prefers-reduced-motion: reduce)"
        ).matches;
        listEl.scrollIntoView({
          behavior: reducedMotion ? "auto" : "smooth",
          block: "start",
        });
      }
    }
  };

  const resetAllFilters = () => {
    setSortMode("recommended");
    setSelectedCategory("전체");
    setSearchQuery("");
    setCurrentPage(1);
    if (typeof window !== "undefined") {
      window.history.replaceState(null, "", "/guide");
    }
  };

  return (
    <div>
      {/* 필 카테고리 칩 + 필 검색 + 필 정렬 바 */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5 mb-7">
        <div
          className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0 scrollbar-none"
          role="tablist"
          aria-label="주제별 분류"
        >
          {INFO_GUIDE_CATEGORY_LIST.map((category) => {
            const active = selectedCategory === category;
            return (
              <button
                key={category}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => handleCategoryChange(category)}
                className={`inline-flex h-10 items-center gap-1.5 rounded-full border px-4 text-hb-xs sm:text-hb-sm whitespace-nowrap transition-[background-color,color,border-color,transform] duration-150 active:scale-[0.97] shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation] ${
                  active
                    ? "border-hb-ink bg-hb-ink text-white font-semibold"
                    : "border-hb-border bg-white text-hb-text-secondary font-medium hover:border-hb-ink/35 hover:text-hb-ink"
                }`}
              >
                <span>{category}</span>
                <span
                  className={`font-mono text-hb-xs tabular-nums ${
                    active ? "text-white/75" : "text-hb-text-muted"
                  }`}
                >
                  {categoryCounts[category] ?? 0}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="relative flex-1 lg:w-[228px]">
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => handleSearchChange(e.target.value)}
              placeholder="제목·키워드 검색"
              aria-label="정보 검색"
              className="h-10 w-full rounded-full border border-hb-border bg-hb-canvas/70 pl-10 pr-8 text-hb-sm text-hb-ink placeholder:text-hb-text-muted focus:border-hb-ink focus:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink/15 transition-colors"
            />
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-hb-text-muted pointer-events-none">
              <Icon d={ICON.search} className="w-4 h-4" />
            </span>
            {searchQuery.trim() !== "" && (
              <button
                type="button"
                onClick={() => handleSearchChange("")}
                aria-label="검색어 지우기"
                className="absolute right-2 top-1/2 -translate-y-1/2 grid h-7 w-7 place-items-center rounded-full text-hb-text-muted hover:bg-hb-warm hover:text-hb-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation]"
              >
                <Icon d={ICON.close} className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div
            role="group"
            aria-label="정렬 방식"
            className="inline-flex items-center rounded-full border border-hb-border bg-hb-canvas/70 p-0.5 shrink-0"
          >
            <button
              type="button"
              aria-pressed={sortMode === "recommended"}
              onClick={() => handleSortChange("recommended")}
              className={`h-9 rounded-full px-3.5 text-hb-xs font-semibold whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation] ${
                sortMode === "recommended"
                  ? "bg-hb-ink text-white"
                  : "text-hb-text-muted hover:text-hb-ink"
              }`}
            >
              추천순
            </button>
            <button
              type="button"
              aria-pressed={sortMode === "popular"}
              onClick={() => handleSortChange("popular")}
              className={`h-9 rounded-full px-3.5 text-hb-xs font-semibold whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation] ${
                sortMode === "popular"
                  ? "bg-hb-ink text-white"
                  : "text-hb-text-muted hover:text-hb-ink"
              }`}
            >
              인기순
            </button>
          </div>
        </div>
      </div>

      {hasActiveFilter && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2 text-hb-xs text-hb-text-secondary">
          <p className="tabular-nums">
            <span className="font-bold text-hb-ink">
              {selectedCategory}
            </span>
            {searchQuery.trim() && (
              <>
                {" · "}“<span className="font-bold text-hb-ink">{searchQuery.trim()}</span>”
              </>
            )}
            {" "}검색 결과{" "}
            <span className="font-mono font-bold text-hb-brand-text">
              {filteredArticles.length}편
            </span>
          </p>
          <button
            type="button"
            onClick={resetAllFilters}
            className="font-semibold text-hb-text-muted underline decoration-hb-border-strong underline-offset-4 hover:text-hb-ink transition-colors cursor-pointer"
          >
            필터 초기화
          </button>
        </div>
      )}

      {/* 정보 글 그리드 */}
      <section
        id="guide-board-list"
        ref={listTopRef}
        aria-label="정보 글 목록"
        className="scroll-mt-24"
      >
        {filteredArticles.length === 0 ? (
          <div className="rounded-xl border border-hb-border bg-white shadow-2xs px-5 py-16 text-center">
            <p className="text-hb-base font-bold text-hb-ink">
              검색 결과가 없습니다.
            </p>
            <p className="mt-1 text-hb-sm text-hb-text-muted">
              다른 검색어로 찾아보시거나 필터를 초기화해 주세요.
            </p>
            <button
              type="button"
              onClick={resetAllFilters}
              className="hb-btn-outline mt-5 h-10 rounded-full px-5 text-hb-sm [touch-action:manipulation]"
            >
              필터 초기화
            </button>
          </div>
        ) : (
          <>
            <ul className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:gap-7">
              {pagedArticles.map((article, idx) => (
                <GuideCard
                  key={article.slug}
                  article={article}
                  views={liveStats[article.slug]?.views ?? 0}
                  topRank={topRanks[article.slug]}
                  eager={safePage === 1 && idx < 2}
                />
              ))}
            </ul>

            <PaginationBar
              currentPage={safePage}
              totalPages={totalPages}
              onPageChange={handlePageChange}
            />
          </>
        )}
      </section>
    </div>
  );
}
