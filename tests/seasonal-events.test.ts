import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import assert from "node:assert/strict";
import {
  CONSULTATION_STEPS,
  SEASON_SLUGS,
  SEASONAL_EVENTS,
  buildActiveSeasonRedirectPath,
  buildScenarioInquiryPayload,
  extractCampaignAttribution,
  getCurrentSeasonSlug,
  getSeasonalEvent,
  getSeasonalScenario,
  isSeasonSlug,
} from "../lib/seasonal-events";

const ROOT = process.cwd();

test("all 4 seasonal event configs exist, have 3 consultation scenarios, and reference real WebP hero assets", () => {
  assert.deepEqual([...SEASON_SLUGS], ["spring", "summer", "autumn", "winter"]);
  assert.equal(isSeasonSlug("SUMMER"), true);
  assert.equal(isSeasonSlug("invalid"), false);
  assert.equal(getSeasonalEvent("invalid"), null);
  assert.equal(CONSULTATION_STEPS.length, 3);

  for (const slug of SEASON_SLUGS) {
    const cfg = getSeasonalEvent(slug);
    assert.ok(cfg, `Missing seasonal config for ${slug}`);
    assert.equal(cfg.slug, slug);
    assert.equal(cfg.scenarios.length, 3, `${slug} should define 3 consultation scenarios`);
    assert.ok(cfg.subcopy.length <= 75, `${slug} subcopy should stay concise (1 line)`);
    assert.ok(!cfg.seoTitle.includes("한밭중고전자"), "seoTitle should not duplicate layout title template");

    for (const scenario of cfg.scenarios) {
      assert.ok(scenario.label.length > 0);
      assert.ok(scenario.recommendedItem.length > 0);
      assert.ok(scenario.checklist.length >= 2, `${slug}/${scenario.id} needs practical checklist items`);
      assert.ok(scenario.galleryHref.startsWith("/gallery"), `${slug}/${scenario.id} should link to /gallery`);
    }

    assert.ok(cfg.heroImageSrc.endsWith(".webp"), `${slug} hero asset must be WebP: ${cfg.heroImageSrc}`);
    const abs = path.join(ROOT, "public", cfg.heroImageSrc);
    assert.ok(fs.existsSync(abs) && fs.statSync(abs).size > 0, `Missing asset: ${cfg.heroImageSrc}`);
  }
});

test("getCurrentSeasonSlug maps every KST calendar month (1..12) cleanly to spring/summer/autumn/winter", () => {
  const expectedByMonth: Record<number, string> = {
    1: "winter",
    2: "spring",
    3: "spring",
    4: "spring",
    5: "summer",
    6: "summer",
    7: "summer",
    8: "summer",
    9: "autumn",
    10: "autumn",
    11: "autumn",
    12: "winter",
  };

  for (const [monthStr, expected] of Object.entries(expectedByMonth)) {
    const month = Number(monthStr);
    // 15일 정오 KST (= 03:00 UTC)
    const sampleDate = new Date(Date.UTC(2026, month - 1, 15, 3, 0, 0));
    assert.equal(
      getCurrentSeasonSlug(sampleDate),
      expected,
      `KST month ${month} should map to ${expected}`
    );
  }
});

test("buildActiveSeasonRedirectPath redirects to active season while preserving UTM query parameters", () => {
  assert.equal(buildActiveSeasonRedirectPath("winter"), "/event/winter");
  assert.equal(
    buildActiveSeasonRedirectPath("winter", {}),
    "/event/winter"
  );
  assert.equal(
    buildActiveSeasonRedirectPath("winter", {
      utm_source: "naver",
      utm_medium: "cpc",
      utm_campaign: "winter_2026",
      empty: "",
      missing: undefined,
    }),
    "/event/winter?utm_source=naver&utm_medium=cpc&utm_campaign=winter_2026"
  );
  assert.equal(
    buildActiveSeasonRedirectPath("spring", {
      tag: ["a", "b"],
    }),
    "/event/spring?tag=a&tag=b"
  );
});

test("getSeasonalScenario resolves matching scenario or falls back to the first, and builds quick-inquiry payload", () => {
  const winter = SEASONAL_EVENTS.winter;
  const largeShop = getSeasonalScenario(winter, "large-shop");
  assert.equal(largeShop.id, "large-shop");

  const fallback = getSeasonalScenario(winter, "unknown-id");
  assert.equal(fallback.id, winter.scenarios[0].id);

  const payload = buildScenarioInquiryPayload(winter, largeShop);
  assert.ok(payload.productTitle.includes("겨울"));
  assert.ok(payload.productTitle.includes(largeShop.label));
  assert.equal(payload.category, "에어컨/냉난방기");
  assert.ok(payload.envNote.includes(largeShop.capacityGuide));
});

test("extractCampaignAttribution parses UTM parameters and provides clean defaults", () => {
  const withUtm = extractCampaignAttribution(
    "summer",
    "?utm_source=naver&utm_medium=cpc&utm_campaign=summer_aircon_2026&utm_term=대전중고에어컨"
  );
  assert.deepEqual(withUtm, {
    season: "summer",
    utm_source: "naver",
    utm_medium: "cpc",
    utm_campaign: "summer_aircon_2026",
    utm_term: "대전중고에어컨",
    utm_content: "",
  });

  const fallback = extractCampaignAttribution("spring", "");
  assert.equal(fallback.utm_source, "direct");
  assert.equal(fallback.utm_medium, "organic");
  assert.equal(fallback.utm_campaign, "season_spring");
});
