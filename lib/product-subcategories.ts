// 파일 경로: lib/product-subcategories.ts
// 셀프견적(및 향후 갤러리 확장) 품목별 자동 소분류 판정 단일 출처(SSOT) 순수 모듈

import {
  normalizeProductCategory,
  type ProductCategoryValue,
} from "./site";

export const ALL_SUBCATEGORY_ID = "all" as const;

export interface ProductSubcategoryInput {
  title?: string | null;
  category?: string | null;
  model_name?: string | null;
  spec_capsules?: readonly string[] | null;
  commercial_hint?: string | null;
}

export interface ProductSubcategoryRule {
  readonly id: string;
  readonly label: string;
  readonly match: (ctx: SubcategoryMatchContext) => boolean;
}

interface SubcategoryMatchContext {
  title: string;
  specs: string;
  combined: string;
  commercialHint: string;
}

export interface ProductSubcategoryTab {
  id: string;
  label: string;
  count: number;
}

const AIRCON_RULES: readonly ProductSubcategoryRule[] = [
  {
    id: "two-in-one",
    label: "투인원·멀티",
    match: ({ title, specs }) =>
      /투인원|2\s*in\s*1|멀티형|멀티\s*에어컨/i.test(`${title} ${specs}`),
  },
  {
    id: "ceiling",
    label: "천장형",
    match: ({ title, specs }) =>
      /천장형|천정형|카세트|4\s*way|4\s*웨이|1\s*way|1\s*웨이|원형\s*천장/i.test(
        `${title} ${specs}`
      ),
  },
  {
    id: "wall",
    label: "벽걸이",
    match: ({ title, specs }) => /벽걸이/i.test(`${title} ${specs}`),
  },
  {
    id: "stand",
    label: "스탠드",
    match: ({ title, specs }) => /스탠드/i.test(`${title} ${specs}`),
  },
  {
    id: "etc",
    label: "실외기·기타",
    match: () => true,
  },
];

const COMMERCIAL_RULES: readonly ProductSubcategoryRule[] = [
  {
    id: "showcase",
    label: "쇼케이스",
    match: ({ title, specs, commercialHint }) => {
      if (/체스트\s*냉동/.test(title)) return false;
      if (
        /쇼케이스|숙성고|숙성\s*냉장|낙농/i.test(title) ||
        /쇼케이스/i.test(specs)
      ) {
        return true;
      }
      return commercialHint === "showcase";
    },
  },
  {
    id: "table-fridge",
    label: "테이블·토핑냉장",
    match: ({ title, specs }) =>
      /테이블\s*(?:냉장|냉동|반찬)|찬밧드|토핑\s*냉장|김밥\s*(?:밧드|토핑|냉장)|반찬\s*냉장/i.test(
        title
      ) || /테이블냉장/i.test(specs),
  },
  {
    id: "ice-washer",
    label: "제빙기·세척기",
    match: ({ title, specs }) =>
      /제빙기|식기\s*세척기|세척기/i.test(`${title} ${specs}`),
  },
  {
    id: "box-fridge",
    label: "박스형 냉장·냉동",
    match: ({ title, specs }) =>
      /\d+\s*박스|체스트\s*냉동|육수\s*냉장|유닛\s*쿨러|냉동창고|글라스\s*냉장고|올냉장고|올냉동고|냉장냉동고|냉동냉장고/i.test(
        `${title} ${specs}`
      ),
  },
  {
    id: "kitchen-etc",
    label: "조리·주방·집기",
    match: () => true,
  },
];

const FRIDGE_RULES: readonly ProductSubcategoryRule[] = [
  {
    id: "kimchi",
    label: "김치냉장고",
    match: ({ title }) => /김치|딤채|지펠아삭|김치톡톡/i.test(title),
  },
  {
    id: "large-door",
    label: "양문형·4도어",
    match: ({ title, specs }) =>
      /양문형|양문|4도어|포도어|매직스페이스/i.test(`${title} ${specs}`),
  },
  {
    id: "compact-general",
    label: "일반·미니·변온",
    match: () => true,
  },
];

const LAUNDRY_RULES: readonly ProductSubcategoryRule[] = [
  {
    id: "etc",
    label: "모음·기타",
    match: ({ title }) =>
      /모음|다량\s*보유|세트\s*모음/.test(title) &&
      !/\d+\s*kg/i.test(title),
  },
  {
    id: "dryer",
    label: "건조기",
    match: ({ title }) => /건조기|워시타워/i.test(title),
  },
  {
    id: "top-load",
    label: "통돌이·일반",
    match: ({ title, specs }) =>
      /통돌이|통버블|워블|전자동|공기방울/i.test(title) ||
      (/통돌이/i.test(specs) && !/드럼\s*세탁/.test(title)),
  },
  {
    id: "drum",
    label: "드럼세탁기",
    match: ({ title, specs }) =>
      /드럼|트롬/i.test(title) || /드럼형/i.test(specs),
  },
  {
    id: "etc",
    label: "모음·기타",
    match: () => true,
  },
];

const OTHER_RULES: readonly ProductSubcategoryRule[] = [
  {
    id: "tv",
    label: "TV",
    match: ({ title }) => /\bTV\b|티비|텔레비전|QLED|OLED|UHD|인치/i.test(title),
  },
  {
    id: "kitchen-small",
    label: "전자레인지·오븐",
    match: ({ title }) =>
      /전자레인지|광파오븐|오븐|밥솥|에어프라이어/i.test(title),
  },
  {
    id: "living-etc",
    label: "생활가전·가구",
    match: () => true,
  },
];

export const PRODUCT_SUBCATEGORY_RULES: Record<
  ProductCategoryValue,
  readonly ProductSubcategoryRule[]
> = {
  "에어컨/냉난방기": AIRCON_RULES,
  업소용기기: COMMERCIAL_RULES,
  냉장고: FRIDGE_RULES,
  "세탁기/건조기": LAUNDRY_RULES,
  기타: OTHER_RULES,
};

const DISPLAY_ORDER_BY_CATEGORY: Record<
  ProductCategoryValue,
  readonly { id: string; label: string }[]
> = {
  "에어컨/냉난방기": [
    { id: "wall", label: "벽걸이" },
    { id: "stand", label: "스탠드" },
    { id: "ceiling", label: "천장형" },
    { id: "two-in-one", label: "투인원·멀티" },
    { id: "etc", label: "실외기·기타" },
  ],
  업소용기기: [
    { id: "box-fridge", label: "박스형 냉장·냉동" },
    { id: "table-fridge", label: "테이블·토핑냉장" },
    { id: "showcase", label: "쇼케이스" },
    { id: "ice-washer", label: "제빙기·세척기" },
    { id: "kitchen-etc", label: "조리·주방·집기" },
  ],
  냉장고: [
    { id: "kimchi", label: "김치냉장고" },
    { id: "large-door", label: "양문형·4도어" },
    { id: "compact-general", label: "일반·미니·변온" },
  ],
  "세탁기/건조기": [
    { id: "drum", label: "드럼세탁기" },
    { id: "top-load", label: "통돌이·일반" },
    { id: "dryer", label: "건조기" },
    { id: "etc", label: "모음·기타" },
  ],
  기타: [
    { id: "tv", label: "TV" },
    { id: "kitchen-small", label: "전자레인지·오븐" },
    { id: "living-etc", label: "생활가전·가구" },
  ],
};

function buildMatchContext(
  product: ProductSubcategoryInput
): SubcategoryMatchContext {
  const title = (product.title || "").trim();
  const specs = Array.isArray(product.spec_capsules)
    ? product.spec_capsules.join(" ")
    : "";
  const model = (product.model_name || "").trim();
  const commercialHint = (product.commercial_hint || "").trim();
  return {
    title,
    specs,
    combined: `${title} ${model} ${specs}`.trim(),
    commercialHint,
  };
}

/**
 * 단일 제품을 상호 배타적인 1개의 소분류(id, label)로 결정적 분류합니다.
 * - 대분류 내 모든 제품은 정확히 하나의 소분류에 귀속되어 건수 합계가 항상 일치합니다.
 */
export function classifyProductSubcategory(product: ProductSubcategoryInput): {
  category: ProductCategoryValue;
  id: string;
  label: string;
} {
  const category = normalizeProductCategory(product.category);
  const rules = PRODUCT_SUBCATEGORY_RULES[category];
  const ctx = buildMatchContext(product);

  for (const rule of rules) {
    if (rule.match(ctx)) {
      return { category, id: rule.id, label: rule.label };
    }
  }

  const fallback = rules[rules.length - 1];
  return { category, id: fallback.id, label: fallback.label };
}

/**
 * 선택된 대분류에 속하는 매물 목록에서 2단 소분류 필터 탭 목록을 계산합니다.
 * - 맨 앞에 `"전체"` 탭을 두고, 현재 매물이 1건 이상 존재하는 소분류만 표시 순서대로 반환합니다.
 * - `"전체"` 대분류이거나 유효한 소분류가 2개 미만이면 빈 배열을 반환합니다.
 */
export function computeCategorySubcategoryTabs(
  products: readonly ProductSubcategoryInput[],
  selectedCategory: string
): ProductSubcategoryTab[] {
  if (!selectedCategory || selectedCategory === "전체") {
    return [];
  }

  const normalizedCat = normalizeProductCategory(selectedCategory);
  const displayOrder = DISPLAY_ORDER_BY_CATEGORY[normalizedCat];
  if (!displayOrder) return [];

  const counts = new Map<string, number>();
  let totalInCategory = 0;

  for (const product of products) {
    if (normalizeProductCategory(product.category) !== normalizedCat) {
      continue;
    }
    totalInCategory += 1;
    const { id } = classifyProductSubcategory(product);
    counts.set(id, (counts.get(id) || 0) + 1);
  }

  if (totalInCategory === 0) return [];

  const populatedTabs: ProductSubcategoryTab[] = [];
  for (const entry of displayOrder) {
    const count = counts.get(entry.id) || 0;
    if (count > 0) {
      populatedTabs.push({ id: entry.id, label: entry.label, count });
    }
  }

  if (populatedTabs.length <= 1) {
    return [];
  }

  return [
    { id: ALL_SUBCATEGORY_ID, label: "전체", count: totalInCategory },
    ...populatedTabs,
  ];
}

export function getSubcategoryLabel(
  selectedCategory: string,
  subcategoryId: string
): string | null {
  if (!selectedCategory || selectedCategory === "전체") return null;
  if (!subcategoryId || subcategoryId === ALL_SUBCATEGORY_ID) return "전체";
  const normalizedCat = normalizeProductCategory(selectedCategory);
  const match = DISPLAY_ORDER_BY_CATEGORY[normalizedCat]?.find(
    (entry) => entry.id === subcategoryId
  );
  return match ? match.label : null;
}
