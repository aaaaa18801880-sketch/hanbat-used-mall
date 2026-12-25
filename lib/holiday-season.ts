// 파일 경로: lib/holiday-season.ts
// 크리스마스·연말 시즌 장식 단일 제어 모듈
// 2027년 1월 1일 23:59:59 (KST)까지 자동 적용되고 1월 2일 00:00부터 자동 해제됩니다.

export const HOLIDAY_FORCE_DISABLED = false;
export const HOLIDAY_SEASON_END_ISO = "2027-01-01T23:59:59+09:00";

const HOLIDAY_SEASON_END_MS = Date.parse(HOLIDAY_SEASON_END_ISO);

export function isChristmasHolidaySeason(nowMs: number = Date.now()): boolean {
  if (HOLIDAY_FORCE_DISABLED) return false;
  return nowMs <= HOLIDAY_SEASON_END_MS;
}
