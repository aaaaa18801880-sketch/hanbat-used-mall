import { setTimeout as delay } from "node:timers/promises";
import { NextResponse } from "next/server";
import {
  formatPhone,
  NOTIFICATION_STATUS,
  STORE,
  type NotificationDispatchResult,
} from "./site";

export const TELEGRAM_DEDUP_WINDOW_MS = 10 * 60 * 1000;
const TELEGRAM_MAX_TEXT_LENGTH = 4000;
const TELEGRAM_MAX_CAPTION_LENGTH = 1000;
const TELEGRAM_MAX_PHOTOS_PER_ALERT = 10;
const MAX_FALLBACK_PHOTO_BYTES = 10 * 1024 * 1024;

/**
 * 알림 채널(Telegram / Alimtalk) 공통 JSON 응답 생성기
 */
export function notificationJson(
  channel: NotificationDispatchResult["channel"],
  statusCode: number,
  options: {
    success: boolean;
    status: NotificationDispatchResult["status"];
    sent: boolean;
    retryable: boolean;
    message: string;
    timestamp?: string;
    deduplicated?: boolean;
    skipped?: boolean;
    configured?: boolean;
    senderConfigured?: boolean;
    reason?: string;
  }
) {
  const payload: Record<string, unknown> = {
    success: options.success,
    channel,
    status: options.status,
    statusLabel: NOTIFICATION_STATUS[options.status],
    sent: options.sent,
    retryable: options.retryable,
    message: options.message,
    timestamp: options.timestamp ?? new Date().toISOString(),
  };
  if (options.deduplicated !== undefined) payload.deduplicated = options.deduplicated;
  if (options.skipped !== undefined) payload.skipped = options.skipped;
  if (options.configured !== undefined) payload.configured = options.configured;
  if (options.senderConfigured !== undefined) {
    payload.senderConfigured = options.senderConfigured;
  }
  if (options.reason !== undefined) payload.reason = options.reason;

  return NextResponse.json(payload, { status: statusCode });
}

export interface TelegramInquiryTextParams {
  inquiryId?: string | number | null;
  name: string;
  phone: string;
  type: string;
  title: string;
  description?: string | null;
  region?: string | null;
  model?: string | null;
  attribution?: string | null;
  photoCount?: number;
}

/**
 * 텔레그램 신규 접수 알림 본문을 조립합니다.
 * - 제목, 전체 문의 내용, 전화번호(바로 통화 가능한 포맷), 첨부 사진 수량을 한눈에 확인 가능
 * - Telegram sendMessage 4,096자 제한 이내로 안전하게 절단
 */
export function buildTelegramInquiryText(
  params: TelegramInquiryTextParams
): string {
  const idStr = params.inquiryId ? String(params.inquiryId).trim() : "";
  const formattedPhone = params.phone
    ? formatPhone(params.phone) || params.phone.trim()
    : "미입력";
  const cleanTitle = params.title.trim() || "제목 없음";
  const cleanDesc = (params.description ?? "")
    .replace(/\r\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  const cleanRegion = (params.region ?? "").trim();
  const cleanModel = (params.model ?? "").trim();
  const cleanAttribution = (params.attribution ?? "").trim();
  const photoCount = Math.max(0, Math.floor(params.photoCount ?? 0));

  const showRegion =
    Boolean(cleanRegion) &&
    cleanRegion !== "대전/기타" &&
    !cleanDesc.includes(cleanRegion);
  const showModel =
    Boolean(cleanModel) &&
    !cleanTitle.includes(cleanModel) &&
    !cleanDesc.includes(cleanModel);

  const headerLines = [
    `🚨 [${STORE.name} 신규 접수 알림]`,
    "",
    `• 구분: ${params.type}`,
    `• 제목: ${cleanTitle}`,
    `• 접수자: ${params.name}`,
    `• 전화번호: ${formattedPhone}`,
    showRegion ? `• 지역: ${cleanRegion}` : null,
    showModel ? `• 모델명: ${cleanModel}` : null,
    cleanAttribution ? `• 유입경로: ${cleanAttribution}` : null,
    photoCount > 0 ? `• 첨부사진: ${photoCount}장` : null,
    idStr ? `• 접수번호: #${idStr.slice(0, 8)}` : null,
  ].filter((line): line is string => line !== null);

  const footer = `\n\n관리자 확인: ${STORE.url}/admin`;
  const bodyHeader = "\n\n[문의 내용]\n";
  const headerBlock = headerLines.join("\n");
  const baseLength = headerBlock.length + bodyHeader.length + footer.length;
  const maxBodyLength = Math.max(200, TELEGRAM_MAX_TEXT_LENGTH - baseLength);

  let bodyText = cleanDesc || "(내용 미입력)";
  if (bodyText.length > maxBodyLength) {
    const suffix = "\n…(이하 내용은 관리자 페이지에서 확인)";
    bodyText = `${bodyText.slice(0, Math.max(80, maxBodyLength - suffix.length)).trimEnd()}${suffix}`;
  }

  return `${headerBlock}${bodyHeader}${bodyText}${footer}`;
}

function buildTelegramPhotoCaption(
  title: string,
  photoCount: number,
  inquiryId?: string | number | null
): string {
  const idStr = inquiryId ? String(inquiryId).trim() : "";
  const idPart = idStr ? ` (#${idStr.slice(0, 8)})` : "";
  const raw = `[첨부사진 ${photoCount}장] ${title.trim()}${idPart}`;
  return raw.length > TELEGRAM_MAX_CAPTION_LENGTH
    ? `${raw.slice(0, TELEGRAM_MAX_CAPTION_LENGTH - 1)}…`
    : raw;
}

function sanitizeTelegramPhotoUrls(urls?: readonly string[] | null): string[] {
  if (!Array.isArray(urls)) return [];
  const valid: string[] = [];
  for (const raw of urls) {
    if (typeof raw !== "string") continue;
    const trimmed = raw.trim();
    if (!trimmed) continue;
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol === "https:") {
        valid.push(trimmed);
      }
    } catch {
      // 잘못된 URL 제외
    }
    if (valid.length >= TELEGRAM_MAX_PHOTOS_PER_ALERT) break;
  }
  return valid;
}

/**
 * 멀티파트 폴백 다운로드 시 SSRF를 원천 차단하기 위해
 * 프로젝트의 Supabase Storage 호스트에서 발급된 URL만 서버 측 다운로드를 허용합니다.
 */
function isAllowedOwnStorageFetchUrl(urlStr: string): boolean {
  const supabaseBase = (process.env.NEXT_PUBLIC_SUPABASE_URL || "").trim();
  if (!supabaseBase) return false;
  try {
    const target = new URL(urlStr);
    const allowed = new URL(supabaseBase);
    return (
      target.protocol === "https:" &&
      target.origin === allowed.origin &&
      target.pathname.startsWith("/storage/v1/object/")
    );
  } catch {
    return false;
  }
}

function buildTelegramBotApiUrl(
  botToken: string,
  method: "sendMessage" | "sendPhoto" | "sendMediaGroup"
): string {
  const safeToken = botToken.trim().replace(/[/?#\s]+/g, "");
  return `https://api.telegram.org/bot${safeToken}/${method}`;
}

async function callTelegramJsonApi(params: {
  botToken: string;
  method: "sendMessage" | "sendPhoto" | "sendMediaGroup";
  body: Record<string, unknown>;
  timeoutMs: number;
  maxAttempts?: number;
}): Promise<
  | { outcome: "sent" }
  | { outcome: "http_error"; statusCode: number; detail?: string }
  | { outcome: "exception"; error: string }
> {
  const maxAttempts = params.maxAttempts ?? 2;
  const payload = JSON.stringify(params.body);

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const res = await fetch(
        buildTelegramBotApiUrl(params.botToken, params.method),
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: payload,
          signal: AbortSignal.timeout(params.timeoutMs),
        }
      );
      const resultJson = await res.json().catch(() => null);
      if (res.ok && resultJson?.ok !== false) {
        return { outcome: "sent" };
      }

      const isTransientHttp = res.status === 429 || res.status >= 500;
      if (attempt < maxAttempts && isTransientHttp) {
        await delay(300);
        continue;
      }

      const detail =
        typeof resultJson?.description === "string"
          ? resultJson.description.slice(0, 140)
          : undefined;
      return { outcome: "http_error", statusCode: res.status, detail };
    } catch (err) {
      if (attempt < maxAttempts) {
        await delay(300);
        continue;
      }
      return {
        outcome: "exception",
        error: err instanceof Error ? err.message : "telegram_network_error",
      };
    }
  }

  return { outcome: "http_error", statusCode: 500 };
}

async function downloadOwnStoragePhotoBlob(
  url: string,
  timeoutMs: number
): Promise<Blob | null> {
  if (!isAllowedOwnStorageFetchUrl(url)) return null;
  try {
    const res = await fetch(url, {
      method: "GET",
      redirect: "error",
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!res.ok) return null;
    const contentType = (res.headers.get("content-type") || "").toLowerCase();
    if (contentType && !contentType.startsWith("image/") && !contentType.includes("octet-stream")) {
      return null;
    }
    const arrayBuf = await res.arrayBuffer();
    if (arrayBuf.byteLength === 0 || arrayBuf.byteLength > MAX_FALLBACK_PHOTO_BYTES) {
      return null;
    }
    const mime = contentType.startsWith("image/") ? contentType.split(";")[0] : "image/jpeg";
    return new Blob([arrayBuf], { type: mime });
  } catch {
    return null;
  }
}

async function sendPhotosViaMultipartFallback(params: {
  botToken: string;
  chatId: string;
  photoUrls: string[];
  caption: string;
  timeoutMs: number;
}): Promise<{ sentCount: number; error?: string }> {
  const downloaded: Array<{ blob: Blob; filename: string }> = [];
  for (let i = 0; i < params.photoUrls.length; i++) {
    const blob = await downloadOwnStoragePhotoBlob(
      params.photoUrls[i],
      Math.min(params.timeoutMs, 5000)
    );
    if (blob) {
      const ext = blob.type.includes("png")
        ? "png"
        : blob.type.includes("webp")
        ? "webp"
        : "jpg";
      downloaded.push({ blob, filename: `inquiry_${i + 1}.${ext}` });
    }
  }

  if (downloaded.length === 0) {
    return { sentCount: 0, error: "photo_download_failed" };
  }

  try {
    if (downloaded.length === 1) {
      const form = new FormData();
      form.append("chat_id", params.chatId);
      form.append("caption", params.caption);
      form.append("photo", downloaded[0].blob, downloaded[0].filename);
      const res = await fetch(
        buildTelegramBotApiUrl(params.botToken, "sendPhoto"),
        {
          method: "POST",
          body: form,
          signal: AbortSignal.timeout(params.timeoutMs),
        }
      );
      const json = await res.json().catch(() => null);
      if (res.ok && json?.ok !== false) {
        return { sentCount: 1 };
      }
      return {
        sentCount: 0,
        error: typeof json?.description === "string" ? json.description : `http_${res.status}`,
      };
    }

    const form = new FormData();
    form.append("chat_id", params.chatId);
    const media = downloaded.map((item, idx) => {
      const fieldName = `photo${idx}`;
      form.append(fieldName, item.blob, item.filename);
      return {
        type: "photo",
        media: `attach://${fieldName}`,
        ...(idx === 0 ? { caption: params.caption } : {}),
      };
    });
    form.append("media", JSON.stringify(media));

    const res = await fetch(
      buildTelegramBotApiUrl(params.botToken, "sendMediaGroup"),
      {
        method: "POST",
        body: form,
        signal: AbortSignal.timeout(params.timeoutMs),
      }
    );
    const json = await res.json().catch(() => null);
    if (res.ok && json?.ok !== false) {
      return { sentCount: downloaded.length };
    }
    return {
      sentCount: 0,
      error: typeof json?.description === "string" ? json.description : `http_${res.status}`,
    };
  } catch (err) {
    return {
      sentCount: 0,
      error: err instanceof Error ? err.message : "multipart_upload_error",
    };
  }
}

async function sendTelegramInquiryPhotos(params: {
  botToken: string;
  chatId: string;
  photoUrls: string[];
  title: string;
  inquiryId?: string | number | null;
  timeoutMs: number;
}): Promise<{ sentCount: number; error?: string }> {
  const caption = buildTelegramPhotoCaption(
    params.title,
    params.photoUrls.length,
    params.inquiryId
  );

  // 1차 시도: 서명 HTTPS URL로 직접 전송 (1장 sendPhoto, 2~10장 sendMediaGroup 앨범)
  const primaryRes =
    params.photoUrls.length === 1
      ? await callTelegramJsonApi({
          botToken: params.botToken,
          method: "sendPhoto",
          body: {
            chat_id: params.chatId,
            photo: params.photoUrls[0],
            caption,
          },
          timeoutMs: params.timeoutMs,
          maxAttempts: 1,
        })
      : await callTelegramJsonApi({
          botToken: params.botToken,
          method: "sendMediaGroup",
          body: {
            chat_id: params.chatId,
            media: params.photoUrls.map((url, idx) => ({
              type: "photo",
              media: url,
              ...(idx === 0 ? { caption } : {}),
            })),
          },
          timeoutMs: params.timeoutMs,
          maxAttempts: 1,
        });

  if (primaryRes.outcome === "sent") {
    return { sentCount: params.photoUrls.length };
  }

  // 2차 폴백: Telegram 서버가 서명 URL을 직접 못 가져올 때 서버가 자체 Storage에서 다운로드 후 multipart 업로드
  const fallback = await sendPhotosViaMultipartFallback({
    botToken: params.botToken,
    chatId: params.chatId,
    photoUrls: params.photoUrls,
    caption,
    timeoutMs: Math.max(params.timeoutMs, 8000),
  });

  if (fallback.sentCount > 0) {
    return fallback;
  }

  const primaryErr =
    primaryRes.outcome === "exception"
      ? primaryRes.error
      : primaryRes.detail || `http_${primaryRes.statusCode}`;
  return {
    sentCount: 0,
    error: fallback.error ? `${primaryErr} / fallback:${fallback.error}` : primaryErr,
  };
}

/**
 * 신규 접수 알림(제목·내용·전화번호 + 첨부사진)을 Telegram Bot API로 전송합니다.
 */
export async function postTelegramInquiryMessage(params: {
  botToken: string;
  chatId: string;
  inquiryId?: string | number | null;
  name: string;
  phone: string;
  type: string;
  title: string;
  description?: string | null;
  region?: string | null;
  model?: string | null;
  attribution?: string | null;
  photoUrls?: readonly string[] | null;
  timeoutMs?: number;
}): Promise<
  | {
      outcome: "sent";
      photosSent: number;
      photosTotal: number;
      photoError?: string;
    }
  | { outcome: "http_error"; statusCode: number; detail?: string }
  | { outcome: "exception"; error: string }
> {
  const photoUrls = sanitizeTelegramPhotoUrls(params.photoUrls);
  const timeoutMs = params.timeoutMs ?? 6000;

  const text = buildTelegramInquiryText({
    inquiryId: params.inquiryId,
    name: params.name,
    phone: params.phone,
    type: params.type,
    title: params.title,
    description: params.description,
    region: params.region,
    model: params.model,
    attribution: params.attribution,
    photoCount: photoUrls.length,
  });

  const textRes = await callTelegramJsonApi({
    botToken: params.botToken,
    method: "sendMessage",
    body: {
      chat_id: params.chatId,
      text,
    },
    timeoutMs,
    maxAttempts: 2,
  });

  if (textRes.outcome !== "sent") {
    return textRes;
  }

  if (photoUrls.length === 0) {
    return { outcome: "sent", photosSent: 0, photosTotal: 0 };
  }

  const photoRes = await sendTelegramInquiryPhotos({
    botToken: params.botToken,
    chatId: params.chatId,
    photoUrls,
    title: params.title,
    inquiryId: params.inquiryId,
    timeoutMs: Math.max(timeoutMs, 7000),
  });

  return {
    outcome: "sent",
    photosSent: photoRes.sentCount,
    photosTotal: photoUrls.length,
    ...(photoRes.error ? { photoError: photoRes.error } : {}),
  };
}
