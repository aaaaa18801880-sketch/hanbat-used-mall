import test from "node:test";
import assert from "node:assert/strict";
import {
  resolveSwipeDirection,
  wrapGalleryIndex,
} from "../lib/gallery-gesture";

test("wrapGalleryIndex wraps cleanly forward, backward, and on single-item galleries", () => {
  assert.equal(wrapGalleryIndex(0, -1, 4), 3);
  assert.equal(wrapGalleryIndex(3, 1, 4), 0);
  assert.equal(wrapGalleryIndex(1, 2, 4), 3);
  assert.equal(wrapGalleryIndex(0, 1, 1), 0);
  assert.equal(wrapGalleryIndex(0, 1, 0), 0);
});

test("resolveSwipeDirection detects deliberate horizontal swipes and ignores vertical scroll", () => {
  assert.equal(resolveSwipeDirection(-80, 10), 1);
  assert.equal(resolveSwipeDirection(75, -12), -1);
  assert.equal(resolveSwipeDirection(-25, 0), 0);
  assert.equal(resolveSwipeDirection(-60, 70), 0);
  assert.equal(resolveSwipeDirection(50, 50), 0);
});
