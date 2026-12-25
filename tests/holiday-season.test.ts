import test from "node:test";
import assert from "node:assert/strict";
import {
  getHolidaySeasonTheme,
  isChristmasHolidaySeason,
  isNewYearHolidaySeason,
  parsePreviewSeasonParam,
} from "../lib/holiday-season";

test("holiday season runs Christmas through Dec 31 23:59:59 KST, switches to Red Sheep New Year on Jan 1, and resets Jan 2", () => {
  const dec25 = Date.parse("2026-12-25T17:10:00+09:00");
  const dec31LastSec = Date.parse("2026-12-31T23:59:59+09:00");
  const jan1Start = Date.parse("2027-01-01T00:00:00+09:00");
  const jan1LastSec = Date.parse("2027-01-01T23:59:59+09:00");
  const jan2Start = Date.parse("2027-01-02T00:00:00+09:00");

  assert.equal(getHolidaySeasonTheme(dec25), "christmas");
  assert.equal(isChristmasHolidaySeason(dec25), true);
  assert.equal(isNewYearHolidaySeason(dec25), false);

  assert.equal(getHolidaySeasonTheme(dec31LastSec), "christmas");
  assert.equal(isChristmasHolidaySeason(dec31LastSec), true);

  assert.equal(getHolidaySeasonTheme(jan1Start), "new-year");
  assert.equal(isChristmasHolidaySeason(jan1Start), false);
  assert.equal(isNewYearHolidaySeason(jan1Start), true);

  assert.equal(getHolidaySeasonTheme(jan1LastSec), "new-year");
  assert.equal(isNewYearHolidaySeason(jan1LastSec), true);

  assert.equal(getHolidaySeasonTheme(jan2Start), "none");
  assert.equal(isChristmasHolidaySeason(jan2Start), false);
  assert.equal(isNewYearHolidaySeason(jan2Start), false);
});

test("parsePreviewSeasonParam parses valid preview overrides and ignores unknown values", () => {
  assert.equal(parsePreviewSeasonParam("?season=new-year"), "new-year");
  assert.equal(parsePreviewSeasonParam("?season=christmas"), "christmas");
  assert.equal(parsePreviewSeasonParam("?season=none"), "none");
  assert.equal(parsePreviewSeasonParam("?season=summer"), null);
  assert.equal(parsePreviewSeasonParam(""), null);
});
