import test from "node:test";
import assert from "node:assert/strict";
import {
  buildHomeGallerySearchHref,
  filterHomeShowroomProducts,
  summarizeHomeShowroomInventory,
  HOME_QUICK_SEARCH_KEYWORDS,
  type HomeShowroomProductLike,
} from "../lib/home-showroom-filter";
import { PUBLIC_CATALOG_QUERY_LIMIT } from "../lib/site";
import { SHOWROOM_CATEGORIES } from "../lib/showroom-categories";

const SAMPLE_PRODUCTS: HomeShowroomProductLike[] = [
  {
    id: 1,
    title: "삼성 11평형 트라이앵글 인버터 벽걸이 에어컨 (정격냉방 4,200W)",
    category: "에어컨/냉난방기",
    description: "단상 220V 실내외기 세트",
    status: "판매중",
  },
  {
    id: 2,
    title: "우성 45박스 업소용 냉동1칸 냉장3칸 냉장고",
    category: "업소용기기",
    description: "가로 1260mm 올스텐 식당용",
    status: "판매중",
  },
  {
    id: 3,
    title: "LG 트롬 21kg 드럼세탁기",
    category: "세탁기/건조기",
    description: "고압세척 완료",
    status: "판매중",
  },
  {
    id: 4,
    title: "이미 판매된 45박스 냉장고",
    category: "업소용기기",
    description: "테스트용 판매완료 상품",
    status: "판매완료",
  },
];

test("filterHomeShowroomProducts excludes sold items and supports multi-token search", () => {
  const all = filterHomeShowroomProducts(SAMPLE_PRODUCTS, {});
  assert.equal(all.length, 3);

  const aircon = filterHomeShowroomProducts(SAMPLE_PRODUCTS, {
    searchQuery: "벽걸이 에어컨",
  });
  assert.deepEqual(
    aircon.map((p) => p.id),
    [1]
  );

  const biz45 = filterHomeShowroomProducts(SAMPLE_PRODUCTS, {
    searchQuery: "45박스 1260mm",
  });
  assert.deepEqual(
    biz45.map((p) => p.id),
    [2]
  );

  const washerCategory = SHOWROOM_CATEGORIES.find((c) => c.key === "washer");
  const combinedMismatch = filterHomeShowroomProducts(SAMPLE_PRODUCTS, {
    selectedCategory: washerCategory,
    searchQuery: "45박스",
  });
  assert.equal(combinedMismatch.length, 0);

  const summaryItems: HomeShowroomProductLike[] = [
    {
      id: "uuid-1",
      title: "삼성 벽걸이 에어컨",
      category: "에어컨/냉난방기",
      model_name: "AR11T9170HZT",
      spec_capsules: ["단상 220V", "11평형", "인버터"],
      status: "판매중",
    },
  ];
  assert.equal(
    filterHomeShowroomProducts(summaryItems, {
      searchQuery: "AR11T9170HZT",
    }).length,
    1
  );
  assert.equal(
    filterHomeShowroomProducts(summaryItems, {
      searchQuery: "단상 11평형",
    }).length,
    1
  );
});

test("summarizeHomeShowroomInventory matches gallery active counts with exact 1:1 category parity", () => {
  assert.ok(
    PUBLIC_CATALOG_QUERY_LIMIT >= 500,
    "PUBLIC_CATALOG_QUERY_LIMIT must be high enough to avoid truncating live showroom inventory"
  );

  const largeCatalog: HomeShowroomProductLike[] = [
    ...Array.from({ length: 128 }, (_, i) => ({
      id: `ac-${i}`,
      title: `인버터 에어컨 ${i}`,
      category: "에어컨/냉난방기",
      status: "판매중",
    })),
    ...Array.from({ length: 20 }, (_, i) => ({
      id: `fr-${i}`,
      title: `4도어 냉장고 ${i}`,
      category: "냉장고",
      status: "판매중",
    })),
    ...Array.from({ length: 15 }, (_, i) => ({
      id: `wa-${i}`,
      title: `드럼세탁기 ${i}`,
      category: "세탁기/건조기",
      status: "판매중",
    })),
    ...Array.from({ length: 50 }, (_, i) => ({
      id: `bf-${i}`,
      title: `업소용 45박스 냉장고 ${i}`,
      category: "업소용기기",
      status: "판매중",
    })),
    ...Array.from({ length: 12 }, (_, i) => ({
      id: `sc-${i}`,
      title: `음료 쇼케이스 ${i}`,
      category: "업소용기기",
      status: "판매중",
    })),
    ...Array.from({ length: 14 }, (_, i) => ({
      id: `kt-${i}`,
      title: `업소용 제빙기 ${i}`,
      category: "업소용기기",
      status: "판매중",
    })),
    ...Array.from({ length: 15 }, (_, i) => ({
      id: `et-${i}`,
      title: `스마트 TV ${i}`,
      category: "기타",
      status: "판매중",
    })),
    {
      id: "sold-1",
      title: "판매완료 업소용 냉장고",
      category: "업소용기기",
      status: "판매완료",
    },
    {
      id: "pending-1",
      title: "검수대기 에어컨",
      category: "에어컨/냉난방기",
      status: "검수대기",
    },
  ];

  const summary = summarizeHomeShowroomInventory(largeCatalog);
  assert.equal(summary.sellingCount, 254);
  assert.equal(summary.categoryCounts.all, 254);
  assert.equal(summary.categoryCounts.aircon, 128);
  assert.equal(summary.categoryCounts.fridge, 20);
  assert.equal(summary.categoryCounts.washer, 15);
  assert.equal(summary.categoryCounts.small, 15);
  assert.equal(summary.categoryCounts.bizFridge, 50);
  assert.equal(summary.categoryCounts.showcase, 12);
  assert.equal(summary.categoryCounts.kitchen, 14);
  assert.equal(summary.bizCount, 76);

  const subCategorySum = SHOWROOM_CATEGORIES.filter((c) => c.key !== "all").reduce(
    (sum, cat) => sum + (summary.categoryCounts[cat.key] ?? 0),
    0
  );
  assert.equal(subCategorySum, summary.categoryCounts.all);
});

test("buildHomeGallerySearchHref preserves category, q, and table view params cleanly", () => {
  assert.equal(
    buildHomeGallerySearchHref({
      baseHref: "/gallery",
      searchQuery: "45박스",
    }),
    "/gallery?q=45%EB%B0%95%EC%8A%A4"
  );

  assert.equal(
    buildHomeGallerySearchHref({
      baseHref: "/gallery?category=%EC%97%85%EC%86%8C%EC%9A%A9%EA%B8%B0%EA%B8%B0",
      searchQuery: "  제빙기 ",
      view: "table",
    }),
    "/gallery?category=%EC%97%85%EC%86%8C%EC%9A%A9%EA%B8%B0%EA%B8%B0&q=%EC%A0%9C%EB%B9%99%EA%B8%B0&view=table"
  );

  assert.equal(
    buildHomeGallerySearchHref({
      baseHref: "/gallery",
      searchQuery: "   ",
      view: "card",
    }),
    "/gallery"
  );

  assert.ok(HOME_QUICK_SEARCH_KEYWORDS.length >= 4);
});

