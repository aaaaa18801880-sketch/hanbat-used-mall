import test from "node:test";
import assert from "node:assert/strict";
import {
  buildBreadcrumbJsonLd,
  buildBuybackServiceJsonLd,
  buildHomeFaqJsonLd,
  buildLlmsProcessMarkdown,
  buildOrganizationJsonLd,
  buildLocalBusinessJsonLd,
  buildStoreSameAsUrls,
  HOME_SCHEMA_FAQS,
} from "../lib/seo-schema";
import { STORE } from "../lib/site";
import { INFO_GUIDE_ARTICLES } from "../lib/info-guides";
import { buildGuideMetaDescription } from "../lib/guides/meta";

const BANNED_CLAIMS =
  /완전\s*분해|분해\s*세척|분해세척|120bar|24시간|고온\s*스팀|스팀\s*살균|UV|메거|절연\s*저항|시운전|계약조건별|계약\s*조건별/;

test("buildHomeFaqJsonLd returns valid FAQPage schema with SSOT facts and zero banned claims", () => {
  const faq = buildHomeFaqJsonLd();
  assert.equal(faq["@type"], "FAQPage");
  assert.equal(faq.mainEntity.length, HOME_SCHEMA_FAQS.length);
  assert.ok(faq.mainEntity.length >= 4);

  const serialized = JSON.stringify(faq);
  assert.ok(serialized.includes(STORE.name));
  assert.ok(serialized.includes("최대 8개월 무상보증"));
  assert.ok(serialized.includes("최대 4개월 무상보증"));
  assert.equal(BANNED_CLAIMS.test(serialized), false);
});

test("buildBreadcrumbJsonLd formats absolute URLs and sequential positions", () => {
  const bc = buildBreadcrumbJsonLd([
    { name: "홈", path: "/" },
    { name: "방문 매입", path: "/purchase" },
  ]);

  assert.equal(bc["@type"], "BreadcrumbList");
  assert.equal(bc.itemListElement.length, 2);
  assert.equal(bc.itemListElement[0].position, 1);
  assert.equal(bc.itemListElement[0].item, `${STORE.url}/`);
  assert.equal(bc.itemListElement[1].position, 2);
  assert.equal(bc.itemListElement[1].item, `${STORE.url}/purchase`);
});

test("buildBuybackServiceJsonLd references STORE localbusiness and buyback artwork", () => {
  const service = buildBuybackServiceJsonLd();
  assert.equal(service["@type"], "Service");
  assert.equal(service.url, `${STORE.url}/purchase`);
  assert.equal(service.provider.telephone, STORE.tel);
  assert.equal(service.image, `${STORE.url}/images/guide/buyback-appraisal.jpg`);
  assert.equal(BANNED_CLAIMS.test(JSON.stringify(service)), false);
});

test("buildLlmsProcessMarkdown exposes authentic 4-step workflow without AI slop", () => {
  const md = buildLlmsProcessMarkdown();
  assert.ok(md.includes("1. **현장 확인·입고"));
  assert.ok(md.includes("2. **고압세척·위생 정리"));
  assert.ok(md.includes("3. **배송 전 작동 점검"));
  assert.ok(md.includes("4. **직배송·설치·A/S"));
  assert.equal(BANNED_CLAIMS.test(md), false);
});

test("buildStoreSameAsUrls includes KakaoMap and conditionally accepts https Google/Bing map URLs", () => {
  const prevGoogle = process.env.NEXT_PUBLIC_GOOGLE_MAP_URL;
  const prevBing = process.env.NEXT_PUBLIC_BING_PLACES_URL;
  try {
    delete process.env.NEXT_PUBLIC_GOOGLE_MAP_URL;
    delete process.env.NEXT_PUBLIC_BING_PLACES_URL;
    const base = buildStoreSameAsUrls();
    assert.ok(base.includes(`https://map.kakao.com/link/map/${STORE.kakaoPlaceId}`));
    assert.ok(base.includes(STORE.naverMap));
    assert.ok(base.includes(STORE.daangnLocalProfile));
    assert.deepEqual(buildOrganizationJsonLd().sameAs, base);
    assert.deepEqual(buildLocalBusinessJsonLd().sameAs, base);

    process.env.NEXT_PUBLIC_GOOGLE_MAP_URL = "https://maps.app.goo.gl/example";
    process.env.NEXT_PUBLIC_BING_PLACES_URL = "javascript:alert(1)";
    const expanded = buildStoreSameAsUrls();
    assert.ok(expanded.includes("https://maps.app.goo.gl/example"));
    assert.equal(expanded.includes("javascript:alert(1)"), false);
  } finally {
    if (prevGoogle === undefined) delete process.env.NEXT_PUBLIC_GOOGLE_MAP_URL;
    else process.env.NEXT_PUBLIC_GOOGLE_MAP_URL = prevGoogle;
    if (prevBing === undefined) delete process.env.NEXT_PUBLIC_BING_PLACES_URL;
    else process.env.NEXT_PUBLIC_BING_PLACES_URL = prevBing;
  }
});

test("buildGuideMetaDescription produces 120-158 char Bing/SEO-safe descriptions for all 70 guides", () => {
  const GUIDE_BANNED_PROCESS_CLAIMS =
    /완전\s*분해|120bar|24시간\s*시운전|고온\s*스팀|스팀\s*살균|\bUV\b|메거|절연\s*저항|계약\s*조건별/;
  for (const article of INFO_GUIDE_ARTICLES) {
    const desc = buildGuideMetaDescription(article);
    assert.ok(
      desc.length >= 120 && desc.length <= 158,
      `${article.slug} meta description length out of range: ${desc.length} (${desc})`
    );
    assert.equal(
      GUIDE_BANNED_PROCESS_CLAIMS.test(desc),
      false,
      `${article.slug} contains banned claim: ${desc}`
    );
  }
});
