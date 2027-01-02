// 파일 경로: lib/buyback-models.ts
// 규격(박스·평수·유형)·제조사·연도별 국내 주요 가전·업소용 카탈로그 및 실시간 검색 유틸리티

import type { ProductCategoryValue } from "./site";

export const BUYBACK_YEARS = [
  "2026년",
  "2025년",
  "2024년",
  "2023년",
  "2022년",
  "2021년",
  "2020년",
  "2019년",
  "2018년",
  "2017년 이전",
  "잘 모름",
] as const;

export type BuybackYearValue = (typeof BUYBACK_YEARS)[number];

export const BUYBACK_CATEGORY_ICONS: Record<ProductCategoryValue, string> = {
  "에어컨/냉난방기": "/images/purchase/icon-aircon.webp",
  냉장고: "/images/purchase/icon-fridge.webp",
  "세탁기/건조기": "/images/purchase/icon-washer.webp",
  업소용기기: "/images/purchase/icon-commercial.webp",
  기타: "/images/purchase/icon-etc.webp",
};

export const BUYBACK_CATEGORY_PLACEHOLDERS: Record<ProductCategoryValue, string> =
  {
    "에어컨/냉난방기": "모델명 직접 검색 (예: 무풍, 휘센, FQ18, 캐리어 30평)",
    냉장고: "모델명 직접 검색 (예: 비스포크, 오브제, RF85, 딤채)",
    "세탁기/건조기": "모델명 직접 검색 (예: 워시타워, 그랑데, FX24, 통돌이)",
    업소용기기: "모델명·규격 검색 (예: 우성 25박스, 45박스, 라셀르, 테이블, 제빙기)",
    기타: "모델명 직접 검색 (예: QLED TV, 올레드 TV, 전자레인지)",
  };

export interface BuybackSpecChoice {
  id: string;
  label: string;
  hint?: string;
  brands: readonly string[];
}

export const BUYBACK_SPEC_GROUP_LABEL: Record<ProductCategoryValue, string> = {
  "에어컨/냉난방기": "유형 · 평수",
  냉장고: "유형 · 도어",
  "세탁기/건조기": "유형 · 품목",
  업소용기기: "박스 · 규격",
  기타: "품목 · 크기",
};

const AC_MAIN_BRANDS = [
  "삼성",
  "LG",
  "캐리어",
  "위니아·대우",
  "기타·모름",
] as const;

const FRIDGE_MAIN_BRANDS = [
  "삼성",
  "LG",
  "위니아·대우",
  "캐리어",
  "기타·모름",
] as const;

const COMMERCIAL_BOX_BRANDS = [
  "우성(그랜드우성)",
  "라셀르",
  "유니크대성",
  "부성",
  "기타·모름",
] as const;

export const BUYBACK_SPEC_CHOICES: Record<
  ProductCategoryValue,
  readonly BuybackSpecChoice[]
> = {
  "에어컨/냉난방기": [
    {
      id: "ac-wall",
      label: "벽걸이 (6~11평)",
      hint: "원룸·안방",
      brands: AC_MAIN_BRANDS,
    },
    {
      id: "ac-stand",
      label: "스탠드 (15~25평)",
      hint: "거실·가정용",
      brands: AC_MAIN_BRANDS,
    },
    {
      id: "ac-2in1",
      label: "2in1 멀티 세트",
      hint: "스탠드+벽걸이",
      brands: AC_MAIN_BRANDS,
    },
    {
      id: "ac-biz-mid",
      label: "업소용 냉난방 (23~30평)",
      hint: "매장·사무실",
      brands: AC_MAIN_BRANDS,
    },
    {
      id: "ac-biz-large",
      label: "업소용 냉난방 (36~40평+)",
      hint: "중대형 매장",
      brands: AC_MAIN_BRANDS,
    },
    {
      id: "ac-ceiling",
      label: "천장형 · 시스템",
      hint: "1way·4way",
      brands: ["삼성", "LG", "캐리어", "기타·모름"],
    },
    {
      id: "ac-window",
      label: "창문형 · 이동식",
      hint: "소형·간편",
      brands: ["삼성", "LG", "캐리어", "파세코", "기타·모름"],
    },
  ],
  냉장고: [
    {
      id: "fr-4door",
      label: "4도어 · 키친핏",
      hint: "비스포크·오브제",
      brands: FRIDGE_MAIN_BRANDS,
    },
    {
      id: "fr-sbs",
      label: "양문형 냉장고",
      hint: "2도어 대형",
      brands: FRIDGE_MAIN_BRANDS,
    },
    {
      id: "fr-2door",
      label: "일반 2도어 · 소형",
      hint: "원룸·일반형",
      brands: FRIDGE_MAIN_BRANDS,
    },
    {
      id: "fr-kimchi-stand",
      label: "스탠드 김치냉장고",
      hint: "3~4도어 스탠드",
      brands: ["삼성", "LG", "위니아(딤채)", "기타·모름"],
    },
    {
      id: "fr-kimchi-lid",
      label: "뚜껑형 김치냉장고",
      hint: "상단 개폐형",
      brands: ["위니아(딤채)", "삼성", "LG", "기타·모름"],
    },
    {
      id: "fr-freezer",
      label: "가정용 냉동고",
      hint: "스탠드·상자형",
      brands: FRIDGE_MAIN_BRANDS,
    },
  ],
  "세탁기/건조기": [
    {
      id: "wa-washtower",
      label: "워시타워 · AI 콤보",
      hint: "일체형·직렬 세트",
      brands: ["LG", "삼성", "기타·모름"],
    },
    {
      id: "wa-drum",
      label: "드럼세탁기",
      hint: "15~25kg",
      brands: ["삼성", "LG", "위니아·대우", "기타·모름"],
    },
    {
      id: "wa-top",
      label: "통돌이 세탁기",
      hint: "일반 전자동",
      brands: ["삼성", "LG", "위니아·대우", "기타·모름"],
    },
    {
      id: "wa-dryer",
      label: "건조기",
      hint: "9~22kg",
      brands: ["삼성", "LG", "위니아·대우", "기타·모름"],
    },
    {
      id: "wa-styler",
      label: "의류관리기",
      hint: "스타일러·에어드레서",
      brands: ["LG", "삼성", "기타·모름"],
    },
  ],
  업소용기기: [
    {
      id: "bz-25box",
      label: "25박스 (2도어)",
      hint: "폭 650mm 내외",
      brands: COMMERCIAL_BOX_BRANDS,
    },
    {
      id: "bz-30box",
      label: "30박스 (2~3도어)",
      hint: "폭 850mm 내외",
      brands: COMMERCIAL_BOX_BRANDS,
    },
    {
      id: "bz-45box",
      label: "45박스 (4도어)",
      hint: "폭 1260mm 내외",
      brands: COMMERCIAL_BOX_BRANDS,
    },
    {
      id: "bz-65box",
      label: "65박스 (6도어·대형)",
      hint: "폭 1900mm 내외",
      brands: COMMERCIAL_BOX_BRANDS,
    },
    {
      id: "bz-table-sm",
      label: "테이블 냉장고 (900~1200)",
      hint: "작업대·반찬·찬밧드",
      brands: COMMERCIAL_BOX_BRANDS,
    },
    {
      id: "bz-table-lg",
      label: "테이블 냉장고 (1500~1800+)",
      hint: "대형 작업대·토핑",
      brands: COMMERCIAL_BOX_BRANDS,
    },
    {
      id: "bz-showcase",
      label: "음료 · 제과 쇼케이스",
      hint: "1~3도어·베이커리",
      brands: [
        "캐리어",
        "한성쇼케이스",
        "우성(그랜드우성)",
        "라셀르",
        "유니크대성",
        "기타·모름",
      ],
    },
    {
      id: "bz-icemaker",
      label: "업소용 제빙기",
      hint: "50·80·100kg+",
      brands: ["호시자키", "브레마", "카이저", "아이스트로", "라셀르", "기타·모름"],
    },
    {
      id: "bz-kitchen",
      label: "식기세척기 · 주방설비",
      hint: "세척기·간택기·온장고",
      brands: ["돌핀", "프라이메이트", "린나이", "우성(그랜드우성)", "기타·모름"],
    },
    {
      id: "bz-bulk-close",
      label: "식당 · 카페 일괄 폐업정리",
      hint: "매장 전체 설비",
      brands: ["매장 전체 일괄", "일부 품목 정리"],
    },
  ],
  기타: [
    {
      id: "et-tv-sm",
      label: "TV (32~43인치)",
      hint: "원룸·소형",
      brands: ["삼성", "LG", "중소 브랜드", "기타·모름"],
    },
    {
      id: "et-tv-mid",
      label: "TV (50~65인치)",
      hint: "거실 QLED·OLED·UHD",
      brands: ["삼성", "LG", "중소 브랜드", "기타·모름"],
    },
    {
      id: "et-tv-lg",
      label: "TV (75인치 이상)",
      hint: "대형 스마트 TV",
      brands: ["삼성", "LG", "중소 브랜드", "기타·모름"],
    },
    {
      id: "et-kitchen-small",
      label: "전자레인지 · 오븐 · 식세기",
      hint: "큐커·광파오븐 등",
      brands: ["삼성", "LG", "SK매직", "기타·모름"],
    },
    {
      id: "et-misc",
      label: "소형가전 · 기타 다품목",
      hint: "공기청정기·제습기 등",
      brands: ["삼성", "LG", "기타·모름"],
    },
  ],
};

export function getBuybackSpecGroupLabel(
  category: ProductCategoryValue
): string {
  return BUYBACK_SPEC_GROUP_LABEL[category] ?? "규격 · 유형";
}

export function getBuybackSpecChoices(
  category: ProductCategoryValue
): readonly BuybackSpecChoice[] {
  return BUYBACK_SPEC_CHOICES[category] ?? BUYBACK_SPEC_CHOICES["기타"];
}

export function getBrandsForSpecChoice(
  category: ProductCategoryValue,
  specId: string
): readonly string[] {
  const choices = getBuybackSpecChoices(category);
  const found = choices.find((c) => c.id === specId);
  return found ? found.brands : choices[0]?.brands ?? ["기타·모름"];
}

export interface BuybackModelEntry {
  id: string;
  category: ProductCategoryValue;
  brand: string;
  series: string;
  modelPrefix: string;
  years: readonly BuybackYearValue[];
  keywords: readonly string[];
  popular?: boolean;
}

const ALL_RECENT_YEARS: readonly BuybackYearValue[] = [
  "2026년",
  "2025년",
  "2024년",
  "2023년",
  "2022년",
  "2021년",
  "2020년",
  "2019년",
  "2018년",
  "2017년 이전",
];

export const BUYBACK_MODEL_CATALOG: readonly BuybackModelEntry[] = [
  /* ═══════════════════════ 1. 에어컨/냉난방기 ═══════════════════════ */
  {
    id: "ac-ss-gallery-2526",
    category: "에어컨/냉난방기",
    brand: "삼성",
    series: "무풍 갤러리 스탠드",
    modelPrefix: "AF18F · AF20F · AF18H",
    years: ["2026년", "2025년"],
    keywords: ["무풍", "갤러리", "스탠드", "삼성", "AF18F", "AF20F", "AF18H"],
    popular: true,
  },
  {
    id: "ac-ss-gallery-24",
    category: "에어컨/냉난방기",
    brand: "삼성",
    series: "무풍 갤러리 스탠드",
    modelPrefix: "AF18D · AF20D",
    years: ["2024년"],
    keywords: ["무풍", "갤러리", "스탠드", "삼성", "AF18D", "AF20D"],
  },
  {
    id: "ac-ss-gallery-23",
    category: "에어컨/냉난방기",
    brand: "삼성",
    series: "무풍 갤러리 스탠드",
    modelPrefix: "AF18C · AF20C",
    years: ["2023년"],
    keywords: ["무풍", "갤러리", "스탠드", "삼성", "AF18C", "AF20C"],
  },
  {
    id: "ac-ss-gallery-22",
    category: "에어컨/냉난방기",
    brand: "삼성",
    series: "무풍 갤러리 스탠드",
    modelPrefix: "AF18B · AF20B",
    years: ["2022년"],
    keywords: ["무풍", "갤러리", "스탠드", "삼성", "AF18B", "AF20B"],
  },
  {
    id: "ac-ss-gallery-2021",
    category: "에어컨/냉난방기",
    brand: "삼성",
    series: "무풍 갤러리 스탠드",
    modelPrefix: "AF18A · AF18T · AF19T",
    years: ["2021년", "2020년"],
    keywords: ["무풍", "갤러리", "스탠드", "삼성", "AF18A", "AF18T", "AF19T"],
  },
  {
    id: "ac-ss-classic",
    category: "에어컨/냉난방기",
    brand: "삼성",
    series: "무풍 클래식 스탠드 · 2in1",
    modelPrefix: "AF17A~F · AF19A~F",
    years: ["2026년", "2025년", "2024년", "2023년", "2022년", "2021년", "2020년"],
    keywords: ["무풍", "클래식", "2in1", "투인원", "멀티", "스탠드", "AF17", "AF19"],
  },
  {
    id: "ac-ss-q9000",
    category: "에어컨/냉난방기",
    brand: "삼성",
    series: "Q9000 스탠드 · 2in1",
    modelPrefix: "AF16N · AF16R · AF17T",
    years: ["2021년", "2020년", "2019년", "2018년", "2017년 이전"],
    keywords: ["Q9000", "큐9000", "김연아", "스탠드", "2in1", "AF16N", "AF16R"],
  },
  {
    id: "ac-ss-wall",
    category: "에어컨/냉난방기",
    brand: "삼성",
    series: "무풍 · 인버터 벽걸이 (6~11평)",
    modelPrefix: "AR06 · AR07 · AR09",
    years: ALL_RECENT_YEARS,
    keywords: ["벽걸이", "무풍벽걸이", "6평", "7평", "9평", "AR06", "AR07", "AR09"],
  },
  {
    id: "ac-ss-biz",
    category: "에어컨/냉난방기",
    brand: "삼성",
    series: "업소용 냉난방기 · 천장형 (23~40평)",
    modelPrefix: "AP083 · AP110 · AP145 · 360",
    years: ALL_RECENT_YEARS,
    keywords: ["업소용", "중대형", "냉난방기", "천장형", "360", "4way", "AP110", "AP145"],
  },

  // LG 휘센 에어컨
  {
    id: "ac-lg-view-2526",
    category: "에어컨/냉난방기",
    brand: "LG",
    series: "휘센 오브제 뷰 · 타워 스탠드",
    modelPrefix: "FQ18F · FQ20F",
    years: ["2026년", "2025년"],
    keywords: ["휘센", "오브제", "뷰", "타워", "스탠드", "FQ18F", "FQ20F", "LG"],
    popular: true,
  },
  {
    id: "ac-lg-tower-24",
    category: "에어컨/냉난방기",
    brand: "LG",
    series: "휘센 오브제 타워 II 스탠드 · 2in1",
    modelPrefix: "FQ18E · FQ20E",
    years: ["2024년"],
    keywords: ["휘센", "오브제", "타워", "타워2", "스탠드", "2in1", "FQ18E", "FQ20E"],
  },
  {
    id: "ac-lg-tower-2223",
    category: "에어컨/냉난방기",
    brand: "LG",
    series: "휘센 오브제 타워 · 위너 스탠드",
    modelPrefix: "FQ18Z · FQ18V · FQ20Z",
    years: ["2023년", "2022년"],
    keywords: ["휘센", "오브제", "타워", "위너", "스탠드", "2in1", "FQ18Z", "FQ18V"],
  },
  {
    id: "ac-lg-dual-1821",
    category: "에어컨/냉난방기",
    brand: "LG",
    series: "휘센 듀얼 · 씽큐 스탠드 · 2in1",
    modelPrefix: "FQ17 · FQ18D · FQ19D",
    years: ["2021년", "2020년", "2019년", "2018년", "2017년 이전"],
    keywords: ["휘센", "듀얼", "씽큐", "빅토리", "스탠드", "2in1", "FQ17", "FQ18D"],
  },
  {
    id: "ac-lg-wall",
    category: "에어컨/냉난방기",
    brand: "LG",
    series: "휘센 인버터 벽걸이 (6~11평)",
    modelPrefix: "SQ06 · SQ07 · SQ09",
    years: ALL_RECENT_YEARS,
    keywords: ["휘센", "벽걸이", "듀얼벽걸이", "6평", "7평", "9평", "SQ06", "SQ07"],
  },
  {
    id: "ac-lg-biz",
    category: "에어컨/냉난방기",
    brand: "LG",
    series: "휘센 업소용 냉난방기 · 천장형 (23~40평)",
    modelPrefix: "PW083 · PW110 · PW145",
    years: ALL_RECENT_YEARS,
    keywords: ["휘센", "업소용", "중대형", "냉난방기", "천장형", "4way", "PW110", "PW145"],
  },

  // 캐리어 에어컨
  {
    id: "ac-cr-opus-2326",
    category: "에어컨/냉난방기",
    brand: "캐리어",
    series: "디 오퍼스 · 에어로 18단 스탠드",
    modelPrefix: "EASC · ESQC · OSCB",
    years: ["2026년", "2025년", "2024년", "2023년"],
    keywords: ["캐리어", "오퍼스", "에어로", "18단", "스탠드", "EASC", "ESQC"],
    popular: true,
  },
  {
    id: "ac-cr-aero-1822",
    category: "에어컨/냉난방기",
    brand: "캐리어",
    series: "에어로 18단 스탠드 · 2in1",
    modelPrefix: "OSCB · ASCB · APV",
    years: ["2022년", "2021년", "2020년", "2019년", "2018년", "2017년 이전"],
    keywords: ["캐리어", "에어로", "18단", "스탠드", "2in1", "OSCB", "ASCB"],
  },
  {
    id: "ac-cr-wall",
    category: "에어컨/냉난방기",
    brand: "캐리어",
    series: "인버터 벽걸이 (6~11평)",
    modelPrefix: "ARC · CS · OARC",
    years: ALL_RECENT_YEARS,
    keywords: ["캐리어", "벽걸이", "6평", "7평", "9평", "ARC", "OARC"],
  },
  {
    id: "ac-cr-biz-23",
    category: "에어컨/냉난방기",
    brand: "캐리어",
    series: "업소용 냉난방기 23평",
    modelPrefix: "ESQD231 · AASQ-0231 · CPV-Q231",
    years: ALL_RECENT_YEARS,
    keywords: ["캐리어", "업소용", "냉난방기", "23평", "ESQD231", "CPV-Q231"],
  },
  {
    id: "ac-cr-biz-3040",
    category: "에어컨/냉난방기",
    brand: "캐리어",
    series: "업소용 냉난방기 30평 · 40평",
    modelPrefix: "CPV-Q1101 · CPV-Q1451 · EAMQ",
    years: ALL_RECENT_YEARS,
    keywords: ["캐리어", "업소용", "냉난방기", "30평", "40평", "CPV-Q1101", "CPV-Q1451", "EAMQ"],
    popular: true,
  },

  // 위니아·대우 에어컨
  {
    id: "ac-wn-all",
    category: "에어컨/냉난방기",
    brand: "위니아·대우",
    series: "둘레바람 스탠드 · 벽걸이 · 업소용",
    modelPrefix: "PVS · WVS · 벽걸이",
    years: ALL_RECENT_YEARS,
    keywords: ["위니아", "대우", "둘레바람", "스탠드", "벽걸이", "업소용"],
  },

  /* ═══════════════════════ 2. 냉장고 ═══════════════════════ */
  {
    id: "fr-ss-bespoke-2526",
    category: "냉장고",
    brand: "삼성",
    series: "비스포크 AI 4도어 (키친핏·프리스탠딩)",
    modelPrefix: "RM70F · RM80F · RM90F",
    years: ["2026년", "2025년"],
    keywords: ["삼성", "비스포크", "4도어", "키친핏", "RM70F", "RM80F", "RM90F"],
    popular: true,
  },
  {
    id: "fr-ss-bespoke-24",
    category: "냉장고",
    brand: "삼성",
    series: "비스포크 4도어 · 키친핏",
    modelPrefix: "RF85D · RF84D · RF60D",
    years: ["2024년"],
    keywords: ["삼성", "비스포크", "4도어", "키친핏", "RF85D", "RF84D", "RF60D"],
  },
  {
    id: "fr-ss-bespoke-23",
    category: "냉장고",
    brand: "삼성",
    series: "비스포크 4도어 · 키친핏",
    modelPrefix: "RF85C · RF84C · RF60C",
    years: ["2023년"],
    keywords: ["삼성", "비스포크", "4도어", "키친핏", "RF85C", "RF84C", "RF60C"],
  },
  {
    id: "fr-ss-bespoke-2122",
    category: "냉장고",
    brand: "삼성",
    series: "비스포크 4도어 · 키친핏",
    modelPrefix: "RF85B · RF85A · RF60B",
    years: ["2022년", "2021년"],
    keywords: ["삼성", "비스포크", "4도어", "키친핏", "RF85B", "RF85A", "RF60B"],
  },
  {
    id: "fr-ss-bespoke-1820",
    category: "냉장고",
    brand: "삼성",
    series: "비스포크 · 셰프컬렉션 · T9000 4도어",
    modelPrefix: "RF85T · RF85R · RF85N",
    years: ["2020년", "2019년", "2018년", "2017년 이전"],
    keywords: ["삼성", "비스포크", "셰프컬렉션", "T9000", "4도어", "RF85T", "RF85R"],
  },
  {
    id: "fr-ss-sbs",
    category: "냉장고",
    brand: "삼성",
    series: "양문형 · 일반 2도어 냉장고",
    modelPrefix: "RS84 · RT · RB33",
    years: ALL_RECENT_YEARS,
    keywords: ["삼성", "양문형", "일반", "2도어", "원룸", "RS84", "RT", "RB33"],
  },
  {
    id: "fr-ss-kimchi",
    category: "냉장고",
    brand: "삼성",
    series: "비스포크 김치플러스 (스탠드·뚜껑형)",
    modelPrefix: "RQ48 · RQ33 · RP22",
    years: ALL_RECENT_YEARS,
    keywords: ["삼성", "김치냉장고", "김치플러스", "스탠드", "뚜껑형", "RQ48", "RQ33"],
  },

  // LG 냉장고
  {
    id: "fr-lg-objet-2426",
    category: "냉장고",
    brand: "LG",
    series: "디오스 오브제 4도어 (매직스페이스·노크온)",
    modelPrefix: "T876 · T875 · M875",
    years: ["2026년", "2025년", "2024년"],
    keywords: ["LG", "디오스", "오브제", "4도어", "노크온", "매직스페이스", "T876", "M875"],
    popular: true,
  },
  {
    id: "fr-lg-objet-2123",
    category: "냉장고",
    brand: "LG",
    series: "디오스 오브제 4도어 · 키친핏",
    modelPrefix: "M872 · M873 · M874 · T873",
    years: ["2023년", "2022년", "2021년"],
    keywords: ["LG", "디오스", "오브제", "4도어", "키친핏", "M872", "M873", "M874"],
  },
  {
    id: "fr-lg-dios-1820",
    category: "냉장고",
    brand: "LG",
    series: "디오스 4도어 매직스페이스",
    modelPrefix: "F871 · F872 · M870",
    years: ["2020년", "2019년", "2018년", "2017년 이전"],
    keywords: ["LG", "디오스", "4도어", "매직스페이스", "F871", "F872", "M870"],
  },
  {
    id: "fr-lg-sbs",
    category: "냉장고",
    brand: "LG",
    series: "디오스 양문형 · 일반 2도어",
    modelPrefix: "S834 · S833 · B507 · B322",
    years: ALL_RECENT_YEARS,
    keywords: ["LG", "디오스", "양문형", "일반", "2도어", "원룸", "S834", "B507"],
  },
  {
    id: "fr-lg-kimchi",
    category: "냉장고",
    brand: "LG",
    series: "디오스 김치톡톡 (스탠드·뚜껑형)",
    modelPrefix: "Z494 · Z334 · K412",
    years: ALL_RECENT_YEARS,
    keywords: ["LG", "김치냉장고", "김치톡톡", "스탠드", "뚜껑형", "Z494", "K412"],
  },

  // 위니아·캐리어 냉장고
  {
    id: "fr-wn-dimchae",
    category: "냉장고",
    brand: "위니아·대우",
    series: "딤채 김치냉장고 (스탠드·뚜껑형)",
    modelPrefix: "WDQ · WDT · EDL",
    years: ALL_RECENT_YEARS,
    keywords: ["위니아", "딤채", "김치냉장고", "스탠드", "뚜껑형", "WDQ", "WDT"],
    popular: true,
  },
  {
    id: "fr-wn-klasse",
    category: "냉장고",
    brand: "위니아·대우",
    series: "클라쎄 양문형 · 일반 2도어",
    modelPrefix: "FR · WRT · WRS",
    years: ALL_RECENT_YEARS,
    keywords: ["위니아", "대우", "클라쎄", "양문형", "일반", "2도어"],
  },
  {
    id: "fr-cr-all",
    category: "냉장고",
    brand: "캐리어",
    series: "클라윈드 4도어 · 양문형 · 일반",
    modelPrefix: "KRFD · KRF · CR",
    years: ALL_RECENT_YEARS,
    keywords: ["캐리어", "클라윈드", "냉장고", "4도어", "양문형", "KRFD"],
  },

  /* ═══════════════════════ 3. 세탁기/건조기 ═══════════════════════ */
  {
    id: "wa-ss-combo-2426",
    category: "세탁기/건조기",
    brand: "삼성",
    series: "비스포크 AI 콤보 · 그랑데 원바디",
    modelPrefix: "WD25D · WD25F · WF25D+DV21D",
    years: ["2026년", "2025년", "2024년"],
    keywords: ["삼성", "비스포크", "AI콤보", "원바디", "그랑데", "WD25D", "WD25F"],
    popular: true,
  },
  {
    id: "wa-ss-grande-drum",
    category: "세탁기/건조기",
    brand: "삼성",
    series: "비스포크 그랑데 AI 드럼세탁기",
    modelPrefix: "WF21 · WF24 · WF25",
    years: ALL_RECENT_YEARS,
    keywords: ["삼성", "그랑데", "드럼", "드럼세탁기", "WF21", "WF24", "WF25"],
  },
  {
    id: "wa-ss-grande-dryer",
    category: "세탁기/건조기",
    brand: "삼성",
    series: "비스포크 그랑데 AI 건조기",
    modelPrefix: "DV16 · DV17 · DV20 · DV21",
    years: ALL_RECENT_YEARS,
    keywords: ["삼성", "그랑데", "건조기", "DV16", "DV17", "DV20", "DV21"],
  },
  {
    id: "wa-ss-top",
    category: "세탁기/건조기",
    brand: "삼성",
    series: "통돌이 세탁기 · 에어드레서",
    modelPrefix: "WA16 · WA19 · DF18 · DF24",
    years: ALL_RECENT_YEARS,
    keywords: ["삼성", "통돌이", "워블", "에어드레서", "의류관리기", "WA16", "DF18"],
  },

  // LG 세탁·건조
  {
    id: "wa-lg-washtower-2426",
    category: "세탁기/건조기",
    brand: "LG",
    series: "트롬 오브제 워시타워 · 워시콤보",
    modelPrefix: "W2421 · W2521 · FH25E",
    years: ["2026년", "2025년", "2024년"],
    keywords: ["LG", "트롬", "오브제", "워시타워", "워시콤보", "W2421", "FH25E"],
    popular: true,
  },
  {
    id: "wa-lg-washtower-2023",
    category: "세탁기/건조기",
    brand: "LG",
    series: "트롬 오브제 워시타워",
    modelPrefix: "W20 · W21 · W24 · WL21",
    years: ["2023년", "2022년", "2021년", "2020년"],
    keywords: ["LG", "트롬", "오브제", "워시타워", "W20", "W21", "W24", "WL21"],
  },
  {
    id: "wa-lg-drum",
    category: "세탁기/건조기",
    brand: "LG",
    series: "트롬 드럼세탁기",
    modelPrefix: "FX24 · FX25 · F21 · F24",
    years: ALL_RECENT_YEARS,
    keywords: ["LG", "트롬", "드럼", "드럼세탁기", "FX24", "FX25", "F21", "F24"],
    popular: true,
  },
  {
    id: "wa-lg-dryer",
    category: "세탁기/건조기",
    brand: "LG",
    series: "트롬 건조기 · 스타일러",
    modelPrefix: "RD17 · RD20 · RD21 · S5 · SC5",
    years: ALL_RECENT_YEARS,
    keywords: ["LG", "트롬", "건조기", "스타일러", "의류관리기", "RD20", "SC5"],
  },
  {
    id: "wa-lg-top",
    category: "세탁기/건조기",
    brand: "LG",
    series: "통돌이 세탁기",
    modelPrefix: "TR16 · TR18 · TR20 · T16",
    years: ALL_RECENT_YEARS,
    keywords: ["LG", "통돌이", "세탁기", "TR16", "TR18", "TR20"],
  },

  // 위니아·대우
  {
    id: "wa-wn-all",
    category: "세탁기/건조기",
    brand: "위니아·대우",
    series: "클라쎄 드럼 · 통돌이 · 건조기 · 미니",
    modelPrefix: "DWD · DWF · WTD",
    years: ALL_RECENT_YEARS,
    keywords: ["위니아", "대우", "클라쎄", "드럼", "통돌이", "건조기", "미니세탁기"],
  },

  /* ═══════════════════════ 4. 업소용기기 (전 박스 규격 · 브랜드 완비) ═══════════════════════ */
  // 우성 (그랜드우성) — 25/30/45/65박스 + 테이블
  {
    id: "bz-ws-25",
    category: "업소용기기",
    brand: "우성(그랜드우성)",
    series: "25박스 2도어 냉장·냉동고",
    modelPrefix: "CWS-622 · CWSM-622 · 25박스",
    years: ALL_RECENT_YEARS,
    keywords: ["우성", "그랜드우성", "25박스", "2도어", "CWS-622", "CWSM-622"],
  },
  {
    id: "bz-ws-30",
    category: "업소용기기",
    brand: "우성(그랜드우성)",
    series: "30박스 2~3도어 냉장·냉동고",
    modelPrefix: "CWS-852 · CWSM-852 · 30박스",
    years: ALL_RECENT_YEARS,
    keywords: ["우성", "그랜드우성", "30박스", "홀쭉이", "CWS-852", "CWSM-852"],
  },
  {
    id: "bz-ws-45-rf",
    category: "업소용기기",
    brand: "우성(그랜드우성)",
    series: "45박스 4도어 (올냉장·반반·냉동1냉장3)",
    modelPrefix: "CWSM-1243RF · CWSM-1242RF · CWSM-1244DR",
    years: ALL_RECENT_YEARS,
    keywords: ["우성", "그랜드우성", "45박스", "4도어", "올냉장", "간냉식", "CWSM-1243RF", "CWSM-1242RF"],
    popular: true,
  },
  {
    id: "bz-ws-65",
    category: "업소용기기",
    brand: "우성(그랜드우성)",
    series: "65박스 6도어 · 대형 장도어 냉장·냉동고",
    modelPrefix: "CWSM-1966 · WSFM-1900 · 65박스",
    years: ALL_RECENT_YEARS,
    keywords: ["우성", "그랜드우성", "65박스", "6도어", "장도어", "대형", "CWSM-1966"],
  },
  {
    id: "bz-ws-table",
    category: "업소용기기",
    brand: "우성(그랜드우성)",
    series: "테이블 · 반찬 · 토핑 냉장고 (900~1800폭)",
    modelPrefix: "CWST-900 · CWST-1200 · CWST-1500 · CWST-1800",
    years: ALL_RECENT_YEARS,
    keywords: ["우성", "그랜드우성", "테이블", "테이블냉장고", "반찬냉장고", "900", "1200", "1500", "1800", "CWST"],
  },

  // 라셀르 — 25/30/45/65박스 + 테이블
  {
    id: "bz-ls-2530",
    category: "업소용기기",
    brand: "라셀르",
    series: "25박스 · 30박스 간냉식·직냉식",
    modelPrefix: "LS-525R · LS-625RF · LS-730",
    years: ALL_RECENT_YEARS,
    keywords: ["라셀르", "25박스", "30박스", "간냉식", "LS-525R", "LS-625RF"],
  },
  {
    id: "bz-ls-45",
    category: "업소용기기",
    brand: "라셀르",
    series: "45박스 4도어 (간냉식·직냉식)",
    modelPrefix: "LS-1045R · LS-1045RF · LMD-1140",
    years: ALL_RECENT_YEARS,
    keywords: ["라셀르", "45박스", "4도어", "간냉식", "LS-1045R", "LS-1045RF", "LMD-1140"],
    popular: true,
  },
  {
    id: "bz-ls-65",
    category: "업소용기기",
    brand: "라셀르",
    series: "65박스 6도어 대형 냉장·냉동고",
    modelPrefix: "LS-1665R · LS-1665RF · 65박스",
    years: ALL_RECENT_YEARS,
    keywords: ["라셀르", "65박스", "6도어", "대형", "LS-1665R"],
  },
  {
    id: "bz-ls-table",
    category: "업소용기기",
    brand: "라셀르",
    series: "테이블 · 반찬 · 김밥 냉장고 (900~1800폭)",
    modelPrefix: "LT-1200 · LT-1500 · LT-1800",
    years: ALL_RECENT_YEARS,
    keywords: ["라셀르", "테이블", "테이블냉장고", "반찬냉장고", "1200", "1500", "1800"],
  },

  // 유니크대성 — 25/30/45/65박스 + 테이블
  {
    id: "bz-un-2530",
    category: "업소용기기",
    brand: "유니크대성",
    series: "25박스 · 30박스 냉장·냉동고",
    modelPrefix: "UDS-25 · UDS-30RAR · UDS-30RFA",
    years: ALL_RECENT_YEARS,
    keywords: ["유니크", "유니크대성", "25박스", "30박스", "UDS-25", "UDS-30RAR", "UDS-30RFA"],
  },
  {
    id: "bz-un-45",
    category: "업소용기기",
    brand: "유니크대성",
    series: "45박스 4도어 냉장·냉동고",
    modelPrefix: "UDS-45RAR · UDS-45HRFAR · UDS-45VRFDR",
    years: ALL_RECENT_YEARS,
    keywords: ["유니크", "유니크대성", "45박스", "4도어", "UDS-45RAR", "UDS-45HRFAR"],
    popular: true,
  },
  {
    id: "bz-un-65-table",
    category: "업소용기기",
    brand: "유니크대성",
    series: "65박스 대형 · 테이블 냉장고 (900~1800폭)",
    modelPrefix: "UDS-65 · UDS 테이블 1200~1800",
    years: ALL_RECENT_YEARS,
    keywords: ["유니크", "유니크대성", "65박스", "테이블", "테이블냉장고", "UDS-65"],
  },

  // 부성 — 25/30/45/65박스 + 테이블
  {
    id: "bz-bs-all",
    category: "업소용기기",
    brand: "부성",
    series: "25·30·45·65박스 · 테이블 냉장·냉동고",
    modelPrefix: "BS-25 · BS-30 · BS-45 · BS-65",
    years: ALL_RECENT_YEARS,
    keywords: ["부성", "부성냉동", "25박스", "30박스", "45박스", "65박스", "테이블냉장고"],
  },

  // 쇼케이스·제빙기·주방설비·일괄정리
  {
    id: "bz-showcase",
    category: "업소용기기",
    brand: "캐리어·한성쇼케이스",
    series: "음료 · 유리 · 제과 쇼케이스 (1~3도어)",
    modelPrefix: "CSR · 한성 · 냉장 쇼케이스",
    years: ALL_RECENT_YEARS,
    keywords: ["쇼케이스", "음료쇼케이스", "제과쇼케이스", "캐리어", "한성", "한성쇼케이스"],
    popular: true,
  },
  {
    id: "bz-icemaker",
    category: "업소용기기",
    brand: "호시자키·브레마·카이저",
    series: "업소용 제빙기 (50kg · 80kg · 100kg+)",
    modelPrefix: "IM · CB · 아이스트로 · 카이저",
    years: ALL_RECENT_YEARS,
    keywords: ["제빙기", "호시자키", "브레마", "카이저", "아이스트로", "카페", "50kg", "80kg"],
  },
  {
    id: "bz-bulk",
    category: "업소용기기",
    brand: "기타·복합",
    series: "식당 · 카페 매장 전체 일괄 폐업정리",
    modelPrefix: "주방 설비 일괄 매입",
    years: ALL_RECENT_YEARS,
    keywords: ["폐업", "식당", "카페", "일괄", "매장정리", "주방설비", "식기세척기"],
  },

  /* ═══════════════════════ 5. TV·소형·기타 ═══════════════════════ */
  {
    id: "et-ss-qled",
    category: "기타",
    brand: "삼성",
    series: "Neo QLED · QLED TV (55~85인치)",
    modelPrefix: "KQ55 · KQ65 · KQ75 · KQ85",
    years: ALL_RECENT_YEARS,
    keywords: ["삼성", "TV", "티비", "QLED", "네오QLED", "KQ55", "KQ65", "KQ75", "KQ85"],
    popular: true,
  },
  {
    id: "et-ss-uhd",
    category: "기타",
    brand: "삼성",
    series: "크리스탈 UHD TV · 큐커 · 식기세척기",
    modelPrefix: "KU43 · KU55 · KU65 · DW60",
    years: ALL_RECENT_YEARS,
    keywords: ["삼성", "UHD", "TV", "티비", "큐커", "식기세척기", "KU55", "KU65"],
  },
  {
    id: "et-lg-oled",
    category: "기타",
    brand: "LG",
    series: "올레드(OLED) · QNED TV (48~77인치)",
    modelPrefix: "OLED55 · OLED65 · QNED",
    years: ALL_RECENT_YEARS,
    keywords: ["LG", "TV", "티비", "올레드", "OLED", "QNED", "나노셀"],
    popular: true,
  },
  {
    id: "et-lg-uhd",
    category: "기타",
    brand: "LG",
    series: "울트라HD TV · 광파오븐 · 식기세척기",
    modelPrefix: "43UQ · 55UQ · 65UQ · ML32",
    years: ALL_RECENT_YEARS,
    keywords: ["LG", "TV", "UHD", "광파오븐", "전자레인지", "식기세척기"],
  },
  {
    id: "et-small-etc",
    category: "기타",
    brand: "중소·기타",
    series: "중소 TV · 전자레인지 · 소형가전 · 다품목",
    modelPrefix: "일반 소형가전 · 기타",
    years: ALL_RECENT_YEARS,
    keywords: ["중소TV", "전자레인지", "밥솥", "소형가전", "기타"],
    popular: true,
  },
];

const SAMSUNG_YEAR_CODE_MAP: Record<string, BuybackYearValue> = {
  T: "2020년",
  A: "2021년",
  B: "2022년",
  C: "2023년",
  D: "2024년",
  F: "2025년",
  H: "2026년",
};

/**
 * 삼성 주요 가전 모델명에서 출시 연도 코드를 추정합니다.
 * 예: RF85C9121AP -> "2023년", AF18D... -> "2024년", RM70F... -> "2025년", WF24A... -> "2021년"
 */
export function inferSamsungYearFromCode(
  rawCode: string
): BuybackYearValue | null {
  const cleaned = rawCode.trim().toUpperCase();
  const match = cleaned.match(
    /^(?:RF|RM|RS|RB|RQ|AF|AR|WF|WW|DV|WD|WA)\d{2}([TABCDFH])[A-Z0-9-]*/
  );
  if (!match) return null;
  return SAMSUNG_YEAR_CODE_MAP[match[1]] ?? null;
}

export function getBuybackBrandsForCategory(
  category: ProductCategoryValue
): string[] {
  const set = new Set<string>();
  for (const entry of BUYBACK_MODEL_CATALOG) {
    if (entry.category === category) {
      set.add(entry.brand);
    }
  }
  return Array.from(set);
}

export function getBuybackModelsForSelection(
  category: ProductCategoryValue,
  brand: string,
  year: string
): BuybackModelEntry[] {
  const byBrand = BUYBACK_MODEL_CATALOG.filter(
    (entry) => entry.category === category && entry.brand === brand
  );
  if (!year || year === "잘 모름") {
    return byBrand;
  }
  const byYear = byBrand.filter((entry) =>
    (entry.years as readonly string[]).includes(year)
  );
  return byYear.length > 0 ? byYear : byBrand;
}

export function getPopularModelsForCategory(
  category: ProductCategoryValue,
  limit = 5
): BuybackModelEntry[] {
  const inCategory = BUYBACK_MODEL_CATALOG.filter(
    (entry) => entry.category === category
  );
  const popular = inCategory.filter((entry) => entry.popular);
  const merged = [
    ...popular,
    ...inCategory.filter((entry) => !entry.popular),
  ];
  return merged.slice(0, limit);
}

export function searchBuybackModels(
  query: string,
  category?: ProductCategoryValue | null,
  limit = 8
): BuybackModelEntry[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) {
    return category ? getPopularModelsForCategory(category, limit) : [];
  }

  const tokens = normalized.split(/\s+/).filter(Boolean);
  const scored: { entry: BuybackModelEntry; score: number }[] = [];

  for (const entry of BUYBACK_MODEL_CATALOG) {
    const haystack = [
      entry.brand,
      entry.series,
      entry.modelPrefix,
      entry.category,
      ...entry.years,
      ...entry.keywords,
    ]
      .join(" ")
      .toLowerCase();

    const matchesAll = tokens.every((tok) => {
      if (haystack.includes(tok)) return true;
      if (tok.length >= 5) {
        const prefix5 = tok.slice(0, 5);
        const prefix4 = tok.slice(0, 4);
        return (
          entry.modelPrefix.toLowerCase().includes(prefix5) ||
          entry.keywords.some(
            (kw) =>
              kw.toLowerCase() === prefix5 || kw.toLowerCase() === prefix4
          )
        );
      }
      return false;
    });

    if (!matchesAll) continue;

    let score = 0;
    if (category && entry.category === category) score += 20;
    if (entry.popular) score += 5;
    if (entry.series.toLowerCase().includes(normalized)) score += 10;
    if (entry.modelPrefix.toLowerCase().includes(normalized)) score += 12;
    scored.push({ entry, score });
  }

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map((s) => s.entry);
}
