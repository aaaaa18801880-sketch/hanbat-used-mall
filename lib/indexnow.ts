// 파일 경로: lib/indexnow.ts
// IndexNow 즉시 색인 푸시 헬퍼 (Bing · Naver · Seznam · Yandex 공용)
import { STORE } from "./site";

const INDEXNOW_ENDPOINT = "https://api.indexnow.org/indexnow";
const VALID_KEY_RE = /^[a-zA-Z0-9-]{8,128}$/;
const MAX_URLS_PER_REQUEST = 100;

export function getIndexNowKey(
  rawKey: string | undefined = process.env.INDEXNOW_KEY
): string | null {
  const trimmed = (rawKey ?? "").trim();
  if (!VALID_KEY_RE.test(trimmed)) return null;
  return trimmed;
}

export function normalizeIndexNowUrls(
  pathsOrUrls: readonly string[],
  siteUrl: string = STORE.url
): string[] {
  let base: URL;
  try {
    base = new URL(siteUrl);
  } catch {
    return [];
  }

  const seen = new Set<string>();
  const result: string[] = [];

  for (const raw of pathsOrUrls) {
    if (result.length >= MAX_URLS_PER_REQUEST) break;
    const item = (raw ?? "").trim();
    if (!item) continue;

    let resolved: URL;
    try {
      resolved = item.startsWith("/") ? new URL(item, base) : new URL(item);
    } catch {
      continue;
    }

    if (resolved.origin !== base.origin) continue;
    if (resolved.pathname.startsWith("/admin") || resolved.pathname.startsWith("/api/")) {
      continue;
    }
    if (
      resolved.pathname.endsWith(".xml") ||
      resolved.pathname.endsWith(".txt")
    ) {
      continue;
    }

    resolved.hash = "";
    const normalized = resolved.toString();
    if (!seen.has(normalized)) {
      seen.add(normalized);
      result.push(normalized);
    }
  }

  return result;
}

export interface IndexNowSubmitResult {
  submitted: boolean;
  skipped?: boolean;
  reason?: "not_configured" | "no_valid_urls" | "http_error" | "network_error";
  statusCode?: number;
  count: number;
}

export async function submitIndexNowUrls(
  pathsOrUrls: readonly string[],
  options?: {
    key?: string;
    siteUrl?: string;
    fetchImpl?: typeof fetch;
    timeoutMs?: number;
  }
): Promise<IndexNowSubmitResult> {
  const key = getIndexNowKey(options?.key);
  if (!key) {
    return { submitted: false, skipped: true, reason: "not_configured", count: 0 };
  }

  const siteUrl = options?.siteUrl ?? STORE.url;
  const urlList = normalizeIndexNowUrls(pathsOrUrls, siteUrl);
  if (urlList.length === 0) {
    return { submitted: false, skipped: true, reason: "no_valid_urls", count: 0 };
  }

  let host: string;
  try {
    host = new URL(siteUrl).host;
  } catch {
    return { submitted: false, skipped: true, reason: "no_valid_urls", count: 0 };
  }

  const fetcher = options?.fetchImpl ?? fetch;
  try {
    const res = await fetcher(INDEXNOW_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify({
        host,
        key,
        keyLocation: `${siteUrl.replace(/\/$/, "")}/indexnow.txt`,
        urlList,
      }),
      signal: AbortSignal.timeout(options?.timeoutMs ?? 3000),
    });

    if (res.ok) {
      return { submitted: true, statusCode: res.status, count: urlList.length };
    }
    return {
      submitted: false,
      reason: "http_error",
      statusCode: res.status,
      count: urlList.length,
    };
  } catch {
    return { submitted: false, reason: "network_error", count: urlList.length };
  }
}
