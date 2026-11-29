import test from "node:test";
import assert from "node:assert/strict";
import {
  buildGuidePageWindow,
  countGuidesByCategory,
  filterAndSortGuides,
  parseGuideCategoryParam,
  parseGuidePageParam,
  parseGuideSortParam,
} from "../lib/guides/board";
import type { GuideBoardSummaryItem } from "../lib/guides/meta";

const SAMPLE_ARTICLES: GuideBoardSummaryItem[] = [
  {
    number: 1,
    slug: "a-guide",
    category: "에어컨 · 냉난방",
    title: "에어컨 설치 평형 계산",
    summary: "카페와 식당 평형 기준 정리",
    keywords: ["에어컨", "평형"],
    readMinutes: 4,
    updatedAt: "2026-03-01",
    priorityTier: 1,
    priorityRank: 2,
    priorityRole: "구매·선택",
    thumbnailSrc: "/images/guide/photos/a.jpg",
    thumbnailAlt: "에어컨",
    hasTable: false,
    hasDiagram: false,
  },
  {
    number: 2,
    slug: "b-guide",
    category: "전기 · 시공 · 반입",
    title: "220V와 380V 분전함 구분",
    summary: "삼상 전기 확인 방법",
    keywords: ["380V", "분전함"],
    readMinutes: 5,
    updatedAt: "2026-03-02",
    priorityTier: 1,
    priorityRank: 1,
    priorityRole: "구매·선택",
    thumbnailSrc: "/images/guide/photos/b.jpg",
    thumbnailAlt: "분전함",
    hasTable: true,
    hasDiagram: false,
  },
  {
    number: 3,
    slug: "c-guide",
    category: "에어컨 · 냉난방",
    title: "에어컨 실외기 점검 요령",
    summary: "여름철 냉방 저하 확인",
    keywords: ["실외기"],
    readMinutes: 3,
    updatedAt: "2026-03-03",
    priorityTier: 2,
    priorityRank: 1,
    priorityRole: "매입·처분",
    thumbnailSrc: "/images/guide/photos/c.jpg",
    thumbnailAlt: "실외기",
    hasTable: false,
    hasDiagram: false,
  },
];

test("parseGuideCategoryParam resolves valid categories, legacy aliases, and fallbacks", () => {
  assert.equal(parseGuideCategoryParam(null), "전체");
  assert.equal(parseGuideCategoryParam("에어컨 · 냉난방"), "에어컨 · 냉난방");
  assert.equal(parseGuideCategoryParam("알수없는분류"), "전체");
  assert.equal(parseGuideSortParam("popular"), "popular");
  assert.equal(parseGuideSortParam("other"), "recommended");
  assert.equal(parseGuidePageParam("3"), 3);
  assert.equal(parseGuidePageParam("-1"), 1);
});

test("countGuidesByCategory counts total and per-category articles", () => {
  const counts = countGuidesByCategory(SAMPLE_ARTICLES);
  assert.equal(counts["전체"], 3);
  assert.equal(counts["에어컨 · 냉난방"], 2);
  assert.equal(counts["전기 · 시공 · 반입"], 1);
});

test("filterAndSortGuides filters by category and query and sorts by popularity", () => {
  const recommended = filterAndSortGuides(SAMPLE_ARTICLES, {
    category: "전체",
    query: "",
    sortMode: "recommended",
    stats: {},
  });
  assert.deepEqual(
    recommended.map((a) => a.slug),
    ["b-guide", "a-guide", "c-guide"]
  );

  const popular = filterAndSortGuides(SAMPLE_ARTICLES, {
    category: "전체",
    query: "",
    sortMode: "popular",
    stats: {
      "c-guide": { slug: "c-guide", views: 200, helpfulCount: 15 },
      "a-guide": { slug: "a-guide", views: 50, helpfulCount: 2 },
    },
  });
  assert.equal(popular[0].slug, "c-guide");

  const byKeyword = filterAndSortGuides(SAMPLE_ARTICLES, {
    category: "전기 · 시공 · 반입",
    query: "380v",
    sortMode: "recommended",
    stats: {},
  });
  assert.deepEqual(
    byKeyword.map((a) => a.slug),
    ["b-guide"]
  );
});

test("buildGuidePageWindow collapses long page lists cleanly", () => {
  assert.deepEqual(buildGuidePageWindow(1, 5), [1, 2, "…", 5]);
  assert.deepEqual(buildGuidePageWindow(3, 6), [1, 2, 3, 4, "…", 6]);
  assert.deepEqual(buildGuidePageWindow(6, 6), [1, "…", 5, 6]);
});
