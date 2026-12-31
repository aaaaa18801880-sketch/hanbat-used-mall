// 파일 경로: lib/holiday-season.ts
// 연말·신년 시즌 장식 단일 제어 모듈 (KST 기준 자동 전환)
// - 크리스마스 테마: ~ 2026년 12월 31일 23:59:59 (KST)
// - 2027 정미년 붉은 양의 해 신년 테마: 2027년 1월 1일 00:00:00 ~ 1월 10일 23:59:59 (KST)
// - 이후(2027년 1월 11일 00:00 ~): 기본 한밭중고전자 테마로 자동 복귀 (설날 별도 테마 예정)
// - 로컬 미리보기: URL 쿼리 `?season=new-year`, `?season=christmas`, `?season=none` 지원

import { useSyncExternalStore } from "react";

export type HolidaySeasonTheme = "christmas" | "new-year" | "none";

export const HOLIDAY_FORCE_DISABLED = false;
export const CHRISTMAS_SEASON_END_ISO = "2026-12-31T23:59:59+09:00";
export const NEW_YEAR_SEASON_START_ISO = "2027-01-01T00:00:00+09:00";
export const NEW_YEAR_SEASON_END_ISO = "2027-01-10T23:59:59+09:00";

const CHRISTMAS_SEASON_END_MS = Date.parse(CHRISTMAS_SEASON_END_ISO);
const NEW_YEAR_SEASON_START_MS = Date.parse(NEW_YEAR_SEASON_START_ISO);
const NEW_YEAR_SEASON_END_MS = Date.parse(NEW_YEAR_SEASON_END_ISO);

export function getHolidaySeasonTheme(
  nowMs: number = Date.now()
): HolidaySeasonTheme {
  if (HOLIDAY_FORCE_DISABLED) return "none";
  if (nowMs <= CHRISTMAS_SEASON_END_MS) return "christmas";
  if (nowMs >= NEW_YEAR_SEASON_START_MS && nowMs <= NEW_YEAR_SEASON_END_MS) {
    return "new-year";
  }
  return "none";
}

export function isChristmasHolidaySeason(nowMs: number = Date.now()): boolean {
  return getHolidaySeasonTheme(nowMs) === "christmas";
}

export function isNewYearHolidaySeason(nowMs: number = Date.now()): boolean {
  return getHolidaySeasonTheme(nowMs) === "new-year";
}

export function parsePreviewSeasonParam(
  search: string
): HolidaySeasonTheme | null {
  if (!search) return null;
  const params = new URLSearchParams(search);
  const raw = params.get("season")?.trim().toLowerCase();
  if (raw === "christmas" || raw === "new-year" || raw === "none") {
    return raw;
  }
  return null;
}

function subscribePopstate(onChange: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("popstate", onChange);
  return () => window.removeEventListener("popstate", onChange);
}

function getClientHolidaySnapshot(): HolidaySeasonTheme {
  if (typeof window !== "undefined") {
    const preview = parsePreviewSeasonParam(window.location.search);
    if (preview) return preview;
  }
  return getHolidaySeasonTheme();
}

function getServerHolidaySnapshot(): HolidaySeasonTheme {
  return getHolidaySeasonTheme();
}

/**
 * SSR 안전 + `?season=new-year` 즉시 미리보기 지원 시즌 훅
 */
export function useHolidaySeasonTheme(): HolidaySeasonTheme {
  return useSyncExternalStore(
    subscribePopstate,
    getClientHolidaySnapshot,
    getServerHolidaySnapshot
  );
}
