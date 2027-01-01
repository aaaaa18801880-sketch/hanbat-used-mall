// 파일 경로: lib/gallery-filter.ts
// 판매 제품 갤러리 필터·정렬·카운트·URL 쿼리 동기화 순수 도메인 헬퍼

import {
  extractManufacturerBrand,
  extractModelName,
  extractWidthMmFromText,
  hasProductPrice,
  isProductPendingReview,
  isProductReserved,
  isProductSold,
  matchesSearchQuery,
  normalizeProductCategory,
  PRODUCT_CATEGORIES,
  toProductCardSummary,
  type ProductCardSummaryItem,
  type ProductCardSummarySource,
} from "./site";
import { matchProductBrandLabel } from "./product-card-meta";

export type PriceRangeOption =
  | "all"
  | "under30"
  | "30to70"
  | "70to150"
  | "over150";
export type SortOption =
  | "latest"
  | "yearDesc"
  | "capacityDesc"
  | "capacityAsc"
  | "views"
  | "priceAsc"
  | "priceDesc";
export type StatusFilter = "all" | "selling" | "reserved" | "sold";
export type VoltageFilter = "all" | "220v" | "380v";
export type PyeongRangeOption =
  | "all"
  | "under10"
  | "11to20"
  | "21to35"
  | "over36"
  | "unlabeled";
export type CapacityRangeOption =
  | "all"
  | "under300"
  | "301to600"
  | "over601"
  | "under16"
  | "17to20"
  | "over21"
  | "unlabeled";
export type GalleryViewMode = "card" | "table";

export const CATEGORIES_WITH_ALL = ["전체", ...PRODUCT_CATEGORIES] as const;
export const PAGE_STEP = 24;

export const PYEONG_RANGE_OPTIONS: ReadonlyArray<{
  value: Exclude<PyeongRangeOption, "unlabeled">;
  label: string;
}> = [
  { value: "all", label: "전체 평수" },
  { value: "under10", label: "10평 이하" },
  { value: "11to20", label: "11~20평" },
  { value: "21to35", label: "21~35평" },
  { value: "over36", label: "36평 이상" },
] as const;

export const FRIDGE_CAPACITY_OPTIONS: ReadonlyArray<{
  value: Exclude<CapacityRangeOption, "under16" | "17to20" | "over21" | "unlabeled">;
  label: string;
}> = [
  { value: "all", label: "전체 용량" },
  { value: "under300", label: "300L 이하" },
  { value: "301to600", label: "301~600L" },
  { value: "over601", label: "601L 이상" },
] as const;

export const WASHER_CAPACITY_OPTIONS: ReadonlyArray<{
  value: Exclude<CapacityRangeOption, "under300" | "301to600" | "over601" | "unlabeled">;
  label: string;
}> = [
  { value: "all", label: "전체 용량" },
  { value: "under16", label: "16kg 이하" },
  { value: "17to20", label: "17~20kg" },
  { value: "over21", label: "21kg 이상" },
] as const;

export function getCapacityOptionLabel(
  category: string,
  value: CapacityRangeOption
): string {
  if (value === "unlabeled") return "용량 미표기";
  const list =
    category === "냉장고"
      ? FRIDGE_CAPACITY_OPTIONS
      : category === "세탁기/건조기"
      ? WASHER_CAPACITY_OPTIONS
      : [];
  return list.find((opt) => opt.value === value)?.label ?? value;
}

export const VOLTAGE_FILTER_OPTIONS: ReadonlyArray<{
  value: VoltageFilter;
  label: string;
}> = [
  { value: "all", label: "전체 전압" },
  { value: "220v", label: "단상 220V" },
  { value: "380v", label: "삼상 380V" },
] as const;

export const SORT_OPTION_LABELS: Record<SortOption, string> = {
  latest: "최신 등록순",
  yearDesc: "최신 제조년월순",
  capacityDesc: "평형·용량 큰순",
  capacityAsc: "평형·용량 작은순",
  views: "조회 많은순",
  priceAsc: "낮은 가격순",
  priceDesc: "높은 가격순",
};

export const STATUS_FILTER_LABELS: Record<StatusFilter, string> = {
  all: "전체 상태",
  selling: "판매중만",
  reserved: "예약중",
  sold: "판매완료",
};

export const PRICE_RANGE_OPTIONS: ReadonlyArray<{
  value: PriceRangeOption;
  label: string;
  min?: number;
  max?: number;
}> = [
  { value: "all", label: "전체 가격대" },
  { value: "under30", label: "30만원 이하", max: 300000 },
  { value: "30to70", label: "30만 ~ 70만원", min: 300000, max: 700000 },
  { value: "70to150", label: "70만 ~ 150만원", min: 700000, max: 1500000 },
  { value: "over150", label: "150만원 이상", min: 1500000 },
] as const;

export type ActiveGalleryFilterChipKey =
  | "category"
  | "subType"
  | "pyeong"
  | "box"
  | "capacity"
  | "brand"
  | "search"
  | "status"
  | "voltage"
  | "price";

export interface ActiveGalleryFilterChip {
  key: ActiveGalleryFilterChipKey;
  label: string;
  ariaLabel: string;
}

export interface ApplianceSubTypeOption {
  value: string;
  label: string;
  iconKey:
    | "all"
    | "ac_cooling"
    | "ac_heat_cool"
    | "ac_stand"
    | "ac_wall"
    | "ac_ceiling"
    | "fridge_4door"
    | "fridge_general"
    | "fridge_kimchi"
    | "washer_drum"
    | "washer_top"
    | "washer_dryer"
    | "biz_fridge"
    | "biz_table"
    | "biz_showcase"
    | "biz_kitchen"
    | "fridge_freezer"
    | "etc_tv"
    | "etc_small"
    | "etc_other";
}

export const APPLIANCE_SUBTYPES_BY_CATEGORY: Record<
  string,
  readonly ApplianceSubTypeOption[]
> = {
  "에어컨/냉난방기": [
    { value: "all", label: "전체", iconKey: "all" },
    { value: "cooling", label: "냉방기", iconKey: "ac_cooling" },
    { value: "heat_cool", label: "냉난방기", iconKey: "ac_heat_cool" },
    { value: "stand", label: "스탠드", iconKey: "ac_stand" },
    { value: "wall", label: "벽걸이", iconKey: "ac_wall" },
    { value: "ceiling", label: "천장형", iconKey: "ac_ceiling" },
  ],
  냉장고: [
    { value: "all", label: "전체", iconKey: "all" },
    { value: "side_by_side", label: "양문·4도어", iconKey: "fridge_4door" },
    { value: "general", label: "일반·소형", iconKey: "fridge_general" },
    { value: "kimchi", label: "김치냉장고", iconKey: "fridge_kimchi" },
    { value: "freezer", label: "냉동·변온", iconKey: "fridge_freezer" },
  ],
  "세탁기/건조기": [
    { value: "all", label: "전체", iconKey: "all" },
    { value: "drum", label: "드럼세탁기", iconKey: "washer_drum" },
    { value: "top_load", label: "통돌이", iconKey: "washer_top" },
    { value: "dryer", label: "건조기·타워", iconKey: "washer_dryer" },
  ],
  업소용기기: [
    { value: "all", label: "전체", iconKey: "all" },
    { value: "upright_fridge", label: "박스형·체스트", iconKey: "biz_fridge" },
    { value: "table_fridge", label: "테이블·토핑", iconKey: "biz_table" },
    { value: "showcase", label: "쇼케이스", iconKey: "biz_showcase" },
    { value: "ice_kitchen", label: "제빙기·주방", iconKey: "biz_kitchen" },
  ],
  기타: [
    { value: "all", label: "전체", iconKey: "all" },
    { value: "tv", label: "TV·디스플레이", iconKey: "etc_tv" },
    { value: "small_appliance", label: "주방·생활소형", iconKey: "etc_small" },
    { value: "other_item", label: "기타 품목", iconKey: "etc_other" },
  ],
};

export function getApplianceSubTypeOptions(
  category: string
): readonly ApplianceSubTypeOption[] {
  return APPLIANCE_SUBTYPES_BY_CATEGORY[category] ?? [];
}

export function getApplianceSubTypeLabel(
  category: string,
  subType?: string | null
): string | null {
  if (!subType || subType === "all") return null;
  const opt = getApplianceSubTypeOptions(category).find(
    (item) => item.value === subType
  );
  return opt?.label ?? null;
}

export function matchesApplianceSubType(
  product: Pick<
    FilterableGalleryProduct,
    "title" | "description" | "category" | "sub_types"
  >,
  activeCategory: string,
  subType?: string | null
): boolean {
  if (!subType || subType === "all") return true;
  if (Array.isArray(product.sub_types)) {
    return product.sub_types.includes(subType);
  }
  const combined = `${product.title ?? ""} ${product.description ?? ""}`;

  if (activeCategory === "에어컨/냉난방기") {
    const isHeatCool = /(?:냉난방|온풍|히트펌프|난방\s*기능|난방\s*능력|난방\s*면적)/i.test(
      combined
    );
    if (subType === "heat_cool") return isHeatCool;
    if (subType === "cooling") return !isHeatCool;
    if (subType === "stand") return /(?:스탠드|투인원|2in1|멀티형|멀티\s*에어컨)/i.test(combined);
    if (subType === "wall") return /(?:벽걸이|벽부형)/i.test(combined);
    if (subType === "ceiling")
      return /(?:천장|천정|시스템\s*에어컨|4way|1way|카세트)/i.test(combined);
    return true;
  }

  if (activeCategory === "냉장고") {
    const isKimchi = /(?:김치|딤채|뚜껑형)/i.test(combined);
    const isFreezer = /(?:냉동고|변온냉동|컨버터블)/i.test(combined);
    const isLarge = /(?:양문|4도어|비스포크|디오스|프렌치|T형|매직스페이스)/i.test(
      combined
    );
    if (subType === "kimchi") return isKimchi;
    if (subType === "freezer") return !isKimchi && isFreezer;
    if (subType === "side_by_side") return !isKimchi && !isFreezer && isLarge;
    if (subType === "general") return !isKimchi && !isFreezer && !isLarge;
    return true;
  }

  if (activeCategory === "세탁기/건조기") {
    const isDryer = /(?:건조기|워시타워|스타일러|의류관리|에어드레서)/i.test(
      combined
    );
    const isDrum = /(?:드럼|트롬|플렉스워시|그랑데\s*AI.*세탁)/i.test(combined);
    const isTopLoad = /(?:통돌이|전자동|일반세탁|워블|액티브워시)/i.test(combined);
    if (subType === "dryer") return isDryer;
    if (subType === "drum") return isDrum && !/(?:^|\s)건조기(?:\s|$)/.test(product.title ?? "");
    if (subType === "top_load") return isTopLoad || (!isDrum && !isDryer);
    return true;
  }

  if (activeCategory === "업소용기기") {
    const isShowcase = /(?:쇼케이스|음료냉장|제과|케이크|오픈\s*냉장|정육|낙농)/i.test(
      combined
    );
    const isTableFridge =
      /(?:테이블\s*냉|작업대\s*냉|찬밧드|반찬\s*냉장|토핑|김밥.*냉장|밧드\s*토핑|UDS-1[258]R)/i.test(
        combined
      );
    const isKitchen =
      /(?:제빙기|식기세척|튀김기|그릴|구이기|로스타|국솥|해면기|오븐|커피|자판기|에스프레소|가스레인지|가스\s*렌지|중화렌지|면렌지|인덕션|온장고|온수기|소독기|실링기|디스펜서|그리들|평철판|유닛쿨러|의자|홀\s*가구|집기류)/i.test(
        combined
      );
    const isUprightFridge =
      /(?:박스|체스트|육수냉장고|냉장고|냉동고|냉장냉동|간냉식|직냉식|급속냉동)/i.test(
        combined
      );
    if (subType === "showcase") return isShowcase;
    if (subType === "table_fridge") return !isShowcase && isTableFridge;
    if (subType === "ice_kitchen") return !isShowcase && !isTableFridge && isKitchen;
    if (subType === "upright_fridge") {
      return !isShowcase && !isTableFridge && !isKitchen && isUprightFridge;
    }
    return true;
  }

  if (activeCategory === "기타") {
    const isTv = /\b(?:TV|OLED|QLED|UHD|LED)\b|티비|인치/i.test(combined);
    const isSmall = /(?:광파오븐|전자레인지|전기밥솥|밥솥|공기청정기|청소기)/i.test(
      combined
    );
    if (subType === "tv") return isTv;
    if (subType === "small_appliance") return !isTv && isSmall;
    if (subType === "other_item") return !isTv && !isSmall;
    return true;
  }

  return true;
}

export function buildActiveGalleryFilterChips(state: {
  activeCategory: string;
  subType?: string;
  pyeongRange?: PyeongRangeOption;
  boxSize?: string;
  capacityRange?: CapacityRangeOption;
  brandFilter?: string;
  search: string;
  statusFilter: StatusFilter;
  voltageFilter: VoltageFilter;
  priceRange: PriceRangeOption;
  hasPricedProducts: boolean;
}): ActiveGalleryFilterChip[] {
  const chips: ActiveGalleryFilterChip[] = [];

  if (state.activeCategory && state.activeCategory !== "전체") {
    chips.push({
      key: "category",
      label: state.activeCategory,
      ariaLabel: `카테고리 필터 '${state.activeCategory}' 해제`,
    });

    const subLabel = getApplianceSubTypeLabel(
      state.activeCategory,
      state.subType
    );
    if (subLabel) {
      chips.push({
        key: "subType",
        label: subLabel,
        ariaLabel: `세부 유형 필터 '${subLabel}' 해제`,
      });
    }
  }

  const allowPyeong =
    !state.activeCategory ||
    state.activeCategory === "전체" ||
    state.activeCategory === "에어컨/냉난방기";
  if (allowPyeong && state.pyeongRange && state.pyeongRange !== "all") {
    const label =
      state.pyeongRange === "unlabeled"
        ? "평수 미표기"
        : PYEONG_RANGE_OPTIONS.find((opt) => opt.value === state.pyeongRange)
            ?.label ?? state.pyeongRange;
    chips.push({
      key: "pyeong",
      label,
      ariaLabel: `평수 필터 '${label}' 해제`,
    });
  }

  const allowBox =
    !state.activeCategory ||
    state.activeCategory === "전체" ||
    state.activeCategory === "업소용기기";
  const trimmedBox = (state.boxSize ?? "").trim();
  if (allowBox && trimmedBox !== "" && trimmedBox !== "all") {
    const label = trimmedBox === "none" ? "박스 미표기" : `${trimmedBox}박스`;
    chips.push({
      key: "box",
      label,
      ariaLabel: `박스 규격 필터 '${label}' 해제`,
    });
  }

  if (
    (state.activeCategory === "냉장고" ||
      state.activeCategory === "세탁기/건조기") &&
    state.capacityRange &&
    state.capacityRange !== "all"
  ) {
    const label = getCapacityOptionLabel(
      state.activeCategory,
      state.capacityRange
    );
    chips.push({
      key: "capacity",
      label,
      ariaLabel: `용량 필터 '${label}' 해제`,
    });
  }

  const trimmedBrand = (state.brandFilter ?? "").trim();
  if (trimmedBrand !== "" && trimmedBrand !== "all") {
    chips.push({
      key: "brand",
      label: trimmedBrand,
      ariaLabel: `브랜드 필터 '${trimmedBrand}' 해제`,
    });
  }

  const trimmedSearch = state.search.trim();
  if (trimmedSearch !== "") {
    chips.push({
      key: "search",
      label: `'${trimmedSearch}'`,
      ariaLabel: `검색어 '${trimmedSearch}' 해제`,
    });
  }

  if (state.statusFilter !== "all") {
    const label = STATUS_FILTER_LABELS[state.statusFilter];
    chips.push({
      key: "status",
      label,
      ariaLabel: `판매 상태 필터 '${label}' 해제`,
    });
  }

  if (state.voltageFilter !== "all") {
    const label =
      VOLTAGE_FILTER_OPTIONS.find((v) => v.value === state.voltageFilter)
        ?.label ?? state.voltageFilter;
    chips.push({
      key: "voltage",
      label,
      ariaLabel: `전원 규격 필터 '${label}' 해제`,
    });
  }

  if (state.hasPricedProducts && state.priceRange !== "all") {
    const label =
      PRICE_RANGE_OPTIONS.find((p) => p.value === state.priceRange)?.label ??
      state.priceRange;
    chips.push({
      key: "price",
      label,
      ariaLabel: `가격대 필터 '${label}' 해제`,
    });
  }

  return chips;
}

export const SITUATION_PRESETS = [
  {
    label: "원룸·자취필수",
    category: "냉장고",
    keyword: "",
    desc: "원룸·오피스텔 입주용 가전",
  },
  {
    label: "카페·디저트창업",
    category: "업소용기기",
    keyword: "쇼케이스",
    desc: "제빙기·테이블냉장·쇼케이스",
  },
  {
    label: "식당·주방설비",
    category: "업소용기기",
    keyword: "45박스",
    desc: "45박스·식기세척기·작업대",
  },
  {
    label: "사계절 냉난방",
    category: "에어컨/냉난방기",
    keyword: "냉난방",
    desc: "상가·사무실·가정용 냉난방기",
  },
] as const;

export interface FilterableGalleryProduct {
  title: string;
  category: string | null;
  description?: string | null;
  brand?: string | null;
  model_name?: string | null;
  spec_capsules?: string[] | null;
  width_mm?: number | null;
  voltage?: "220v" | "380v" | null;
  pyeong?: number | null;
  box_size?: number | null;
  manufacture_ym?: number | null;
  capacity_metric?: ProductCapacityMetric | null;
  sub_types?: string[] | null;
  search_text?: string | null;
  price: number | null;
  status: string | null;
  created_at: string;
  views?: number | null;
}

export interface GalleryListSummaryItem extends ProductCardSummaryItem {
  brand: string | null;
  voltage: "220v" | "380v" | null;
  pyeong: number | null;
  box_size: number | null;
  manufacture_ym: number | null;
  capacity_metric: ProductCapacityMetric | null;
  sub_types: string[];
  search_text: string | null;
}

export interface BrandFacetOption {
  value: string;
  label: string;
  count: number;
}

export interface BoxFacetOption {
  value: string;
  label: string;
  box: number;
  count: number;
}

const BOILERPLATE_SEARCH_LINE_RE =
  /(?:한밭중고전자|대전천서로|중촌동|세금계산서|현금영수증|무상\s*보증|무상\s*A\/S|출장\s*점검|전용\s*주차|카카오톡|문의\s*전화|042-523|010-6631|배송\s*안내|결제\s*안내)/i;

function buildCompactGallerySearchText(
  title: string,
  description?: string | null
): string | null {
  if (!description) return null;
  const titleLower = title.toLowerCase();
  const lines = description
    .split(/\r?\n/)
    .map((line) => line.replace(/^[\s•·\-*▪▸▶✅✔★]+/, "").trim())
    .filter((line) => line.length >= 2 && !BOILERPLATE_SEARCH_LINE_RE.test(line));

  const picked: string[] = [];
  let totalLen = 0;
  for (const line of lines) {
    const normalized = line.replace(/\s+/g, " ");
    if (titleLower.includes(normalized.toLowerCase())) continue;
    if (totalLen + normalized.length > 180) {
      const remaining = 180 - totalLen;
      if (remaining >= 24) {
        picked.push(normalized.slice(0, remaining));
      }
      break;
    }
    picked.push(normalized);
    totalLen += normalized.length + 1;
  }
  return picked.length > 0 ? picked.join(" ") : null;
}

/**
 * 갤러리 목록 SSR/클라이언트용 경량 상품 DTO 변환기
 * - 긴 description 원문 대신 필터·정렬·검색에 필요한 사전 계산 지표와 요약 검색어만 담아
 *   RSC 직렬화 페이로드를 대폭 절감합니다.
 */
export function toGalleryListSummary(
  item: ProductCardSummarySource
): GalleryListSummaryItem {
  const base = toProductCardSummary(item);
  const normalizedCategory = normalizeProductCategory(item.category);
  const subOptions = getApplianceSubTypeOptions(normalizedCategory);
  const subTypes: string[] = [];
  for (const opt of subOptions) {
    if (opt.value === "all") continue;
    if (
      matchesApplianceSubType(
        {
          title: item.title,
          category: item.category,
          description: item.description,
        },
        normalizedCategory,
        opt.value
      )
    ) {
      subTypes.push(opt.value);
    }
  }

  return {
    ...base,
    brand: extractManufacturerBrand(item.title, item.description),
    voltage: extractProductVoltage(item.title, item.description),
    pyeong: extractProductPyeong(item.title, item.description, item.category),
    box_size: extractProductBoxSize(item.title, item.description),
    manufacture_ym: extractProductManufactureDateValue(
      item.title,
      item.description
    ),
    capacity_metric: extractProductCapacityMetric(
      item.title,
      item.description,
      item.category
    ),
    sub_types: subTypes,
    search_text: buildCompactGallerySearchText(item.title, item.description),
  };
}

export interface GalleryFilterState {
  activeCategory: string;
  subType?: string;
  pyeongRange?: PyeongRangeOption;
  boxSize?: string;
  capacityRange?: CapacityRangeOption;
  brandFilter?: string;
  search: string;
  sort: SortOption;
  statusFilter: StatusFilter;
  voltageFilter?: VoltageFilter;
  priceRange: PriceRangeOption;
  viewMode: GalleryViewMode;
}

const VALID_SORTS = new Set<SortOption>([
  "latest",
  "yearDesc",
  "capacityDesc",
  "capacityAsc",
  "views",
  "priceAsc",
  "priceDesc",
]);
const VALID_STATUSES = new Set<StatusFilter>([
  "all",
  "selling",
  "reserved",
  "sold",
]);
const VALID_VOLTAGES = new Set<VoltageFilter>(["all", "220v", "380v"]);
const VALID_PYEONG_RANGES = new Set<PyeongRangeOption>([
  "all",
  "under10",
  "11to20",
  "21to35",
  "over36",
  "unlabeled",
]);
const VALID_FRIDGE_CAPS = new Set<CapacityRangeOption>([
  "all",
  "under300",
  "301to600",
  "over601",
  "unlabeled",
]);
const VALID_WASHER_CAPS = new Set<CapacityRangeOption>([
  "all",
  "under16",
  "17to20",
  "over21",
  "unlabeled",
]);
const VALID_PRICE_RANGES = new Set<PriceRangeOption>([
  "all",
  "under30",
  "30to70",
  "70to150",
  "over150",
]);

export interface ProductCapacityMetric {
  value: number;
  unit: "평" | "L" | "kg" | "박스" | "mm";
  normalizedScore: number;
}

/**
 * 제목과 상세 설명에서 제조년월을 YYYYMM 정수(월 미표기 시 YYYY00)로 추출합니다.
 */
export function extractProductManufactureDateValue(
  title?: string | null,
  description?: string | null
): number | null {
  const combined = `${title ?? ""}\n${description ?? ""}`;
  if (!combined.trim()) return null;

  const isValidYear = (year: number) => year >= 2010 && year <= 2035;

  // 1순위: 월까지 표기된 제조년월 우선 추출 (예: "2024년 4월", "2019-06")
  const korMonthMatch = combined.match(
    /(?:^|[^\d])(20[12]\d)\s*년\s*(0?[1-9]|1[0-2])\s*월/
  );
  if (korMonthMatch) {
    const year = Number(korMonthMatch[1]);
    if (isValidYear(year)) {
      return year * 100 + Number(korMonthMatch[2]);
    }
  }

  const dashMonthMatch = combined.match(
    /(?:^|[^\d])(20[12]\d)[-.](0?[1-9]|1[0-2])(?=$|[^\d])/
  );
  if (dashMonthMatch) {
    const year = Number(dashMonthMatch[1]);
    if (isValidYear(year)) {
      return year * 100 + Number(dashMonthMatch[2]);
    }
  }

  // 2순위: 연도만 표기된 경우 (예: "2024년 제조", "2022년식", "'23년식")
  const korYearMatch = combined.match(/(?:^|[^\d])(20[12]\d)\s*년/);
  if (korYearMatch) {
    const year = Number(korYearMatch[1]);
    if (isValidYear(year)) {
      return year * 100;
    }
  }

  const shortMatch = combined.match(/(?:'|\b)([12]\d)\s*년(?:식|형)/);
  if (shortMatch) {
    const year = 2000 + Number(shortMatch[1]);
    if (isValidYear(year)) {
      return year * 100;
    }
  }

  return null;
}

/**
 * 제목·상세 설명·카테고리에서 평형/용량 크기 지표를 추출합니다.
 */
export function extractProductCapacityMetric(
  title?: string | null,
  description?: string | null,
  category?: string | null
): ProductCapacityMetric | null {
  const combined = `${title ?? ""}\n${description ?? ""}`;
  if (!combined.trim()) return null;

  const normalizedCategory = normalizeProductCategory(category);

  const pyeongMatch = combined.match(
    /(?<![A-Za-z0-9])(\d{1,3}(?:\.\d+)?)\s*평형?/
  );
  if (pyeongMatch) {
    const val = Number(pyeongMatch[1]);
    if (Number.isFinite(val) && val > 0 && val <= 300) {
      return { value: val, unit: "평", normalizedScore: val * 30 };
    }
  }

  if (normalizedCategory === "에어컨/냉난방기") {
    const kwMatch = combined.match(
      /(?<![A-Za-z0-9])(\d{1,2}(?:\.\d+)?)\s*kW\b/i
    );
    if (kwMatch) {
      const kw = Number(kwMatch[1]);
      if (Number.isFinite(kw) && kw > 0 && kw <= 100) {
        const pyeong = Math.round((kw / 0.4) * 10) / 10;
        return { value: pyeong, unit: "평", normalizedScore: pyeong * 30 };
      }
    }
  }

  const boxMatch = combined.match(/(?<![A-Za-z0-9])(\d{2,3})\s*박스/);
  if (boxMatch) {
    const val = Number(boxMatch[1]);
    if (Number.isFinite(val) && val > 0) {
      return { value: val, unit: "박스", normalizedScore: val * 26 };
    }
  }

  const literMatch = combined.match(
    /(?<![A-Za-z0-9-])(\d{2,4}(?:,\d{3})*)\s*(?:L|리터)(?![A-Za-z0-9])/i
  );
  if (literMatch) {
    const val = Number(literMatch[1].replace(/,/g, ""));
    if (Number.isFinite(val) && val >= 10 && val <= 9999) {
      return { value: val, unit: "L", normalizedScore: val };
    }
  }

  const kgMatch = combined.match(
    /(?<![A-Za-z0-9-])(\d{1,3}(?:\.\d+)?)\s*kg(?![A-Za-z0-9])/i
  );
  if (kgMatch) {
    const val = Number(kgMatch[1]);
    if (Number.isFinite(val) && val > 0) {
      return { value: val, unit: "kg", normalizedScore: val * 20 };
    }
  }

  const widthMm = extractWidthMmFromText(combined);
  if (widthMm) {
    return { value: widthMm, unit: "mm", normalizedScore: widthMm * 0.4 };
  }

  return null;
}

/**
 * 제목과 상세 설명에서 평수(에어컨/냉난방기 한정 kW → 평 환산 포함)를 추출합니다.
 */
export function extractProductPyeong(
  title?: string | null,
  description?: string | null,
  category?: string | null
): number | null {
  const combined = `${title ?? ""}\n${description ?? ""}`;
  if (!combined.trim()) return null;

  const pyeongMatch = combined.match(
    /(?<![A-Za-z0-9])(\d{1,3}(?:\.\d+)?)\s*평형?/
  );
  if (pyeongMatch) {
    const val = Number(pyeongMatch[1]);
    if (Number.isFinite(val) && val > 0 && val <= 300) {
      return val;
    }
  }

  if (normalizeProductCategory(category) === "에어컨/냉난방기") {
    const kwMatch = combined.match(
      /(?<![A-Za-z0-9])(\d{1,2}(?:\.\d+)?)\s*kW\b/i
    );
    if (kwMatch) {
      const kw = Number(kwMatch[1]);
      if (Number.isFinite(kw) && kw > 0 && kw <= 100) {
        return Math.round((kw / 0.4) * 10) / 10;
      }
    }
  }

  return null;
}

/**
 * 제목과 상세 설명에서 업소용 박스 규격(예: 15, 25, 30, 35, 45, 65박스)을 추출합니다.
 */
export function extractProductBoxSize(
  title?: string | null,
  description?: string | null
): number | null {
  const combined = `${title ?? ""}\n${description ?? ""}`;
  if (!combined.trim()) return null;

  const boxMatch = combined.match(/(?<![A-Za-z0-9])(\d{2,3})\s*박스/);
  if (boxMatch) {
    const val = Number(boxMatch[1]);
    if (Number.isFinite(val) && val >= 10 && val <= 120) {
      return val;
    }
  }

  return null;
}

export function matchesPyeongRange(
  pyeong: number | null,
  range: PyeongRangeOption
): boolean {
  if (range === "all") return true;
  if (range === "unlabeled") return pyeong === null || !Number.isFinite(pyeong);
  if (pyeong === null || !Number.isFinite(pyeong)) return false;
  if (range === "under10") return pyeong <= 10;
  if (range === "11to20") return pyeong > 10 && pyeong <= 20;
  if (range === "21to35") return pyeong > 20 && pyeong <= 35;
  if (range === "over36") return pyeong > 35;
  return true;
}

function resolveProductCapacityValue(
  p: FilterableGalleryProduct,
  category: string
): number | null {
  const metric =
    p.capacity_metric !== undefined
      ? p.capacity_metric
      : extractProductCapacityMetric(p.title, p.description, p.category);
  if (category === "냉장고") {
    return metric?.unit === "L" ? metric.value : null;
  }
  if (category === "세탁기/건조기") {
    return metric?.unit === "kg" ? metric.value : null;
  }
  return null;
}

export function matchesCapacityRange(
  value: number | null,
  category: string,
  range: CapacityRangeOption
): boolean {
  if (range === "all") return true;
  if (range === "unlabeled") return value === null || !Number.isFinite(value);
  if (value === null || !Number.isFinite(value)) return false;
  if (category === "냉장고") {
    if (range === "under300") return value <= 300;
    if (range === "301to600") return value > 300 && value <= 600;
    if (range === "over601") return value > 600;
  }
  if (category === "세탁기/건조기") {
    if (range === "under16") return value <= 16;
    if (range === "17to20") return value > 16 && value <= 20;
    if (range === "over21") return value > 20;
  }
  return true;
}

/**
 * 제목과 상세 설명에서 전원 규격(단상 220V / 삼상 380V)을 추출합니다.
 */
export function extractProductVoltage(
  title?: string | null,
  description?: string | null
): "220v" | "380v" | null {
  const combined = `${title ?? ""}\n${description ?? ""}`;
  if (!combined.trim()) return null;
  if (/(?:삼상|3상|380\s*V)/i.test(combined)) return "380v";
  if (/(?:단상|220\s*V)/i.test(combined)) return "220v";
  return null;
}

/**
 * URLSearchParams에서 유효한 갤러리 필터 초기 상태를 파싱합니다.
 */
export function parseGalleryQueryParams(
  params: URLSearchParams
): Partial<GalleryFilterState> {
  const next: Partial<GalleryFilterState> = {};

  const catParam = params.get("category");
  if (catParam) {
    const normalized =
      catParam === "전체" ? "전체" : normalizeProductCategory(catParam);
    if ((CATEGORIES_WITH_ALL as readonly string[]).includes(normalized)) {
      next.activeCategory = normalized;
    }
  }

  const subParam = params.get("sub");
  if (subParam && next.activeCategory && next.activeCategory !== "전체") {
    const validSubs = getApplianceSubTypeOptions(next.activeCategory);
    if (validSubs.some((opt) => opt.value === subParam && opt.value !== "all")) {
      next.subType = subParam;
    }
  }

  const pyeongParam = params.get("pyeong") as PyeongRangeOption | null;
  if (
    pyeongParam &&
    (!next.activeCategory ||
      next.activeCategory === "전체" ||
      next.activeCategory === "에어컨/냉난방기") &&
    VALID_PYEONG_RANGES.has(pyeongParam) &&
    pyeongParam !== "all"
  ) {
    next.pyeongRange = pyeongParam;
  }

  const boxParam = params.get("box")?.trim();
  if (
    boxParam &&
    (!next.activeCategory ||
      next.activeCategory === "전체" ||
      next.activeCategory === "업소용기기")
  ) {
    if (boxParam === "none" && next.activeCategory === "업소용기기") {
      next.boxSize = "none";
    } else if (/^\d{2,3}$/.test(boxParam)) {
      const boxNum = Number(boxParam);
      if (boxNum >= 10 && boxNum <= 120) {
        next.boxSize = String(boxNum);
      }
    }
  }

  const capParam = params.get("cap")?.trim() as CapacityRangeOption | undefined;
  if (capParam && capParam !== "all") {
    if (next.activeCategory === "냉장고" && VALID_FRIDGE_CAPS.has(capParam)) {
      next.capacityRange = capParam;
    } else if (
      next.activeCategory === "세탁기/건조기" &&
      VALID_WASHER_CAPS.has(capParam)
    ) {
      next.capacityRange = capParam;
    }
  }

  const brandParam = params.get("brand")?.trim().slice(0, 40);
  if (brandParam && brandParam !== "all") {
    next.brandFilter = matchProductBrandLabel(brandParam) ?? brandParam;
  }

  const qParam = params.get("q");
  if (qParam) {
    next.search = qParam;
  }

  const sortParam = params.get("sort") as SortOption | null;
  if (sortParam && VALID_SORTS.has(sortParam)) {
    next.sort = sortParam;
  }

  const statusParam = params.get("status") as StatusFilter | null;
  if (statusParam && VALID_STATUSES.has(statusParam)) {
    next.statusFilter = statusParam;
  }

  const voltageParam = params.get("voltage") as VoltageFilter | null;
  if (voltageParam && VALID_VOLTAGES.has(voltageParam)) {
    next.voltageFilter = voltageParam;
  }

  const priceParam = params.get("price") as PriceRangeOption | null;
  if (priceParam && VALID_PRICE_RANGES.has(priceParam)) {
    next.priceRange = priceParam;
  }

  if (params.get("view") === "table") {
    next.viewMode = "table";
  }

  return next;
}

/**
 * 현재 필터 상태를 URL 쿼리스트링으로 직렬화합니다.
 */
export function buildGalleryQueryUrl(
  currentHref: string,
  state: GalleryFilterState & { hasPricedProducts: boolean }
): string {
  const url = new URL(currentHref);

  if (state.activeCategory && state.activeCategory !== "전체") {
    url.searchParams.set("category", state.activeCategory);
    if (
      state.subType &&
      state.subType !== "all" &&
      getApplianceSubTypeOptions(state.activeCategory).some(
        (opt) => opt.value === state.subType
      )
    ) {
      url.searchParams.set("sub", state.subType);
    } else {
      url.searchParams.delete("sub");
    }
  } else {
    url.searchParams.delete("category");
    url.searchParams.delete("sub");
  }

  const allowPyeong =
    !state.activeCategory ||
    state.activeCategory === "전체" ||
    state.activeCategory === "에어컨/냉난방기";
  if (allowPyeong && state.pyeongRange && state.pyeongRange !== "all") {
    url.searchParams.set("pyeong", state.pyeongRange);
  } else {
    url.searchParams.delete("pyeong");
  }

  const allowBox =
    !state.activeCategory ||
    state.activeCategory === "전체" ||
    state.activeCategory === "업소용기기";
  const trimmedBox = (state.boxSize ?? "").trim();
  if (allowBox && trimmedBox !== "" && trimmedBox !== "all") {
    url.searchParams.set("box", trimmedBox);
  } else {
    url.searchParams.delete("box");
  }

  const allowCap =
    (state.activeCategory === "냉장고" ||
      state.activeCategory === "세탁기/건조기") &&
    state.capacityRange &&
    state.capacityRange !== "all";
  if (allowCap && state.capacityRange) {
    url.searchParams.set("cap", state.capacityRange);
  } else {
    url.searchParams.delete("cap");
  }

  if (state.brandFilter && state.brandFilter !== "all") {
    url.searchParams.set("brand", state.brandFilter);
  } else {
    url.searchParams.delete("brand");
  }

  if (state.search.trim()) {
    url.searchParams.set("q", state.search.trim());
  } else {
    url.searchParams.delete("q");
  }

  if (state.sort !== "latest") {
    url.searchParams.set("sort", state.sort);
  } else {
    url.searchParams.delete("sort");
  }

  if (state.statusFilter !== "all") {
    url.searchParams.set("status", state.statusFilter);
  } else {
    url.searchParams.delete("status");
  }

  if (state.voltageFilter && state.voltageFilter !== "all") {
    url.searchParams.set("voltage", state.voltageFilter);
  } else {
    url.searchParams.delete("voltage");
  }

  if (state.hasPricedProducts && state.priceRange !== "all") {
    url.searchParams.set("price", state.priceRange);
  } else {
    url.searchParams.delete("price");
  }

  if (state.viewMode === "table") {
    url.searchParams.set("view", "table");
  } else {
    url.searchParams.delete("view");
  }

  return url.toString();
}

/**
 * 카테고리별 매물 개수를 집계합니다.
 */
export function computeCategoryCounts<
  T extends { category: string | null; status?: string | null },
>(products: readonly T[]): Record<string, number> {
  const visible = products.filter((p) => !isProductPendingReview(p.status));
  const counts: Record<string, number> = { 전체: visible.length };
  for (const product of visible) {
    const key = normalizeProductCategory(product.category);
    counts[key] = (counts[key] || 0) + 1;
  }
  return counts;
}

interface ProductMatchCriteria {
  activeCategory: string;
  subType?: string;
  pyeongRange?: PyeongRangeOption;
  boxSize?: string;
  capacityRange?: CapacityRangeOption;
  brandFilter?: string;
  statusFilter: StatusFilter;
  voltageFilter?: VoltageFilter;
  effectivePriceRange: PriceRangeOption;
  search: string;
}

function resolveProductBrand(p: FilterableGalleryProduct): string | null {
  return p.brand !== undefined
    ? p.brand
    : extractManufacturerBrand(p.title, p.description);
}

function resolveProductPyeong(p: FilterableGalleryProduct): number | null {
  return p.pyeong !== undefined
    ? p.pyeong
    : extractProductPyeong(p.title, p.description, p.category);
}

function resolveProductBoxSize(p: FilterableGalleryProduct): number | null {
  return p.box_size !== undefined
    ? p.box_size
    : extractProductBoxSize(p.title, p.description);
}

function matchesProductCriteria<T extends FilterableGalleryProduct>(
  p: T,
  {
    activeCategory,
    subType = "all",
    pyeongRange = "all",
    boxSize = "all",
    capacityRange = "all",
    brandFilter = "all",
    statusFilter,
    voltageFilter = "all",
    effectivePriceRange,
    search,
  }: ProductMatchCriteria
): boolean {
  if (isProductPendingReview(p.status)) return false;

  const cat = normalizeProductCategory(p.category);
  if (activeCategory !== "전체" && cat !== activeCategory) return false;

  if (
    activeCategory !== "전체" &&
    subType !== "all" &&
    !matchesApplianceSubType(p, activeCategory, subType)
  ) {
    return false;
  }

  if (
    (activeCategory === "전체" || activeCategory === "에어컨/냉난방기") &&
    pyeongRange !== "all"
  ) {
    if (!matchesPyeongRange(resolveProductPyeong(p), pyeongRange)) {
      return false;
    }
  }

  const trimmedBox = boxSize.trim();
  if (
    (activeCategory === "전체" || activeCategory === "업소용기기") &&
    trimmedBox !== "" &&
    trimmedBox !== "all"
  ) {
    const productBox = resolveProductBoxSize(p);
    if (trimmedBox === "none") {
      if (productBox !== null) return false;
    } else if (productBox === null || String(productBox) !== trimmedBox) {
      return false;
    }
  }

  if (
    (activeCategory === "냉장고" || activeCategory === "세탁기/건조기") &&
    capacityRange !== "all"
  ) {
    const val = resolveProductCapacityValue(p, activeCategory);
    if (!matchesCapacityRange(val, activeCategory, capacityRange)) {
      return false;
    }
  }

  if (brandFilter && brandFilter !== "all") {
    if (resolveProductBrand(p) !== brandFilter) return false;
  }

  const sold = isProductSold(p.status);
  const reserved = isProductReserved(p.status);
  if (statusFilter === "selling" && (sold || reserved)) return false;
  if (statusFilter === "reserved" && !reserved) return false;
  if (statusFilter === "sold" && !sold) return false;

  if (voltageFilter !== "all") {
    const voltage =
      p.voltage !== undefined
        ? p.voltage
        : extractProductVoltage(p.title, p.description);
    if (voltage !== voltageFilter) return false;
  }

  if (effectivePriceRange !== "all") {
    if (!hasProductPrice(p.price)) return false;
    const priceVal = Number(p.price);
    if (effectivePriceRange === "under30" && priceVal > 300000) return false;
    if (
      effectivePriceRange === "30to70" &&
      (priceVal < 300000 || priceVal > 700000)
    ) {
      return false;
    }
    if (
      effectivePriceRange === "70to150" &&
      (priceVal < 700000 || priceVal > 1500000)
    ) {
      return false;
    }
    if (effectivePriceRange === "over150" && priceVal < 1500000) return false;
  }

  const q = search.trim().toLowerCase();
  if (q) {
    const modelText =
      p.model_name !== undefined
        ? p.model_name || ""
        : extractModelName(p.description, p.title) || "";
    const extraSearchText =
      p.description ??
      [p.search_text || "", ...(p.spec_capsules ?? [])].filter(Boolean).join(" ");
    if (!matchesSearchQuery(q, p.title, modelText, extraSearchText)) {
      return false;
    }
  }

  return true;
}

/**
 * 에어컨/냉난방기 평수 구간별 일치 매물 수를 교차 집계합니다.
 */
export function computePyeongFacetCounts<T extends FilterableGalleryProduct>(
  products: readonly T[],
  criteria: Omit<ProductMatchCriteria, "pyeongRange">
): Record<PyeongRangeOption, number> {
  const base = products.filter((p) =>
    matchesProductCriteria(p, { ...criteria, pyeongRange: "all" })
  );
  const counts: Record<PyeongRangeOption, number> = {
    all: base.length,
    under10: 0,
    "11to20": 0,
    "21to35": 0,
    over36: 0,
    unlabeled: 0,
  };
  for (const p of base) {
    const pyeong = resolveProductPyeong(p);
    if (matchesPyeongRange(pyeong, "under10")) counts.under10 += 1;
    else if (matchesPyeongRange(pyeong, "11to20")) counts["11to20"] += 1;
    else if (matchesPyeongRange(pyeong, "21to35")) counts["21to35"] += 1;
    else if (matchesPyeongRange(pyeong, "over36")) counts.over36 += 1;
    else counts.unlabeled += 1;
  }
  return counts;
}

/**
 * 냉장고(L)·세탁기/건조기(kg) 용량 구간별 일치 매물 수를 교차 집계합니다.
 */
export function computeCapacityFacetCounts<T extends FilterableGalleryProduct>(
  products: readonly T[],
  criteria: Omit<ProductMatchCriteria, "capacityRange">
): Record<CapacityRangeOption, number> {
  const counts: Record<CapacityRangeOption, number> = {
    all: 0,
    under300: 0,
    "301to600": 0,
    over601: 0,
    under16: 0,
    "17to20": 0,
    over21: 0,
    unlabeled: 0,
  };
  if (
    criteria.activeCategory !== "냉장고" &&
    criteria.activeCategory !== "세탁기/건조기"
  ) {
    return counts;
  }
  const base = products.filter((p) =>
    matchesProductCriteria(p, { ...criteria, capacityRange: "all" })
  );
  counts.all = base.length;
  for (const p of base) {
    const val = resolveProductCapacityValue(p, criteria.activeCategory);
    if (val === null || !Number.isFinite(val)) {
      counts.unlabeled += 1;
    } else if (criteria.activeCategory === "냉장고") {
      if (val <= 300) counts.under300 += 1;
      else if (val <= 600) counts["301to600"] += 1;
      else counts.over601 += 1;
    } else {
      if (val <= 16) counts.under16 += 1;
      else if (val <= 20) counts["17to20"] += 1;
      else counts.over21 += 1;
    }
  }
  return counts;
}

/**
 * 업소용기기 박스 규격(15·25·30·35·45·65박스 등)별 일치 매물 수를 오름차순으로 교차 집계합니다.
 */
export function computeBoxFacetCounts<T extends FilterableGalleryProduct>(
  products: readonly T[],
  criteria: Omit<ProductMatchCriteria, "boxSize">
): { total: number; items: BoxFacetOption[] } {
  const base = products.filter((p) =>
    matchesProductCriteria(p, { ...criteria, boxSize: "all" })
  );
  const map = new Map<number, number>();
  for (const p of base) {
    const box = resolveProductBoxSize(p);
    if (box === null) continue;
    map.set(box, (map.get(box) || 0) + 1);
  }
  const items = Array.from(map.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([box, count]) => ({
      value: String(box),
      label: `${box}박스`,
      box,
      count,
    }));
  return { total: base.length, items };
}

/**
 * 브랜드별 일치 매물 수를 교차 집계하여 상위 maxBrands개와 전체 건수를 반환합니다.
 */
export function computeBrandFacetCounts<T extends FilterableGalleryProduct>(
  products: readonly T[],
  criteria: Omit<ProductMatchCriteria, "brandFilter">,
  maxBrands = 8
): { total: number; items: BrandFacetOption[] } {
  const base = products.filter((p) =>
    matchesProductCriteria(p, { ...criteria, brandFilter: "all" })
  );
  const map = new Map<string, number>();
  for (const p of base) {
    const brand = resolveProductBrand(p);
    if (!brand) continue;
    map.set(brand, (map.get(brand) || 0) + 1);
  }
  const items = Array.from(map.entries())
    .sort((a, b) => {
      if (b[1] !== a[1]) return b[1] - a[1];
      return a[0].localeCompare(b[0], "ko");
    })
    .slice(0, maxBrands)
    .map(([brand, count]) => ({ value: brand, label: brand, count }));
  return { total: base.length, items };
}

/**
 * 판매 상태 필터별 일치 매물 수를 교차 집계합니다.
 */
export function computeStatusFacetCounts<T extends FilterableGalleryProduct>(
  products: readonly T[],
  criteria: Omit<ProductMatchCriteria, "statusFilter">
): Record<StatusFilter, number> {
  const base = products.filter((p) =>
    matchesProductCriteria(p, { ...criteria, statusFilter: "all" })
  );
  let selling = 0;
  let reserved = 0;
  let sold = 0;
  for (const p of base) {
    if (isProductSold(p.status)) sold += 1;
    else if (isProductReserved(p.status)) reserved += 1;
    else selling += 1;
  }
  return {
    all: base.length,
    selling,
    reserved,
    sold,
  };
}

/**
 * 전원 규격(단상 220V / 삼상 380V) 필터별 일치 매물 수를 교차 집계합니다.
 */
export function computeVoltageFacetCounts<T extends FilterableGalleryProduct>(
  products: readonly T[],
  criteria: Omit<ProductMatchCriteria, "voltageFilter">
): Record<VoltageFilter, number> {
  const base = products.filter((p) =>
    matchesProductCriteria(p, { ...criteria, voltageFilter: "all" })
  );
  let v220 = 0;
  let v380 = 0;
  for (const p of base) {
    const v =
      p.voltage !== undefined
        ? p.voltage
        : extractProductVoltage(p.title, p.description);
    if (v === "220v") v220 += 1;
    else if (v === "380v") v380 += 1;
  }
  return {
    all: base.length,
    "220v": v220,
    "380v": v380,
  };
}

/**
 * 상황별 맞춤 프리셋별 일치 매물 수를 집계합니다.
 */
export function computeSituationPresetCounts<
  T extends FilterableGalleryProduct,
>(products: readonly T[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const preset of SITUATION_PRESETS) {
    counts[preset.label] = products.filter((p) =>
      matchesProductCriteria(p, {
        activeCategory: preset.category,
        statusFilter: "all",
        voltageFilter: "all",
        effectivePriceRange: "all",
        search: preset.keyword,
      })
    ).length;
  }
  return counts;
}

/**
 * 현재 선택된 카테고리의 세부 유형(냉방기/냉난방기/스탠드/벽걸이 등)별 매물 수를 교차 집계합니다.
 */
export function computeSubTypeFacetCounts<T extends FilterableGalleryProduct>(
  products: readonly T[],
  criteria: Omit<ProductMatchCriteria, "subType">
): Record<string, number> {
  const options = getApplianceSubTypeOptions(criteria.activeCategory);
  if (options.length === 0) return {};

  const base = products.filter((p) =>
    matchesProductCriteria(p, { ...criteria, subType: "all" })
  );
  const counts: Record<string, number> = { all: base.length };
  for (const opt of options) {
    if (opt.value === "all") continue;
    counts[opt.value] = base.filter((p) =>
      matchesApplianceSubType(p, criteria.activeCategory, opt.value)
    ).length;
  }
  return counts;
}

/**
 * 갤러리 상품 목록을 카테고리·세부유형·상태·전압·가격대·검색어로 필터링하고 정렬합니다.
 * - 판매완료 매물은 정렬 기준과 무관하게 항상 하단으로 배치됩니다.
 */
export function filterAndSortGalleryProducts<
  T extends FilterableGalleryProduct,
>(
  products: readonly T[],
  {
    activeCategory,
    subType = "all",
    pyeongRange = "all",
    boxSize = "all",
    capacityRange = "all",
    brandFilter = "all",
    statusFilter,
    voltageFilter = "all",
    effectivePriceRange,
    search,
    sort,
  }: ProductMatchCriteria & {
    sort: SortOption;
  }
): T[] {
  const list = products.filter((p) =>
    matchesProductCriteria(p, {
      activeCategory,
      subType,
      pyeongRange,
      boxSize,
      capacityRange,
      brandFilter,
      statusFilter,
      voltageFilter,
      effectivePriceRange,
      search,
    })
  );

  const MAX = Number.MAX_SAFE_INTEGER;
  return [...list].sort((a, b) => {
    const soldA = isProductSold(a.status) ? 1 : 0;
    const soldB = isProductSold(b.status) ? 1 : 0;
    if (soldA !== soldB) return soldA - soldB;

    if (sort === "yearDesc") {
      const ya =
        a.manufacture_ym !== undefined
          ? a.manufacture_ym
          : extractProductManufactureDateValue(a.title, a.description);
      const yb =
        b.manufacture_ym !== undefined
          ? b.manufacture_ym
          : extractProductManufactureDateValue(b.title, b.description);
      if (ya !== null && yb !== null && ya !== yb) return yb - ya;
      if (ya !== null && yb === null) return -1;
      if (ya === null && yb !== null) return 1;
    }

    if (sort === "capacityDesc" || sort === "capacityAsc") {
      const ca =
        a.capacity_metric !== undefined
          ? a.capacity_metric
          : extractProductCapacityMetric(a.title, a.description, a.category);
      const cb =
        b.capacity_metric !== undefined
          ? b.capacity_metric
          : extractProductCapacityMetric(b.title, b.description, b.category);
      if (ca !== null && cb !== null) {
        const diff =
          ca.unit === cb.unit
            ? ca.value - cb.value
            : ca.normalizedScore - cb.normalizedScore;
        if (diff !== 0) return sort === "capacityDesc" ? -diff : diff;
      }
      if (ca !== null && cb === null) return -1;
      if (ca === null && cb !== null) return 1;
    }

    if (sort === "priceAsc") {
      return (
        (hasProductPrice(a.price) ? a.price! : MAX) -
        (hasProductPrice(b.price) ? b.price! : MAX)
      );
    }
    if (sort === "priceDesc") {
      return (b.price || 0) - (a.price || 0);
    }
    if (sort === "views") {
      return (b.views || 0) - (a.views || 0);
    }
    return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
  });
}
