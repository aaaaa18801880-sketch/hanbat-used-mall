// 파일 경로: lib/seasonal-events.ts
// 4계절 광고 전용 상담 랜딩 페이지(/event/[season]) SSOT 설정 및 시나리오·리다이렉트·UTM 유틸리티

import {
  getCategoryWarrantyInfo,
  type ProductCategoryValue,
} from "./site";

export const SEASON_SLUGS = ["spring", "summer", "autumn", "winter"] as const;
export type SeasonSlug = (typeof SEASON_SLUGS)[number];

export interface SeasonalScenario {
  id: string;
  label: string;
  spaceHint: string;
  recommendedItem: string;
  capacityGuide: string;
  summary: string;
  checklist: readonly string[];
  galleryHref: string;
  galleryLabel: string;
  inquiryCategory: ProductCategoryValue;
}

export interface ConsultationStep {
  stepNumber: string;
  title: string;
  description: string;
}

export interface SeasonalThemeTokens {
  /** 페이지 본문 배경 */
  pageBgClass: string;
  /** 히어로 전면 배경 */
  heroBgClass: string;
  /** 히어로 좌측 오버레이 그라데이션 */
  heroOverlayClass: string;
  /** 히어로 강조 텍스트 색 */
  heroAccentTextClass: string;
  /** 주력 CTA 버튼 */
  primaryBtnClass: string;
  /** 보조 CTA 버튼 */
  secondaryBtnClass: string;
  /** 포인트 숫자/라벨 강조 */
  accentTextClass: string;
  /** 활성 시나리오 버튼 스타일 */
  activeScenarioClass: string;
  /** 하단 전환 섹션 배경 */
  ctaBandBgClass: string;
}

export interface SeasonalEventConfig {
  slug: SeasonSlug;
  seasonKo: string;
  months: readonly number[];
  headlineTop: string;
  headlineHighlight: string;
  subcopy: string;
  seoTitle: string;
  seoDescription: string;
  heroImageSrc: string;
  heroImageAlt: string;
  galleryHref: string;
  galleryLabel: string;
  primaryCategory: ProductCategoryValue;
  inquiryPresetLabel: string;
  sectionHeading: string;
  sectionSubcopy: string;
  scenarios: readonly SeasonalScenario[];
  theme: SeasonalThemeTokens;
}

export interface CampaignAttribution {
  season: SeasonSlug;
  utm_source: string;
  utm_medium: string;
  utm_campaign: string;
  utm_term: string;
  utm_content: string;
}

export interface ScenarioInquiryPayload {
  productTitle: string;
  category: ProductCategoryValue;
  envNote: string;
}

const AIRCON_WARRANTY = getCategoryWarrantyInfo("에어컨/냉난방기").compactLabel;
const MAJOR_WARRANTY = getCategoryWarrantyInfo("냉장고").compactLabel;

export const CONSULTATION_STEPS: readonly ConsultationStep[] = [
  {
    stepNumber: "01",
    title: "공간·용도 문의",
    description: "사용할 공간 크기와 필요한 품목, 예산만 편하게 알려주세요.",
  },
  {
    stepNumber: "02",
    title: "당일 매장 실매물 안내",
    description: "조건에 맞는 매장 보유 실매물 사진과 가격을 바로 보내드립니다.",
  },
  {
    stepNumber: "03",
    title: "충청권 직영 배송·설치",
    description: "출고 전 작동·세척 점검 후 직영 기사가 직접 배송·설치합니다.",
  },
];

export const SEASONAL_EVENTS: Record<SeasonSlug, SeasonalEventConfig> = {
  spring: {
    slug: "spring",
    seasonKo: "봄",
    months: [2, 3, 4],
    headlineTop: "봄 이사·입주 가전",
    headlineHighlight: "냉장고 · 세탁기",
    subcopy: `세척·작동 점검 출고, ${MAJOR_WARRANTY} · 충청권 직영 배송`,
    seoTitle: "봄 이사·입주 중고가전 맞춤 상담",
    seoDescription: `대전·세종·충청권 봄 이사·입주 중고 냉장고·세탁기 공간별 맞춤 추천 및 ${MAJOR_WARRANTY} 직영 배송.`,
    heroImageSrc: "/images/events/spring-hero.webp",
    heroImageAlt:
      "봄 햇살이 드는 거실에 4도어 매트 크림 냉장고와 세탁기·건조기 타워가 배치된 봄 기획전 화보",
    galleryHref: "/gallery?category=%EB%83%89%EC%9E%A5%EA%B3%A0",
    galleryLabel: "가정용 가전 판매 제품 보기",
    primaryCategory: "냉장고",
    inquiryPresetLabel: "봄 이사·입주 가전 상담",
    sectionHeading: "입주 형태에 맞는 가전 조합",
    sectionSubcopy: "공간에 맞는 항목을 고르면 권장 용량과 확인사항을 바로 안내합니다.",
    scenarios: [
      {
        id: "oneroom",
        label: "원룸·자취 입주",
        spaceHint: "1인 가구 · 소형 냉장고·세탁기",
        recommendedItem: "소형 일반냉장고 + 통돌이·소형 드럼세탁기",
        capacityGuide: "냉장고 150~300L · 세탁기 10~15kg",
        summary: "좁은 주방과 베란다에 무리 없이 들어가는 실속형 1인 입주 조합입니다.",
        checklist: [
          "현관문과 세탁실 출입구 폭, 수도 위치 확인",
          "엘리베이터 유무와 층수에 따른 배송 일정 조율",
          "전자레인지·소형 TV 등 추가 품목 함께 상담 가능",
        ],
        galleryHref: "/gallery?category=%EB%83%89%EC%9E%A5%EA%B3%A0",
        galleryLabel: "냉장고 판매 제품 보기",
        inquiryCategory: "냉장고",
      },
      {
        id: "family-move",
        label: "신혼·가족 이사",
        spaceHint: "2~4인 가구 · 4도어·드럼·건조기",
        recommendedItem: "4도어·양문형 냉장고 + 드럼세탁기·건조기",
        capacityGuide: "냉장고 600~870L · 세탁기 17~24kg",
        summary: "이사 날짜에 맞춰 세척·점검된 대형 가전을 한 번에 배송·설치합니다.",
        checklist: [
          "냉장고장 가로·세로·깊이 실측 치수 확인",
          "세탁기·건조기 직렬 설치 시 배수구 및 천장 높이 확인",
          "이사 예정일 3~5일 전 상담 시 일정 조율이 수월함",
        ],
        galleryHref: "/gallery?category=%EC%84%B8%ED%83%81%EA%B8%B0%2F%EA%B1%B4%EC%A1%B0%EA%B8%B0",
        galleryLabel: "세탁기·건조기 판매 제품 보기",
        inquiryCategory: "세탁기/건조기",
      },
      {
        id: "single-replace",
        label: "노후 가전 단품 교체",
        spaceHint: "기존 제품 철거·교체",
        recommendedItem: "냉장고 · 세탁기 · 건조기 단품 교체",
        capacityGuide: "기존 사용 용량 기준 맞춤 추천",
        summary: "고장 나거나 오래된 가전 한 대만 교체할 때 당일 보유 매물로 맞춰 드립니다.",
        checklist: [
          "기존 설치된 제품 사진과 모델명 또는 대략적인 크기 공유",
          "기존 노후 가전 회수·철거 필요 여부 미리 안내",
          "대전·세종·충청권 직영 차량으로 빠른 배송 가능",
        ],
        galleryHref: "/gallery",
        galleryLabel: "전체 판매 제품 보기",
        inquiryCategory: "냉장고",
      },
    ],
    theme: {
      pageBgClass: "bg-[#F5F7F2]",
      heroBgClass: "bg-[#173329]",
      heroOverlayClass:
        "bg-gradient-to-r from-[#173329]/95 via-[#173329]/75 to-[#173329]/10",
      heroAccentTextClass: "text-[#C5E8C8]",
      primaryBtnClass:
        "bg-[#E36434] text-white hover:bg-[#CC5427] focus-visible:ring-[#E36434]",
      secondaryBtnClass:
        "bg-white/15 text-white border border-white/25 hover:bg-white/20",
      accentTextClass: "text-[#1E5942]",
      activeScenarioClass: "bg-[#173329] text-white border-[#173329]",
      ctaBandBgClass: "bg-[#173329]",
    },
  },

  summer: {
    slug: "summer",
    seasonKo: "여름",
    months: [5, 6, 7, 8],
    headlineTop: "여름 냉방 가전",
    headlineHighlight: "에어컨 · 제빙기 · 쇼케이스",
    subcopy: `세척·냉매 점검 출고, 에어컨 ${AIRCON_WARRANTY}`,
    seoTitle: "여름 중고 에어컨·제빙기·쇼케이스 맞춤 상담",
    seoDescription: `대전·세종·충청권 중고 에어컨 ${AIRCON_WARRANTY}. 가정·카페·상가 공간별 에어컨, 제빙기, 쇼케이스 맞춤 상담.`,
    heroImageSrc: "/images/events/summer-hero.webp",
    heroImageAlt:
      "시원한 전시장에 스탠드 에어컨, 벽걸이 에어컨, 업소용 스텐 제빙기, 유리 음료 쇼케이스가 전시된 여름 기획전 화보",
    galleryHref:
      "/gallery?category=%EC%97%90%EC%96%B4%EC%BB%A8%2F%EB%83%89%EB%82%9C%EB%B0%A9%EA%B8%B0",
    galleryLabel: "에어컨 판매 제품 보기",
    primaryCategory: "에어컨/냉난방기",
    inquiryPresetLabel: "여름 에어컨·제빙기 상담",
    sectionHeading: "공간별 냉방·업소용 추천",
    sectionSubcopy: "사용할 공간을 고르면 적정 평형과 설치 전 확인사항을 안내합니다.",
    scenarios: [
      {
        id: "home-ac",
        label: "가정용 냉방",
        spaceHint: "안방·원룸·거실",
        recommendedItem: "인버터 벽걸이 · 스탠드 · 2in1 에어컨",
        capacityGuide: "방 6~9평형 · 거실 16~23평형",
        summary: "전기요금 부담이 적은 인버터 모델 위주로 세척·냉매 점검 후 출고합니다.",
        checklist: [
          "실외기 거치 공간(베란다·실외기실·앵글) 확인",
          "매립 배관 여부와 타공 가능 여부 확인",
          "성수기 전 상담 시 희망 설치일 배정이 빠름",
        ],
        galleryHref:
          "/gallery?category=%EC%97%90%EC%96%B4%EC%BB%A8%2F%EB%83%89%EB%82%9C%EB%B0%A9%EA%B8%B0",
        galleryLabel: "에어컨 판매 제품 보기",
        inquiryCategory: "에어컨/냉난방기",
      },
      {
        id: "cafe-restaurant",
        label: "카페·음식점 설비",
        spaceHint: "제빙기 · 음료 쇼케이스 · 냉장고",
        recommendedItem: "업소용 제빙기 · 음료 쇼케이스 · 테이블 냉장고",
        capacityGuide: "제빙기 30~80kg · 쇼케이스 1~2도어",
        summary: "여름 매출이 집중되는 카페·식당에 필요한 냉각 설비를 점검 출고합니다.",
        checklist: [
          "제빙기 급수·배수 라인 위치 및 정수 필터 유무 확인",
          "쇼케이스·냉장고 배치 폭과 문 열림 방향 확인",
          "매장 오픈·운영 시간에 맞춘 직영 배송 조율",
        ],
        galleryHref: "/gallery?category=%EC%97%85%EC%86%8C%EC%9A%A9%EA%B8%B0%EA%B8%B0",
        galleryLabel: "업소용기기 판매 제품 보기",
        inquiryCategory: "업소용기기",
      },
      {
        id: "office-ac",
        label: "상가·사무실 냉방",
        spaceHint: "15~40평 매장·사무공간",
        recommendedItem: "중·대형 인버터 스탠드 · 냉난방기",
        capacityGuide: "18~40평형 (단상·삼상 확인)",
        summary: "겨울까지 함께 쓸 수 있는 사계절 냉난방기나 대용량 스탠드로 추천합니다.",
        checklist: [
          "매장 전기 인입 방식(단상 220V / 삼상 380V) 확인",
          "채광·출입문 개폐가 많으면 실평수보다 한 단계 여유 권장",
          "실외기 위치와 배관 길이에 따라 설치비 사전 안내",
        ],
        galleryHref:
          "/gallery?category=%EC%97%90%EC%96%B4%EC%BB%A8%2F%EB%83%89%EB%82%9C%EB%B0%A9%EA%B8%B0",
        galleryLabel: "에어컨·냉난방기 판매 제품 보기",
        inquiryCategory: "에어컨/냉난방기",
      },
    ],
    theme: {
      pageBgClass: "bg-[#F1F6FA]",
      heroBgClass: "bg-[#0B2342]",
      heroOverlayClass:
        "bg-gradient-to-r from-[#0B2342]/95 via-[#0B2342]/75 to-[#0B2342]/10",
      heroAccentTextClass: "text-[#8BD3FF]",
      primaryBtnClass:
        "bg-[#0EA5E9] text-white hover:bg-[#0284C7] focus-visible:ring-[#0EA5E9]",
      secondaryBtnClass:
        "bg-white/15 text-white border border-white/25 hover:bg-white/20",
      accentTextClass: "text-[#0A5796]",
      activeScenarioClass: "bg-[#0B2342] text-white border-[#0B2342]",
      ctaBandBgClass: "bg-[#0B2342]",
    },
  },

  autumn: {
    slug: "autumn",
    seasonKo: "가을",
    months: [9, 10, 11],
    headlineTop: "김장철·가을 가전",
    headlineHighlight: "김치냉장고 · 4도어 냉장고",
    subcopy: `패킹·냉각 점검 출고, ${MAJOR_WARRANTY} · 충청권 직영 배송`,
    seoTitle: "가을 김치냉장고·4도어 냉장고 맞춤 상담",
    seoDescription: `대전·충청권 김장철 스탠드·뚜껑형 김치냉장고, 4도어 대용량 냉장고 공간별 맞춤 상담 및 직영 배송.`,
    heroImageSrc: "/images/events/autumn-hero.webp",
    heroImageAlt:
      "가을 햇살이 드는 주방 공간에 4도어 냉장고, 스탠드 김치냉장고, 업소용 45박스 냉장고가 배치된 가을 기획전 화보",
    galleryHref: "/gallery?category=%EB%83%89%EC%9E%A5%EA%B3%A0",
    galleryLabel: "냉장고 판매 제품 보기",
    primaryCategory: "냉장고",
    inquiryPresetLabel: "가을 김치냉장고·냉장고 상담",
    sectionHeading: "용도별 냉장·김장 가전 추천",
    sectionSubcopy: "보관량과 설치 공간을 고르면 맞는 용량과 확인사항을 안내합니다.",
    scenarios: [
      {
        id: "kimchi",
        label: "김장 준비",
        spaceHint: "뚜껑형 · 3룸·4룸 스탠드",
        recommendedItem: "스탠드형 · 뚜껑형 김치냉장고",
        capacityGuide: "뚜껑형 120~220L · 스탠드 300~550L",
        summary: "김치통 개수와 보관 기간에 맞춰 냉각·도어 패킹 점검 완료 매물을 추천합니다.",
        checklist: [
          "김치 보관 위주면 뚜껑형, 식재료 겸용이면 3~4룸 스탠드 권장",
          "다용도실·주방 설치 자리 가로 폭과 문 열림 공간 확인",
          "전용 김치통 포함 여부는 당일 보유 매물별로 사진 안내",
        ],
        galleryHref: "/gallery?category=%EB%83%89%EC%9E%A5%EA%B3%A0",
        galleryLabel: "냉장고·김치냉장고 보기",
        inquiryCategory: "냉장고",
      },
      {
        id: "family-fridge",
        label: "가족 냉장고 교체",
        spaceHint: "4도어 · 양문형 대용량",
        recommendedItem: "4도어 · 양문형 가정용 냉장고",
        capacityGuide: "600~870L 대용량",
        summary: "냉동·냉장 수납이 넉넉한 4도어·양문형 위주로 상태 좋은 실매물을 안내합니다.",
        checklist: [
          "주방 냉장고장 가로·높이·깊이 치수 확인",
          "현관문·엘리베이터 진입 폭이 좁은 경우 미리 공유",
          "기존 냉장고 철거·회수 여부 상담 시 함께 조율",
        ],
        galleryHref: "/gallery?category=%EB%83%89%EC%9E%A5%EA%B3%A0",
        galleryLabel: "가정용 냉장고 보기",
        inquiryCategory: "냉장고",
      },
      {
        id: "biz-startup",
        label: "매장·식당 창업",
        spaceHint: "45박스 · 테이블 냉장고",
        recommendedItem: "업소용 45박스·25박스 냉장고 · 테이블 냉장고",
        capacityGuide: "주방 규모별 업소용 냉장·냉동 설비",
        summary: "가을 창업·리뉴얼 매장에 필요한 업소용 냉장 설비를 예산에 맞춰 구성합니다.",
        checklist: [
          "주방 동선과 배치 폭(1200·1500·1800mm) 실측 확인",
          "냉장·냉동 비율(올냉장 / 반반 / 올냉동) 용도 결정",
          "오픈 일정에 맞춰 다량 묶음 직영 배송 조율 가능",
        ],
        galleryHref: "/gallery?category=%EC%97%85%EC%86%8C%EC%9A%A9%EA%B8%B0%EA%B8%B0",
        galleryLabel: "업소용기기 판매 제품 보기",
        inquiryCategory: "업소용기기",
      },
    ],
    theme: {
      pageBgClass: "bg-[#FAF6F0]",
      heroBgClass: "bg-[#2B1B12]",
      heroOverlayClass:
        "bg-gradient-to-r from-[#2B1B12]/95 via-[#2B1B12]/75 to-[#2B1B12]/10",
      heroAccentTextClass: "text-[#F2C38B]",
      primaryBtnClass:
        "bg-[#C85A24] text-white hover:bg-[#AE4B1B] focus-visible:ring-[#C85A24]",
      secondaryBtnClass:
        "bg-white/15 text-white border border-white/25 hover:bg-white/20",
      accentTextClass: "text-[#8F3E16]",
      activeScenarioClass: "bg-[#2B1B12] text-white border-[#2B1B12]",
      ctaBandBgClass: "bg-[#2B1B12]",
    },
  },

  winter: {
    slug: "winter",
    seasonKo: "겨울",
    months: [12, 1],
    headlineTop: "겨울 난방 가전",
    headlineHighlight: "인버터 냉난방기 · 히터",
    subcopy: `상가·사무실·가정용 점검 출고, ${AIRCON_WARRANTY}`,
    seoTitle: "겨울 중고 냉난방기·히터 맞춤 상담",
    seoDescription: `대전·세종·충청권 상가·사무실·가정용 인버터 냉난방기(${AIRCON_WARRANTY}) 및 히터·온풍기 공간별 맞춤 상담.`,
    heroImageSrc: "/images/events/winter-hero.webp",
    heroImageAlt:
      "눈 내리는 겨울 저녁 은은한 조명 아래 인버터 냉난방기, 차콜 건조기, 베이지 냉장고가 배치된 겨울 기획전 화보",
    galleryHref:
      "/gallery?category=%EC%97%90%EC%96%B4%EC%BB%A8%2F%EB%83%89%EB%82%9C%EB%B0%A9%EA%B8%B0",
    galleryLabel: "냉난방기 판매 제품 보기",
    primaryCategory: "에어컨/냉난방기",
    inquiryPresetLabel: "겨울 냉난방기·히터 상담",
    sectionHeading: "공간 크기별 난방 추천",
    sectionSubcopy: "사용할 공간을 고르면 맞는 냉난방기·히터 용량과 설치 확인사항을 안내합니다.",
    scenarios: [
      {
        id: "small-shop",
        label: "소형 상가·사무실",
        spaceHint: "15평 이하 · 벽걸이·소형 스탠드",
        recommendedItem: "인버터 벽걸이 · 소형 스탠드 냉난방기",
        capacityGuide: "6~15평형 (단상 220V)",
        summary: "전기요금 부담이 적고 여름 냉방까지 겸하는 인버터 냉난방기를 추천합니다.",
        checklist: [
          "실외기 놓을 공간과 배관 길이(기본 배관 초과 여부) 확인",
          "가정용·일반 콘센트 및 차단기 용량 확인",
          "겨울 난방과 여름 냉방을 함께 쓰는 겸용 모델 위주 안내",
        ],
        galleryHref:
          "/gallery?category=%EC%97%90%EC%96%B4%EC%BB%A8%2F%EB%83%89%EB%82%9C%EB%B0%A9%EA%B8%B0",
        galleryLabel: "냉난방기 판매 제품 보기",
        inquiryCategory: "에어컨/냉난방기",
      },
      {
        id: "large-shop",
        label: "중·대형 매장·사무실",
        spaceHint: "20~40평 · 대형 스탠드·천장형",
        recommendedItem: "인버터 대형 스탠드 · 천장형 냉난방기",
        capacityGuide: "23~40평형 (단상·삼상 확인)",
        summary: "출입문 개폐가 잦은 매장이나 넓은 사무실에 맞춰 여유 있는 평형으로 추천합니다.",
        checklist: [
          "매장 전기 인입 방식(단상 220V / 삼상 380V) 사전 확인",
          "층고가 높거나 통유리 매장이면 실평수보다 여유 평형 권장",
          "설치 환경 확인 후 충청권 직영 기사가 직접 배송·설치",
        ],
        galleryHref:
          "/gallery?category=%EC%97%90%EC%96%B4%EC%BB%A8%2F%EB%83%89%EB%82%9C%EB%B0%A9%EA%B8%B0",
        galleryLabel: "냉난방기 판매 제품 보기",
        inquiryCategory: "에어컨/냉난방기",
      },
      {
        id: "home-heater",
        label: "가정·보조 난방",
        spaceHint: "원룸·거실·작업실",
        recommendedItem: "벽걸이 냉난방기 · 전기 히터·온풍기",
        capacityGuide: "공간 면적별 보조·부분 난방",
        summary: "실외기 설치가 어려운 공간은 이동식 히터·온풍기, 고정 사용은 벽걸이 냉난방기를 추천합니다.",
        checklist: [
          "타공이나 실외기 설치가 어려운 임대 공간은 히터·온풍기 권장",
          "전기 히터 사용 시 콘센트 소비전력(W) 및 멀티탭 과부하 주의",
          "당일 매장에 입고된 실매물 사진과 가격을 바로 안내",
        ],
        galleryHref: "/gallery?category=%EA%B8%B0%ED%83%80",
        galleryLabel: "히터·기타 판매 제품 보기",
        inquiryCategory: "기타",
      },
    ],
    theme: {
      pageBgClass: "bg-[#F4F3F0]",
      heroBgClass: "bg-[#141A26]",
      heroOverlayClass:
        "bg-gradient-to-r from-[#141A26]/95 via-[#141A26]/75 to-[#141A26]/10",
      heroAccentTextClass: "text-[#E6C994]",
      primaryBtnClass:
        "bg-[#D97736] text-white hover:bg-[#BF6428] focus-visible:ring-[#D97736]",
      secondaryBtnClass:
        "bg-white/15 text-white border border-white/25 hover:bg-white/20",
      accentTextClass: "text-[#253654]",
      activeScenarioClass: "bg-[#141A26] text-white border-[#141A26]",
      ctaBandBgClass: "bg-[#141A26]",
    },
  },
};

export function isSeasonSlug(value?: string | null): value is SeasonSlug {
  if (!value) return false;
  return (SEASON_SLUGS as readonly string[]).includes(value.toLowerCase());
}

export function getSeasonalEvent(slug?: string | null): SeasonalEventConfig | null {
  if (!isSeasonSlug(slug)) return null;
  return SEASONAL_EVENTS[slug.toLowerCase() as SeasonSlug];
}

/**
 * 한국 표준시(KST) 기준 현재 월에 해당하는 대표 시즌 슬러그를 반환한다.
 * - 2~4월: spring, 5~8월: summer, 9~11월: autumn, 12~1월: winter
 */
export function getCurrentSeasonSlug(now: Date = new Date()): SeasonSlug {
  const kstMs = now.getTime() + 9 * 60 * 60 * 1000;
  const kstMonth = new Date(kstMs).getUTCMonth() + 1;
  if (kstMonth >= 2 && kstMonth <= 4) return "spring";
  if (kstMonth >= 5 && kstMonth <= 8) return "summer";
  if (kstMonth >= 9 && kstMonth <= 11) return "autumn";
  return "winter";
}

/**
 * 비수기 URL 접근 시 기존 UTM 등 쿼리 파라미터를 보존한 현재 계절 기획전 경로를 생성한다.
 */
export function buildActiveSeasonRedirectPath(
  activeSeason: SeasonSlug,
  searchParams?: Record<string, string | string[] | undefined>
): string {
  const basePath = `/event/${activeSeason}`;
  if (!searchParams) return basePath;

  const qs = new URLSearchParams();
  for (const [key, rawValue] of Object.entries(searchParams)) {
    if (Array.isArray(rawValue)) {
      for (const v of rawValue) {
        if (v !== "") qs.append(key, v);
      }
    } else if (typeof rawValue === "string" && rawValue !== "") {
      qs.set(key, rawValue);
    }
  }

  const query = qs.toString();
  return query ? `${basePath}?${query}` : basePath;
}

/**
 * 시즌 설정에서 시나리오 ID로 맞춤 추천 항목을 조회한다. 없으면 첫 번째 시나리오를 반환한다.
 */
export function getSeasonalScenario(
  config: SeasonalEventConfig,
  scenarioId?: string | null
): SeasonalScenario {
  if (scenarioId) {
    const matched = config.scenarios.find((s) => s.id === scenarioId);
    if (matched) return matched;
  }
  return config.scenarios[0];
}

/**
 * 선택된 시나리오에 맞춰 간편 상담 모달 프리셋 데이터를 생성한다.
 */
export function buildScenarioInquiryPayload(
  config: SeasonalEventConfig,
  scenario: SeasonalScenario
): ScenarioInquiryPayload {
  return {
    productTitle: `${config.seasonKo} · ${scenario.label} (${scenario.recommendedItem})`,
    category: scenario.inquiryCategory,
    envNote: `권장 용량: ${scenario.capacityGuide}`,
  };
}

/**
 * 현재 URL 쿼리에서 광고 매체 추적용 UTM 파라미터를 추출한다.
 */
export function extractCampaignAttribution(
  season: SeasonSlug,
  search: string
): CampaignAttribution {
  const params = new URLSearchParams(search);
  return {
    season,
    utm_source: params.get("utm_source") || "direct",
    utm_medium: params.get("utm_medium") || "organic",
    utm_campaign: params.get("utm_campaign") || `season_${season}`,
    utm_term: params.get("utm_term") || "",
    utm_content: params.get("utm_content") || "",
  };
}
