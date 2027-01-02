// 파일 경로: lib/purchase-wizard.ts
// 토스/증권사앱 스타일 매입·견적 위자드 순수 UX 헬퍼 (단위 테스트 대상)

import {
  isValidPhone,
  PRODUCT_CATEGORIES,
  type InquiryTypeValue,
  type ProductCategoryValue,
} from "./site";
import { formatQuoteListProductTitle } from "./product-card-meta";

export type WizardStep = 0 | 1 | 2 | 3;

export const WIZARD_INQUIRY_TYPE_META: Record<
  InquiryTypeValue,
  { label: string; hint: string }
> = {
  "구매 문의": {
    label: "구매 문의",
    hint: "중고 가전 구매 · 배송 상담",
  },
  "내 물건 팔기": {
    label: "내 물건 팔기",
    hint: "집 · 매장 방문 수거 매입",
  },
  "대량·업소용 상담": {
    label: "대량 · 업소용",
    hint: "식당 · 카페 · 사무실 일괄",
  },
  "기타 문의": {
    label: "기타 문의",
    hint: "A/S · 배송 일정 · 결제 문의",
  },
};

export const WIZARD_PRIMARY_CATEGORIES: readonly ProductCategoryValue[] = [
  "에어컨/냉난방기",
  "냉장고",
  "세탁기/건조기",
  "업소용기기",
] as const;

export const WIZARD_OTHER_CATEGORY: ProductCategoryValue = "기타";

export const WIZARD_CATEGORY_META: Record<
  ProductCategoryValue,
  { label: string; hint: string }
> = {
  "에어컨/냉난방기": {
    label: "에어컨 · 냉난방기",
    hint: "스탠드 · 벽걸이 · 천장형 · 업소용",
  },
  냉장고: {
    label: "냉장고 · 김치냉장고",
    hint: "양문형 · 4도어 · 일반 · 김치",
  },
  "세탁기/건조기": {
    label: "세탁기 · 건조기",
    hint: "드럼 · 통돌이 · 워시타워",
  },
  업소용기기: {
    label: "업소용 주방 · 냉장",
    hint: "45박스 · 쇼케이스 · 제빙기 · 테이블",
  },
  기타: {
    label: "TV · 소형가전 · 기타",
    hint: "TV · 전자레인지 · 소형가전 · 생활용품 등",
  },
};

export const WIZARD_QUICK_REGIONS = [
  "대전 중구",
  "대전 서구",
  "대전 유성구",
  "대전 동구",
  "대전 대덕구",
  "세종시",
  "충청 인근",
] as const;

export function getWizardStepCount(
  isSell: boolean,
  selectedFilesCount = 0,
  hasTypeStep = false
): 2 | 3 | 4 {
  void selectedFilesCount;
  const baseSteps = isSell ? 2 : 3;
  return (hasTypeStep ? baseSteps + 1 : baseSteps) as 2 | 3 | 4;
}

export function getWizardDisplayStep(
  step: WizardStep,
  isSell: boolean,
  selectedFilesCount = 0,
  hasTypeStep = false
): number {
  void selectedFilesCount;
  if (hasTypeStep) {
    if (step === 0) return 1;
    if (isSell && step === 3) return 3;
    return step + 1;
  }
  if (step === 0) return 1;
  if (isSell && step === 3) {
    return 2;
  }
  return step;
}

export function getWizardProgressPercent(
  step: WizardStep,
  isSell: boolean,
  selectedFilesCount = 0,
  hasTypeStep = false
): number {
  const total = getWizardStepCount(isSell, selectedFilesCount, hasTypeStep);
  const current = getWizardDisplayStep(
    step,
    isSell,
    selectedFilesCount,
    hasTypeStep
  );
  return Math.round((current / total) * 100);
}

export function getWizardPreviousStep(
  step: WizardStep,
  isSell: boolean,
  hasTypeStep: boolean
): WizardStep | null {
  if (step === 3) return isSell ? 1 : 2;
  if (step === 2) return 1;
  if (step === 1) return hasTypeStep ? 0 : null;
  return null;
}

export function getStep1PrimaryCta(params: {
  isSell: boolean;
  selectedCategoriesCount: number;
  selectedFilesCount: number;
}): { label: string; ready: boolean } {
  const { isSell, selectedCategoriesCount, selectedFilesCount } = params;
  if (isSell && selectedFilesCount > 0) {
    return {
      label: "바로 연락처 입력하기",
      ready: true,
    };
  }
  if (selectedCategoriesCount > 0) {
    return {
      label: isSell
        ? `${selectedCategoriesCount}개 품목 선택됨 · 연락처 입력하기`
        : `${selectedCategoriesCount}개 품목으로 다음 단계`,
      ready: true,
    };
  }
  return {
    label: isSell ? "사진을 올리거나 품목을 골라주세요" : "상담할 품목을 골라주세요",
    ready: false,
  };
}

export function applyQuickRegion(currentRegion: string, quickRegion: string): string {
  const trimmed = currentRegion.trim();
  if (!trimmed) return quickRegion;
  if (trimmed === quickRegion || trimmed.startsWith(`${quickRegion} `)) {
    return trimmed;
  }
  // 기존에 선택한 빠른 지역 접두사가 있으면 교체하고 나머지 동/상세 주소는 보존
  for (const preset of WIZARD_QUICK_REGIONS) {
    if (trimmed === preset) {
      return quickRegion;
    }
    if (trimmed.startsWith(`${preset} `)) {
      const rest = trimmed.slice(preset.length).trim();
      return rest ? `${quickRegion} ${rest}` : quickRegion;
    }
  }
  return `${quickRegion} ${trimmed}`;
}

export function combineVisitAddress(
  regionArea: string,
  detailAddress: string
): string {
  const area = regionArea.trim();
  const detail = detailAddress.trim();
  if (!area) return detail;
  if (!detail) return area;
  if (detail === area || detail.startsWith(`${area} `)) {
    return detail;
  }
  return `${area} ${detail}`;
}

export function validateDetailedVisitAddress(
  regionArea: string,
  detailAddress: string
): { valid: boolean; fullAddress: string; error: string | null } {
  const area = regionArea.trim();
  const detail = detailAddress.trim();
  const fullAddress = combineVisitAddress(area, detail);

  if (!area && !detail) {
    return {
      valid: false,
      fullAddress: "",
      error: "방문 시·구를 선택하고 동·도로명과 건물·층수까지 입력해 주세요.",
    };
  }

  let remainder = detail;
  for (const preset of WIZARD_QUICK_REGIONS) {
    if (remainder === preset) {
      remainder = "";
      break;
    }
    if (remainder.startsWith(`${preset} `)) {
      remainder = remainder.slice(preset.length).trim();
      break;
    }
  }
  if (area && remainder.startsWith(`${area} `)) {
    remainder = remainder.slice(area.length).trim();
  }

  if (remainder.replace(/\s+/g, "").length < 3) {
    return {
      valid: false,
      fullAddress,
      error:
        "구·시만으로는 방문 확인이 어렵습니다. 동·도로명과 건물·층수까지 구체적으로 입력해 주세요.",
    };
  }

  return { valid: true, fullAddress, error: null };
}

export function getStep3Readiness(params: {
  name: string;
  phone: string;
  password: string;
  agreed: boolean;
  requireRegion?: boolean;
  region?: string;
}): {
  ready: boolean;
  phoneValid: boolean;
  missingHint: string | null;
} {
  const nameOk = params.name.trim().length > 0;
  const phoneValid = isValidPhone(params.phone);
  const pwLen = params.password.trim().length;
  const passwordValid = pwLen >= 4 && pwLen <= 32;
  const regionOk =
    !params.requireRegion || (params.region || "").trim().length > 0;

  if (params.requireRegion && !regionOk) {
    return {
      ready: false,
      phoneValid,
      missingHint: "방문 수거 지역(구·동)을 선택하거나 입력해 주세요",
    };
  }
  if (!nameOk) {
    return { ready: false, phoneValid, missingHint: "성함 또는 상호명을 입력해 주세요" };
  }
  if (!phoneValid) {
    return { ready: false, phoneValid, missingHint: "연락처를 정확히 입력해 주세요" };
  }
  if (!passwordValid) {
    return {
      ready: false,
      phoneValid,
      missingHint: "글 확인·수정용 비밀번호(4~32자)를 입력해 주세요",
    };
  }
  if (!params.agreed) {
    return {
      ready: false,
      phoneValid,
      missingHint: "개인정보 수집·이용에 동의해 주세요",
    };
  }

  return { ready: true, phoneValid, missingHint: null };
}

export function getCategoryMeta(category: string): { label: string; hint: string } {
  if ((PRODUCT_CATEGORIES as readonly string[]).includes(category)) {
    return WIZARD_CATEGORY_META[category as ProductCategoryValue];
  }
  return { label: category, hint: "" };
}

export function getInquiryTypeMeta(type: InquiryTypeValue): {
  label: string;
  hint: string;
} {
  return WIZARD_INQUIRY_TYPE_META[type];
}

export const SELL_MANUFACTURE_YEAR_CHIPS = [
  "2024년 이후",
  "2021~2023년",
  "2018~2020년",
  "2017년 이전",
  "잘 모름",
] as const;

export interface BuybackSpecCategoryConfig {
  shortLabel: string;
  brands: readonly string[];
  specs: readonly string[];
}

export const BUYBACK_SPEC_CATALOG: Record<
  ProductCategoryValue,
  BuybackSpecCategoryConfig
> = {
  "에어컨/냉난방기": {
    shortLabel: "에어컨",
    brands: ["삼성", "LG", "캐리어", "위니아·대우", "기타·모름"],
    specs: [
      "벽걸이",
      "스탠드",
      "2in1",
      "업소용 중대형",
      "천장형",
      "냉난방기",
      "기타",
    ],
  },
  냉장고: {
    shortLabel: "냉장고",
    brands: ["삼성", "LG", "위니아·대우", "캐리어", "기타·모름"],
    specs: [
      "일반 2도어",
      "양문형",
      "4도어",
      "스탠드 김치",
      "뚜껑형 김치",
      "미니·원룸",
      "기타",
    ],
  },
  "세탁기/건조기": {
    shortLabel: "세탁·건조",
    brands: ["삼성", "LG", "위니아·대우", "기타·모름"],
    specs: [
      "드럼세탁기",
      "통돌이",
      "건조기",
      "워시타워·세트",
      "의류관리기",
      "기타",
    ],
  },
  업소용기기: {
    shortLabel: "업소용",
    brands: ["우성", "라셀르", "유니크", "한성·스타리온", "기타·모름"],
    specs: [
      "25박스",
      "30박스",
      "45박스",
      "65박스",
      "테이블 냉장고",
      "쇼케이스",
      "제빙기",
      "매장 전체 정리",
      "기타",
    ],
  },
  기타: {
    shortLabel: "TV·기타",
    brands: ["삼성", "LG", "중소 브랜드", "기타·모름"],
    specs: [
      "TV 50인치 이상",
      "TV 43인치 이하",
      "전자레인지·식세기",
      "소형가전",
      "여러 품목 정리",
      "기타",
    ],
  },
};

export interface BuybackSpecItem {
  id: string;
  category: ProductCategoryValue;
  brand: string;
  spec: string;
  year: string;
  quantity: number;
}

export function getBuybackSpecOptions(
  category: ProductCategoryValue
): BuybackSpecCategoryConfig {
  return BUYBACK_SPEC_CATALOG[category] ?? BUYBACK_SPEC_CATALOG["기타"];
}

export function formatBuybackSpecItemSummary(
  item: Omit<BuybackSpecItem, "id">
): string {
  const parts = [item.brand, item.spec, item.year]
    .map((v) => v.trim())
    .filter((v) => Boolean(v) && v !== "선택안함");
  const base = parts.length > 0 ? parts.join(" · ") : "상세 미입력";
  return item.quantity > 1 ? `${base} (${item.quantity}대)` : base;
}

export function buildBuybackSpecLines(
  items: readonly BuybackSpecItem[]
): string[] {
  return items.map((item, idx) => {
    const label = BUYBACK_SPEC_CATALOG[item.category]?.shortLabel || item.category;
    return `• 매입 품목 ${idx + 1}: [${label}] ${formatBuybackSpecItemSummary(item)}`;
  });
}

export const NAMEPLATE_LOCATION_BY_CATEGORY: Record<
  ProductCategoryValue,
  { label: string; where: string }
> = {
  "세탁기/건조기": {
    label: "세탁기·건조기",
    where: "드럼 문 안쪽 테두리 · 본체 뒷면/옆면 또는 전면 에너지 라벨",
  },
  냉장고: {
    label: "냉장고·김치냉장고",
    where: "냉장실 안쪽 좌·우 벽면(삼성 왼쪽·LG 좌/우) 또는 도어 테두리",
  },
  "에어컨/냉난방기": {
    label: "에어컨·냉난방기",
    where: "실내기 오른쪽 측면·하단·뒷면 사양 명판 및 제조년월 바코드",
  },
  업소용기기: {
    label: "업소용 주방·냉장",
    where: "상단 문 안쪽 좌·우 벽면(가장 흔함) 또는 바깥 옆면·뒷면 명판",
  },
  기타: {
    label: "TV·기타 가전",
    where: "제품 뒷면 중앙 또는 바닥면 모델명·제조년월 스티커",
  },
};

export function getNameplateLocationGuide(categories: readonly string[]): {
  title: string;
  where: string;
} {
  for (const cat of categories) {
    if ((PRODUCT_CATEGORIES as readonly string[]).includes(cat)) {
      const found = NAMEPLATE_LOCATION_BY_CATEGORY[cat as ProductCategoryValue];
      return {
        title: `${found.label} 스티커 위치`,
        where: found.where,
      };
    }
  }
  return {
    title: "모델명·제조년월 스티커 위치",
    where: "문 안쪽·옆면·뒷면의 에너지효율 라벨 또는 은색 명판",
  };
}

export type SellNameplateStatus =
  | "no_photos"
  | "checking"
  | "label_verified"
  | "manual_provided"
  | "missing_label"
  | "unreadable_label"
  | "unchecked";

function isConfirmedValue(raw?: string | null): boolean {
  if (!raw) return false;
  const trimmed = raw.trim();
  if (!trimmed) return false;
  return !/^(미확인|알\s*수\s*없음|판독\s*불가|확인\s*불가|없음)/i.test(trimmed);
}

export function evaluateSellNameplateStatus(params: {
  hasPhotos: boolean;
  analyzing: boolean;
  safetyLabelReadability?: string | null;
  modelNumber?: string | null;
  manufacturingDate?: string | null;
  manualYear?: string;
  manualModel?: string;
}): SellNameplateStatus {
  if (!params.hasPhotos) {
    return params.manualYear?.trim() || params.manualModel?.trim()
      ? "manual_provided"
      : "no_photos";
  }
  if (params.analyzing) return "checking";

  const readability = (params.safetyLabelReadability || "").trim();
  const hasAiFact =
    isConfirmedValue(params.modelNumber) ||
    isConfirmedValue(params.manufacturingDate);

  if (
    readability === "선명함" ||
    (readability === "일부만 보임" && hasAiFact)
  ) {
    return "label_verified";
  }

  if (params.manualYear?.trim() || params.manualModel?.trim()) {
    return "manual_provided";
  }

  if (readability === "라벨 사진 없음") {
    return "missing_label";
  }
  if (readability === "판독 불가" || readability === "일부만 보임") {
    return "unreadable_label";
  }
  return hasAiFact ? "label_verified" : "unchecked";
}

export function buildSellModelYearSummaryLines(params: {
  modelNumber?: string | null;
  manufacturingDate?: string | null;
  manualModel?: string;
  manualYear?: string;
  safetyLabelReadability?: string | null;
  hasPhotos: boolean;
}): {
  effectiveModel: string;
  effectiveYear: string;
  lines: string[];
} {
  const manualModel = (params.manualModel || "").trim();
  const aiModel = isConfirmedValue(params.modelNumber)
    ? (params.modelNumber || "").trim()
    : "";
  const effectiveModel = manualModel || aiModel;

  const manualYear = (params.manualYear || "").trim();
  const aiYear = isConfirmedValue(params.manufacturingDate)
    ? (params.manufacturingDate || "").trim()
    : "";
  const effectiveYear = manualYear || aiYear;

  const lines: string[] = [];
  if (effectiveModel) {
    lines.push(`• 모델명: ${effectiveModel}`);
  }
  if (effectiveYear) {
    lines.push(`• 제조 연식: ${effectiveYear}`);
  }
  if (params.safetyLabelReadability === "선명함") {
    lines.push("• 명판 스티커: 첨부 확인됨");
  } else if (
    params.hasPhotos &&
    !effectiveModel &&
    !effectiveYear &&
    (params.safetyLabelReadability === "라벨 사진 없음" ||
      params.safetyLabelReadability === "판독 불가")
  ) {
    lines.push("• 명판 스티커: 전면 사진 위주(모델명·연식 추가 확인 필요)");
  }

  return { effectiveModel, effectiveYear, lines };
}

/**
 * 간편 견적 매물 선택 목록/칩용 간략 제품명 포매터.
 * - 끝 괄호 스펙·모델코드를 분리하고, '평형'→'평', '벽걸이형'→'벽걸이', '실내기'·중복 수식어를 정리해
 *   좁은 선택 목록에서도 말줄임 없이 한눈에 파악되도록 간결화합니다.
 */
export function formatCompactPickerProductTitle(
  title: string | null | undefined,
  modelName?: string | null
): { shortTitle: string; modelCode: string | null } {
  const { shortTitle: base, modelCode } = formatQuoteListProductTitle(
    title,
    modelName
  );

  let compact = base
    .replace(/^오텍\s*캐리어\s+/, "캐리어 ")
    .replace(/(\d+(?:\.\d+)?)\s*평형/g, "$1평")
    .replace(/벽걸이형/g, "벽걸이")
    .replace(/스탠드형/g, "스탠드")
    .replace(
      /\s+\b(?:4K|8K|UHD|FHD)\b(?=\s+(?:\d+\s*인치|스마트\s*TV|TV))/gi,
      ""
    )
    .replace(/무풍에어컨(?=\s+.*에어컨)/g, "무풍")
    .replace(/\s+전자동(?=\s+세탁기)/g, "")
    .replace(/(\d+\s*kg)\s+대용량/gi, "$1")
    .replace(/오브제컬렉션/g, "오브제")
    .replace(/(\d+(?:\.\d+)?평)\s+중대형/g, "$1")
    .replace(/(\d+\s*박스)\s+업소용/g, "$1")
    .replace(
      /\s+(?:직냉식|간냉식|수직형)(?=\s+(?:냉장|냉동|올냉장|올냉동))/g,
      ""
    )
    .replace(
      /\s+카세트(?=\s+(?:시스템|4way|1way|4웨이|1웨이|인버터|냉난방기|에어컨))/gi,
      ""
    )
    .replace(/\s+시스템(?=\s+(?:에어컨|냉난방기))/g, "")
    .replace(/(에어컨|냉난방기)\s+실내기$/g, "$1")
    .replace(/\s{2,}/g, " ")
    .trim();

  if (compact.length < 4) {
    compact = base;
  }

  return { shortTitle: compact, modelCode };
}

