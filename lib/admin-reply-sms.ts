// 파일 경로: lib/admin-reply-sms.ts
import { STORE } from "./site";

export interface AdminReplySmsOptions {
  customerName?: string | null;
  replyText: string;
  includeStoreSignature?: boolean;
}

export interface SmsByteInfo {
  length: number;
  eucKrBytes: number;
  kind: "SMS" | "LMS";
}

const GENERIC_CUSTOMER_NAMES = new Set([
  "고객",
  "고객님",
  "방문자",
  "문의자",
  "관리자",
  STORE.name,
]);

/**
 * 고객 연락처를 한국 문자(SMS) 발신 가능한 숫자 문자열로 정규화합니다.
 * - `+82 10-6890-3382` -> `01068903382`
 * - `010-6890-3382` -> `01068903382`
 * - 마스킹(`***`)·누락·비정상 길이 번호는 `null` 반환
 */
export function normalizeCustomerSmsPhone(
  phone?: string | null
): string | null {
  if (!phone) return null;
  const trimmed = phone.trim();
  if (!trimmed || trimmed.includes("*")) return null;

  let digits = trimmed.replace(/[^0-9]/g, "");
  if (digits.startsWith("82") && digits.length >= 11 && digits.length <= 12) {
    digits = `0${digits.slice(2)}`;
  }

  if (!/^0\d{8,10}$/.test(digits)) return null;
  return digits;
}

/**
 * 고객 표시용 하이픈 포맷 번호를 생성합니다.
 */
export function formatCustomerSmsPhone(phone?: string | null): string | null {
  const digits = normalizeCustomerSmsPhone(phone);
  if (!digits) return null;

  if (digits.length === 11) {
    return `${digits.slice(0, 3)}-${digits.slice(3, 7)}-${digits.slice(7)}`;
  }
  if (digits.length === 10 && digits.startsWith("02")) {
    return `${digits.slice(0, 2)}-${digits.slice(2, 6)}-${digits.slice(6)}`;
  }
  if (digits.length === 10) {
    return `${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6)}`;
  }
  if (digits.length === 9 && digits.startsWith("02")) {
    return `${digits.slice(0, 2)}-${digits.slice(2, 5)}-${digits.slice(5)}`;
  }
  return digits;
}

function resolveCleanCustomerName(name?: string | null): string | null {
  if (!name) return null;
  const cleaned = name
    .trim()
    .replace(/님$/, "")
    .replace(/\s+/g, " ")
    .trim();

  if (!cleaned || cleaned.includes("*")) return null;
  if (GENERIC_CUSTOMER_NAMES.has(cleaned)) return null;
  if (cleaned.length > 20) return null;
  return cleaned;
}

/**
 * 문자 인사말에 사용할 고객명을 성(첫 글자) + 'XX' 형태로 마스킹합니다.
 * - 예: "윤서린" -> "윤XX", "윤서린님" -> "윤XX", "윤XX" -> "윤XX"
 * - 일반 호칭("고객", "방문자" 등)이나 이미 '*' 마스킹된 이름은 null 반환
 */
export function maskSmsCustomerName(name?: string | null): string | null {
  const cleanName = resolveCleanCustomerName(name);
  if (!cleanName) return null;
  const firstChar = Array.from(cleanName)[0];
  if (!firstChar) return null;
  return `${firstChar}XX`;
}

/**
 * 고객명을 '성+XX'로 마스킹해 인사말을 생성합니다.
 */
export function formatSmsCustomerGreeting(name?: string | null): string {
  const maskedName = maskSmsCustomerName(name);
  if (maskedName) {
    return `안녕하세요, ${maskedName}님. ${STORE.name}입니다.`;
  }
  return `안녕하세요, ${STORE.name}입니다.`;
}

/**
 * 빠른 답변 템플릿 문구의 기본 인사말에 마스킹된 고객명(성+XX)을 자동 치환합니다.
 */
export function buildAdminReplyTemplateText(
  templateText: string,
  customerName?: string | null
): string {
  const normalized = templateText.replace(/\r\n?/g, "\n").trim();
  const baseGreeting = `안녕하세요, ${STORE.name}입니다.`;
  if (!normalized.startsWith(baseGreeting)) {
    return normalized;
  }

  const personalized = formatSmsCustomerGreeting(customerName);
  return `${personalized}${normalized.slice(baseGreeting.length)}`;
}

/**
 * 매장 공식 연락처·주소·영업시간 하단 서명 블록 (SSOT)
 */
export function buildAdminReplyStoreSignature(): string {
  return [
    `주소: ${STORE.jibunAddress} (${STORE.naverMap})`,
    `연락처: ${STORE.tel} / ${STORE.mobile}`,
    `영업시간: ${STORE.hours} (${STORE.closed})`,
  ].join("\n");
}

/**
 * 관리자 답변 초안을 고객 휴대폰 문자 발송용 최종 본문으로 정리합니다.
 * - 인사말 누락 시 자동 부착, 기본 인사말만 있을 경우 고객명 자동 반영
 * - 하단 매장 정보 중복 부착 방지
 */
export function buildAdminReplySmsText(options: AdminReplySmsOptions): string {
  const raw = options.replyText.replace(/\r\n?/g, "\n").trim();
  if (!raw) return "";

  const baseGreeting = `안녕하세요, ${STORE.name}입니다.`;
  let body = raw;

  if (body.startsWith(baseGreeting)) {
    body = `${formatSmsCustomerGreeting(options.customerName)}${body.slice(
      baseGreeting.length
    )}`;
  } else if (!/^안녕하세요/.test(body) && !body.includes(STORE.name)) {
    body = `${formatSmsCustomerGreeting(options.customerName)}\n${body}`;
  }

  // 기존 저장된 답변에 실명이 들어 있어도 문자 발송·복사 시 '성+XX님'으로 재마스킹
  const cleanName = resolveCleanCustomerName(options.customerName);
  const maskedName = cleanName ? maskSmsCustomerName(cleanName) : null;
  if (
    cleanName &&
    maskedName &&
    cleanName !== maskedName &&
    body.includes(`${cleanName}님`)
  ) {
    body = body.replaceAll(`${cleanName}님`, `${maskedName}님`);
  }

  if (options.includeStoreSignature) {
    const hasContactAlready =
      body.includes(STORE.tel) ||
      body.includes(STORE.mobile) ||
      body.includes(STORE.naverMap);
    if (!hasContactAlready) {
      body = `${body}\n\n${buildAdminReplyStoreSignature()}`;
    }
  }

  return body;
}

/**
 * EUC-KR 기준 문자 바이트 수와 SMS/LMS 구분을 계산합니다.
 * - 한글·2바이트 문자: 2바이트, ASCII: 1바이트
 * - 90바이트 이하: SMS(단문), 초과: LMS(장문)
 */
export function getSmsByteInfo(text: string): SmsByteInfo {
  const normalized = text.replace(/\r\n?/g, "\n");
  let eucKrBytes = 0;

  for (const ch of normalized) {
    const code = ch.codePointAt(0) ?? 0;
    eucKrBytes += code <= 0x7f ? 1 : 2;
  }

  return {
    length: normalized.length,
    eucKrBytes,
    kind: eucKrBytes <= 90 ? "SMS" : "LMS",
  };
}

/**
 * 안드로이드(갤럭시 A53)·윈도우 '휴대폰과 연결'·iOS 모두 호환되는 sms: URI를 생성합니다.
 * - OS URI 길이 제한 보호를 위해 URL 쿼리 본문은 최대 1500자까지만 인코딩하고,
 *   전체 본문은 클립보드 복사로 함께 전달합니다.
 */
export function buildAdminReplySmsHref(
  phone?: string | null,
  smsBody?: string,
  userAgent?: string
): string | null {
  const normalizedPhone = normalizeCustomerSmsPhone(phone);
  if (!normalizedPhone) return null;

  const trimmedBody = (smsBody ?? "").trim();
  if (!trimmedBody) {
    return `sms:${normalizedPhone}`;
  }

  const safeBody =
    trimmedBody.length > 1500 ? `${trimmedBody.slice(0, 1497)}...` : trimmedBody;
  const isIos =
    typeof userAgent === "string" && /iPhone|iPad|iPod/i.test(userAgent);
  const separator = isIos ? "&" : "?";

  return `sms:${normalizedPhone}${separator}body=${encodeURIComponent(safeBody)}`;
}
