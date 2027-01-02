// 파일 경로: lib/buyback-models.ts
// 제조사·연도별 국내 주요 가전·업소용 대표 모델 카탈로그 및 실시간 검색 유틸리티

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
    "에어컨/냉난방기": "모델명 검색 (예: 무풍, 휘센, FQ18, 캐리어 30평)",
    냉장고: "모델명 검색 (예: 비스포크, 오브제, RF85, 딤채)",
    "세탁기/건조기": "모델명 검색 (예: 워시타워, 그랑데, FX24, 통돌이)",
    업소용기기: "모델명 검색 (예: 우성 45박스, 라셀르, 제빙기, 쇼케이스)",
    기타: "모델명 검색 (예: QLED TV, 올레드 TV, 전자레인지)",
  };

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
  // 삼성 에어컨 (연도별 알파벳 코드: T=20, A=21, B=22, C=23, D=24, F=25, H=26)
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
  // 삼성 냉장고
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
  // 삼성 세탁·건조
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

  /* ═══════════════════════ 4. 업소용기기 ═══════════════════════ */
  // 우성 (그랜드우성)
  {
    id: "bz-ws-45-rf",
    category: "업소용기기",
    brand: "우성",
    series: "45박스 4도어 (냉동1·냉장3 / 반반)",
    modelPrefix: "CWSM-1243RF · CWSM-1242RF",
    years: ALL_RECENT_YEARS,
    keywords: ["우성", "그랜드우성", "45박스", "4도어", "냉장냉동고", "CWSM-1243RF", "CWSM-1242RF"],
    popular: true,
  },
  {
    id: "bz-ws-45-r",
    category: "업소용기기",
    brand: "우성",
    series: "45박스 올냉장 · 간냉식",
    modelPrefix: "CWSM-1244DR · WSFM-1260",
    years: ALL_RECENT_YEARS,
    keywords: ["우성", "45박스", "올냉장", "간냉식", "CWSM-1244DR", "WSFM-1260"],
  },
  {
    id: "bz-ws-253065",
    category: "업소용기기",
    brand: "우성",
    series: "25박스 · 30박스 · 65박스 냉장·냉동고",
    modelPrefix: "CWS · CWSM 25/30/65박스",
    years: ALL_RECENT_YEARS,
    keywords: ["우성", "25박스", "30박스", "65박스", "업소용냉장고"],
  },
  {
    id: "bz-ws-table",
    category: "업소용기기",
    brand: "우성",
    series: "테이블 냉장고 · 반찬냉장고 (1200~1800)",
    modelPrefix: "CWST · 1200 · 1500 · 1800",
    years: ALL_RECENT_YEARS,
    keywords: ["우성", "테이블", "테이블냉장고", "반찬냉장고", "1200", "1500", "1800"],
  },

  // 라셀르
  {
    id: "bz-ls-45",
    category: "업소용기기",
    brand: "라셀르",
    series: "45박스 간냉식 · 직냉식 4도어",
    modelPrefix: "LS-1045R · LS-1045RF · LMD-1140",
    years: ALL_RECENT_YEARS,
    keywords: ["라셀르", "45박스", "간냉식", "LS-1045R", "LS-1045RF", "LMD-1140"],
    popular: true,
  },
  {
    id: "bz-ls-30-table",
    category: "업소용기기",
    brand: "라셀르",
    series: "25·30박스 · 테이블 냉장고",
    modelPrefix: "LS-525R · 테이블 1200~1800",
    years: ALL_RECENT_YEARS,
    keywords: ["라셀르", "25박스", "30박스", "테이블냉장고", "LS-525R"],
  },

  // 유니크대성
  {
    id: "bz-un-45",
    category: "업소용기기",
    brand: "유니크대성",
    series: "45박스 4도어 냉장·냉동고",
    modelPrefix: "UDS-45RAR · UDS-45HRFAR · UDS-45VRFDR",
    years: ALL_RECENT_YEARS,
    keywords: ["유니크", "유니크대성", "45박스", "UDS-45RAR", "UDS-45HRFAR"],
    popular: true,
  },
  {
    id: "bz-un-30",
    category: "업소용기기",
    brand: "유니크대성",
    series: "25·30박스 · 테이블 냉장고",
    modelPrefix: "UDS-30RAR · UDS-30RFA",
    years: ALL_RECENT_YEARS,
    keywords: ["유니크", "유니크대성", "30박스", "25박스", "UDS-30RAR", "UDS-30RFA"],
  },

  // 쇼케이스·제빙기·기타 업소용
  {
    id: "bz-showcase",
    category: "업소용기기",
    brand: "캐리어·한성·기타",
    series: "음료 · 유리 쇼케이스 (1도어·2도어·제과)",
    modelPrefix: "CSR · 냉장 쇼케이스",
    years: ALL_RECENT_YEARS,
    keywords: ["쇼케이스", "음료쇼케이스", "제과쇼케이스", "캐리어", "한성"],
    popular: true,
  },
  {
    id: "bz-icemaker",
    category: "업소용기기",
    brand: "호시자키·브레마·기타",
    series: "업소용 제빙기 (50kg · 80kg · 100kg+)",
    modelPrefix: "IM · CB · 아이스트로",
    years: ALL_RECENT_YEARS,
    keywords: ["제빙기", "호시자키", "브레마", "아이스트로", "카페", "50kg", "80kg"],
  },
  {
    id: "bz-bulk",
    category: "업소용기기",
    brand: "기타·복합",
    series: "식당 · 카페 매장 전체 일괄 정리",
    modelPrefix: "주방 설비 일괄 매입",
    years: ALL_RECENT_YEARS,
    keywords: ["폐업", "식당", "카페", "일괄", "매장정리", "주방설비"],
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

    // 긴 모델코드(예: RF85C9121AP) 입력 시 앞 4~5자 프리픽스 일치도 허용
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
