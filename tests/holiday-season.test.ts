import test from "node:test";
import assert from "node:assert/strict";
import {
  getHolidaySeasonTheme,
  isChristmasHolidaySeason,
  isNewYearHolidaySeason,
  parsePreviewSeasonParam,
} from "../lib/holiday-season";

test("holiday season runs Christmas through Dec 31 23:59:59 KST, switches to Red Sheep New Year Jan 1-10, and resets Jan 11", () => {
  const dec25 = Date.parse("2026-12-25T17:10:00+09:00");
  const dec31LastSec = Date.parse("2026-12-31T23:59:59+09:00");
  const jan1Start = Date.parse("2027-01-01T00:00:00+09:00");
  const jan10LastSec = Date.parse("2027-01-10T23:59:59+09:00");
  const jan11Start = Date.parse("2027-01-11T00:00:00+09:00");

  assert.equal(getHolidaySeasonTheme(dec25), "christmas");
  assert.equal(isChristmasHolidaySeason(dec25), true);
  assert.equal(isNewYearHolidaySeason(dec25), false);

  assert.equal(getHolidaySeasonTheme(dec31LastSec), "christmas");
  assert.equal(isChristmasHolidaySeason(dec31LastSec), true);

  assert.equal(getHolidaySeasonTheme(jan1Start), "new-year");
  assert.equal(isChristmasHolidaySeason(jan1Start), false);
  assert.equal(isNewYearHolidaySeason(jan1Start), true);

  assert.equal(getHolidaySeasonTheme(jan10LastSec), "new-year");
  assert.equal(isNewYearHolidaySeason(jan10LastSec), true);

  assert.equal(getHolidaySeasonTheme(jan11Start), "none");
  assert.equal(isChristmasHolidaySeason(jan11Start), false);
  assert.equal(isNewYearHolidaySeason(jan11Start), false);
});

test("parsePreviewSeasonParam parses valid preview overrides and ignores unknown values", () => {
  assert.equal(parsePreviewSeasonParam("?season=new-year"), "new-year");
  assert.equal(parsePreviewSeasonParam("?season=christmas"), "christmas");
  assert.equal(parsePreviewSeasonParam("?season=none"), "none");
  assert.equal(parsePreviewSeasonParam("?season=summer"), null);
  assert.equal(parsePreviewSeasonParam(""), null);
});
