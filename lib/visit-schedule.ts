// 파일 경로: lib/visit-schedule.ts
// 직영 쇼룸 방문 날짜·시간대 분할 선택 단일 출처 (SSOT)

export type VisitDayId = "today" | "tomorrow" | "weekend";

export type VisitTimeSlotId =
  | "morning"
  | "afternoon"
  | "late-afternoon"
  | "evening"
  | "flexible";

export interface VisitDayOption {
  id: VisitDayId;
  label: string;
  hint: string;
}

export interface VisitTimeSlotOption {
  id: VisitTimeSlotId;
  label: string;
  range: string;
  note: string;
}

export const VISIT_DAY_OPTIONS: readonly VisitDayOption[] = [
  { id: "today", label: "오늘 방문", hint: "당일 실물 확인" },
  { id: "tomorrow", label: "내일 방문", hint: "익일 우선 안내" },
  { id: "weekend", label: "주말 · 기타", hint: "일정 별도 협의" },
] as const;

export const VISIT_TIME_SLOT_OPTIONS: readonly VisitTimeSlotOption[] = [
  { id: "morning", label: "오전", range: "09:00~12:00", note: "여유 관람" },
  {
    id: "afternoon",
    label: "이른 오후",
    range: "12:00~15:00",
    note: "점심 이후",
  },
  {
    id: "late-afternoon",
    label: "늦은 오후",
    range: "15:00~17:30",
    note: "오후 방문",
  },
  { id: "evening", label: "저녁", range: "17:30~19:00", note: "퇴근 후" },
] as const;

export const VISIT_FLEXIBLE_SLOT_OPTION: VisitTimeSlotOption = {
  id: "flexible",
  label: "시간 협의",
  range: "전화·카톡 조율",
  note: "일요일·유동 일정",
};

export function getVisitDayOption(dayId: VisitDayId): VisitDayOption {
  return (
    VISIT_DAY_OPTIONS.find((item) => item.id === dayId) ?? VISIT_DAY_OPTIONS[0]
  );
}

export function getVisitTimeSlotOption(
  slotId: VisitTimeSlotId
): VisitTimeSlotOption {
  if (slotId === VISIT_FLEXIBLE_SLOT_OPTION.id) {
    return VISIT_FLEXIBLE_SLOT_OPTION;
  }
  return (
    VISIT_TIME_SLOT_OPTIONS.find((item) => item.id === slotId) ??
    VISIT_TIME_SLOT_OPTIONS[1]
  );
}

/**
 * 선택한 방문 날짜 + 시간대를 문자/카톡 예약 문구용 라벨로 조합합니다.
 */
export function formatVisitScheduleLabel(
  dayId: VisitDayId,
  slotId: VisitTimeSlotId
): string {
  const day = getVisitDayOption(dayId);
  const slot = getVisitTimeSlotOption(slotId);
  return `${day.label} · ${slot.label} (${slot.range})`;
}

/**
 * 현재 시각(0~23시)에 맞춰 기본 방문 날짜·시간대를 제안합니다.
 */
export function getRecommendedVisitSchedule(hour?: number): {
  dayId: VisitDayId;
  slotId: VisitTimeSlotId;
} {
  if (typeof hour !== "number" || Number.isNaN(hour)) {
    return { dayId: "today", slotId: "afternoon" };
  }
  if (hour < 11) {
    return { dayId: "today", slotId: "morning" };
  }
  if (hour < 14) {
    return { dayId: "today", slotId: "afternoon" };
  }
  if (hour < 17) {
    return { dayId: "today", slotId: "late-afternoon" };
  }
  if (hour < 19) {
    return { dayId: "today", slotId: "evening" };
  }
  return { dayId: "tomorrow", slotId: "morning" };
}
