import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import assert from "node:assert/strict";
import {
  KARROT_PIXEL_ALLOWED_EVENTS,
  generatePromoPostText,
  mapEventToKarrotPixel,
  type AnalyticsEventName,
} from "../lib/site";
import {
  appendPreservedTrackingQuery,
  formatAttributionSummary,
  sanitizeAttributionSummary,
} from "../lib/attribution";
import { buildTelegramInquiryText } from "../lib/server-notifications";

const ROOT = process.cwd();

test("mapEventToKarrotPixel emits only verified karrot-pixel.js v0.8.1 standard events and blocks invalid names", () => {
  const allowed = new Set<string>(KARROT_PIXEL_ALLOWED_EVENTS);
  assert.equal(allowed.size, 9);
  assert.equal(allowed.has("Search"), false);

  const sampleEvents: AnalyticsEventName[] = [
    "view_item",
    "search_products",
    "add_to_quote_basket",
    "click_tel_consult",
    "click_kakao_consult",
    "click_sms_consult",
    "begin_buyback_inquiry",
    "submit_inquiry_success",
    "filter_gallery",
  ];

  for (const ev of sampleEvents) {
    const mapped = mapEventToKarrotPixel(ev);
    if (mapped !== null) {
      assert.ok(allowed.has(mapped), `${ev} mapped to disallowed Karrot event ${mapped}`);
    }
  }

  assert.equal(mapEventToKarrotPixel("view_item"), "ViewContent");
  assert.equal(mapEventToKarrotPixel("add_to_quote_basket"), "AddToCart");
  assert.equal(mapEventToKarrotPixel("submit_inquiry_success"), "SubmitApplication");
  assert.equal(mapEventToKarrotPixel("click_tel_consult"), "Lead");
  assert.equal(mapEventToKarrotPixel("search_products"), null);
});

test("next.config.ts CSP allows all 3 required Karrot Pixel hosts (script, collect, event config)", () => {
  const cfg = fs.readFileSync(path.join(ROOT, "next.config.ts"), "utf8");
  assert.ok(cfg.includes("https://karrot-pixel.business.daangn.com"));
  assert.ok(cfg.includes("https://collect.daangn.com"));
  assert.ok(cfg.includes("https://karrot-dsp-conversion-event.daangn.com"));
});

test("attribution helpers preserve utm_* + kmckid queries and format safe Telegram summaries", () => {
  const redirected = appendPreservedTrackingQuery(
    "/purchase",
    "?utm_source=daangn&utm_medium=sa&utm_campaign=buyback&kmckid=abc123&ignored=1"
  );
  assert.equal(
    redirected,
    "/purchase?utm_source=daangn&utm_medium=sa&utm_campaign=buyback&kmckid=abc123"
  );

  const summary = formatAttributionSummary({
    utmSource: "daangn",
    utmMedium: "sa",
    utmCampaign: "buyback",
    kmckid: "abc123",
    landingPath: "/purchase",
  });
  assert.equal(summary, "daangn / sa / buyback · 당근클릭(kmckid) (/purchase)");

  const sanitized = sanitizeAttributionSummary("daangn\n<script>alert(1)</script>");
  assert.equal(sanitized?.includes("<"), false);
  assert.equal(sanitized?.includes("\n"), false);

  const tgText = buildTelegramInquiryText({
    name: "홍길동",
    phone: "010-1234-5678",
    type: "내 물건 팔기",
    title: "에어컨 매입 문의",
    description: "테스트",
    attribution: summary,
  });
  assert.ok(tgText.includes("• 유입경로: daangn / sa / buyback"));
});

test("generatePromoPostText supports daangn channel mode with UTM and without Naver Cafe leak", () => {
  const daangnPost = generatePromoPostText(
    {
      id: "550e8400-e29b-41d4-a716-446655440000",
      title: "LG 휘센 18평 스탠드 에어컨",
      category: "에어컨/냉난방기",
      price: 550000,
      status: "판매중",
    },
    { channel: "daangn" }
  );

  assert.ok(
    daangnPost.includes(
      "https://hanbatmall.com/550e8400-e29b-41d4-a716-446655440000?utm_source=daangn&utm_medium=bizprofile&utm_campaign=product_post"
    )
  );
  assert.equal(daangnPost.includes("cafe.naver.com"), false);
});
