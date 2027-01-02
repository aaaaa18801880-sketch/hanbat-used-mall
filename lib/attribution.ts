// 파일 경로: lib/attribution.ts
// First-Touch UTM · 당근 클릭ID(kmckid) 세션 보존 및 유입경로 요약 유틸리티

export interface StoredAttribution {
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  utmContent?: string;
  utmTerm?: string;
  kmckid?: string;
  landingPath?: string;
  referrerHost?: string;
}

const STORAGE_KEY = "hb_first_touch_attr_v1";

export const TRACKING_QUERY_KEYS = [
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_content",
  "utm_term",
  "kmckid",
] as const;

function cleanToken(raw: string | null | undefined, maxLen = 60): string | undefined {
  if (!raw || typeof raw !== "string") return undefined;
  const cleaned = raw
    .replace(/[\r\n\t]+/g, " ")
    .replace(/[<>]/g, "")
    .trim()
    .slice(0, maxLen);
  return cleaned || undefined;
}

function extractReferrerHost(referrer: string): string | undefined {
  if (!referrer) return undefined;
  try {
    const url = new URL(referrer);
    const host = url.hostname.toLowerCase();
    if (!host || host === "hanbatmall.com" || host === "www.hanbatmall.com") {
      return undefined;
    }
    return host.slice(0, 64);
  } catch {
    return undefined;
  }
}

export function extractTrackingParams(
  search: string | URLSearchParams
): URLSearchParams {
  const input =
    typeof search === "string" ? new URLSearchParams(search) : search;
  const preserved = new URLSearchParams();
  for (const key of TRACKING_QUERY_KEYS) {
    const val = cleanToken(input.get(key), 80);
    if (val) preserved.set(key, val);
  }
  return preserved;
}

export function appendPreservedTrackingQuery(
  targetPath: string,
  search: string | URLSearchParams
): string {
  const preserved = extractTrackingParams(search);
  const qs = preserved.toString();
  if (!qs) return targetPath;
  return `${targetPath}${targetPath.includes("?") ? "&" : "?"}${qs}`;
}

export function getStoredAttribution(): StoredAttribution | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredAttribution;
    if (!parsed || typeof parsed !== "object") return null;
    return parsed;
  } catch {
    return null;
  }
}

export function captureAttributionFromLocation(): StoredAttribution | null {
  if (typeof window === "undefined") return null;
  try {
    const existing = getStoredAttribution();
    const params = new URLSearchParams(window.location.search);
    const incoming: StoredAttribution = {
      utmSource: cleanToken(params.get("utm_source")),
      utmMedium: cleanToken(params.get("utm_medium")),
      utmCampaign: cleanToken(params.get("utm_campaign")),
      utmContent: cleanToken(params.get("utm_content")),
      utmTerm: cleanToken(params.get("utm_term")),
      kmckid: cleanToken(params.get("kmckid"), 80),
      landingPath: cleanToken(window.location.pathname, 80),
      referrerHost: extractReferrerHost(document.referrer || ""),
    };

    const hasIncomingPaidSignal = Boolean(
      incoming.utmSource || incoming.utmCampaign || incoming.kmckid
    );
    const hasExistingPaidSignal = Boolean(
      existing?.utmSource || existing?.utmCampaign || existing?.kmckid
    );

    // 최초 유입은 항상 기록하고, 이후 UTM/kmckid가 새로 붙어 재진입하면 유료 유입 정보로 보강
    let next: StoredAttribution | null = existing;
    if (!existing) {
      next = incoming;
    } else if (hasIncomingPaidSignal && !hasExistingPaidSignal) {
      next = {
        ...existing,
        ...incoming,
      };
    }

    if (next) {
      window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    }
    return next;
  } catch {
    return null;
  }
}

export function formatAttributionSummary(
  attr: StoredAttribution | null | undefined
): string | null {
  if (!attr) return null;
  const parts: string[] = [];
  if (attr.utmSource) {
    const chain = [attr.utmSource, attr.utmMedium, attr.utmCampaign]
      .filter(Boolean)
      .join(" / ");
    parts.push(chain);
  } else if (attr.referrerHost) {
    parts.push(attr.referrerHost);
  }

  if (attr.kmckid) {
    parts.push("당근클릭(kmckid)");
  }

  if (parts.length === 0) return null;
  const landing = attr.landingPath && attr.landingPath !== "/" ? ` (${attr.landingPath})` : "";
  return sanitizeAttributionSummary(`${parts.join(" · ")}${landing}`);
}

export function sanitizeAttributionSummary(
  raw: unknown
): string | null {
  if (typeof raw !== "string") return null;
  const cleaned = raw
    .replace(/[\r\n\t]+/g, " ")
    .replace(/[<>]/g, "")
    .replace(/\s{2,}/g, " ")
    .trim()
    .slice(0, 120);
  return cleaned || null;
}
