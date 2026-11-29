import {
  INFO_GUIDE_CATEGORY_LIST,
  LEGACY_GUIDE_CATEGORY_ALIASES,
  sortGuidesByPriority,
  type GuideBoardSummaryItem,
  type InfoGuideFilterCategory,
} from "./meta";
import {
  computeGuidePopularityScore,
  type GuideStatsMap,
} from "../guide-stats";

export type GuideSortMode = "recommended" | "popular";

export function parseGuideCategoryParam(
  raw: string | null
): InfoGuideFilterCategory {
  if (!raw) return "전체";
  if (
    INFO_GUIDE_CATEGORY_LIST.includes(
      raw as (typeof INFO_GUIDE_CATEGORY_LIST)[number]
    )
  ) {
    return raw as InfoGuideFilterCategory;
  }
  return LEGACY_GUIDE_CATEGORY_ALIASES[raw] ?? "전체";
}

export function parseGuideSortParam(raw: string | null): GuideSortMode {
  return raw === "popular" ? "popular" : "recommended";
}

export function parseGuidePageParam(raw: string | null): number {
  if (!raw) return 1;
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed >= 1 ? parsed : 1;
}

export function countGuidesByCategory(
  articles: readonly Pick<GuideBoardSummaryItem, "category">[]
): Record<InfoGuideFilterCategory, number> {
  const counts = Object.fromEntries(
    INFO_GUIDE_CATEGORY_LIST.map((category) => [category, 0])
  ) as Record<InfoGuideFilterCategory, number>;

  counts["전체"] = articles.length;
  for (const item of articles) {
    counts[item.category] = (counts[item.category] ?? 0) + 1;
  }
  return counts;
}

export function filterAndSortGuides(
  articles: readonly GuideBoardSummaryItem[],
  options: {
    category: InfoGuideFilterCategory;
    query: string;
    sortMode: GuideSortMode;
    stats: GuideStatsMap;
  }
): GuideBoardSummaryItem[] {
  const ordered = sortGuidesByPriority(articles);
  const q = options.query.trim().toLowerCase();

  const matched = ordered.filter((article) => {
    if (options.category !== "전체" && article.category !== options.category) {
      return false;
    }
    if (!q) return true;
    const haystack = `${article.title} ${article.summary} ${article.category} ${article.keywords.join(" ")}`.toLowerCase();
    return haystack.includes(q);
  });

  if (options.sortMode === "recommended") {
    return matched;
  }

  return [...matched].sort((a, b) => {
    const statA = options.stats[a.slug];
    const statB = options.stats[b.slug];
    const scoreA = statA
      ? computeGuidePopularityScore(statA.views, statA.helpfulCount)
      : 0;
    const scoreB = statB
      ? computeGuidePopularityScore(statB.views, statB.helpfulCount)
      : 0;
    if (scoreB !== scoreA) return scoreB - scoreA;
    const helpfulDiff = (statB?.helpfulCount ?? 0) - (statA?.helpfulCount ?? 0);
    if (helpfulDiff !== 0) return helpfulDiff;
    const viewsDiff = (statB?.views ?? 0) - (statA?.views ?? 0);
    if (viewsDiff !== 0) return viewsDiff;
    if (a.priorityTier !== b.priorityTier) {
      return a.priorityTier - b.priorityTier;
    }
    return a.priorityRank - b.priorityRank;
  });
}

export function buildGuidePageWindow(
  current: number,
  total: number
): (number | "…")[] {
  const pages: (number | "…")[] = [];
  for (let p = 1; p <= total; p += 1) {
    if (p === 1 || p === total || Math.abs(p - current) <= 1) {
      pages.push(p);
    } else if (pages[pages.length - 1] !== "…") {
      pages.push("…");
    }
  }
  return pages;
}
