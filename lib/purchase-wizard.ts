// 파일 경로: lib/purchase-wizard.ts
// 토스/증권사앱 스타일 매입·견적 위자드 순수 UX 헬퍼 (단위 테스트 대상)

import {
  isValidPhone,
  PRODUCT_CATEGORIES,
  type InquiryTypeValue,
  type ProductCategoryValue,
} from "./site";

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
    label: "가전 팔기",
    hint: "집 · 매장 방문 매입 수거",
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
    label: "기타 가전",
    hint: "TV · 전자레인지 · 소형가전 등",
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

export const NAMEPLATE_LOCATION_BY_CATEGORY: Record<
  ProductCategoryValue,
  { label: string; where: string }
> = {
  "세탁기/건조기": {
    label: "세탁기·건조기",
    where: "문 테두리 안쪽 또는 본체 옆면 스티커",
  },
  냉장고: {
    label: "냉장고·김치냉장고",
    where: "냉장실 안쪽 오른쪽 벽면 또는 옆면 스티커",
  },
  "에어컨/냉난방기": {
    label: "에어컨·냉난방기",
    where: "실내기 오른쪽 옆면 또는 아래쪽 스티커",
  },
  업소용기기: {
    label: "업소용 주방·냉장",
    where: "본체 옆면·뒷면 은색 명판 또는 에너지 라벨",
  },
  기타: {
    label: "TV·기타 가전",
    where: "제품 뒷면 또는 바닥면 모델명·제조년월 스티커",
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

