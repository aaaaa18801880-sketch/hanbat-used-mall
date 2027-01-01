import test from "node:test";
import assert from "node:assert/strict";
import {
  buildActiveGalleryFilterChips,
  buildGalleryQueryUrl,
  computeBoxFacetCounts,
  computeBrandFacetCounts,
  computeCapacityFacetCounts,
  computeCategoryCounts,
  computePyeongFacetCounts,
  computeSituationPresetCounts,
  computeStatusFacetCounts,
  computeVoltageFacetCounts,
  extractProductBoxSize,
  extractProductCapacityMetric,
  extractProductManufactureDateValue,
  extractProductPyeong,
  extractProductVoltage,
  filterAndSortGalleryProducts,
  parseGalleryQueryParams,
  toGalleryListSummary,
  type FilterableGalleryProduct,
} from "../lib/gallery-filter";

const SAMPLE_PRODUCTS: (FilterableGalleryProduct & { id: string })[] = [
  {
    id: "p1",
    title: "캐리어 16평형 인버터 벽걸이 냉난방기 (CSV-Q161AW)",
    category: "에어컨/냉난방기",
    description: "• 모델명: CSV-Q161AW\n• 냉방 6.5kW",
    price: 650000,
    status: "판매중",
    views: 42,
    created_at: "2026-11-18T10:00:00Z",
  },
  {
    id: "p2",
    title: "삼성 비스포크 4도어 냉장고 875L",
    category: "냉장고",
    description: "• 모델명: RF85B9121AP",
    price: 1200000,
    status: "예약중",
    views: 95,
    created_at: "2026-11-19T10:00:00Z",
  },
  {
    id: "p3",
    title: "스타리온 45박스 업소용 냉장냉동고 (SR-C45BI)",
    category: "업소용기기",
    description: "• 모델명: SR-C45BI",
    price: null,
    status: "판매중",
    views: 15,
    created_at: "2026-11-20T10:00:00Z",
  },
  {
    id: "p4",
    title: "LG 휘센 스탠드 에어컨 18평형",
    category: "에어컨/냉난방기",
    description: "• 모델명: FQ18VAKWU2",
    price: 250000,
    status: "판매완료",
    views: 300,
    created_at: "2026-11-20T12:00:00Z",
  },
];

test("computeCategoryCounts aggregates normalized categories including 전체", () => {
  const counts = computeCategoryCounts(SAMPLE_PRODUCTS);
  assert.equal(counts["전체"], 4);
  assert.equal(counts["에어컨/냉난방기"], 2);
  assert.equal(counts["냉장고"], 1);
  assert.equal(counts["업소용기기"], 1);
});

test("filterAndSortGalleryProducts keeps sold items last and supports category, status, price, search, and sort", () => {
  const latest = filterAndSortGalleryProducts(SAMPLE_PRODUCTS, {
    activeCategory: "전체",
    statusFilter: "all",
    effectivePriceRange: "all",
    search: "",
    sort: "latest",
  });
  assert.deepEqual(
    latest.map((p) => p.id),
    ["p3", "p2", "p1", "p4"]
  );

  const byViews = filterAndSortGalleryProducts(SAMPLE_PRODUCTS, {
    activeCategory: "전체",
    statusFilter: "all",
    effectivePriceRange: "all",
    search: "",
    sort: "views",
  });
  assert.deepEqual(
    byViews.map((p) => p.id),
    ["p2", "p1", "p3", "p4"]
  );

  const priceAsc = filterAndSortGalleryProducts(SAMPLE_PRODUCTS, {
    activeCategory: "전체",
    statusFilter: "selling",
    effectivePriceRange: "all",
    search: "",
    sort: "priceAsc",
  });
  assert.deepEqual(
    priceAsc.map((p) => p.id),
    ["p1", "p3"]
  );

  const midPrice = filterAndSortGalleryProducts(SAMPLE_PRODUCTS, {
    activeCategory: "전체",
    statusFilter: "all",
    effectivePriceRange: "30to70",
    search: "",
    sort: "latest",
  });
  assert.deepEqual(
    midPrice.map((p) => p.id),
    ["p1"]
  );

  const byModelSearch = filterAndSortGalleryProducts(SAMPLE_PRODUCTS, {
    activeCategory: "전체",
    statusFilter: "all",
    effectivePriceRange: "all",
    search: "SR-C45BI",
    sort: "latest",
  });
  assert.deepEqual(
    byModelSearch.map((p) => p.id),
    ["p3"]
  );
});

test("parseGalleryQueryParams and buildGalleryQueryUrl preserve valid parameters and strip defaults", () => {
  const parsed = parseGalleryQueryParams(
    new URLSearchParams(
      "category=업소용기기&q=45박스&sort=views&status=selling&price=30to70&view=table"
    )
  );
  assert.deepEqual(parsed, {
    activeCategory: "업소용기기",
    search: "45박스",
    sort: "views",
    statusFilter: "selling",
    priceRange: "30to70",
    viewMode: "table",
  });

  const invalidParsed = parseGalleryQueryParams(
    new URLSearchParams("sort=bogus&status=unknown&price=free&view=grid")
  );
  assert.deepEqual(invalidParsed, {});

  const serialized = buildGalleryQueryUrl("https://hanbatmall.com/gallery?q=old", {
    activeCategory: "전체",
    search: "캐리어",
    sort: "latest",
    statusFilter: "all",
    priceRange: "30to70",
    viewMode: "card",
    hasPricedProducts: false,
  });
  assert.equal(
    serialized,
    "https://hanbatmall.com/gallery?q=%EC%BA%90%EB%A6%AC%EC%96%B4"
  );

  const vParsed = parseGalleryQueryParams(
    new URLSearchParams("voltage=380v&sort=capacityDesc")
  );
  assert.deepEqual(vParsed, {
    voltageFilter: "380v",
    sort: "capacityDesc",
  });

  const vSerialized = buildGalleryQueryUrl("https://hanbatmall.com/gallery", {
    activeCategory: "에어컨/냉난방기",
    search: "",
    sort: "yearDesc",
    statusFilter: "selling",
    voltageFilter: "220v",
    priceRange: "all",
    viewMode: "card",
    hasPricedProducts: false,
  });
  assert.equal(
    vSerialized,
    "https://hanbatmall.com/gallery?category=%EC%97%90%EC%96%B4%EC%BB%A8%2F%EB%83%89%EB%82%9C%EB%B0%A9%EA%B8%B0&sort=yearDesc&status=selling&voltage=220v"
  );
});

test("extractProductManufactureDateValue, capacity metric, and voltage parse real-world inventory specs accurately", () => {
  assert.equal(
    extractProductManufactureDateValue(
      "삼성 세라믹 전자레인지 23L 블랙 (MS23C3535AK, 2024년 제조)",
      "2024년 4월 제조된 최신 연식 기기"
    ),
    202404
  );
  assert.equal(
    extractProductManufactureDateValue("린나이 가스그릴 (2022년식)", null),
    202200
  );
  assert.equal(
    extractProductManufactureDateValue("캐리어 13평 냉난방기", "2019-06"),
    201906
  );
  assert.equal(
    extractProductManufactureDateValue("업소용 냉장고", "'23년식"),
    202300
  );
  assert.equal(
    extractProductManufactureDateValue("제목에 연식 없음", "일반 설명"),
    null
  );

  assert.deepEqual(
    extractProductCapacityMetric(
      "LG 휘센 40평형 인버터 냉난방기",
      null,
      "에어컨/냉난방기"
    ),
    { value: 40, unit: "평", normalizedScore: 1200 }
  );
  assert.deepEqual(
    extractProductCapacityMetric(
      "삼성 대형 스탠드 냉난방기 23kW",
      null,
      "에어컨/냉난방기"
    ),
    { value: 57.5, unit: "평", normalizedScore: 1725 }
  );
  assert.deepEqual(
    extractProductCapacityMetric("LG 디오스 냉장고 870L", null, "냉장고"),
    { value: 870, unit: "L", normalizedScore: 870 }
  );
  assert.deepEqual(
    extractProductCapacityMetric("카이저 제빙기 110kg", null, "업소용기기"),
    { value: 110, unit: "kg", normalizedScore: 2200 }
  );
  assert.deepEqual(
    extractProductCapacityMetric("스타리온 45박스 냉장냉동고", null, "업소용기기"),
    { value: 45, unit: "박스", normalizedScore: 1170 }
  );
  // 모델코드 ML32AW 내부 숫자를 리터(L)로 오인하지 않아야 함
  assert.equal(
    extractProductCapacityMetric("LG 광파오븐 (ML32AW)", null, "기타"),
    null
  );

  assert.equal(extractProductVoltage("캐리어 8평형 (단상 220V)", null), "220v");
  assert.equal(extractProductVoltage("LG 30평형 (삼상 380V)", null), "380v");
  assert.equal(extractProductVoltage("업소용 냉동기", "3상 380V 전원"), "380v");
  assert.equal(extractProductVoltage("일반 소형 가전", null), null);
});

test("gallery yearDesc/capacityDesc/capacityAsc sort, voltage filter, and facet counts work consistently", () => {
  const richProducts: (FilterableGalleryProduct & { id: string })[] = [
    {
      id: "ac-small",
      title: "캐리어 9평형 벽걸이 냉난방기 (단상 220V)",
      category: "에어컨/냉난방기",
      description: "2022년 1월",
      price: null,
      status: "판매중",
      created_at: "2026-11-10T10:00:00Z",
    },
    {
      id: "ac-large",
      title: "LG 30평형 4way 천장형 냉난방기 (삼상 380V)",
      category: "에어컨/냉난방기",
      description: "2024년 5월",
      price: null,
      status: "판매중",
      created_at: "2026-11-09T10:00:00Z",
    },
    {
      id: "ac-noyear-nocap",
      title: "삼성 인버터 에어컨 (단상 220V)",
      category: "에어컨/냉난방기",
      description: "깔끔한 외관",
      price: null,
      status: "예약중",
      created_at: "2026-11-12T10:00:00Z",
    },
    {
      id: "biz-45box",
      title: "우성 45박스 업소용 4도어 냉장고 (220V)",
      category: "업소용기기",
      description: "2021년 7월",
      price: null,
      status: "판매중",
      created_at: "2026-11-11T10:00:00Z",
    },
    {
      id: "ac-sold-huge",
      title: "LG 63평형 대용량 스탠드 (삼상 380V)",
      category: "에어컨/냉난방기",
      description: "2025년 1월",
      price: null,
      status: "판매완료",
      created_at: "2026-11-15T10:00:00Z",
    },
  ];

  // 1) 최신 제조년월순: 파싱된 최신순 -> 미파싱 -> 판매완료 최하단
  const yearSorted = filterAndSortGalleryProducts(richProducts, {
    activeCategory: "전체",
    statusFilter: "all",
    voltageFilter: "all",
    effectivePriceRange: "all",
    search: "",
    sort: "yearDesc",
  });
  assert.deepEqual(
    yearSorted.map((p) => p.id),
    ["ac-large", "ac-small", "biz-45box", "ac-noyear-nocap", "ac-sold-huge"]
  );

  // 2) 평형/용량 큰순 & 작은순 (미파싱은 오름/내림 모두 하단, 판매완료 최하단)
  const capDesc = filterAndSortGalleryProducts(richProducts, {
    activeCategory: "에어컨/냉난방기",
    statusFilter: "all",
    voltageFilter: "all",
    effectivePriceRange: "all",
    search: "",
    sort: "capacityDesc",
  });
  assert.deepEqual(
    capDesc.map((p) => p.id),
    ["ac-large", "ac-small", "ac-noyear-nocap", "ac-sold-huge"]
  );

  const capAsc = filterAndSortGalleryProducts(richProducts, {
    activeCategory: "에어컨/냉난방기",
    statusFilter: "all",
    voltageFilter: "all",
    effectivePriceRange: "all",
    search: "",
    sort: "capacityAsc",
  });
  assert.deepEqual(
    capAsc.map((p) => p.id),
    ["ac-small", "ac-large", "ac-noyear-nocap", "ac-sold-huge"]
  );

  // 3) 교차 패싯 카운트 확인
  const statusCounts = computeStatusFacetCounts(richProducts, {
    activeCategory: "에어컨/냉난방기",
    voltageFilter: "all",
    effectivePriceRange: "all",
    search: "",
  });
  assert.deepEqual(statusCounts, { all: 4, selling: 2, reserved: 1, sold: 1 });

  const voltageCounts = computeVoltageFacetCounts(richProducts, {
    activeCategory: "전체",
    statusFilter: "all",
    effectivePriceRange: "all",
    search: "",
  });
  assert.deepEqual(voltageCounts, { all: 5, "220v": 3, "380v": 2 });

  const presetCounts = computeSituationPresetCounts(richProducts);
  assert.equal(presetCounts["식당·주방설비"], 1);
  assert.equal(presetCounts["사계절 냉난방"], 2);
});

test("appliance sub-type filtering separates 냉방기 vs 냉난방기 and persists in query params", () => {
  const acProducts: (FilterableGalleryProduct & { id: string })[] = [
    {
      id: "cool-wall",
      title: "삼성 무풍 9평형 인버터 벽걸이 에어컨",
      category: "에어컨/냉난방기",
      description: "정격 냉방 능력 3,600W",
      price: null,
      status: "판매중",
      created_at: "2026-11-20T10:00:00Z",
    },
    {
      id: "hc-stand",
      title: "캐리어 40평형 스탠드 냉난방기",
      category: "에어컨/냉난방기",
      description: "사계절 냉방/난방 겸용",
      price: null,
      status: "판매중",
      created_at: "2026-11-19T10:00:00Z",
    },
    {
      id: "hc-ceiling",
      title: "LG 30평형 4way 천장형 냉난방기",
      category: "에어컨/냉난방기",
      description: "삼상 380V",
      price: null,
      status: "판매중",
      created_at: "2026-11-18T10:00:00Z",
    },
  ];

  const coolingOnly = filterAndSortGalleryProducts(acProducts, {
    activeCategory: "에어컨/냉난방기",
    subType: "cooling",
    statusFilter: "all",
    effectivePriceRange: "all",
    search: "",
    sort: "latest",
  });
  assert.deepEqual(
    coolingOnly.map((p) => p.id),
    ["cool-wall"]
  );

  const heatCoolOnly = filterAndSortGalleryProducts(acProducts, {
    activeCategory: "에어컨/냉난방기",
    subType: "heat_cool",
    statusFilter: "all",
    effectivePriceRange: "all",
    search: "",
    sort: "latest",
  });
  assert.deepEqual(
    heatCoolOnly.map((p) => p.id),
    ["hc-stand", "hc-ceiling"]
  );

  const parsedSub = parseGalleryQueryParams(
    new URLSearchParams("category=에어컨/냉난방기&sub=heat_cool")
  );
  assert.equal(parsedSub.activeCategory, "에어컨/냉난방기");
  assert.equal(parsedSub.subType, "heat_cool");

  const builtSub = buildGalleryQueryUrl("https://hanbatmall.com/gallery", {
    activeCategory: "에어컨/냉난방기",
    subType: "cooling",
    search: "",
    sort: "latest",
    statusFilter: "all",
    priceRange: "all",
    viewMode: "card",
    hasPricedProducts: false,
  });
  assert.equal(
    builtSub,
    "https://hanbatmall.com/gallery?category=%EC%97%90%EC%96%B4%EC%BB%A8%2F%EB%83%89%EB%82%9C%EB%B0%A9%EA%B8%B0&sub=cooling"
  );
});

test("toGalleryListSummary strips raw description, trims image_url to 2, and preserves filter/sort/search parity", () => {
  const summary = toGalleryListSummary({
    id: "sum-1",
    title: "캐리어 40평형 스탠드 냉난방기",
    category: "에어컨/냉난방기",
    description:
      "• 모델명: CPV-Q402P\n• 제조년월: 2023년 05월\n• 전원: 삼상 380V\n• 인버터 절전형\n한밭중고전자 대전천서로 무상보증 안내 문구",
    image_url:
      "https://example.com/1.webp, https://example.com/2.webp, https://example.com/3.webp",
    price: null,
    status: "판매중",
    condition_grade: "A급",
    created_at: "2026-11-20T10:00:00Z",
    views: 5,
  });

  assert.equal("description" in summary, false);
  assert.equal(
    summary.image_url,
    "https://example.com/1.webp,https://example.com/2.webp"
  );
  assert.equal(summary.voltage, "380v");
  assert.equal(summary.manufacture_ym, 202305);
  assert.ok(summary.sub_types.includes("heat_cool"));
  assert.ok(summary.sub_types.includes("stand"));

  const matched = filterAndSortGalleryProducts([summary], {
    activeCategory: "에어컨/냉난방기",
    subType: "heat_cool",
    statusFilter: "selling",
    voltageFilter: "380v",
    effectivePriceRange: "all",
    search: "CPV-Q402P 인버터",
    sort: "yearDesc",
  });
  assert.equal(matched.length, 1);
  assert.equal(matched[0].id, "sum-1");
});

test("brand facet counting, filtering, active chips, and URL query roundtrip work consistently", () => {
  const facets = computeBrandFacetCounts(
    SAMPLE_PRODUCTS,
    {
      activeCategory: "전체",
      statusFilter: "all",
      voltageFilter: "all",
      effectivePriceRange: "all",
      search: "",
    },
    8
  );
  assert.equal(facets.total, 4);
  assert.ok(facets.items.some((item) => item.value === "캐리어" && item.count === 1));
  assert.ok(facets.items.some((item) => item.value === "삼성전자" && item.count === 1));

  const carrierOnly = filterAndSortGalleryProducts(SAMPLE_PRODUCTS, {
    activeCategory: "전체",
    brandFilter: "캐리어",
    statusFilter: "all",
    effectivePriceRange: "all",
    search: "",
    sort: "latest",
  });
  assert.deepEqual(
    carrierOnly.map((p) => p.id),
    ["p1"]
  );

  const parsedBrand = parseGalleryQueryParams(new URLSearchParams("brand=캐리어"));
  assert.deepEqual(parsedBrand, { brandFilter: "캐리어" });

  const builtBrandUrl = buildGalleryQueryUrl("https://hanbatmall.com/gallery", {
    activeCategory: "전체",
    brandFilter: "캐리어",
    search: "",
    sort: "latest",
    statusFilter: "all",
    priceRange: "all",
    viewMode: "card",
    hasPricedProducts: false,
  });
  assert.equal(
    builtBrandUrl,
    "https://hanbatmall.com/gallery?brand=%EC%BA%90%EB%A6%AC%EC%96%B4"
  );

  const brandChips = buildActiveGalleryFilterChips({
    activeCategory: "전체",
    brandFilter: "캐리어",
    search: "",
    statusFilter: "all",
    voltageFilter: "all",
    priceRange: "all",
    hasPricedProducts: false,
  });
  assert.deepEqual(brandChips, [
    {
      key: "brand",
      label: "캐리어",
      ariaLabel: "브랜드 필터 '캐리어' 해제",
    },
  ]);

  const summary = toGalleryListSummary({
    id: "brand-sum-1",
    title: "스타리온 45박스 냉장고",
    category: "업소용기기",
    description: "",
    image_url: null,
    price: null,
    status: "판매중",
    condition_grade: null,
    created_at: "2026-11-20T10:00:00Z",
    views: 1,
  });
  assert.equal(summary.brand, "스타리온");
});

test("merged Daewoo+Winia brand facets, URL normalization, pyeong range, and commercial box size filters work end-to-end", () => {
  const mergedProducts: (FilterableGalleryProduct & { id: string })[] = [
    {
      id: "dw1",
      title: "위니아 7평형 인버터 벽걸이 에어컨 (WRV07CHW)",
      category: "에어컨/냉난방기",
      price: null,
      status: "판매중",
      created_at: "2026-11-20T10:00:00Z",
    },
    {
      id: "dw2",
      title: "대우 9평형 인버터 벽걸이형 냉난방기 (DARQ-0091CAWS)",
      category: "에어컨/냉난방기",
      price: null,
      status: "판매중",
      created_at: "2026-11-20T11:00:00Z",
    },
    {
      id: "ac18",
      title: "LG 휘센 18평형 스탠드 에어컨",
      category: "에어컨/냉난방기",
      price: null,
      status: "판매중",
      created_at: "2026-11-20T12:00:00Z",
    },
    {
      id: "ac30",
      title: "캐리어 30평형 4way 천장형 냉난방기 (12kW)",
      category: "에어컨/냉난방기",
      price: null,
      status: "판매중",
      created_at: "2026-11-20T13:00:00Z",
    },
    {
      id: "ac40",
      title: "삼성 40평형 스탠드 냉난방기",
      category: "에어컨/냉난방기",
      price: null,
      status: "판매중",
      created_at: "2026-11-20T14:00:00Z",
    },
    {
      id: "acKw",
      title: "캐리어 인버터 냉난방기 (정격냉방 10kW)",
      category: "에어컨/냉난방기",
      price: null,
      status: "판매중",
      created_at: "2026-11-20T14:30:00Z",
    },
    {
      id: "bx25",
      title: "우성 25박스 업소용 2도어 냉장고",
      category: "업소용기기",
      price: null,
      status: "판매중",
      created_at: "2026-11-20T15:00:00Z",
    },
    {
      id: "bx45a",
      title: "스타리온 45박스 업소용 4도어 냉장냉동고",
      category: "업소용기기",
      price: null,
      status: "판매중",
      created_at: "2026-11-20T16:00:00Z",
    },
    {
      id: "bx45b",
      title: "유니크 45박스 스텐 냉동고",
      category: "업소용기기",
      price: null,
      status: "판매중",
      created_at: "2026-11-20T17:00:00Z",
    },
  ];

  // 대우 + 위니아 -> 대우위니아 합산 및 레거시 brand 쿼리 정규화
  const acBrands = computeBrandFacetCounts(mergedProducts, {
    activeCategory: "에어컨/냉난방기",
    statusFilter: "all",
    effectivePriceRange: "all",
    search: "",
  });
  assert.ok(acBrands.items.some((item) => item.value === "대우위니아" && item.count === 2));
  assert.deepEqual(parseGalleryQueryParams(new URLSearchParams("brand=위니아")), {
    brandFilter: "대우위니아",
  });
  assert.deepEqual(parseGalleryQueryParams(new URLSearchParams("brand=대우")), {
    brandFilter: "대우위니아",
  });

  // 평수 추출 (kW -> 평 환산 포함) 및 구간 교차집계
  assert.equal(
    extractProductPyeong("캐리어 인버터 냉난방기 (10kW)", null, "에어컨/냉난방기"),
    25
  );
  const pyeongCounts = computePyeongFacetCounts(mergedProducts, {
    activeCategory: "에어컨/냉난방기",
    statusFilter: "all",
    effectivePriceRange: "all",
    search: "",
  });
  assert.deepEqual(pyeongCounts, {
    all: 6,
    under10: 2,
    "11to20": 1,
    "21to35": 2,
    over36: 1,
    unlabeled: 0,
  });

  const midPyeong = filterAndSortGalleryProducts(mergedProducts, {
    activeCategory: "에어컨/냉난방기",
    pyeongRange: "21to35",
    statusFilter: "all",
    effectivePriceRange: "all",
    search: "",
    sort: "latest",
  });
  assert.deepEqual(
    midPyeong.map((p) => p.id),
    ["acKw", "ac30"]
  );

  // 업소용 박스 규격 추출 및 오름차순 교차집계
  assert.equal(extractProductBoxSize("우성 45박스 스텐 냉장고", null), 45);
  assert.equal(extractProductBoxSize("일반 쇼케이스 400L", null), null);
  const boxCounts = computeBoxFacetCounts(mergedProducts, {
    activeCategory: "업소용기기",
    statusFilter: "all",
    effectivePriceRange: "all",
    search: "",
  });
  assert.deepEqual(boxCounts, {
    total: 3,
    items: [
      { value: "25", label: "25박스", box: 25, count: 1 },
      { value: "45", label: "45박스", box: 45, count: 2 },
    ],
  });

  const box45Only = filterAndSortGalleryProducts(mergedProducts, {
    activeCategory: "업소용기기",
    boxSize: "45",
    statusFilter: "all",
    effectivePriceRange: "all",
    search: "",
    sort: "latest",
  });
  assert.deepEqual(
    box45Only.map((p) => p.id),
    ["bx45b", "bx45a"]
  );

  // URL 라운드트립 및 활성 칩 (카테고리 제한 준수)
  assert.deepEqual(
    parseGalleryQueryParams(
      new URLSearchParams("category=에어컨/냉난방기&pyeong=21to35&box=45")
    ),
    { activeCategory: "에어컨/냉난방기", pyeongRange: "21to35" }
  );
  assert.deepEqual(
    parseGalleryQueryParams(
      new URLSearchParams("category=업소용기기&pyeong=21to35&box=45")
    ),
    { activeCategory: "업소용기기", boxSize: "45" }
  );
  assert.equal(
    buildGalleryQueryUrl("https://hanbatmall.com/gallery", {
      activeCategory: "업소용기기",
      boxSize: "45",
      pyeongRange: "21to35",
      search: "",
      sort: "latest",
      statusFilter: "all",
      priceRange: "all",
      viewMode: "card",
      hasPricedProducts: false,
    }),
    "https://hanbatmall.com/gallery?category=%EC%97%85%EC%86%8C%EC%9A%A9%EA%B8%B0%EA%B8%B0&box=45"
  );
  assert.deepEqual(
    buildActiveGalleryFilterChips({
      activeCategory: "에어컨/냉난방기",
      pyeongRange: "21to35",
      boxSize: "45",
      search: "",
      statusFilter: "all",
      voltageFilter: "all",
      priceRange: "all",
      hasPricedProducts: false,
    }),
    [
      {
        key: "category",
        label: "에어컨/냉난방기",
        ariaLabel: "카테고리 필터 '에어컨/냉난방기' 해제",
      },
      {
        key: "pyeong",
        label: "21~35평",
        ariaLabel: "평수 필터 '21~35평' 해제",
      },
    ]
  );
  assert.deepEqual(
    buildActiveGalleryFilterChips({
      activeCategory: "업소용기기",
      pyeongRange: "21to35",
      boxSize: "45",
      search: "",
      statusFilter: "all",
      voltageFilter: "all",
      priceRange: "all",
      hasPricedProducts: false,
    }),
    [
      {
        key: "category",
        label: "업소용기기",
        ariaLabel: "카테고리 필터 '업소용기기' 해제",
      },
      {
        key: "box",
        label: "45박스",
        ariaLabel: "박스 규격 필터 '45박스' 해제",
      },
    ]
  );

  // DTO 사전 계산 필드 확인
  const acSum = toGalleryListSummary({
    id: "sum-ac",
    title: "캐리어 18평형 인버터 냉난방기",
    category: "에어컨/냉난방기",
    description: "",
    image_url: null,
    price: null,
    status: "판매중",
    condition_grade: null,
    created_at: "2026-11-20T10:00:00Z",
    views: 1,
  });
  assert.equal(acSum.pyeong, 18);
  assert.equal(acSum.box_size, null);

  const bxSum = toGalleryListSummary({
    id: "sum-bx",
    title: "스타리온 45박스 냉장고",
    category: "업소용기기",
    description: "",
    image_url: null,
    price: null,
    status: "판매중",
    condition_grade: null,
    created_at: "2026-11-20T10:00:00Z",
    views: 1,
  });
  assert.equal(bxSum.box_size, 45);

  // 전체 카테고리에서도 평수·박스 규격 필터, URL 왕복, 교차 칩이 동작한다
  assert.deepEqual(
    parseGalleryQueryParams(new URLSearchParams("pyeong=11to20")),
    { pyeongRange: "11to20" }
  );
  assert.deepEqual(
    parseGalleryQueryParams(new URLSearchParams("box=45")),
    { boxSize: "45" }
  );
  assert.equal(
    buildGalleryQueryUrl("https://hanbatmall.com/gallery", {
      activeCategory: "전체",
      pyeongRange: "11to20",
      search: "",
      sort: "latest",
      statusFilter: "all",
      priceRange: "all",
      viewMode: "card",
      hasPricedProducts: false,
    }),
    "https://hanbatmall.com/gallery?pyeong=11to20"
  );
  assert.equal(
    buildGalleryQueryUrl("https://hanbatmall.com/gallery", {
      activeCategory: "전체",
      boxSize: "45",
      search: "",
      sort: "latest",
      statusFilter: "all",
      priceRange: "all",
      viewMode: "card",
      hasPricedProducts: false,
    }),
    "https://hanbatmall.com/gallery?box=45"
  );
  assert.deepEqual(
    filterAndSortGalleryProducts(mergedProducts, {
      activeCategory: "전체",
      boxSize: "45",
      statusFilter: "all",
      effectivePriceRange: "all",
      search: "",
      sort: "latest",
    }).map((p) => p.id),
    ["bx45b", "bx45a"]
  );
  assert.deepEqual(
    buildActiveGalleryFilterChips({
      activeCategory: "전체",
      pyeongRange: "11to20",
      boxSize: "45",
      search: "",
      statusFilter: "all",
      voltageFilter: "all",
      priceRange: "all",
      hasPricedProducts: false,
    }).map((c) => c.key),
    ["pyeong", "box"]
  );
});

test("category-specific unlabeled box/pyeong, table fridge, etc subtypes, and fridge/washer capacity filters work", () => {
  const catalog: (FilterableGalleryProduct & { id: string })[] = [
    {
      id: "biz-box",
      title: "우성 45박스 스텐 냉장고",
      category: "업소용기기",
      price: null,
      status: "판매중",
      created_at: "2026-12-01T00:00:00Z",
    },
    {
      id: "biz-table",
      title: "우성 1500 업소용 찬밧드 테이블 냉장고",
      category: "업소용기기",
      price: null,
      status: "판매중",
      created_at: "2026-12-02T00:00:00Z",
    },
    {
      id: "biz-ice",
      title: "아이스트로 50kg 큐브 제빙기",
      category: "업소용기기",
      price: null,
      status: "판매중",
      created_at: "2026-12-03T00:00:00Z",
    },
    {
      id: "fr-small",
      title: "창홍 소형 냉장고 92L",
      category: "냉장고",
      price: null,
      status: "판매중",
      created_at: "2026-12-04T00:00:00Z",
    },
    {
      id: "fr-big",
      title: "LG 오브제 4도어 냉장고 870L",
      category: "냉장고",
      price: null,
      status: "판매중",
      created_at: "2026-12-05T00:00:00Z",
    },
    {
      id: "fr-freezer",
      title: "LG 200L 스탠드형 서랍식 냉동고",
      category: "냉장고",
      price: null,
      status: "판매중",
      created_at: "2026-12-06T00:00:00Z",
    },
    {
      id: "ws-16",
      title: "LG 건조기 16kg",
      category: "세탁기/건조기",
      price: null,
      status: "판매중",
      created_at: "2026-12-07T00:00:00Z",
    },
    {
      id: "ws-24",
      title: "LG 트롬 드럼세탁기 24kg",
      category: "세탁기/건조기",
      price: null,
      status: "판매중",
      created_at: "2026-12-08T00:00:00Z",
    },
    {
      id: "etc-tv",
      title: "삼성 QLED 85인치 스마트 TV",
      category: "기타",
      price: null,
      status: "판매중",
      created_at: "2026-12-09T00:00:00Z",
    },
    {
      id: "etc-mw",
      title: "삼성 전자레인지 23L",
      category: "기타",
      price: null,
      status: "판매중",
      created_at: "2026-12-10T00:00:00Z",
    },
    {
      id: "etc-bed",
      title: "에이스침대 슈퍼싱글 세트",
      category: "기타",
      price: null,
      status: "판매중",
      created_at: "2026-12-11T00:00:00Z",
    },
    {
      id: "ac-nop",
      title: "캐리어 벽걸이 냉난방기",
      category: "에어컨/냉난방기",
      price: null,
      status: "판매중",
      created_at: "2026-12-12T00:00:00Z",
    },
  ];

  // 업소용 박스 미표기 필터 및 table_fridge 세부유형 분리
  assert.deepEqual(
    filterAndSortGalleryProducts(catalog, {
      activeCategory: "업소용기기",
      boxSize: "none",
      statusFilter: "all",
      effectivePriceRange: "all",
      search: "",
      sort: "latest",
    }).map((p) => p.id),
    ["biz-ice", "biz-table"]
  );
  assert.deepEqual(
    filterAndSortGalleryProducts(catalog, {
      activeCategory: "업소용기기",
      subType: "table_fridge",
      statusFilter: "all",
      effectivePriceRange: "all",
      search: "",
      sort: "latest",
    }).map((p) => p.id),
    ["biz-table"]
  );
  assert.deepEqual(
    filterAndSortGalleryProducts(catalog, {
      activeCategory: "업소용기기",
      subType: "upright_fridge",
      statusFilter: "all",
      effectivePriceRange: "all",
      search: "",
      sort: "latest",
    }).map((p) => p.id),
    ["biz-box"]
  );

  // 에어컨 평수 미표기 집계/필터
  const acPyeongCounts = computePyeongFacetCounts(catalog, {
    activeCategory: "에어컨/냉난방기",
    statusFilter: "all",
    effectivePriceRange: "all",
    search: "",
  });
  assert.equal(acPyeongCounts.unlabeled, 1);

  // 냉장고 용량/냉동고 & 세탁기 용량
  const frCaps = computeCapacityFacetCounts(catalog, {
    activeCategory: "냉장고",
    statusFilter: "all",
    effectivePriceRange: "all",
    search: "",
  });
  assert.equal(frCaps.under300, 2);
  assert.equal(frCaps.over601, 1);
  assert.deepEqual(
    filterAndSortGalleryProducts(catalog, {
      activeCategory: "냉장고",
      subType: "freezer",
      statusFilter: "all",
      effectivePriceRange: "all",
      search: "",
      sort: "latest",
    }).map((p) => p.id),
    ["fr-freezer"]
  );
  assert.deepEqual(
    parseGalleryQueryParams(new URLSearchParams("category=냉장고&cap=over601")),
    { activeCategory: "냉장고", capacityRange: "over601" }
  );
  assert.deepEqual(
    filterAndSortGalleryProducts(catalog, {
      activeCategory: "세탁기/건조기",
      capacityRange: "over21",
      statusFilter: "all",
      effectivePriceRange: "all",
      search: "",
      sort: "latest",
    }).map((p) => p.id),
    ["ws-24"]
  );

  // 기타 세부유형
  assert.deepEqual(
    filterAndSortGalleryProducts(catalog, {
      activeCategory: "기타",
      subType: "tv",
      statusFilter: "all",
      effectivePriceRange: "all",
      search: "",
      sort: "latest",
    }).map((p) => p.id),
    ["etc-tv"]
  );
  assert.deepEqual(
    filterAndSortGalleryProducts(catalog, {
      activeCategory: "기타",
      subType: "small_appliance",
      statusFilter: "all",
      effectivePriceRange: "all",
      search: "",
      sort: "latest",
    }).map((p) => p.id),
    ["etc-mw"]
  );
  assert.deepEqual(
    filterAndSortGalleryProducts(catalog, {
      activeCategory: "기타",
      subType: "other_item",
      statusFilter: "all",
      effectivePriceRange: "all",
      search: "",
      sort: "latest",
    }).map((p) => p.id),
    ["etc-bed"]
  );
});

