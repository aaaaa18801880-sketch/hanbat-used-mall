import test from "node:test";
import assert from "node:assert/strict";
import {
  VISIT_DAY_OPTIONS,
  VISIT_TIME_SLOT_OPTIONS,
  VISIT_FLEXIBLE_SLOT_OPTION,
  formatVisitScheduleLabel,
  getRecommendedVisitSchedule,
  getVisitDayOption,
  getVisitTimeSlotOption,
} from "../lib/visit-schedule";
import { buildShowroomVisitSmsBody } from "../lib/site";

test("VISIT_DAY_OPTIONS and VISIT_TIME_SLOT_OPTIONS partition day and operating hours cleanly", () => {
  assert.deepEqual(
    VISIT_DAY_OPTIONS.map((d) => d.id),
    ["today", "tomorrow", "weekend"]
  );
  assert.deepEqual(
    VISIT_TIME_SLOT_OPTIONS.map((s) => s.id),
    ["morning", "afternoon", "late-afternoon", "evening"]
  );
  assert.equal(VISIT_TIME_SLOT_OPTIONS[0].range, "09:00~12:00");
  assert.equal(VISIT_TIME_SLOT_OPTIONS[3].range, "17:30~19:00");
  assert.equal(VISIT_FLEXIBLE_SLOT_OPTION.id, "flexible");
});

test("formatVisitScheduleLabel formats structured day and time window for SMS booking", () => {
  const label = formatVisitScheduleLabel("today", "afternoon");
  assert.equal(label, "오늘 방문 · 이른 오후 (12:00~15:00)");

  const flexibleLabel = formatVisitScheduleLabel("weekend", "flexible");
  assert.equal(flexibleLabel, "주말 · 기타 · 시간 협의 (전화·카톡 조율)");

  const sms = buildShowroomVisitSmsBody({ visitTime: label });
  assert.ok(sms.includes(label));
});

test("getRecommendedVisitSchedule selects sensible day and slot by hour", () => {
  assert.deepEqual(getRecommendedVisitSchedule(9), {
    dayId: "today",
    slotId: "morning",
  });
  assert.deepEqual(getRecommendedVisitSchedule(13), {
    dayId: "today",
    slotId: "afternoon",
  });
  assert.deepEqual(getRecommendedVisitSchedule(16), {
    dayId: "today",
    slotId: "late-afternoon",
  });
  assert.deepEqual(getRecommendedVisitSchedule(18), {
    dayId: "today",
    slotId: "evening",
  });
  assert.deepEqual(getRecommendedVisitSchedule(20), {
    dayId: "tomorrow",
    slotId: "morning",
  });
  assert.deepEqual(getRecommendedVisitSchedule(undefined), {
    dayId: "today",
    slotId: "afternoon",
  });
});

test("option getters resolve valid IDs cleanly", () => {
  assert.equal(getVisitDayOption("tomorrow").label, "내일 방문");
  assert.equal(getVisitTimeSlotOption("evening").label, "저녁");
  assert.equal(getVisitTimeSlotOption("flexible").label, "시간 협의");
});
