import test from "node:test";
import assert from "node:assert/strict";
import {
  getHolidaySeasonTheme,
  isChristmasHolidaySeason,
  isNewYearHolidaySeason,
  isSeollalHolidaySeason,
  parsePreviewSeasonParam,
} from "../lib/holiday-season";

test("holiday season runs Christmas through Dec 31 23:59:59 KST, New Year Jan 1-10, Seollal Feb 1-9, and resets between/after", () => {
  const dec25 = Date.parse("2026-12-25T17:10:00+09:00");
  const dec31LastSec = Date.parse("2026-12-31T23:59:59+09:00");
  const jan1Start = Date.parse("2027-01-01T00:00:00+09:00");
  const jan10LastSec = Date.parse("2027-01-10T23:59:59+09:00");
  const jan11Start = Date.parse("2027-01-11T00:00:00+09:00");
  const jan31LastSec = Date.parse("2027-01-31T23:59:59+09:00");
  const feb1Start = Date.parse("2027-02-01T00:00:00+09:00");
  const feb7Seollal = Date.parse("2027-02-07T12:00:00+09:00");
  const feb9LastSec = Date.parse("2027-02-09T23:59:59+09:00");
  const feb10Start = Date.parse("2027-02-10T00:00:00+09:00");

  assert.equal(getHolidaySeasonTheme(dec25), "christmas");
  assert.equal(isChristmasHolidaySeason(dec25), true);
  assert.equal(isNewYearHolidaySeason(dec25), false);
  assert.equal(isSeollalHolidaySeason(dec25), false);

  assert.equal(getHolidaySeasonTheme(dec31LastSec), "christmas");
  assert.equal(isChristmasHolidaySeason(dec31LastSec), true);

  assert.equal(getHolidaySeasonTheme(jan1Start), "new-year");
  assert.equal(isChristmasHolidaySeason(jan1Start), false);
  assert.equal(isNewYearHolidaySeason(jan1Start), true);
  assert.equal(isSeollalHolidaySeason(jan1Start), false);

  assert.equal(getHolidaySeasonTheme(jan10LastSec), "new-year");
  assert.equal(isNewYearHolidaySeason(jan10LastSec), true);

  assert.equal(getHolidaySeasonTheme(jan11Start), "none");
  assert.equal(isChristmasHolidaySeason(jan11Start), false);
  assert.equal(isNewYearHolidaySeason(jan11Start), false);
  assert.equal(isSeollalHolidaySeason(jan11Start), false);

  assert.equal(getHolidaySeasonTheme(jan31LastSec), "none");
  assert.equal(isSeollalHolidaySeason(jan31LastSec), false);

  assert.equal(getHolidaySeasonTheme(feb1Start), "seollal");
  assert.equal(isChristmasHolidaySeason(feb1Start), false);
  assert.equal(isNewYearHolidaySeason(feb1Start), false);
  assert.equal(isSeollalHolidaySeason(feb1Start), true);

  assert.equal(getHolidaySeasonTheme(feb7Seollal), "seollal");
  assert.equal(isSeollalHolidaySeason(feb7Seollal), true);

  assert.equal(getHolidaySeasonTheme(feb9LastSec), "seollal");
  assert.equal(isSeollalHolidaySeason(feb9LastSec), true);

  assert.equal(getHolidaySeasonTheme(feb10Start), "none");
  assert.equal(isChristmasHolidaySeason(feb10Start), false);
  assert.equal(isNewYearHolidaySeason(feb10Start), false);
  assert.equal(isSeollalHolidaySeason(feb10Start), false);
});

test("parsePreviewSeasonParam parses valid preview overrides and ignores unknown values", () => {
  assert.equal(parsePreviewSeasonParam("?season=new-year"), "new-year");
  assert.equal(parsePreviewSeasonParam("?season=christmas"), "christmas");
  assert.equal(parsePreviewSeasonParam("?season=seollal"), "seollal");
  assert.equal(parsePreviewSeasonParam("?season=none"), "none");
  assert.equal(parsePreviewSeasonParam("?season=summer"), null);
  assert.equal(parsePreviewSeasonParam(""), null);
});
