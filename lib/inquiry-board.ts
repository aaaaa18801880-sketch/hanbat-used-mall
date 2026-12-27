import {
  isBulkBizInquiry,
  isBuyInquiry,
  isSellInquiry,
  type InquiryTypeValue,
} from "./site";

export interface BoardInquiryItem {
  id: string;
  name: string | null;
  masked_name?: string;
  phone: string | null;
  inquiry_type: string | null;
  category: string | null;
  model?: string | null;
  condition_grade?: string | null;
  region?: string | null;
  description: string | null;
  images: string[] | null;
  has_images?: boolean;
  is_notice: boolean | null;
  status: string | null;
  admin_reply: string | null;
  created_at: string | null | undefined;
}

export const INQUIRY_BOARD_TABS = [
  "전체",
  "구매 문의",
  "내 물건 팔기",
  "대량·업소용 상담",
  "기타 문의",
] as const;

export type InquiryBoardTab = (typeof INQUIRY_BOARD_TABS)[number];

export interface ParsedInquiryQuery {
  shouldOpenWrite: boolean;
  defaultType: InquiryTypeValue;
  linkedProduct: {
    productId?: string;
    productTitle?: string;
    modelName?: string;
    category?: string;
    useBundle?: boolean;
    envNote?: string;
  } | null;
}

export function isOtherInquiryType(type?: string | null): boolean {
  return !isBuyInquiry(type) && !isSellInquiry(type) && !isBulkBizInquiry(type);
}

export function matchesInquiryTab(
  inquiryType: string | null | undefined,
  tab: InquiryBoardTab
): boolean {
  if (tab === "전체") return true;
  if (tab === "구매 문의") return isBuyInquiry(inquiryType);
  if (tab === "내 물건 팔기") return isSellInquiry(inquiryType);
  if (tab === "대량·업소용 상담") return isBulkBizInquiry(inquiryType);
  return isOtherInquiryType(inquiryType);
}

export function countInquiriesByTab(
  regularList: readonly Pick<BoardInquiryItem, "inquiry_type">[]
): Record<InquiryBoardTab, number> {
  return {
    전체: regularList.length,
    "구매 문의": regularList.filter((i) => isBuyInquiry(i.inquiry_type)).length,
    "내 물건 팔기": regularList.filter((i) => isSellInquiry(i.inquiry_type))
      .length,
    "대량·업소용 상담": regularList.filter((i) =>
      isBulkBizInquiry(i.inquiry_type)
    ).length,
    "기타 문의": regularList.filter((i) => isOtherInquiryType(i.inquiry_type))
      .length,
  };
}

export function filterRegularInquiries<
  T extends Pick<BoardInquiryItem, "inquiry_type" | "category">,
>(regularList: readonly T[], activeTab: InquiryBoardTab, keyword: string): T[] {
  const q = keyword.trim().toLowerCase();
  return regularList.filter((item) => {
    if (!matchesInquiryTab(item.inquiry_type, activeTab)) return false;
    if (!q) return true;
    return (item.category || "").toLowerCase().includes(q);
  });
}

const REDUNDANT_BOARD_PREFIX_RE =
  /^\[\s*(?:구매\s*문의|내\s*물건\s*팔기|매입\s*신청|방문\s*매입|대량[·・\s]*업소용\s*상담|업소용\s*상담|기타\s*문의)\s*\]\s*/;

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function formatInquiryBoardTitle(
  rawTitle: string | null | undefined,
  inquiryType?: string | null
): string {
  const trimmed = (rawTitle ?? "").trim();
  if (!trimmed) return "문의드립니다.";

  let cleaned = trimmed.replace(REDUNDANT_BOARD_PREFIX_RE, "").trim();

  const normalizedType = (inquiryType ?? "").trim();
  if (cleaned === trimmed && normalizedType) {
    const typePrefixRe = new RegExp(
      `^\\[\\s*${escapeRegExp(normalizedType)}\\s*\\]\\s*`
    );
    cleaned = trimmed.replace(typePrefixRe, "").trim();
  }

  return cleaned || trimmed;
}

export function summarizeInquiryBoardMetrics(
  regularList: readonly Pick<BoardInquiryItem, "status">[]
): {
  totalCount: number;
  answeredCount: number;
  activeCount: number;
} {
  const totalCount = regularList.length;
  const answeredCount = regularList.filter((item) =>
    (item.status || "").includes("완료")
  ).length;
  const activeCount = Math.max(0, totalCount - answeredCount);

  return { totalCount, answeredCount, activeCount };
}

export function getVisibleInquiryTabs(
  tabCounts: Record<InquiryBoardTab, number>,
  activeTab: InquiryBoardTab
): InquiryBoardTab[] {
  return INQUIRY_BOARD_TABS.filter(
    (tab) => tab === "전체" || (tabCounts[tab] || 0) > 0 || tab === activeTab
  );
}

export function buildPageWindow(
  current: number,
  total: number
): (number | "…")[] {
  const pages: (number | "…")[] = [];
  for (let p = 1; p <= total; p += 1) {
    if (p === 1 || p === total || Math.abs(p - current) <= 1) {
      pages.push(p);
    } else if (pages[pages.length - 1] !== "…") {
      pages.push("…");
    }
  }
  return pages;
}

export function parseInquiryQueryParams(search: string): ParsedInquiryQuery {
  const params = new URLSearchParams(search);
  const shouldOpenWrite =
    params.get("write") === "1" ||
    params.get("bundle") === "1" ||
    Boolean(params.get("title"));

  const isBundle = params.get("bundle") === "1";
  const rawType = params.get("type");
  const normalizedType =
    rawType === "buy"
      ? "구매 문의"
      : rawType === "bulk"
        ? "대량·업소용 상담"
        : rawType === "sell"
          ? "내 물건 팔기"
          : rawType === "other"
            ? "기타 문의"
            : rawType;

  const qTitle = params.get("title") || "";
  const qModel = params.get("model") || "";
  const qCategory = params.get("category") || "";
  const qProductId = params.get("productId") || "";
  const qEnvNote = params.get("envNote") || "";

  let defaultType: InquiryTypeValue = "내 물건 팔기";
  if (
    normalizedType === "구매 문의" ||
    normalizedType === "내 물건 팔기" ||
    normalizedType === "대량·업소용 상담" ||
    normalizedType === "기타 문의"
  ) {
    defaultType = normalizedType;
  } else if (isBundle) {
    defaultType = "대량·업소용 상담";
  } else if (qTitle || qProductId) {
    defaultType = "구매 문의";
  }

  const hasLinkedProduct = Boolean(
    isBundle || qTitle || qModel || qProductId || qEnvNote
  );

  return {
    shouldOpenWrite,
    defaultType,
    linkedProduct: hasLinkedProduct
      ? {
          productId: qProductId || undefined,
          productTitle: qTitle || undefined,
          modelName: qModel || undefined,
          category: qCategory || undefined,
          useBundle: isBundle,
          envNote: qEnvNote || undefined,
        }
      : null,
  };
}
