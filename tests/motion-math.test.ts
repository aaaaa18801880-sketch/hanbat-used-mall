import test from "node:test";
import assert from "node:assert/strict";
import {
  computePinnedRunwayProgress,
  computePinnedRunwayStep,
  computeScrollParallaxOffset,
  easeOutCubic,
} from "../lib/motion-math";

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
