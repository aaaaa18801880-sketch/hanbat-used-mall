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
import { type GuideStatsMap } from "../../lib/guide-stats";
import { hasGuideInteractiveTool } from "../../lib/guides/tool-slugs";
import { ICON, Icon } from "../../lib/icons";

const PAGE_SIZE = 12;

function GuideCard({
  article,
  eager = false,
}: {
  article: GuideBoardSummaryItem;
  eager?: boolean;
}) {
  const hasTool = hasGuideInteractiveTool(article.slug);

  return (
    <li className="h-full">
      <Link
        href={`/guide/${article.slug}`}
        className="group flex h-full flex-col overflow-hidden rounded-2xl border border-[#E6E1D6] bg-white transition-[border-color,transform] duration-200 hover:-translate-y-0.5 hover:border-[#141A23] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141A23]"
      >
        <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#F3EFE7] border-b border-[#ECE7DC]">
          <GuideThumbnailImage
            src={article.thumbnailSrc}
            alt={article.thumbnailAlt}
            fill
            priority={eager}
            loading={eager ? "eager" : undefined}
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 380px"
            baseQuality={85}
            className="object-cover object-center transition-transform duration-300 group-hover:scale-[1.03]"
          />
        </div>

        <div className="flex flex-1 flex-col p-4 sm:p-5">
          <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-hb-xs text-[#64748B]">
            <span className="font-semibold text-[#C84312]">
              {article.category}
            </span>
            <span aria-hidden="true" className="text-[#CBD2DC]">
              ·
            </span>
            <span className="font-mono tabular-nums">
              {article.readMinutes}분
            </span>
            {hasTool && (
              <>
                <span aria-hidden="true" className="text-[#CBD2DC]">
                  ·
                </span>
                <span className="font-semibold text-[#0F766E]">계산기</span>
              </>
            )}
          </div>

          <h2 className="mt-2 text-hb-base font-bold leading-[1.4] tracking-[-0.02em] text-[#141A23] break-keep [text-wrap:balance] transition-colors group-hover:text-[#C84312] line-clamp-2">
            {article.title}
          </h2>

          <p className="mt-1.5 line-clamp-2 text-hb-xs sm:text-hb-sm leading-[1.6] text-[#4E5968] break-keep">
            {article.summary}
          </p>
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
      className="mt-8 flex items-center justify-center gap-1.5"
    >
      <button
        type="button"
        onClick={() => onPageChange(currentPage - 1)}
        disabled={currentPage <= 1}
        aria-label="이전 페이지"
        className="w-9 h-9 flex items-center justify-center rounded-lg border border-[#E6E1D6] bg-white text-[#334155] hover:border-[#141A23] disabled:opacity-30 transition-colors"
      >
        <Icon d={ICON.left} className="w-4 h-4" />
      </button>

      {buildGuidePageWindow(currentPage, totalPages).map((item, idx) =>
        item === "…" ? (
          <span key={`e-${idx}`} className="w-6 text-center text-[#94A3B8]">
            …
          </span>
        ) : (
          <button
            key={item}
            type="button"
            onClick={() => onPageChange(item)}
            aria-current={item === currentPage ? "page" : undefined}
            className={`w-9 h-9 rounded-lg text-hb-sm font-semibold tabular-nums transition-colors ${
              item === currentPage
                ? "bg-[#141A23] text-white"
                : "border border-[#E6E1D6] bg-white text-[#334155] hover:border-[#141A23]"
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
        className="w-9 h-9 flex items-center justify-center rounded-lg border border-[#E6E1D6] bg-white text-[#334155] hover:border-[#141A23] disabled:opacity-30 transition-colors"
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
      {/* 단일 카테고리 탭 + 검색 + 정렬 바 */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5 mb-6 border-b border-[#E6E1D6] pb-3">
        <div
          className="flex items-center gap-5 sm:gap-6 overflow-x-auto scrollbar-none"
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
                className={`relative pb-2 text-hb-xs sm:text-hb-sm font-bold whitespace-nowrap transition-colors shrink-0 cursor-pointer ${
                  active
                    ? "text-[#141A23]"
                    : "text-[#64748B] hover:text-[#141A23]"
                }`}
              >
                {category}
                <span
                  className={`ml-1.5 font-mono text-hb-xs tabular-nums ${
                    active ? "text-[#C84312]" : "text-[#94A3B8]"
                  }`}
                >
                  {categoryCounts[category] ?? 0}
                </span>
                <span
                  aria-hidden="true"
                  className={`absolute inset-x-0 bottom-0 h-[2px] bg-[#141A23] transition-opacity ${
                    active ? "opacity-100" : "opacity-0"
                  }`}
                />
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="relative flex-1 lg:w-[220px]">
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => handleSearchChange(e.target.value)}
              placeholder="제목·키워드 검색"
              aria-label="정보 검색"
              className="h-10 w-full rounded-xl border border-[#DDD7CA] bg-white pl-9 pr-8 text-hb-sm text-[#141A23] placeholder:text-[#64748B] focus:border-[#141A23] focus:outline-none transition-colors"
            />
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[#64748B] pointer-events-none">
              <Icon d={ICON.search} className="w-4 h-4" />
            </span>
            {searchQuery.trim() !== "" && (
              <button
                type="button"
                onClick={() => handleSearchChange("")}
                aria-label="검색어 지우기"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#64748B] hover:text-[#141A23]"
              >
                <Icon d={ICON.close} className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div
            role="group"
            aria-label="정렬 방식"
            className="inline-flex items-center rounded-xl border border-[#DDD7CA] bg-white p-0.5 shrink-0"
          >
            <button
              type="button"
              aria-pressed={sortMode === "recommended"}
              onClick={() => handleSortChange("recommended")}
              className={`h-9 rounded-lg px-2.5 text-hb-xs font-semibold whitespace-nowrap transition-colors ${
                sortMode === "recommended"
                  ? "bg-[#141A23] text-white"
                  : "text-[#64748B] hover:text-[#141A23]"
              }`}
            >
              추천순
            </button>
            <button
              type="button"
              aria-pressed={sortMode === "popular"}
              onClick={() => handleSortChange("popular")}
              className={`h-9 rounded-lg px-2.5 text-hb-xs font-semibold whitespace-nowrap transition-colors ${
                sortMode === "popular"
                  ? "bg-[#141A23] text-white"
                  : "text-[#64748B] hover:text-[#141A23]"
              }`}
            >
              인기순
            </button>
          </div>
        </div>
      </div>

      {/* 정보 글 그리드 */}
      <section
        id="guide-board-list"
        ref={listTopRef}
        aria-label="정보 글 목록"
        className="scroll-mt-24"
      >
        {filteredArticles.length === 0 ? (
          <div className="rounded-2xl border border-[#E6E1D6] bg-white px-5 py-16 text-center">
            <p className="text-hb-base font-bold text-[#141A23]">
              검색 결과가 없습니다.
            </p>
            <p className="mt-1 text-hb-sm text-[#64748B]">
              다른 검색어로 찾아보시거나 필터를 초기화해 주세요.
            </p>
            <button
              type="button"
              onClick={resetAllFilters}
              className="hb-btn-outline mt-5 h-10 px-5 text-hb-sm"
            >
              필터 초기화
            </button>
          </div>
        ) : (
          <>
            <ul className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {pagedArticles.map((article, idx) => (
                <GuideCard
                  key={article.slug}
                  article={article}
                  eager={safePage === 1 && idx < 3}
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
