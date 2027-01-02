// 파일 경로: lib/site.ts
// 사이트 공통 상수, 데이터 표준 코드 및 유틸리티 단일 출처 (Single Source of Truth)
import { matchProductBrandLabel } from "./product-card-meta";
import { getStoredAttribution } from "./attribution";

export const STORE = {
  name: "한밭중고전자",
  legalName: "한밭중고전자",
  ceo: "김영종",
  url: "https://hanbatmall.com",
  since: 1997,
  tel: "042-523-8179",
  mobile: process.env.NEXT_PUBLIC_STORE_MOBILE || "010-6631-8179",
  address: "대전광역시 중구 대전천서로 691-62 1, 2층",
  roadAddress: "대전광역시 중구 대전천서로 691-62 1, 2층",
  jibunAddress: "대전광역시 중구 중촌동 144",
  addressNote: "중촌동 144 · 중촌고가도로 밑",
  parking: "매장 앞 전용 주차장 이용 가능",
  hours: "월~토 09:00 - 19:00",
  closed: "일요일 별도 문의",
  bizNo: "314-01-70945",
  mailOrderNo: "2011-대전서구-0292",
  privacyOfficer: "김태현(sunny3815@naver.com)",
  kakaoChannel: "https://pf.kakao.com/_XmyrX",
  kakaoChat: "https://pf.kakao.com/_XmyrX/chat",
  cafe: "https://cafe.naver.com/hanbatmall",
  naverMap: "https://naver.me/F5DkWQ4z",
  naverPlaceId: "1064768139",
  kakaoPlaceId: "2085879720",
  // 매장 앞 진입 골목 끝 도착 좌표 (푸르지오 단지·중촌고가교 오인식 방지 · 주공하나마트 옆 철길 북측 골목 323m 직진 기준)
  geo: { lat: 36.34328, lng: 127.40808 },
  daangnLocalProfile:
    "https://www.daangn.com/kr/local-profile/%ED%95%9C%EB%B0%AD%EC%A4%91%EA%B3%A0%EC%A0%84%EC%9E%90-gqg3ov17usci/",
} as const;

/* ════════════════════════════════════════════════════════════
   0. 공식 보증/배송 정책 단일 출처 (SSOT)
   ════════════════════════════════════════════════════════════ */
export const STORE_MERCHANT_POLICY = {
  warrantyAircon:
    "에어컨·냉난방기 최대 8개월 무상 보증 (출고 확인 기준)",
  warrantyMajor:
    "냉장고·세탁기 등 주요 가전 최대 4개월 무상 보증 (출고 확인 기준)",
  warrantyGeneral:
    "품목별 A/S 보증 안내 (출고 확인 및 상담 기준)",
} as const;

export function getCategoryWarrantyInfo(category?: string | null): {
  shortLabel: string;
  compactLabel: string;
  detailLabel: string;
} {
  const cat = normalizeProductCategory(category);
  if (cat === "에어컨/냉난방기") {
    return {
      shortLabel: "최대 8개월 무상보증",
      compactLabel: "최대 8개월 무상보증",
      detailLabel: STORE_MERCHANT_POLICY.warrantyAircon,
    };
  }
  if (cat === "냉장고" || cat === "세탁기/건조기") {
    return {
      shortLabel: "최대 4개월 무상보증",
      compactLabel: "최대 4개월 무상보증",
      detailLabel: STORE_MERCHANT_POLICY.warrantyMajor,
    };
  }
  return {
    shortLabel: "품목별 A/S 보증",
    compactLabel: "품목별 A/S 보증",
    detailLabel: STORE_MERCHANT_POLICY.warrantyGeneral,
  };
}

export const STORE_SHIPPING_POLICY = {
  currency: "KRW",
  rate: 0,
  destinationCountry: "KR",
  minHandlingDays: 0,
  maxHandlingDays: 1,
  minTransitDays: 1,
  maxTransitDays: 3,
} as const;

// inquiries: 상품·공지 사진(공개), inquiry-attachments: 고객 첨부 사진(비공개, 서명 URL로만 제공)
export const STORAGE_BUCKETS = {
  inquiries: "inquiries",
  inquiryAttachments: "inquiry-attachments",
  legacyProductImages: "product-images",
} as const;

/* ════════════════════════════════════════════════════════════
   1. 상품(products) 상태 및 카테고리 표준 정의
   ════════════════════════════════════════════════════════════ */
export const PRODUCT_STATUS = {
  SELLING: "판매중",
  RESERVED: "예약중",
  SOLD: "판매완료",
  PENDING_REVIEW: "검수대기",
} as const;

/** 홈·갤러리·셀프견적 공개 카탈로그 공통 조회 상한 (PostgREST 기본 최대 행수) */
export const PUBLIC_CATALOG_QUERY_LIMIT = 1000;

type ProductStatusValue =
  (typeof PRODUCT_STATUS)[keyof typeof PRODUCT_STATUS];

export const PRODUCT_STATUS_LIST: readonly ProductStatusValue[] = [
  PRODUCT_STATUS.SELLING,
  PRODUCT_STATUS.RESERVED,
  PRODUCT_STATUS.SOLD,
] as const;

export const ADMIN_PRODUCT_STATUS_LIST: readonly ProductStatusValue[] = [
  PRODUCT_STATUS.PENDING_REVIEW,
  PRODUCT_STATUS.SELLING,
  PRODUCT_STATUS.RESERVED,
  PRODUCT_STATUS.SOLD,
] as const;

export const PRODUCT_CATEGORIES = [
  "에어컨/냉난방기",
  "냉장고",
  "세탁기/건조기",
  "업소용기기",
  "기타",
] as const;

export type ProductCategoryValue = (typeof PRODUCT_CATEGORIES)[number];

export const PRODUCT_CONDITION_GRADES = [
  "S급 (새상품급)",
  "A급 (사용감 적음)",
  "B급 (보통)",
  "C급 (노후/점검필요)",
] as const;

const VALID_PRODUCT_ROUTE_UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isValidProductRouteId(id?: string | null): boolean {
  return Boolean(id && VALID_PRODUCT_ROUTE_UUID_RE.test(id.trim()));
}

export function isProductSold(status?: string | null): boolean {
  if (!status) return false;
  const s = status.trim().toLowerCase();
  return s === "판매완료" || s === "sold" || s === "soldout";
}

export function isProductReserved(status?: string | null): boolean {
  if (!status) return false;
  const s = status.trim().toLowerCase();
  return s === "예약중" || s === "reserved";
}

export function isProductPendingReview(status?: string | null): boolean {
  if (!status) return false;
  const s = status.trim().toLowerCase();
  return s === "검수대기" || s === "pending_review" || s === "draft";
}

export function normalizeProductStatus(
  status?: string | null
): ProductStatusValue {
  if (isProductPendingReview(status)) return PRODUCT_STATUS.PENDING_REVIEW;
  if (isProductSold(status)) return PRODUCT_STATUS.SOLD;
  if (isProductReserved(status)) return PRODUCT_STATUS.RESERVED;
  return PRODUCT_STATUS.SELLING;
}

/** 상태 라벨 조회 별칭 — 기존 normalizeProductStatus와 동일한 단일 출처를 사용합니다. */
export const getProductStatusLabel = normalizeProductStatus;

export function normalizeProductCategory(
  raw?: string | null
): ProductCategoryValue {
  const c = (raw ?? "").trim();
  if ((PRODUCT_CATEGORIES as readonly string[]).includes(c)) {
    return c as ProductCategoryValue;
  }
  if (c.includes("에어컨") || c.includes("냉난방")) return "에어컨/냉난방기";
  // 가정용 소형가전·생활가전·영상가전은 '주방/소형가전'으로 들어와도 '기타'로 정확히 분류
  if (
    c.includes("소형") ||
    c.includes("생활") ||
    c.includes("전자레인지") ||
    c.includes("밥솥") ||
    c.includes("TV") ||
    c.includes("모니터")
  )
    return "기타";
  if (
    c.includes("업소") ||
    c.includes("주방") ||
    c.includes("쇼케이스") ||
    c.includes("제빙기")
  )
    return "업소용기기";
  if (c.includes("냉장") || c.includes("김치")) return "냉장고";
  if (c.includes("세탁") || c.includes("건조") || c.includes("워시"))
    return "세탁기/건조기";
  return "기타";
}

function getInquiryLabel(category?: string | null): string {
  const normalized = normalizeProductCategory(category);
  switch (normalized) {
    case "에어컨/냉난방기":
      return "설치 환경별 견적 상담";
    case "업소용기기":
      return "수량별·세트 할인 문의";
    case "냉장고":
    case "세탁기/건조기":
      return "배송·설치 맞춤 견적";
    default:
      return "재고·특가 문의";
  }
}

export function hasProductPrice(price?: number | null): boolean {
  return typeof price === "number" && Number.isFinite(price) && price > 0;
}

export function formatProductPrice(
  price?: number | null,
  category?: string | null
): string {
  return hasProductPrice(price)
    ? `${Number(price).toLocaleString()}원`
    : getInquiryLabel(category);
}

export function formatOfferPriceValidUntil(
  createdAt?: string | null,
  nowMs: number = Date.now()
): string {
  const parsedMs = createdAt ? Date.parse(createdAt) : 0;
  const baseMs = Math.max(Number.isFinite(parsedMs) ? parsedMs : 0, nowMs);
  return new Date(baseMs + 90 * 86400000).toISOString().split("T")[0];
}

export function extractManufacturerBrand(
  title?: string | null,
  description?: string | null
): string | null {
  return matchProductBrandLabel(`${title ?? ""}\n${description ?? ""}`);
}

export function extractModelName(
  description?: string | null,
  title?: string | null
): string | null {
  // 인자 순서가 (description, title) 또는 (title, description) 어느 쪽으로 들어와도 안전하게 탐색
  const combined = `${description ?? ""}\n${title ?? ""}`;
  const explicitMatch = combined.match(
    /(?:[•\-*]\s*모델명\s*[:：]\s*|\[모델명\]\s*)([^\n\r]+)/i
  );
  if (explicitMatch && explicitMatch[1]) {
    const cleaned = explicitMatch[1].trim();
    if (
      cleaned &&
      cleaned !== "미확인" &&
      cleaned !== "없음" &&
      cleaned !== "-"
    ) {
      return cleaned.slice(0, 60);
    }
  }

  for (const source of [title ?? "", description ?? ""]) {
    const codeMatch = source.match(/\b([A-Z]{2,5}[0-9A-Z\-]{4,18})\b/);
    if (codeMatch && /[0-9]/.test(codeMatch[1])) {
      return codeMatch[1];
    }
  }

  return null;
}

export function extractWidthMmFromText(text: string): number | null {
  const dimMatch = text.match(
    /(?:가로|폭)\s*[:：]?\s*(\d{3,4})\s*mm|\b(\d{3,4})\s*[x×*]\s*\d{3,4}/i
  );
  if (dimMatch) {
    const val = Number(dimMatch[1] || dimMatch[2]);
    if (val >= 350 && val <= 3000) return val;
  }
  if (/45\s*박스/.test(text)) return 1260;
  if (/25\s*박스|30\s*박스/.test(text)) return 650;
  return null;
}

export function extractSpecCapsules(
  title?: string | null,
  description?: string | null,
  maxTags = 3,
  category?: string | null
): string[] {
  const combined = `${title ?? ""}\n${description ?? ""}`;
  if (!combined.trim()) return [];

  const tags: string[] = [];
  const addTag = (label: string) => {
    const normalized = label.trim();
    if (normalized && !tags.includes(normalized) && tags.length < maxTags) {
      tags.push(normalized);
    }
  };

  const normalizedCat = category ? normalizeProductCategory(category) : "";
  const isMisclassifiedAppliance = /전자레인지|광파오븐|세탁기|냉장고/.test(
    title ?? ""
  );
  const isAircon =
    !isMisclassifiedAppliance &&
    (normalizedCat === "에어컨/냉난방기" ||
      /에어컨|냉난방기|시스템에어컨|멀티에어컨/.test(title ?? ""));

  // 전기 규격 우선 표기:
  // - 다른 제품군: 3상 380V가 필요한 모델만 표기
  // - 에어컨/냉난방기: 단상 220V / 3상 380V 모두 최우선 표기
  const isThreePhase = /삼상|3\s*상|3\s*[ØΦφ]|380\s*V/i.test(combined);
  const hasSinglePhaseText = /단상|1\s*상|1\s*[ØΦφ]|220\s*V/i.test(combined);
  const isSinglePhaseWallOrHome =
    isAircon &&
    (/CPV-Q1101P0/i.test(combined) ||
      /벽걸이|창문형|2\s*in\s*1|투인원/i.test(title ?? "") ||
      (/무풍|스탠드/.test(title ?? "") &&
        !/30\s*평|36\s*평|40\s*평|50\s*평|60\s*평|63\s*평|80\s*평|천장|시스템|상업용|업소/.test(
          combined
        )));

  if (isThreePhase) {
    addTag("3상 380V");
  } else if (isAircon) {
    if (hasSinglePhaseText || isSinglePhaseWallOrHome) {
      addTag("단상 220V");
    } else if (/다량\s*보유|다양한\s*용량/.test(combined)) {
      addTag("단상·3상 구비");
    } else {
      addTag("단상/3상 문의");
    }
  }

  const boxMatch = combined.match(/\b(25|30|45|65)\s*박스/);
  if (boxMatch) addTag(`${boxMatch[1]}박스`);

  const pyeongMatch = combined.match(
    /(?:^|[^\d.])(\d{1,3})\s*평(?:형)?(?=$|[^\w가-힣])/i
  );
  if (pyeongMatch) addTag(`${pyeongMatch[1]}평형`);

  // 천 단위 콤마(예: 1,060L)가 있을 때 뒷자리 '060L'만 잘리는 현상 방지
  const literMatch = combined.match(
    /(?:^|[^\d,])(\d{1,2},\d{3}|\d{2,4})\s*(?:L|리터)\b/i
  );
  if (literMatch) addTag(`${literMatch[1]}L`);

  const kgMatch = combined.match(/\b(\d{1,3}(?:\.\d)?)\s*kg\b/i);
  if (kgMatch) addTag(`${kgMatch[1]}kg`);

  // 테이블/작업대/찬밧드/쇼케이스 등 가로형 제품이거나 title에 명시된 경우에만 폭 태그 부착 (스탠드 박스형 냉장고 오인 방지)
  const isStandBox = Boolean(boxMatch);
  const isTableLike = /테이블|작업대|찬밧드|반찬|밧드|토핑|김밥|쇼케이스|싱크대|간택기/i.test(combined);
  const widthMmMatch = combined.match(
    /\b(900|1200|1500|1800|2100|2400)\s*(?:mm|각|폭)/i
  );
  if (widthMmMatch && (!isStandBox || isTableLike)) {
    addTag(`폭 ${widthMmMatch[1]}mm`);
  }

  const KEYWORD_RULES: ReadonlyArray<{ pattern: RegExp; label: string }> = [
    // 2도어 상하 분할 (상단 냉동 1칸 / 하단 냉장 1칸 등) - 4칸 규칙보다 먼저 평가하여 2도어의 오분류 원천 방지
    { pattern: /상단\s*냉동|상냉동.*하냉장|상단\s*냉동.*하단\s*냉장|냉동\s*1\s*칸.*냉장\s*1\s*칸|1\s*냉동\s*1\s*냉장/i, label: "상냉동/하냉장" },
    // 4도어 4칸 전용 (1/4 냉동 또는 3냉장 1냉동)
    { pattern: /(?:4\s*도어|4\s*문|45\s*박스|4\s*칸).*(?:냉동\s*1\s*칸|1\/4\s*냉동)|냉장\s*3.*냉동\s*1|냉동\s*1.*냉장\s*3|1\/4\s*냉동/i, label: "냉동1칸/냉장3칸" },
    { pattern: /냉동\s*2\s*칸|2\s*냉동\s*2\s*냉장|냉장\s*2.*냉동\s*2|반반|하프/i, label: "냉동2칸/냉장2칸" },
    { pattern: /올냉장|전칸\s*냉장|2\s*칸\s*전체\s*냉장|전체\s*냉장실/, label: "올냉장" },
    { pattern: /올냉동|전칸\s*냉동|2\s*칸\s*전체\s*냉동|전체\s*냉동실/, label: "올냉동" },
    { pattern: /상냉장\s*하냉동|상단\s*냉장.*하단\s*냉동|상냉장/, label: "상냉장 하냉동" },
    { pattern: /좌냉동\s*우냉장/, label: "좌냉동 우냉장" },
    { pattern: /2\s*in\s*1|투인원/i, label: "2in1" },
    { pattern: /냉난방/, label: "냉난방겸용" },
    { pattern: /인버터/, label: "인버터" },
    { pattern: /에너지\s*효율\s*1등급|1등급/, label: "1등급" },
    { pattern: /4\s*도어|포도어/, label: "4도어" },
    { pattern: /양문형/, label: "양문형" },
    { pattern: /워시타워/, label: "워시타워" },
    { pattern: /스탠드(?:형)?/, label: "스탠드형" },
    { pattern: /벽걸이(?:형)?/, label: "벽걸이형" },
    { pattern: /천장형|4\s*way|포웨이/i, label: "천장형" },
    { pattern: /창문형/, label: "창문형" },
    { pattern: /드럼/, label: "드럼형" },
    { pattern: /통돌이|전자동/, label: "통돌이" },
    { pattern: /테이블\s*냉장|작업대\s*냉장/, label: "테이블냉장" },
    { pattern: /쇼케이스/, label: "쇼케이스" },
    { pattern: /제빙기/, label: "제빙기" },
    { pattern: /식기세척기/, label: "식기세척기" },
  ];

  for (const rule of KEYWORD_RULES) {
    if (tags.length >= maxTags) break;
    if (rule.pattern.test(combined)) {
      addTag(rule.label);
    }
  }

  return tags;
}

/**
 * [EVO-010] 다중 검색어(토큰 분할) 지원 표준 검색 매칭 헬퍼
 * - 공백으로 분리된 모든 검색어 토큰이 대상 텍스트 중 하나 이상에 포함되어야 일치(AND 조건)로 판정합니다.
 * - 대소문자 무시, 공백 무시, null/undefined 안전 처리
 * - 예: 'LG 오브제' 입력 시 제목, 모델명, 본문 중 분산되어 있어도 정확히 매칭
 */
export function matchesSearchQuery(
  rawQuery: string | null | undefined,
  ...fields: (string | number | null | undefined)[]
): boolean {
  if (!rawQuery) return true;
  const q = rawQuery.trim().toLowerCase();
  if (!q) return true;

  const tokens = q.split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return true;

  const combinedHay = fields
    .map((f) => (f !== null && f !== undefined ? String(f).toLowerCase() : ""))
    .join(" ");

  return tokens.every((token) => combinedHay.includes(token));
}

export function parseProductDescription(description?: string | null): {
  summary: string[];
  features: string[];
  specs: Array<{ label: string; value: string }>;
  inspectionAndAs: string[];
  checkPoints: string[];
  consultationGuide: string[];
  rawRest: string[];
  hasStructuredSections: boolean;
} {
  const text = (description ?? "").trim();
  if (!text) {
    return {
      summary: [],
      features: [],
      specs: [],
      inspectionAndAs: [],
      checkPoints: [],
      consultationGuide: [],
      rawRest: [],
      hasStructuredSections: false,
    };
  }

  const lines = text.split(/\r?\n/);
  let currentSection:
    | "summary"
    | "features"
    | "specs"
    | "as"
    | "check"
    | "consultation"
    | "rest" = "rest";
  const summary: string[] = [];
  const features: string[] = [];
  const specs: Array<{ label: string; value: string }> = [];
  const inspectionAndAs: string[] = [];
  const checkPoints: string[] = [];
  const consultationGuide: string[] = [];
  const rawRest: string[] = [];

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    if (/^\[한눈에\s*보는\s*(제품\s*)?정보\]/i.test(line)) {
      currentSection = "summary";
      continue;
    }
    if (/^\[(핵심|제품)\s*특징\]/i.test(line)) {
      currentSection = "features";
      continue;
    }
    if (/^\[(제품\s*)?주요\s*사양\]/i.test(line)) {
      currentSection = "specs";
      continue;
    }
    if (/^\[점검\s*및\s*A\/S\s*안내\]/i.test(line)) {
      currentSection = "as";
      continue;
    }
    if (/^\[(구매\s*및\s*설치\s*전\s*확인사항|설치\s*전\s*체크)\]/i.test(line)) {
      currentSection = "check";
      continue;
    }
    if (/^\[상담\s*안내\]/i.test(line)) {
      currentSection = "consultation";
      continue;
    }

    const cleanedBullet = line.replace(/^[•\-*✔✅💬]\s*/, "").trim();

    if (currentSection === "summary") {
      summary.push(cleanedBullet);
    } else if (currentSection === "features") {
      features.push(cleanedBullet);
    } else if (currentSection === "specs") {
      const colonIdx = cleanedBullet.indexOf(":");
      if (colonIdx > 0 && colonIdx < 25) {
        specs.push({
          label: cleanedBullet.slice(0, colonIdx).trim(),
          value: cleanedBullet.slice(colonIdx + 1).trim(),
        });
      } else {
        specs.push({ label: "사양", value: cleanedBullet });
      }
    } else if (currentSection === "as") {
      inspectionAndAs.push(cleanedBullet);
    } else if (currentSection === "check") {
      checkPoints.push(cleanedBullet);
    } else if (currentSection === "consultation") {
      consultationGuide.push(cleanedBullet);
    } else {
      rawRest.push(line);
    }
  }

  const hasStructuredSections =
    summary.length > 0 ||
    features.length > 0 ||
    specs.length > 0 ||
    inspectionAndAs.length > 0 ||
    checkPoints.length > 0 ||
    consultationGuide.length > 0;

  return {
    summary,
    features,
    specs,
    inspectionAndAs,
    checkPoints,
    consultationGuide,
    rawRest,
    hasStructuredSections,
  };
}

export interface AnalyzeProductApiPayload {
  error?: string;
  category?: string;
  title?: string;
  modelNumber?: string;
  specDetails?: string;
  aiDraftSummary?: string;
  photoObserved?: string[];
  searchDerivedSpecs?: string[];
  needsReview?: string[];
  sourceVerificationNote?: string;
  sourceUrls?: string[];
  imageRotations?: Array<{ index?: unknown; rotate?: unknown }>;
  imageCrops?: unknown;
}

/**
 * 연식이 5년 이상(2026년 기준 2020년 및 그 이전 연도)인 중고 제품의 제조년월/연식 표기를 자동 제외하는 정제 함수
 * - 2026년 기준: 2020년 및 그 이전(2020, 2019, 2018...) -> 제조년월 일절 미표기
 * - 최근 5년 이내 최신 제품(2021년 이후) -> 강점이 되므로 정상 표기 유지
 */
export function sanitizeOldManufactureYear<
  T extends {
    title?: string;
    specDetails?: string;
    aiDraftSummary?: string;
    photoObserved?: string[];
    searchDerivedSpecs?: string[];
    needsReview?: string[];
  }
>(data: T, currentYear = new Date().getFullYear()): T {
  const oldYearThreshold = currentYear - 6; // e.g. 2026 - 6 = 2020년

  const isOldYear = (yearNum: number) =>
    yearNum >= 1970 && yearNum <= oldYearThreshold;

  const extractYearFromText = (str: string): number | null => {
    // 4자리 연도 (1970 ~ 2099)
    const m = str.match(/\b(19\d\d|20\d\d)\b/);
    if (m) return Number(m[1]);
    // 2자리 연식 (예: '18년식, 18년식, '20년형, '24년식)
    const m2 = str.match(/(?:'|\b)(\d{2})\s*년(?:식|형)/);
    if (m2) {
      const val = Number(m2[1]);
      return val >= 70 ? 1900 + val : 2000 + val;
    }
    return null;
  };

  const isOldManufactureLine = (line: string): boolean => {
    const trimmed = line.trim();
    const hasMfgKeyword =
      /(?:제조년월|제조년월일|제조일자|제조일|제조년도|제조연월|제조연도|생산년월|생산일자|연식|년형|년식)/.test(
        trimmed
      );
    if (!hasMfgKeyword) return false;
    const year = extractYearFromText(trimmed);
    return year !== null && isOldYear(year);
  };

  const removeIfOldYearMatch = (fullMatch: string): string => {
    const year = extractYearFromText(fullMatch);
    return year !== null && isOldYear(year) ? "" : fullMatch;
  };

  // 1. title 정제: oldYearThreshold 이하 구형 연식만 제거하고 최신 연식(2021~2029, '24년식 등)은 보존
  let cleanTitle = data.title || "";
  if (cleanTitle) {
    cleanTitle = cleanTitle
      .replace(
        /\(\s*(?:(?:19|20)\d\d|'?\d{2})\s*년(?:식|형)\s*\)/g,
        removeIfOldYearMatch
      )
      .replace(
        /\s*[,·/]\s*(?:(?:19|20)\d\d|'?\d{2})\s*년(?:식|형)/g,
        removeIfOldYearMatch
      )
      .replace(
        /(^|[\s(\[,·/\-])((?:19|20)\d\d|'?\d{2})\s*년(?:식|형)[,·/]?/g,
        (fullMatch: string, prefix: string, yearToken: string) => {
          const year = extractYearFromText(`${yearToken}년식`);
          return year !== null && isOldYear(year) ? prefix : fullMatch;
        }
      )
      .replace(/\s{2,}/g, " ")
      .trim();
  }

  // 2. specDetails / aiDraftSummary 정제: 제조년월 라인 제거
  let cleanSpecDetails = data.specDetails || "";
  if (cleanSpecDetails) {
    const lines = cleanSpecDetails.split(/\r?\n/);
    const filteredLines = lines.filter((line) => !isOldManufactureLine(line));
    cleanSpecDetails = filteredLines
      .join("\n")
      .replace(/\n{3,}/g, "\n\n")
      .trim();
  }

  // 3. photoObserved 정제
  // 예: "제조자: 오텍캐리어주식회사 / 제조년월일: 2018.06.05 확인" -> "제조자: 오텍캐리어주식회사 확인"
  const cleanPhotoObserved = (data.photoObserved || [])
    .map((item) => {
      if (isOldManufactureLine(item)) {
        if (item.includes("/") || item.includes("·") || item.includes(",")) {
          const parts = item.split(/[/·,]/);
          const preserved = parts
            .map((p) => p.trim())
            .filter((p) => !isOldManufactureLine(p));
          return preserved.length > 0 ? preserved.join(" / ") : "";
        }
        return "";
      }
      return item;
    })
    .filter(Boolean);

  // 4. searchDerivedSpecs 정제
  const cleanSearchSpecs = (data.searchDerivedSpecs || []).filter(
    (item) => !isOldManufactureLine(item)
  );

  // 5. needsReview 정제: 구형 제품의 경우 "제조년월 확인 필요" 검토 알림도 불필요하므로 제외
  const cleanNeedsReview = (data.needsReview || []).filter((item) => {
    if (item.includes("제조년월") || item.includes("연식")) {
      return false;
    }
    return true;
  });

  return {
    ...data,
    title: cleanTitle,
    specDetails: cleanSpecDetails,
    aiDraftSummary: cleanSpecDetails,
    photoObserved: cleanPhotoObserved,
    searchDerivedSpecs: cleanSearchSpecs,
    needsReview: cleanNeedsReview,
  };
}

export function extractStorageFilesByBucket(imageUrls: string[]): {
  inquiries: string[];
  productImages: string[];
  attachments: string[];
} {
  const inquiries: string[] = [];
  const productImages: string[] = [];
  const attachments: string[] = [];

  for (const url of imageUrls) {
    if (!url) continue;
    const attachMatch = url.match(
      /\/storage\/v1\/object\/public\/inquiry-attachments\/([^?#]+)/
    );
    if (attachMatch && attachMatch[1]) {
      attachments.push(decodeURIComponent(attachMatch[1]));
      continue;
    }
    const inqMatch = url.match(
      /\/storage\/v1\/object\/public\/inquiries\/([^?#]+)/
    );
    if (inqMatch && inqMatch[1]) {
      inquiries.push(decodeURIComponent(inqMatch[1]));
      continue;
    }
    const prodMatch = url.match(
      /\/storage\/v1\/object\/public\/product-images\/([^?#]+)/
    );
    if (prodMatch && prodMatch[1]) {
      productImages.push(decodeURIComponent(prodMatch[1]));
    }
  }

  return { inquiries, productImages, attachments };
}

/* ════════════════════════════════════════════════════════════
   2-0. 1초 직통 간편 상담 모달(Quick Inquiry Modal) 전역 브릿지
   ════════════════════════════════════════════════════════════ */
export const QUICK_INQUIRY_EVENT = "hb-quick-inquiry-open";

export interface QuickInquiryDetail {
  type?: InquiryTypeValue;
  productId?: string;
  productTitle?: string;
  modelName?: string;
  category?: string;
  envNote?: string;
  useBundle?: boolean;
}

export function triggerQuickInquiry(detail?: QuickInquiryDetail): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent(QUICK_INQUIRY_EVENT, { detail })
  );
}

/* ════════════════════════════════════════════════════════════
   2. 관심 매물 견적함 (묶음 문의 · 수량 조절 · 비교 연동) localStorage 헬퍼
   ════════════════════════════════════════════════════════════ */
const QUOTE_BASKET_STORAGE_KEY = "hb_quote_basket_v1";
export const QUOTE_BASKET_EVENT = "hb-quote-basket-updated";
export const MAX_QUOTE_BASKET_ITEMS = 8;

export interface QuoteBasketItem {
  id: string;
  title: string;
  category: string;
  price: number | null;
  quantity?: number;
  status?: string | null;
  conditionGrade?: string | null;
  description?: string | null;
  modelName?: string | null;
  specCapsules?: string[] | null;
  widthMm?: number | null;
  imageUrl?: string | null;
}

export const EMPTY_QUOTE_BASKET: QuoteBasketItem[] = [];
let cachedBasketRaw: string | null | undefined;
let cachedBasketSnapshot: QuoteBasketItem[] = EMPTY_QUOTE_BASKET;

export function getQuoteBasket(): QuoteBasketItem[] {
  if (typeof window === "undefined") return EMPTY_QUOTE_BASKET;
  try {
    const raw = window.localStorage.getItem(QUOTE_BASKET_STORAGE_KEY);
    if (raw === cachedBasketRaw) return cachedBasketSnapshot;
    if (!raw) {
      cachedBasketRaw = raw;
      cachedBasketSnapshot = EMPTY_QUOTE_BASKET;
      return EMPTY_QUOTE_BASKET;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      cachedBasketRaw = raw;
      cachedBasketSnapshot = EMPTY_QUOTE_BASKET;
      return EMPTY_QUOTE_BASKET;
    }
    const next = parsed
      .filter(
        (item): item is QuoteBasketItem =>
          Boolean(
            item &&
              typeof item.id === "string" &&
              typeof item.title === "string"
          )
      )
      .map((item) => ({
        ...item,
        quantity:
          typeof item.quantity === "number" &&
          Number.isFinite(item.quantity) &&
          item.quantity >= 1
            ? Math.min(99, Math.floor(item.quantity))
            : 1,
      }));
    cachedBasketRaw = raw;
    cachedBasketSnapshot = next;
    return next;
  } catch {
    return EMPTY_QUOTE_BASKET;
  }
}

export function subscribeQuoteBasket(listener: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const onChange = () => listener();
  window.addEventListener(QUOTE_BASKET_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(QUOTE_BASKET_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

function saveQuoteBasket(items: QuoteBasketItem[]): void {
  if (typeof window === "undefined") return;
  try {
    const serialized = JSON.stringify(items);
    cachedBasketRaw = serialized;
    cachedBasketSnapshot = items;
    window.localStorage.setItem(QUOTE_BASKET_STORAGE_KEY, serialized);
    window.dispatchEvent(new CustomEvent(QUOTE_BASKET_EVENT));
  } catch {
    // 브라우저 로컬 스토리지 비활성화/용량 초과 시에도 사이트가 정상 동작하도록 무시
  }
}

export function toggleQuoteBasketItem(item: QuoteBasketItem): {
  added: boolean;
  limitReached?: boolean;
  items: QuoteBasketItem[];
} {
  const current = getQuoteBasket();
  const exists = current.some((x) => x.id === item.id);
  if (exists) {
    const next = current.filter((x) => x.id !== item.id);
    saveQuoteBasket(next);
    return { added: false, items: next };
  }
  if (current.length >= MAX_QUOTE_BASKET_ITEMS) {
    return { added: false, limitReached: true, items: current };
  }
  const normalizedItem: QuoteBasketItem = {
    ...item,
    quantity:
      typeof item.quantity === "number" && item.quantity >= 1
        ? Math.min(99, Math.floor(item.quantity))
        : 1,
  };
  const next = [...current, normalizedItem];
  saveQuoteBasket(next);
  return { added: true, items: next };
}

export function updateQuoteBasketItemQuantity(
  productId: string,
  nextQuantity: number
): QuoteBasketItem[] {
  const safeQty = Math.max(1, Math.min(99, Math.floor(nextQuantity || 1)));
  const current = getQuoteBasket();
  const next = current.map((item) =>
    item.id === productId ? { ...item, quantity: safeQty } : item
  );
  saveQuoteBasket(next);
  return next;
}

export function removeQuoteBasketItem(productId: string): QuoteBasketItem[] {
  const next = getQuoteBasket().filter((x) => x.id !== productId);
  saveQuoteBasket(next);
  return next;
}

export function clearQuoteBasket(): void {
  saveQuoteBasket([]);
}

export function mergeRestoredQuoteBasket(
  current: QuoteBasketItem[],
  snapshot: QuoteBasketItem[],
  maxItems: number = MAX_QUOTE_BASKET_ITEMS
): QuoteBasketItem[] {
  const seen = new Set<string>();
  const merged: QuoteBasketItem[] = [];

  const pushNormalized = (item: QuoteBasketItem) => {
    if (!item?.id || seen.has(item.id) || merged.length >= maxItems) return;
    seen.add(item.id);
    merged.push({
      ...item,
      quantity:
        typeof item.quantity === "number" &&
        Number.isFinite(item.quantity) &&
        item.quantity >= 1
          ? Math.min(99, Math.floor(item.quantity))
          : 1,
    });
  };

  for (const item of snapshot) {
    pushNormalized(item);
  }
  for (const item of current) {
    pushNormalized(item);
  }

  return merged;
}

export function restoreQuoteBasket(
  snapshot: QuoteBasketItem[]
): QuoteBasketItem[] {
  const next = mergeRestoredQuoteBasket(getQuoteBasket(), snapshot);
  saveQuoteBasket(next);
  return next;
}

export function formatQuoteBasketSummary(items: QuoteBasketItem[]): {
  autoTitle: string;
  autoDescription: string;
  hasCommercialItem: boolean;
  totalKnownPrice: number;
  pricedCount: number;
  totalUnitCount: number;
  soldItemCount: number;
} {
  if (items.length === 0) {
    return {
      autoTitle: "",
      autoDescription: "",
      hasCommercialItem: false,
      totalKnownPrice: 0,
      pricedCount: 0,
      totalUnitCount: 0,
      soldItemCount: 0,
    };
  }

  let totalKnownPrice = 0;
  let pricedCount = 0;
  let totalUnitCount = 0;
  let soldItemCount = 0;
  let hasCommercialItem = false;

  const lines = items.map((item, idx) => {
    const cat = normalizeProductCategory(item.category);
    const qty = item.quantity && item.quantity > 0 ? item.quantity : 1;
    const sold = isProductSold(item.status);
    totalUnitCount += qty;

    if (cat === "업소용기기") hasCommercialItem = true;
    if (sold) {
      soldItemCount += 1;
    } else if (hasProductPrice(item.price)) {
      totalKnownPrice += Number(item.price) * qty;
      pricedCount += 1;
    }

    const unitPriceStr = sold
      ? "판매완료 · 유사매물 재고문의"
      : formatProductPrice(item.price, cat);
    const subtotalStr =
      !sold && hasProductPrice(item.price) && qty > 1
        ? ` (단가 ${Number(item.price).toLocaleString()}원 × ${qty}대 = ${(
            Number(item.price) * qty
          ).toLocaleString()}원)`
        : ` (${unitPriceStr})`;
    const modelStr = item.modelName ? ` | 모델명: ${item.modelName}` : "";

    return `${idx + 1}. [${cat}] ${item.title}${modelStr} | 희망수량: ${qty}대${subtotalStr}\n   - 상품번호: #${String(
      item.id
    ).slice(0, 8)} / 상세링크: ${STORE.url}/${item.id}`;
  });

  const firstTitle = items[0].title;
  const autoTitle =
    items.length === 1
      ? `[상품문의] ${firstTitle}${
          (items[0].quantity || 1) > 1 ? ` (${items[0].quantity}대)` : ""
        }`
      : `[묶음견적 ${items.length}종 / 총 ${totalUnitCount}대] ${firstTitle} 외 ${
          items.length - 1
        }건`;

  const priceSummaryLine =
    pricedCount > 0
      ? `\n• 표시 가격 합계(구매 가능 ${pricedCount}종 기준): ${totalKnownPrice.toLocaleString()}원 (세트 구매 및 배송·설치 여건에 따라 맞춤 조율 가능)`
      : "";

  const soldNoticeLine =
    soldItemCount > 0
      ? `\n※ 목록 중 판매완료 상품(${soldItemCount}건)은 매장 내 동일·유사 스펙 재고로 함께 확인 부탁드립니다.`
      : "";

  const autoDescription = [
    `[선택한 관심 매물 목록 — 총 ${items.length}종 (${totalUnitCount}대)]`,
    "",
    lines.join("\n\n"),
    priceSummaryLine.trim(),
    soldNoticeLine.trim(),
    "",
    "[추가 문의 사항]",
    "• 희망 배송/설치 지역: ",
    "• 설치 층수(엘리베이터 유무): ",
    "• 재고 여부 및 묶음 견적 부탁드립니다.",
  ]
    .filter((l, idx, arr) => !(l === "" && (idx === 0 || arr[idx - 1] === "")))
    .join("\n");

  return {
    autoTitle,
    autoDescription,
    hasCommercialItem,
    totalKnownPrice,
    pricedCount,
    totalUnitCount,
    soldItemCount,
  };
}

/* ════════════════════════════════════════════════════════════
   2-2. 비로그인 최근 본 상품 (Recently Viewed) localStorage 헬퍼
   ════════════════════════════════════════════════════════════ */
const RECENT_VIEWED_STORAGE_KEY = "hb_recent_views_v1";
export const RECENT_VIEWED_EVENT = "hb-recent-views-updated";
const MAX_RECENT_VIEWED_ITEMS = 10;

export interface RecentViewedItem {
  id: string;
  title: string;
  category: string;
  price: number | null;
  status?: string | null;
  conditionGrade?: string | null;
  modelName?: string | null;
  imageUrl?: string | null;
  viewedAt: number;
}

export const EMPTY_RECENT_VIEWED: RecentViewedItem[] = [];
let cachedRecentRaw: string | null | undefined;
let cachedRecentSnapshot: RecentViewedItem[] = EMPTY_RECENT_VIEWED;

export function getRecentViewedProducts(): RecentViewedItem[] {
  if (typeof window === "undefined") return EMPTY_RECENT_VIEWED;
  try {
    const raw = window.localStorage.getItem(RECENT_VIEWED_STORAGE_KEY);
    if (raw === cachedRecentRaw) return cachedRecentSnapshot;
    if (!raw) {
      cachedRecentRaw = raw;
      cachedRecentSnapshot = EMPTY_RECENT_VIEWED;
      return EMPTY_RECENT_VIEWED;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      cachedRecentRaw = raw;
      cachedRecentSnapshot = EMPTY_RECENT_VIEWED;
      return EMPTY_RECENT_VIEWED;
    }
    const next = parsed.filter(
      (item): item is RecentViewedItem =>
        Boolean(
          item &&
            typeof item.id === "string" &&
            typeof item.title === "string"
        )
    );
    cachedRecentRaw = raw;
    cachedRecentSnapshot = next;
    return next;
  } catch {
    return EMPTY_RECENT_VIEWED;
  }
}

export function subscribeRecentViewed(listener: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const onChange = () => listener();
  window.addEventListener(RECENT_VIEWED_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(RECENT_VIEWED_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

export function addRecentViewedProduct(
  item: Omit<RecentViewedItem, "viewedAt">
): RecentViewedItem[] {
  if (typeof window === "undefined" || !item?.id || !item?.title) return [];
  try {
    const current = getRecentViewedProducts().filter((x) => x.id !== item.id);
    const nextItem: RecentViewedItem = {
      ...item,
      category: normalizeProductCategory(item.category),
      viewedAt: Date.now(),
    };
    const next = [nextItem, ...current].slice(0, MAX_RECENT_VIEWED_ITEMS);
    window.localStorage.setItem(
      RECENT_VIEWED_STORAGE_KEY,
      JSON.stringify(next)
    );
    window.dispatchEvent(new CustomEvent(RECENT_VIEWED_EVENT));
    return next;
  } catch {
    return [];
  }
}

export function removeRecentViewedProduct(
  productId: string
): RecentViewedItem[] {
  if (typeof window === "undefined") return [];
  try {
    const next = getRecentViewedProducts().filter((x) => x.id !== productId);
    window.localStorage.setItem(
      RECENT_VIEWED_STORAGE_KEY,
      JSON.stringify(next)
    );
    window.dispatchEvent(new CustomEvent(RECENT_VIEWED_EVENT));
    return next;
  } catch {
    return [];
  }
}

export function clearRecentViewedProducts(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(RECENT_VIEWED_STORAGE_KEY);
    window.dispatchEvent(new CustomEvent(RECENT_VIEWED_EVENT));
  } catch {
    // ignore
  }
}

/* ════════════════════════════════════════════════════════════
   2-3. [신규 기능 ⑧ & ⑨] 카테고리별 맞춤 FAQ 및 재고 경과일 계산 헬퍼
   ════════════════════════════════════════════════════════════ */
export { getDaysSinceCreated } from "./site/kst-and-contact";

export function getCategoryFaqs(
  category?: string | null,
  isSold = false
): Array<{ q: string; a: string }> {
  const cat = normalizeProductCategory(category);
  const list: Array<{ q: string; a: string }> = [];

  if (isSold) {
    list.push({
      q: "이 상품은 판매완료인데 비슷한 규격의 다른 재고가 있나요?",
      a: `네, ${STORE.name} 중촌동 직영 매장에는 홈페이지에 미처 올리지 못한 동일·유사 규격(${cat}) 매물이 상시 입고되어 있습니다. 상단의 [동일·유사 모델 재고 문의] 또는 대표전화(${STORE.tel})로 연락주시면 즉시 확인해 드립니다.`,
    });
  }

  if (cat === "에어컨/냉난방기") {
    list.push(
      {
        q: "에어컨·냉난방기 구매 시 실내기와 실외기가 모두 포함되나요? 단품 구매도 가능한가요?",
        a: "냉난방 성능과 냉매 호환 보증을 위해 실내기와 실외기 1:1 세트 구성으로만 판매하며, 실외기만 별도로 단독 구매하시는 것은 어렵습니다.",
      },
      {
        q: "설치 비용은 어떻게 산정되며 보증 기간은 얼마인가요?",
        a: `설치비(배관 길이, 타공 여부, 앵글 거치, 단상/삼상 전기 작업 등)는 현장 여건을 사진이나 전화로 알려주시면 사전 안내해 드리며, 에어컨·냉난방기는 ${getCategoryWarrantyInfo("에어컨/냉난방기").compactLabel}(출고 확인 기준)이 적용됩니다.`,
      }
    );
  } else if (cat === "업소용기기") {
    list.push(
      {
        q: "식당·카페 오픈용으로 여러 대를 묶음 구매하면 세트 할인이나 세금계산서 발행이 되나요?",
        a: "네, 45박스 냉장고·테이블냉장고·쇼케이스·제빙기 등 복수 품목을 [견적함]에 담아 일괄 문의해 주시면 수량별 맞춤 견적과 함께 전자세금계산서(및 카드·현금영수증)를 정식 발행해 드립니다.",
      },
      {
        q: "업소용 장비 도입 전 매장 전원이나 급·배수에서 무엇을 확인해야 하나요?",
        a: "대형 냉장·주방설비는 단상 220V / 삼상 380V 전원 규격과 주방 출입문 통과 폭(가로×깊이), 제빙기·식기세척기의 경우 급·배수 배관 위치를 미리 확인해 주시면 정확한 설치가 가능합니다.",
      }
    );
  } else if (cat === "냉장고" || cat === "세탁기/건조기") {
    list.push(
      {
        q: "엘리베이터가 없는 층이거나 기존에 쓰던 가전이 있는데 동시 수거(보상매입)가 되나요?",
        a: "일반 배송·수평 설치를 기본 지원하며, 엘리베이터 없는 2층 이상 계단 운반이나 사다리차 필요 여부만 사전에 협의합니다. 배송 당일 기존 가전 동시 수거 및 보상매입(차액 정산)도 함께 진행합니다.",
      },
      {
        q: "중고 냉장고·세탁기의 위생 상태와 A/S 보증 기준이 궁금합니다.",
        a: `내·외부 고압세척과 배송 전 냉각·급배수·탈수 작동 점검을 마친 제품만 출고하며, 주요 가정용 가전은 ${getCategoryWarrantyInfo("냉장고").compactLabel} 기준을 적용합니다.`,
      }
    );
  } else {
    list.push({
      q: "오프라인 매장에서 실물을 직접 보고 구매하거나 배송 상담을 받을 수 있나요?",
      a: `네, ${STORE.roadAddress}(${STORE.addressNote}) 1·2층 직영 쇼룸에 방문하시면 작동 상태를 직접 확인하실 수 있으며, 품목과 지역에 따라 직배송 또는 방문 수령 상담이 가능합니다.`,
    });
  }

  list.push({
    q: "배송 가능 지역은 어디까지인가요?",
    a: "대전 전 지역(중구·서구·유성구·동구·대덕구)과 세종·청주·천안·공주·계룡 등 충청권 당일/익일 직배송은 물론, 품목과 수량에 따라 전국 각지 배송·설치 상담을 지원합니다.",
  });

  return list;
}

/* ════════════════════════════════════════════════════════════
   3. 당근마켓 · 네이버 카페 · 블로그 홍보글 자동 생성기
   ════════════════════════════════════════════════════════════ */
export function generatePromoPostText(
  product: {
    id: string;
    title: string;
    category?: string | null;
    price?: number | null;
    status?: string | null;
    condition_grade?: string | null;
    description?: string | null;
  },
  options?: { channel?: "default" | "daangn" }
): string {
  const isDaangn = options?.channel === "daangn";
  const categoryLabel = normalizeProductCategory(product.category);
  const priceText = isProductSold(product.status)
    ? "판매완료 (유사 모델 재고 문의)"
    : formatProductPrice(product.price, categoryLabel);
  const modelName = extractModelName(product.description, product.title);
  const capsules = extractSpecCapsules(
    product.title,
    product.description,
    4,
    product.category
  );
  const parsed = parseProductDescription(product.description);

  const specLines: string[] = [];
  if (modelName) specLines.push(`• 모델명: ${modelName}`);
  if (capsules.length > 0)
    specLines.push(`• 핵심규격: ${capsules.join(" / ")}`);

  for (const s of parsed.specs) {
    if (s.label === "모델명" && modelName) continue;
    specLines.push(`• ${s.label}: ${s.value}`);
  }

  const featureLines = parsed.features.map((f) => `✔ ${f}`);
  const rawFallback =
    !parsed.hasStructuredSections && product.description
      ? product.description.trim()
      : "";

  const tagCategory =
    categoryLabel === "업소용기기"
      ? "#대전업소용냉장고 #대전업소용주방기기 #식당창업집기"
      : categoryLabel === "에어컨/냉난방기"
      ? "#대전중고에어컨 #대전중고냉난방기"
      : categoryLabel === "냉장고"
      ? "#대전중고냉장고 #대전중고김치냉장고"
      : "#대전중고세탁기 #대전중고가전";

  const productLink = isDaangn
    ? `${STORE.url}/${product.id}?utm_source=daangn&utm_medium=bizprofile&utm_campaign=product_post`
    : `${STORE.url}/${product.id}`;

  return [
    `[${STORE.name} 실매물 안내] ${product.title}`,
    "",
    `■ 판매 가격: ${priceText}`,
    `■ 품목 분류: ${categoryLabel} (${normalizeProductStatus(product.status)})`,
    ...(specLines.length > 0 ? ["", "[제품 주요 사양]", ...specLines] : []),
    ...(featureLines.length > 0
      ? ["", "[제품 특징 및 검수 상태]", ...featureLines]
      : []),
    ...(rawFallback ? ["", "[상세 설명]", rawFallback] : []),
    "",
    "────────────────────────────",
    `✅ ${STORE.name} 안심 거래 원칙 (SINCE ${STORE.since})`,
    "• 현장 작동 확인·고압세척 정리 및 배송 전 작동 점검을 마친 실매물입니다.",
    "• 사후 A/S 보증: 품목별 보증 적용 (에어컨 최대 8개월 / 주요 가전 최대 4개월 무상 A/S)",
    "• 대전·세종·충청권 직배송·설치 및 전국 상담 / 사업자 전자세금계산서 정식 발행 가능",
    "",
    `📍 매장 위치: ${STORE.address} (${STORE.addressNote}, ${STORE.parking})`,
    `🕒 영업 시간: ${STORE.hours} (${STORE.closed})`,
    `📞 직통 문의: ${STORE.tel} / ${STORE.mobile}`,
    `🔗 상세 사진·재고 확인: ${productLink}`,
    ...(isDaangn ? [] : [`☕ 공식 카페: ${STORE.cafe}`]),
    "",
    `#대전중고가전 #한밭중고전자 #중촌동중고가전 ${tagCategory}`,
  ].join("\n");
}

/* ════════════════════════════════════════════════════════════
   4. 문의(purchase_requests) 역할 구분 및 표준 상태 전이 정의
   ════════════════════════════════════════════════════════════ */
export const INQUIRY_TYPES = [
  "구매 문의",
  "내 물건 팔기",
  "대량·업소용 상담",
  "기타 문의",
] as const;

export type InquiryTypeValue = (typeof INQUIRY_TYPES)[number];

export const INQUIRY_STATUS = {
  RECEIVED: "접수",
  REVIEWING: "검토중",
  VISIT_SCHEDULED: "방문예정",
  ANSWERED: "답변완료",
  COMPLETED: "매입완료",
  CANCELED: "취소",
  NOTICE: "공지",
} as const;

type InquiryStatusValue =
  (typeof INQUIRY_STATUS)[keyof typeof INQUIRY_STATUS];

export const INQUIRY_ADMIN_STATUS_OPTIONS: ReadonlyArray<{
  value: InquiryStatusValue;
  label: string;
  desc: string;
  badgeClass: string;
}> = [
  {
    value: INQUIRY_STATUS.RECEIVED,
    label: "접수",
    desc: "신규 접수되어 확인 대기 중인 상태",
    badgeClass: "bg-hb-orange-subtle text-hb-brand-text border border-hb-orange-border",
  },
  {
    value: INQUIRY_STATUS.REVIEWING,
    label: "검토중",
    desc: "담당자가 사진·재고·견적을 확인 중인 상태",
    badgeClass: "bg-hb-canvas text-hb-warning border border-hb-border-strong",
  },
  {
    value: INQUIRY_STATUS.VISIT_SCHEDULED,
    label: "방문예정",
    desc: "매입 수거 또는 배송·설치 방문 일정이 조율된 상태",
    badgeClass: "bg-hb-cyan-subtle text-hb-cyan border border-hb-border-strong",
  },
  {
    value: INQUIRY_STATUS.ANSWERED,
    label: "답변완료",
    desc: "고객에게 온라인 답변 또는 전화 안내를 완료한 상태",
    badgeClass: "bg-hb-ink text-white border border-hb-ink",
  },
  {
    value: INQUIRY_STATUS.COMPLETED,
    label: "매입완료",
    desc: "현장 수거 및 대금 정산(또는 판매 거래)이 완료된 상태",
    badgeClass: "bg-hb-trust text-white border border-hb-trust",
  },
  {
    value: INQUIRY_STATUS.CANCELED,
    label: "취소",
    desc: "고객 요청 또는 조건 불일치로 취소된 상태",
    badgeClass: "bg-hb-warm text-hb-text-secondary border border-hb-border",
  },
] as const;

export function isPriorityInquiryStatus(status?: string | null): boolean {
  const s = (status ?? "접수").trim();
  return s === "접수" || s === "검토중";
}

export const isSellInquiry = (t?: string | null) =>
  t === "내 물건 팔기" ||
  t === "내 물건팔기" ||
  t === "매입문의" ||
  t === "매입 신청";

export const isBuyInquiry = (t?: string | null) =>
  t === "구매 문의" || t === "구매문의" || t === "판매 제품 상담";

export const isBulkBizInquiry = (t?: string | null) =>
  t === "대량·업소용 상담" || t === "업소용 상담" || t === "대량 문의";

export const getInquiryTypeLabel = (t?: string | null): string => {
  if (t === "공지사항") return "공지사항";
  if (isSellInquiry(t)) return "내 물건 팔기";
  if (isBulkBizInquiry(t)) return "대량·업소용 상담";
  if (isBuyInquiry(t)) return "구매 문의";
  return "기타 문의";
};

/* ════════════════════════════════════════════════════════════
   5. 외부 알림(Telegram / 알림톡) 5대 발송 상태 표준 정의
   ════════════════════════════════════════════════════════════ */
export const NOTIFICATION_STATUS = {
  PENDING: "발송 대기",
  SUCCESS: "발송 성공",
  NOT_CONFIGURED: "설정 미완료",
  EXTERNAL_ERROR: "외부 서비스 오류",
  RETRY_REQUIRED: "재시도 필요",
} as const;

type NotificationStatusCode = keyof typeof NOTIFICATION_STATUS;
type NotificationStatusLabel =
  (typeof NOTIFICATION_STATUS)[NotificationStatusCode];

export interface NotificationDispatchResult {
  channel: "telegram" | "alimtalk";
  status: NotificationStatusCode;
  statusLabel: NotificationStatusLabel;
  sent: boolean;
  retryable: boolean;
  deduplicated?: boolean;
  message: string;
  timestamp: string;
}

/* ════════════════════════════════════════════════════════════
   6. 개인정보(PII) 원천 차단 GA4 이벤트 추적 유틸리티
   ════════════════════════════════════════════════════════════ */
export type AnalyticsEventName =
  | "view_item"
  | "search_products"
  | "add_to_quote_basket"
  | "compare_products"
  | "click_tel_consult"
  | "click_sms_consult"
  | "click_kakao_consult"
  | "begin_buyback_inquiry"
  | "begin_buy_inquiry"
  | "begin_bulk_inquiry"
  | "click_guide_tool_action"
  | "submit_inquiry_success"
  | "filter_gallery"
  | "gallery_view_mode"
  | "click_situation_preset"
  | "click_quote_compare_sms"
  | "click_quote_compare_kakao"
  | "click_quote_basket_sms"
  | "click_quote_basket_kakao"
  | "open_showroom_modal"
  | "click_nav_naver"
  | "click_nav_kakao"
  | "click_nav_tmap"
  | "click_copy_address"
  | "download_store_directions_map"
  | "send_showroom_visit_sms"
  | "send_showroom_visit_kakao"
  | "open_quote_document"
  | "print_quote_document"
  | "download_quote_pdf"
  | "click_quote_document_kakao"
  | "click_quote_document_sms"
  | "click_daangn_profile";

const FORBIDDEN_PII_KEYS = new Set([
  "name",
  "username",
  "phone",
  "tel",
  "mobile",
  "password",
  "pw",
  "description",
  "content",
  "email",
  "address",
]);

export const NAVER_WCS_ACCOUNT_ID =
  (process.env.NEXT_PUBLIC_NAVER_WCS_ID || "").trim() || "s_eb72639dace";

export const KARROT_PIXEL_ID = (
  process.env.NEXT_PUBLIC_KARROT_PIXEL_ID || ""
).trim();

// karrot-pixel.js v0.8.1 허용 표준 이벤트 9종 (목록 외 호출 시 런타임 예외 발생)
export const KARROT_PIXEL_ALLOWED_EVENTS = [
  "ViewPage",
  "CompleteRegistration",
  "Login",
  "ViewContent",
  "AddToCart",
  "Purchase",
  "Lead",
  "SubmitApplication",
  "Install",
] as const;

export type KarrotPixelEventName = (typeof KARROT_PIXEL_ALLOWED_EVENTS)[number];

export function mapEventToKarrotPixel(
  eventName: AnalyticsEventName
): KarrotPixelEventName | null {
  switch (eventName) {
    case "view_item":
      return "ViewContent";
    case "add_to_quote_basket":
      return "AddToCart";
    case "submit_inquiry_success":
      return "SubmitApplication";
    case "click_tel_consult":
    case "click_sms_consult":
    case "click_kakao_consult":
    case "begin_buyback_inquiry":
    case "begin_buy_inquiry":
    case "begin_bulk_inquiry":
    case "send_showroom_visit_sms":
    case "send_showroom_visit_kakao":
    case "click_quote_basket_kakao":
    case "click_quote_basket_sms":
    case "click_quote_compare_kakao":
    case "click_quote_compare_sms":
    case "click_quote_document_kakao":
    case "click_quote_document_sms":
      return "Lead";
    default:
      return null;
  }
}

export function mapEventToNaverConversion(
  eventName: AnalyticsEventName
): string | null {
  switch (eventName) {
    case "submit_inquiry_success":
      return "lead";
    case "send_showroom_visit_sms":
    case "send_showroom_visit_kakao":
      return "schedule";
    case "click_tel_consult":
      return "custom001";
    case "click_kakao_consult":
    case "click_quote_basket_kakao":
    case "click_quote_compare_kakao":
    case "click_quote_document_kakao":
      return "custom002";
    case "click_sms_consult":
    case "click_quote_basket_sms":
    case "click_quote_compare_sms":
    case "click_quote_document_sms":
      return "custom003";
    default:
      return null;
  }
}

export function trackEvent(
  eventName: AnalyticsEventName,
  params?: Record<string, string | number | boolean | null | undefined>
): void {
  if (typeof window === "undefined") return;
  const win = window as unknown as {
    gtag?: (...args: unknown[]) => void;
    wcs_add?: Record<string, string>;
    wcs?: {
      trans?: (conv: { type: string }) => void;
    };
    karrotPixel?: {
      track?: (
        event: string,
        payload?: Record<string, string | number | boolean>
      ) => void;
    };
  };

  const safeParams: Record<string, string | number | boolean> = {};
  if (params) {
    for (const [key, val] of Object.entries(params)) {
      if (val === undefined || val === null) continue;
      if (FORBIDDEN_PII_KEYS.has(key.toLowerCase())) continue;
      if (
        typeof val === "string" &&
        /01[016789][-\s]?\d{3,4}[-\s]?\d{4}/.test(val)
      ) {
        continue;
      }
      safeParams[key] = typeof val === "string" ? val.slice(0, 80) : val;
    }
  }

  if (eventName === "submit_inquiry_success") {
    const storedAttr = getStoredAttribution();
    if (storedAttr?.utmSource && !safeParams.utm_source) {
      safeParams.utm_source = storedAttr.utmSource;
    }
    if (storedAttr?.utmCampaign && !safeParams.utm_campaign) {
      safeParams.utm_campaign = storedAttr.utmCampaign;
    }
  }

  if (typeof win.gtag === "function") {
    try {
      win.gtag("event", eventName, safeParams);
    } catch {
      // ignore
    }
  }

  const naverType = mapEventToNaverConversion(eventName);
  if (naverType && typeof win.wcs?.trans === "function") {
    try {
      win.wcs_add = win.wcs_add || {};
      if (!win.wcs_add.wa) {
        win.wcs_add.wa = NAVER_WCS_ACCOUNT_ID;
      }
      win.wcs.trans({ type: naverType });
    } catch {
      // ignore
    }
  }

  const karrotEvent = mapEventToKarrotPixel(eventName);
  if (
    karrotEvent &&
    KARROT_PIXEL_ID &&
    typeof win.karrotPixel?.track === "function"
  ) {
    try {
      const kpPayload: Record<string, string | number | boolean> = {};
      if (typeof safeParams.id === "string" && safeParams.id) {
        kpPayload.id = safeParams.id;
      } else if (
        typeof safeParams.product_id === "string" &&
        safeParams.product_id
      ) {
        kpPayload.id = safeParams.product_id;
      }
      if (Object.keys(kpPayload).length > 0) {
        win.karrotPixel.track(karrotEvent, kpPayload);
      } else {
        win.karrotPixel.track(karrotEvent);
      }
    } catch {
      // ignore
    }
  }
}

export {
  isRecentlyCreated,
  type KstDateParts,
  getKstDateParts,
  getKstDateKey,
  formatKstShortDate,
  formatKstBoardDate,
  isWithinKstDays,
  telHref,
} from "./site/kst-and-contact";

/* ════════════════════════════════════════════════════════════
   7. 전화번호, 문자(SMS) 직통 연결, 마스킹, 이미지 유틸리티
   ════════════════════════════════════════════════════════════ */

/**
 * [신규 기능 ①] 직통 휴대폰(010-6631-8179) 문자 메시지(SMS/MMS) 바로 보내기 링크 생성기
 * - 스마트폰에서 클릭 시 기본 메시지 앱이 열리며 안내 문구가 자동 입력됩니다.
 */
export function smsHref(
  num: string = STORE.mobile,
  bodyText?: string
): string {
  const cleaned = num.replace(/[^0-9+]/g, "");
  const trimmed = (bodyText ?? "").trim().slice(0, 1500);
  if (!trimmed) {
    return `sms:${cleaned}`;
  }
  return `sms:${cleaned}?body=${encodeURIComponent(trimmed)}`;
}

/**
 * [EVO-009] 상품별 직통 SMS 상담 본문 표준 단일 출처(SSOT) 생성기
 * - 실매물 문의 및 판매완료 유사매물 재고 문의 문구를 통일하고 링크를 포함하여 즉각적인 실물 대조 지원
 */
export function buildProductInquirySmsBody(product: {
  id?: string;
  title: string;
  category?: string;
  price?: number | null;
  status?: string | null;
  modelName?: string | null;
}): string {
  const sold = isProductSold(product.status);
  const cat = normalizeProductCategory(product.category);
  const modelPart = product.modelName ? ` (${product.modelName.trim()})` : "";
  const pricePart =
    !sold && hasProductPrice(product.price)
      ? ` (가격: ${formatProductPrice(product.price, cat)})`
      : "";
  const linkPart = product.id ? `\n- 상품링크: ${STORE.url}/${product.id}` : "";

  if (sold) {
    return `[${STORE.name} 유사매물문의] 판매완료된 '[${cat}] ${product.title.trim()}'${modelPart}와 비슷한 스펙의 현재 구매 가능한 재고 문의드립니다.${linkPart}`;
  }
  return `[${STORE.name} 상품문의] [${cat}] ${product.title.trim()}${modelPart}${pricePart} 실매물 재고 및 배송·설치 견적 문의드립니다.${linkPart}`;
}

export function buildProductInquiryHref(options: {
  productId?: string | null;
  title: string;
  category?: string | null;
  sold?: boolean;
  modelName?: string | null;
  envNote?: string | null;
  customTitlePrefix?: string;
}): string {
  const cat = normalizeProductCategory(options.category);
  const titlePrefix =
    options.customTitlePrefix ||
    (options.sold ? "[유사매물 재고문의]" : "[상품문의]");
  const params = new URLSearchParams({
    write: "1",
    type: cat === "업소용기기" ? "대량·업소용 상담" : "구매 문의",
    ...(options.productId ? { productId: String(options.productId) } : {}),
    title: `${titlePrefix} [${cat}] ${options.title}`.trim(),
    category: cat,
  });
  if (options.modelName) {
    params.set("model", options.modelName);
  }
  if (options.envNote) {
    params.set("envNote", options.envNote);
  }
  return `/inquiry?${params.toString()}`;
}

/**
 * 견적함(Quote Basket) 관심 매물 묶음 문자(SMS) 표준 본문 생성기 (SSOT)
 */
export function buildQuoteBasketSmsBody(items: QuoteBasketItem[]): string {
  if (!items || items.length === 0) {
    return `[${STORE.name} 묶음견적문의] 관심 매물 견적 상담 문의드립니다.`;
  }

  const totalUnits = items.reduce(
    (acc, it) => acc + (it.quantity && it.quantity > 0 ? it.quantity : 1),
    0
  );

  let totalKnownPrice = 0;
  let pricedCount = 0;

  const itemLines = items.map((item, idx) => {
    const cat = normalizeProductCategory(item.category);
    const qty = item.quantity && item.quantity > 0 ? item.quantity : 1;
    const sold = isProductSold(item.status);
    if (!sold && hasProductPrice(item.price)) {
      totalKnownPrice += Number(item.price) * qty;
      pricedCount += 1;
    }
    const unitPrice = sold
      ? "판매완료(유사재고확인)"
      : formatProductPrice(item.price, cat);
    const model = item.modelName ? ` (${item.modelName.trim()})` : "";
    const shortId = item.id ? ` [#${String(item.id).slice(0, 6)}]` : "";
    return `${idx + 1}. [${cat}] ${item.title.trim()}${model} × ${qty}대 (${unitPrice})${shortId}`;
  });

  const priceSummary =
    pricedCount > 0
      ? `\n• 표시가격 합계: 약 ${totalKnownPrice.toLocaleString()}원 (세트 할인·배송 조건 협의)`
      : "";

  return [
    `[${STORE.name} 묶음견적문의] 총 ${items.length}종 (${totalUnits}대)`,
    ...itemLines,
    priceSummary,
    "• 배송·설치 희망지역: ",
    "실물 사진 및 세트 견적 확인 부탁드립니다.",
    `- 매장링크: ${STORE.url}/gallery`,
  ]
    .filter(Boolean)
    .join("\n");
}

/**
 * 견적함 묶음 텍스트 클립보드 복사 헬퍼 (카카오톡 및 PC 문자 전송 지원)
 */
export async function copyQuoteBasketText(
  items: QuoteBasketItem[]
): Promise<boolean> {
  const text = buildQuoteBasketSmsBody(items);
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      return false;
    }
  }
  return false;
}

function toWebMercator(lat: number, lng: number): { x: string; y: string } {
  const originShift = Math.PI * 6378137;
  const x = (lng * originShift) / 180;
  const y =
    ((Math.log(Math.tan(((90 + lat) * Math.PI) / 360)) / (Math.PI / 180)) *
      originShift) /
    180;
  return { x: x.toFixed(7), y: y.toFixed(7) };
}

const STORE_MERCATOR = toWebMercator(STORE.geo.lat, STORE.geo.lng);
const ENCODED_STORE_NAME = encodeURIComponent(STORE.name);

/**
 * 오프라인 직영 쇼룸 길찾기 및 층별 안내 단일 출처 (SSOT)
 * - naverTo / kakaoTo / tmapUrl 모두 도착지를 매장(한밭중고전자 · 진입 골목 끝 좌표)으로 자동 설정
 */
export const STORE_NAVIGATION = {
  naverMap: STORE.naverMap,
  naverTo: `https://map.naver.com/p/directions/-/${STORE_MERCATOR.x},${STORE_MERCATOR.y},${ENCODED_STORE_NAME},${STORE.naverPlaceId},PLACE_POI/-/car`,
  kakaoMap: `https://map.kakao.com/link/map/${STORE.kakaoPlaceId}`,
  kakaoTo: `https://map.kakao.com/link/to/${ENCODED_STORE_NAME},${STORE.geo.lat},${STORE.geo.lng}`,
  tmapUrl: `tmap://route?referrer=com.skt.Tmap&rGoName=${ENCODED_STORE_NAME}&rGoX=${STORE.geo.lng}&rGoY=${STORE.geo.lat}&goalname=${ENCODED_STORE_NAME}&goalx=${STORE.geo.lng}&goaly=${STORE.geo.lat}`,
  roadAddress: STORE.roadAddress,
  jibunAddress: STORE.jibunAddress,
  addressNote: STORE.addressNote,
  parking: STORE.parking,
  hours: STORE.hours,
  closed: STORE.closed,
} as const;

export function isMobileNavigationDevice(): boolean {
  if (typeof navigator === "undefined") return false;
  return /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
}

/**
 * 쇼룸 방문 예약 & 실물 찜 문자(SMS) 표준 본문 생성기 (SSOT)
 */
export function buildShowroomVisitSmsBody(options?: {
  product?: {
    id?: string;
    title: string;
    category?: string;
    modelName?: string | null;
    price?: number | null;
  };
  visitTime?: string;
}): string {
  const visitTimeStr = options?.visitTime || "오늘 오후";
  if (!options?.product) {
    return `[${STORE.name} 매장방문안내] 실물 확인차 [${visitTimeStr}] 직영 쇼룸(${STORE.roadAddress})에 방문하고자 합니다. 매장 앞 주차 및 영업 일정 확인 부탁드립니다.`;
  }

  const { product } = options;
  const cat = normalizeProductCategory(product.category);
  const modelPart = product.modelName ? ` (${product.modelName.trim()})` : "";
  const shortId = product.id ? ` [#${String(product.id).slice(0, 6)}]` : "";
  const linkPart = product.id ? `\n- 매물링크: ${STORE.url}/${product.id}` : "";

  return [
    `[${STORE.name} 실물확인 방문예약]`,
    `• 관심매물: [${cat}] ${product.title.trim()}${modelPart}${shortId}`,
    `• 방문희망시간: ${visitTimeStr}`,
    `실물 확인 및 전원 작동 확인 준비 부탁드립니다.`,
    linkPart,
  ]
    .filter(Boolean)
    .join("\n");
}

export {
  formatPhone,
  isValidPhone,
  maskName,
  maskPhone,
} from "./site/kst-and-contact";

export {
  splitImages,
  extractInquiryImages,
  MAX_PHOTOS,
  MAX_REVIEW_PHOTOS,
  MAX_FILE_MB,
  validateImageFiles,
  compressImage,
  PRODUCT_IMAGE_TONE_PRESET,
  PRODUCT_IMAGE_TONE_EXTRA,
  enhanceImageFile,
  revokeObjectUrls,
} from "./site/browser-image";

export {
  type ExtractedFactItem,
  type PhotoBreakdownItem,
  type BulkRequestedItem,
  type AnalyzeInquiryResponse,
  formatStructuredInquiryDescription,
  parseStructuredInquiryDescription,
} from "./site/structured-inquiry";

export interface ProductCardSummarySource {
  id: string;
  title: string;
  category: string | null;
  description?: string | null;
  image_url: string | null;
  price: number | null;
  status: string | null;
  condition_grade?: string | null;
  created_at: string;
  views?: number | null;
}

export interface ProductCardSummaryItem extends Omit<ProductCardSummarySource, "description"> {
  model_name: string | null;
  spec_capsules: string[];
  width_mm: number | null;
  commercial_hint: "showcase" | "bizFridge" | "kitchen" | null;
}

/**
 * 목록/추천 카드 렌더링용 경량 상품 DTO 변환기
 * - 긴 description 원문 대신 카드·비교함에 필요한 모델명·스펙 캡슐·가로폭·업소용 분류 힌트만 추출해
 *   RSC 페이로드와 초기 HTML 크기를 크게 줄입니다.
 */
export function toProductCardSummary(
  item: ProductCardSummarySource
): ProductCardSummaryItem {
  const normalizedCat = normalizeProductCategory(item.category);
  let commercialHint: ProductCardSummaryItem["commercial_hint"] = null;
  if (normalizedCat === "업소용기기") {
    const hay = `${item.title || ""} ${item.description || ""}`.toLowerCase();
    if (hay.includes("쇼케이스")) {
      commercialHint = "showcase";
    } else if (hay.includes("냉장") || hay.includes("냉동")) {
      commercialHint = "bizFridge";
    } else {
      commercialHint = "kitchen";
    }
  }

  const trimmedImages = (item.image_url || "")
    .split(",")
    .map((u) => u.trim())
    .filter(Boolean)
    .slice(0, 2);

  return {
    id: item.id,
    title: item.title,
    category: item.category,
    image_url: trimmedImages.length > 0 ? trimmedImages.join(",") : null,
    price: item.price,
    status: item.status,
    condition_grade: item.condition_grade ?? null,
    created_at: item.created_at,
    views: item.views ?? null,
    model_name: extractModelName(item.description, item.title),
    spec_capsules: extractSpecCapsules(
      item.title,
      item.description,
      4,
      item.category
    ),
    width_mm: extractWidthMmFromText(
      `${item.title || ""}\n${item.description || ""}`
    ),
    commercial_hint: commercialHint,
  };
}

/**
 * 냉장/냉동/김치냉장고 도어 구조도 동적 청크 로드 대상 여부 판단 (비냉장 품목 청크 낭비 방지)
 */
export function mightHaveRefrigeratorDiagram(
  title: string,
  description?: string | null,
  category?: string | null
): boolean {
  const titleLower = (title ?? "").toLowerCase();
  const isNonFridgeAppliance =
    /구이기|그릴|튀김기|간택기|가스렌지|가스레인지|인덕션|하이라이트|버너|화구|온수기|보일러|식기세척기|세척기|소독기|밥솥|취사기|제면기|반죽기|육절기|슬라이서|믹서기|분쇄기|씽크대|싱크대|세정대|잔반통|다단선반|벽선반|상부선반|식판대|후드|닥트|환풍기|실링기|진공포장기|온장고|보온고/i.test(
      titleLower
    );
  if (isNonFridgeAppliance) return false;

  const cat = normalizeProductCategory(category);
  if (
    (cat === "세탁기/건조기" || cat === "에어컨/냉난방기") &&
    !titleLower.includes("냉장") &&
    !titleLower.includes("냉동")
  ) {
    return false;
  }

  const combined = `${titleLower} ${(description ?? "").toLowerCase()}`;
  return /(냉장|냉동|쇼케이스|김치|찬밧드|cwsm|cwt|wst|rtar|rtf|rtr|rt-)|\b(25|30|45|65)\s*박스/i.test(
    combined
  );
}

export { canUseNextImageUrl } from "./site/kst-and-contact";
