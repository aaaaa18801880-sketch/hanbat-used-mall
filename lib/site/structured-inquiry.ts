// 파일 경로: lib/site/structured-inquiry.ts
// 상담 유형별 AI 사진 분석 스키마 및 구조화 문의 포맷/파서

import type { InquiryTypeValue, ProductCategoryValue } from "../site";

type FactSourceType = "사진 판독" | "고객 직접 입력";
type FactVerificationStatus =
  | "확인됨"
  | "일부 판독(재확인 필요)"
  | "미확인";

export interface ExtractedFactItem {
  label: string;
  value: string;
  source: FactSourceType;
  status: FactVerificationStatus;
}

export interface PhotoBreakdownItem {
  photoIndex: number;
  role: string;
  summary: string;
}

interface PurchaseAnalysisData {
  photoTypes: string[];
  requestedProduct: string;
  confirmedSpecs: string[];
  installationObservations: string[];
  purchaseRequirements: string[];
}

interface SellAnalysisData {
  manufacturer: string;
  manufacturingDate: string;
  safetyLabelReadability:
    | "선명함"
    | "일부만 보임"
    | "판독 불가"
    | "라벨 사진 없음";
  safetyLabelDetails: string[];
  visibleConditionNotes: string[];
  photoLabelConsistency:
    | "일치 확인"
    | "단일 사진/비교 대상 없음"
    | "불일치 의심 — 확인 필요";
  operatingStatusNote: string;
  confirmedQuantity: string;
}

export interface BulkRequestedItem {
  id: string;
  category: string;
  observedInPhotoCount: number | null;
  requestedQuantity: string;
  modelNumber: string;
  specs: string;
  verificationStatus:
    | "고객 입력 확인"
    | "사진 참고 확인(수량 미정)"
    | "추가 확인 필요";
}

interface BulkElectricalInfo {
  phaseType: "단상 220V" | "삼상 380V" | "모름/미확인";
  observedVoltage: string;
  contractPower: string;
  readability: string;
  voltageUpgradeStatus: "필요" | "불필요" | "모름·현장 확인 필요";
  notes: string;
}

interface BulkInstallationInfo {
  spaceLayout: string;
  utilities: string;
  accessRoute: string;
  removalAndExtra: string;
  targetRegionAndSchedule: string;
}

interface BulkAnalysisData {
  businessType: string;
  requestedItems: BulkRequestedItem[];
  electricalInfo: BulkElectricalInfo;
  installationInfo: BulkInstallationInfo;
}

interface OtherAnalysisData {
  inquirySummary: string;
  observedItems: string[];
}

export interface AnalyzeInquiryResponse {
  success: boolean;
  inquiryType: InquiryTypeValue;
  applianceCategory: ProductCategoryValue | "";
  title: string;
  modelNumber: string;
  conditionGrade: string | null;
  descriptionDraft: string;
  summaryNote: string;
  photoBreakdown: PhotoBreakdownItem[];
  extractedFacts: ExtractedFactItem[];
  missingInfo: string[];
  followUpQuestions: string[];
  fallbackDraft?: boolean;
  purchaseAnalysis?: PurchaseAnalysisData;
  sellAnalysis?: SellAnalysisData;
  bulkAnalysis?: BulkAnalysisData;
  otherAnalysis?: OtherAnalysisData;
}

interface StructuredInquiryPayload {
  inquiryType: InquiryTypeValue;
  customerContent: string;
  linkedProductUrl?: string;
  applianceCategory?: string;
  modelNumber?: string;
  region?: string;
  schedule?: string;
  /* 매입 전용 고객 확인 값 */
  manufacturingDate?: string;
  operatingStatus?: string;
  conditionGrade?: string;
  /* 대량·업소용 전용 고객 확인 값 */
  businessType?: string;
  bulkItems?: Array<{
    category: string;
    requestedQuantity: string;
    modelNumber?: string;
    specs?: string;
  }>;
  electricalPhase?: string;
  voltageUpgrade?: string;
  spaceAndUtilities?: string;
  accessAndRemoval?: string;
  /* AI 참고 메타데이터 (고객 직접 입력과 분리) */
  aiReference?: {
    summaryNote: string;
    extractedFacts: ExtractedFactItem[];
    missingInfo: string[];
    followUpQuestions: string[];
  } | null;
}

interface ParsedStructuredInquiry {
  isStructured: boolean;
  customerContent: string;
  structuredLines: Array<{ label: string; value: string }>;
  bulkItems: string[];
  aiSummaryLines: string[];
  missingAndQuestions: string[];
}

const STRUCTURED_HEADER = "[상담 조건 및 확인 정보]";
const AI_REF_HEADER = "[AI 사진 판독 참고 요약 — 관리자 확인용]";

export function formatStructuredInquiryDescription(
  payload: StructuredInquiryPayload
): string {
  const sections: string[] = [];

  const cleanContent = payload.customerContent.trim();
  if (cleanContent) {
    sections.push(cleanContent);
  }

  const metaLines: string[] = [];
  if (payload.linkedProductUrl?.trim()) {
    metaLines.push(`• 문의 상품 링크: ${payload.linkedProductUrl.trim()}`);
  }
  if (
    payload.inquiryType !== "기타 문의" &&
    payload.applianceCategory?.trim()
  ) {
    metaLines.push(`• 품목 분류: ${payload.applianceCategory.trim()}`);
  }
  if (payload.inquiryType !== "기타 문의" && payload.modelNumber?.trim()) {
    metaLines.push(`• 모델명: ${payload.modelNumber.trim()}`);
  }
  if (payload.region?.trim()) {
    metaLines.push(
      `• ${
        payload.inquiryType === "내 물건 팔기"
          ? "방문 수거 지역"
          : "설치/현장 지역"
      }: ${payload.region.trim()}`
    );
  }
  if (payload.schedule?.trim()) {
    metaLines.push(`• 희망 일정/층수: ${payload.schedule.trim()}`);
  }

  if (payload.inquiryType === "내 물건 팔기") {
    if (payload.manufacturingDate?.trim()) {
      metaLines.push(`• 제조년월(연식): ${payload.manufacturingDate.trim()}`);
    }
    if (payload.operatingStatus?.trim()) {
      metaLines.push(`• 고객 확인 작동 상태: ${payload.operatingStatus.trim()}`);
    }
    if (payload.conditionGrade?.trim()) {
      metaLines.push(`• 고객 선택 외관 상태: ${payload.conditionGrade.trim()}`);
    }
  }

  if (payload.inquiryType === "대량·업소용 상담") {
    if (payload.businessType?.trim()) {
      metaLines.push(`• 업종 및 용도: ${payload.businessType.trim()}`);
    }
    if (payload.bulkItems && payload.bulkItems.length > 0) {
      const itemStrings = payload.bulkItems
        .filter((it) => it.category.trim())
        .map((it) => {
          const qty = it.requestedQuantity.trim() || "미확인(상담 필요)";
          const mdl = it.modelNumber?.trim()
            ? ` / 모델·규격: ${it.modelNumber.trim()}`
            : "";
          const spc = it.specs?.trim() ? ` (${it.specs.trim()})` : "";
          return `  - ${it.category.trim()} | 희망 수량: ${qty}${mdl}${spc}`;
        });
      if (itemStrings.length > 0) {
        metaLines.push(`• 희망 장비 및 수량 목록:\n${itemStrings.join("\n")}`);
      }
    }
    if (payload.electricalPhase?.trim()) {
      metaLines.push(`• 매장 전기 환경: ${payload.electricalPhase.trim()}`);
    }
    if (payload.voltageUpgrade?.trim()) {
      metaLines.push(`• 승압 필요 여부: ${payload.voltageUpgrade.trim()}`);
    }
    if (payload.spaceAndUtilities?.trim()) {
      metaLines.push(
        `• 설치 공간·설비 조건: ${payload.spaceAndUtilities.trim()}`
      );
    }
    if (payload.accessAndRemoval?.trim()) {
      metaLines.push(
        `• 반입 동선·철거 요청: ${payload.accessAndRemoval.trim()}`
      );
    }
  }

  if (metaLines.length > 0) {
    sections.push(`${STRUCTURED_HEADER}\n${metaLines.join("\n")}`);
  }

  if (payload.aiReference) {
    const aiLines: string[] = [];
    if (payload.aiReference.summaryNote) {
      aiLines.push(`• 판독 요약: ${payload.aiReference.summaryNote}`);
    }
    const photoFacts = payload.aiReference.extractedFacts.filter(
      (f) => f.source === "사진 판독"
    );
    if (photoFacts.length > 0) {
      aiLines.push(
        `• 사진 확인 항목: ${photoFacts
          .map((f) => `${f.label}(${f.value} - ${f.status})`)
          .join(", ")}`
      );
    }
    if (payload.aiReference.missingInfo.length > 0) {
      aiLines.push(
        `• 미확인 항목: ${payload.aiReference.missingInfo.join(" / ")}`
      );
    }
    if (payload.aiReference.followUpQuestions.length > 0) {
      aiLines.push(
        `• 추가 확인 권장 질문: ${payload.aiReference.followUpQuestions.join(
          " / "
        )}`
      );
    }
    if (aiLines.length > 0) {
      sections.push(`${AI_REF_HEADER}\n${aiLines.join("\n")}`);
    }
  }

  return sections.join("\n\n").slice(0, 4900);
}

export function parseStructuredInquiryDescription(
  rawDescription?: string | null
): ParsedStructuredInquiry {
  const text = (rawDescription || "").trim();
  if (!text.includes(STRUCTURED_HEADER) && !text.includes(AI_REF_HEADER)) {
    return {
      isStructured: false,
      customerContent: text,
      structuredLines: [],
      bulkItems: [],
      aiSummaryLines: [],
      missingAndQuestions: [],
    };
  }

  let customerPart = text;
  let structuredPart = "";
  let aiPart = "";

  if (customerPart.includes(AI_REF_HEADER)) {
    const splitAi = customerPart.split(AI_REF_HEADER);
    customerPart = splitAi[0].trim();
    aiPart = (splitAi[1] || "").trim();
  }

  if (customerPart.includes(STRUCTURED_HEADER)) {
    const splitStruct = customerPart.split(STRUCTURED_HEADER);
    customerPart = splitStruct[0].trim();
    structuredPart = (splitStruct[1] || "").trim();
  }

  const structuredLines: Array<{ label: string; value: string }> = [];
  const bulkItems: string[] = [];

  structuredPart.split("\n").forEach((line) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    if (trimmed.startsWith("- ")) {
      bulkItems.push(trimmed.slice(2).trim());
      return;
    }
    if (trimmed.startsWith("•")) {
      const body = trimmed.slice(1).trim();
      const colonIdx = body.indexOf(":");
      if (colonIdx > 0) {
        const label = body.slice(0, colonIdx).trim();
        const value = body.slice(colonIdx + 1).trim();
        if (value) {
          structuredLines.push({ label, value });
        }
      }
    }
  });

  const aiSummaryLines: string[] = [];
  const missingAndQuestions: string[] = [];

  aiPart.split("\n").forEach((line) => {
    const trimmed = line.replace(/^[•\-*]\s*/, "").trim();
    if (!trimmed) return;
    if (
      trimmed.startsWith("미확인 항목:") ||
      trimmed.startsWith("추가 확인 권장 질문:")
    ) {
      missingAndQuestions.push(trimmed);
    } else {
      aiSummaryLines.push(trimmed);
    }
  });

  return {
    isStructured: true,
    customerContent: customerPart,
    structuredLines,
    bulkItems,
    aiSummaryLines,
    missingAndQuestions,
  };
}

export interface InquiryBasketProductItem {
  index: number;
  category: string;
  title: string;
  modelName: string | null;
  quantity: string | null;
  priceNote: string | null;
  productCode: string | null;
  productHref: string | null;
  rawUrl: string | null;
}

export interface ParsedInquiryCustomerContent {
  hasBasketList: boolean;
  headerMetaLines: Array<{ label: string; value: string }>;
  basketSummaryTitle: string | null;
  basketItems: InquiryBasketProductItem[];
  basketFooterNotes: string[];
  additionalNoteLines: string[];
  plainText: string;
}

const BASKET_HEADER_RE =
  /^(?:[•·\-*]\s*상세\s*메모\s*:\s*)?\[(선택한\s*관심\s*매물\s*목록[^\]]*)\]$/;
const ADDITIONAL_SECTION_RE = /^\[추가\s*문의\s*사항\]$/;
const NUMBERED_ITEM_RE = /^(\d+)\.\s+(?:\[([^\]]+)\]\s*)?(.+)$/;
const DETAIL_LINK_LINE_RE =
  /^-\s*상품번호\s*:\s*(#?[a-zA-Z0-9_-]+)(?:\s*\/\s*상세링크\s*:\s*(https?:\/\/\S+))?$/;
const INTERNAL_PRODUCT_URL_RE =
  /^https?:\/\/(?:www\.)?hanbatmall\.com(\/[^\s?#]+(?:\?[^\s#]*)?)?$/i;
const INLINE_URL_RE = /(https?:\/\/[^\s)<>]+)/g;

export function normalizeSafeInquiryHref(rawUrl: string): {
  href: string;
  isInternalProduct: boolean;
} | null {
  const cleaned = rawUrl.trim().replace(/[.,;]+$/, "");
  if (!/^https?:\/\//i.test(cleaned)) return null;

  const internalMatch = cleaned.match(INTERNAL_PRODUCT_URL_RE);
  if (internalMatch) {
    const pathname = internalMatch[1] || "/";
    return {
      href: pathname,
      isInternalProduct: pathname.length > 1,
    };
  }

  return {
    href: cleaned,
    isInternalProduct: false,
  };
}

export function splitTextWithLinks(
  text: string
): Array<{ type: "text"; value: string } | { type: "link"; value: string; href: string; isInternalProduct: boolean }> {
  const parts: Array<
    | { type: "text"; value: string }
    | { type: "link"; value: string; href: string; isInternalProduct: boolean }
  > = [];
  let lastIndex = 0;

  for (const match of text.matchAll(INLINE_URL_RE)) {
    const matchedUrl = match[0];
    const startIdx = match.index ?? 0;
    if (startIdx > lastIndex) {
      parts.push({ type: "text", value: text.slice(lastIndex, startIdx) });
    }
    const normalized = normalizeSafeInquiryHref(matchedUrl);
    if (normalized) {
      parts.push({
        type: "link",
        value: matchedUrl,
        href: normalized.href,
        isInternalProduct: normalized.isInternalProduct,
      });
    } else {
      parts.push({ type: "text", value: matchedUrl });
    }
    lastIndex = startIdx + matchedUrl.length;
  }

  if (lastIndex < text.length) {
    parts.push({ type: "text", value: text.slice(lastIndex) });
  }

  return parts;
}

function parseBasketItemMainLine(
  index: number,
  category: string,
  rest: string
): InquiryBasketProductItem {
  const segments = rest
    .split(/\s*\|\s*/)
    .map((s) => s.trim())
    .filter(Boolean);

  const title = segments[0] || rest.trim();
  let modelName: string | null = null;
  let quantity: string | null = null;
  let priceNote: string | null = null;

  for (let i = 1; i < segments.length; i += 1) {
    const seg = segments[i];
    if (seg.startsWith("모델명:")) {
      modelName = seg.slice("모델명:".length).trim() || null;
      continue;
    }
    if (seg.startsWith("희망수량:")) {
      const qtyBody = seg.slice("희망수량:".length).trim();
      const qtyMatch = qtyBody.match(/^([^(]+?)(?:\s*\((.+)\))?$/);
      if (qtyMatch) {
        quantity = qtyMatch[1].trim() || null;
        priceNote = qtyMatch[2]?.trim() || null;
      } else {
        quantity = qtyBody || null;
      }
      continue;
    }
  }

  return {
    index,
    category: category.trim(),
    title,
    modelName,
    quantity,
    priceNote,
    productCode: null,
    productHref: null,
    rawUrl: null,
  };
}

export function parseInquiryCustomerContent(
  rawContent?: string | null
): ParsedInquiryCustomerContent {
  const text = (rawContent || "").trim();
  if (!text) {
    return {
      hasBasketList: false,
      headerMetaLines: [],
      basketSummaryTitle: null,
      basketItems: [],
      basketFooterNotes: [],
      additionalNoteLines: [],
      plainText: "",
    };
  }

  const lines = text.split("\n");
  const basketHeaderIdx = lines.findIndex((line) =>
    BASKET_HEADER_RE.test(line.trim())
  );

  if (basketHeaderIdx === -1) {
    return {
      hasBasketList: false,
      headerMetaLines: [],
      basketSummaryTitle: null,
      basketItems: [],
      basketFooterNotes: [],
      additionalNoteLines: [],
      plainText: text,
    };
  }

  const headerMetaLines: Array<{ label: string; value: string }> = [];
  const strayBeforeLines: string[] = [];

  for (let i = 0; i < basketHeaderIdx; i += 1) {
    const trimmed = lines[i].trim();
    if (!trimmed) continue;
    const bulletBody = trimmed.replace(/^[•·\-*]\s*/, "");
    const colonIdx = bulletBody.indexOf(":");
    if (colonIdx > 0) {
      const label = bulletBody.slice(0, colonIdx).trim();
      const value = bulletBody.slice(colonIdx + 1).trim();
      if (label && value) {
        headerMetaLines.push({ label, value });
        continue;
      }
    }
    strayBeforeLines.push(trimmed);
  }

  const headerMatch = lines[basketHeaderIdx].trim().match(BASKET_HEADER_RE);
  const basketSummaryTitle = headerMatch?.[1]?.trim() || "선택한 관심 매물 목록";

  const basketItems: InquiryBasketProductItem[] = [];
  const basketFooterNotes: string[] = [];
  const additionalNoteLines: string[] = [];
  let inAdditionalSection = false;

  for (let i = basketHeaderIdx + 1; i < lines.length; i += 1) {
    const trimmed = lines[i].trim();
    if (!trimmed) continue;

    if (ADDITIONAL_SECTION_RE.test(trimmed)) {
      inAdditionalSection = true;
      continue;
    }

    if (inAdditionalSection) {
      additionalNoteLines.push(trimmed);
      continue;
    }

    const itemMatch = trimmed.match(NUMBERED_ITEM_RE);
    if (itemMatch) {
      basketItems.push(
        parseBasketItemMainLine(
          Number(itemMatch[1]),
          itemMatch[2] || "",
          itemMatch[3]
        )
      );
      continue;
    }

    const linkMatch = trimmed.match(DETAIL_LINK_LINE_RE);
    if (linkMatch && basketItems.length > 0) {
      const target = basketItems[basketItems.length - 1];
      target.productCode = linkMatch[1].startsWith("#")
        ? linkMatch[1]
        : `#${linkMatch[1]}`;
      if (linkMatch[2]) {
        target.rawUrl = linkMatch[2];
        const normalized = normalizeSafeInquiryHref(linkMatch[2]);
        target.productHref = normalized?.href ?? linkMatch[2];
      }
      continue;
    }

    basketFooterNotes.push(trimmed);
  }

  if (basketItems.length === 0) {
    return {
      hasBasketList: false,
      headerMetaLines: [],
      basketSummaryTitle: null,
      basketItems: [],
      basketFooterNotes: [],
      additionalNoteLines: [],
      plainText: text,
    };
  }

  return {
    hasBasketList: true,
    headerMetaLines,
    basketSummaryTitle,
    basketItems,
    basketFooterNotes,
    additionalNoteLines,
    plainText: strayBeforeLines.join("\n"),
  };
}

