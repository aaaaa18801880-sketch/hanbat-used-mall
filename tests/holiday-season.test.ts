import test from "node:test";
import assert from "node:assert/strict";
import { isChristmasHolidaySeason } from "../lib/holiday-season";

test("isChristmasHolidaySeason stays active through Jan 1, 2027 23:59:59 KST and auto-expires on Jan 2", () => {
  assert.equal(
    isChristmasHolidaySeason(Date.parse("2026-12-25T16:45:00+09:00")),
    true
  );
  assert.equal(
    isChristmasHolidaySeason(Date.parse("2027-01-01T23:59:59+09:00")),
    true
  );
  assert.equal(
    isChristmasHolidaySeason(Date.parse("2027-01-02T00:00:00+09:00")),
    false
  );
});
