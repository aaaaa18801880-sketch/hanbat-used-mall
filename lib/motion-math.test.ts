import test from "node:test";
import assert from "node:assert/strict";
import {
  computeActiveStickyStep,
  computeHorizontalSlideOffset,
  computePinnedRunwayProgress,
  computePinnedRunwayStep,
  computeScrollParallaxOffset,
  computeVerticalSlideOffset,
  easeOutCubic,
} from "./motion-math";

test("easeOutCubic clamps boundaries and decelerates monotonically", () => {
  assert.equal(easeOutCubic(-0.2), 0);
  assert.equal(easeOutCubic(0), 0);
  assert.equal(easeOutCubic(1), 1);
  assert.equal(easeOutCubic(1.5), 1);
  assert.ok(easeOutCubic(0.5) > 0.8);
  assert.ok(easeOutCubic(0.25) < easeOutCubic(0.5));
});

test("computeScrollParallaxOffset clamps within hero bounds", () => {
  assert.equal(computeScrollParallaxOffset(0, 700, 52), 0);
  assert.equal(computeScrollParallaxOffset(-40, 700, 52), 0);
  assert.equal(computeScrollParallaxOffset(350, 700, 52), 26);
  assert.equal(computeScrollParallaxOffset(700, 700, 52), 52);
  assert.equal(computeScrollParallaxOffset(1400, 700, 52), 52);
  assert.equal(computeScrollParallaxOffset(200, 0, 52), 0);
});

test("computeActiveStickyStep picks the step closest to viewport focus line", () => {
  const centers = [120, 420, 720, 1020];
  assert.equal(computeActiveStickyStep(centers, 100), 0);
  assert.equal(computeActiveStickyStep(centers, 380), 1);
  assert.equal(computeActiveStickyStep(centers, 700), 2);
  assert.equal(computeActiveStickyStep(centers, 980), 3);
  assert.equal(computeActiveStickyStep([], 300), 0);
});

test("computePinnedRunwayProgress and Step map scroll travel across all 4 steps without clipping", () => {
  // runwayHeight=2400, stickyHeight=700 => travel=1700, stickyTopPx=76
  assert.equal(computePinnedRunwayProgress(200, 2400, 700, 76), 0);
  assert.equal(computePinnedRunwayProgress(76, 2400, 700, 76), 0);
  assert.equal(computePinnedRunwayProgress(76 - 850, 2400, 700, 76), 0.5);
  assert.equal(computePinnedRunwayProgress(76 - 1700, 2400, 700, 76), 1);
  assert.equal(computePinnedRunwayProgress(-2500, 2400, 700, 76), 1);

  assert.equal(computePinnedRunwayStep(0, 4), 0);
  assert.equal(computePinnedRunwayStep(0.24, 4), 0);
  assert.equal(computePinnedRunwayStep(0.26, 4), 1);
  assert.equal(computePinnedRunwayStep(0.51, 4), 2);
  assert.equal(computePinnedRunwayStep(0.76, 4), 3);
  assert.equal(computePinnedRunwayStep(1, 4), 3);
});

test("computeHorizontalSlideOffset aligns first and last slides flush within viewport without empty margins", () => {
  // viewportWidth=1136, slideWidth=800, 4 slides, gap=20 => totalTrack=3260, maxTravel=2124
  assert.equal(computeHorizontalSlideOffset(0, 1136, 800, 4, 20), 0);
  assert.equal(computeHorizontalSlideOffset(-0.5, 1136, 800, 4, 20), 0);
  assert.equal(computeHorizontalSlideOffset(0.5, 1136, 800, 4, 20), 1062);
  assert.equal(computeHorizontalSlideOffset(1, 1136, 800, 4, 20), 2124);
  assert.equal(computeHorizontalSlideOffset(1.4, 1136, 800, 4, 20), 2124);
});

test("computeVerticalSlideOffset moves stacked vertical slides cleanly from step 1 to step 4", () => {
  // slideHeight=560, 4 slides, gap=20 => maxTravel = 3 * 580 = 1740
  assert.equal(computeVerticalSlideOffset(0, 560, 4, 20), 0);
  assert.equal(computeVerticalSlideOffset(1 / 3, 560, 4, 20), 580);
  assert.equal(computeVerticalSlideOffset(2 / 3, 560, 4, 20), 1160);
  assert.equal(computeVerticalSlideOffset(1, 560, 4, 20), 1740);
  assert.equal(computeVerticalSlideOffset(1.5, 560, 4, 20), 1740);
});
