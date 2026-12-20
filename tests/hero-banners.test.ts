import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import assert from "node:assert/strict";
import {
  HERO_BANNER_SLIDES,
  HERO_DRAG_THRESHOLD_PX,
  clampBannerDragOffset,
  getWrappedBannerIndex,
  resolveBannerSwipeDelta,
  splitHeroHighlight,
} from "../lib/hero-banners";

test("기획전 히어로 배너는 6개 핵심 슬라이드로 구성되며 필수 필드와 헤더 톤이 채워져 있다", () => {
  assert.equal(HERO_BANNER_SLIDES.length, 6);
  const ids = new Set<string>();
  for (const slide of HERO_BANNER_SLIDES) {
    assert.ok(slide.id.length > 0);
    assert.ok(!ids.has(slide.id), `중복 슬라이드 ID: ${slide.id}`);
    ids.add(slide.id);
    assert.ok(slide.stepLabel.length > 0);
    assert.equal(slide.headlineLeadLines.length, 2);
    assert.ok(slide.headlineLeadLines[0].length > 0);
    assert.ok(slide.headlineLeadLines[1].length > 0);
    assert.ok(slide.headlineTop.length > 0);
    assert.ok(slide.headlineBottom.length > 0);
    assert.ok(slide.subtitle.length > 0);
    assert.ok(
      splitHeroHighlight(slide.headlineBottom, slide.headlineHighlight),
      `타이틀 강조 키워드 불일치: ${slide.id}`
    );
    assert.ok(
      splitHeroHighlight(slide.subtitle, slide.subtitleHighlight),
      `서브카피 강조 구문 불일치: ${slide.id}`
    );
    assert.ok(slide.ctaLabel.length > 0);
    assert.ok(slide.imageSrc.startsWith("/"));
    const assetPath = path.join(process.cwd(), "public", slide.imageSrc);
    assert.ok(
      fs.existsSync(assetPath) && fs.statSync(assetPath).size > 0,
      `히어로 배너 이미지 파일 누락 또는 빈 파일: ${slide.imageSrc}`
    );
    assert.ok(slide.headerTone === "light" || slide.headerTone === "dark");
  }
});

test("splitHeroHighlight는 텍스트 내 강조 구간을 정확히 분리하고 미일치 시 null을 반환한다", () => {
  assert.deepEqual(splitHeroHighlight("중고 에어컨 · 냉난방기", "에어컨"), {
    before: "중고 ",
    match: "에어컨",
    after: " · 냉난방기",
  });
  assert.equal(splitHeroHighlight("우리 집 중고가전", "없는단어"), null);
  assert.equal(splitHeroHighlight("우리 집 중고가전", ""), null);
});

test("getWrappedBannerIndex는 6개 슬라이드의 앞/뒤 순환 이동을 정확히 계산한다", () => {
  assert.equal(getWrappedBannerIndex(0, 1, 6), 1);
  assert.equal(getWrappedBannerIndex(5, 1, 6), 0);
  assert.equal(getWrappedBannerIndex(0, -1, 6), 5);
  assert.equal(getWrappedBannerIndex(2, -3, 6), 5);
  assert.equal(getWrappedBannerIndex(0, 1, 0), 0);
});

test("resolveBannerSwipeDelta는 드래그 거리 및 빠른 플릭 속도에 따라 슬라이드 방향을 판별한다", () => {
  assert.equal(resolveBannerSwipeDelta(-HERO_DRAG_THRESHOLD_PX, 300), 1);
  assert.equal(resolveBannerSwipeDelta(HERO_DRAG_THRESHOLD_PX, 300), -1);
  assert.equal(resolveBannerSwipeDelta(-20, 300), 0);
  assert.equal(resolveBannerSwipeDelta(32, 400), 0);
  assert.equal(resolveBannerSwipeDelta(-32, 60), 1);
  assert.equal(resolveBannerSwipeDelta(32, 60), -1);
});

test("clampBannerDragOffset은 부드러운 저항감과 최대 이동 한계를 유지한다", () => {
  assert.equal(clampBannerDragOffset(40, 180), 40);
  assert.equal(clampBannerDragOffset(-40, 180), -40);
  assert.equal(clampBannerDragOffset(600, 180), 180);
  assert.equal(clampBannerDragOffset(-600, 180), -180);
  const damped = clampBannerDragOffset(160, 180);
  assert.ok(damped > 117 && damped < 160);
});
