import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { INFO_GUIDE_ARTICLES, getInfoGuideBySlug } from "../lib/info-guides";
import { getGuideConversionContext } from "../lib/guides/conversion";
import {
  GUIDE_BOARD_OG_IMAGE_SRC,
  resolveGuideThumbnail,
} from "../lib/guides/thumbnails";
import {
  MAX_GUIDE_IMAGE_RETRY_STEP,
  buildDirectStaticImageUrl,
  resolveGuideImageAttempt,
} from "../lib/guides/image-retry";
import { getCategoryWarrantyInfo } from "../lib/site";

test("getGuideConversionContext routes buyback/closure guides to /purchase#purchase-form", () => {
  const buybackGuide = getInfoGuideBySlug("appliance-buyback-no-deduction-guide");
  assert.ok(buybackGuide, "buyback guide must exist");

  const ctx = getGuideConversionContext(buybackGuide);
  assert.equal(ctx.intent, "sell");
  assert.equal(ctx.primaryCta.href, "/purchase#purchase-form");
  assert.equal(ctx.mobilePrimaryHref, "/purchase#purchase-form");
  assert.equal(ctx.mobilePrimaryLabel, "매입 신청");
});

test("getGuideConversionContext attaches SSOT aircon warranty to aircon guides", () => {
  const airconGuide = getInfoGuideBySlug("aircon-pyeong-sizing-cafe-restaurant");
  assert.ok(airconGuide, "aircon guide must exist");

  const ctx = getGuideConversionContext(airconGuide);
  assert.equal(ctx.intent, "buy");
  assert.equal(ctx.primaryCategory, "에어컨/냉난방기");
  assert.ok(ctx.bottomDescription.includes(getCategoryWarrantyInfo("에어컨/냉난방기").compactLabel));
  assert.equal(ctx.mobilePrimaryHref, "#guide-recommended-products");
});

test("getGuideConversionContext routes one-room set & tax invoice guides to tailored conversion flows", () => {
  const setGuide = getInfoGuideBySlug("one-room-used-appliance-set-guide");
  assert.ok(setGuide, "one-room set guide must exist");
  const setCtx = getGuideConversionContext(setGuide);
  assert.equal(setCtx.intent, "buy");
  assert.equal(setCtx.midBarActionHref, "/quote");
  assert.equal(setCtx.primaryCta.href, "/quote");

  const taxGuide = getInfoGuideBySlug("used-appliance-tax-invoice-vat-guide");
  assert.ok(taxGuide, "tax invoice guide must exist");
  const taxCtx = getGuideConversionContext(taxGuide);
  assert.equal(taxCtx.intent, "buy");
  assert.equal(taxCtx.primaryCategory, "업소용기기");
  assert.equal(taxCtx.midBarActionHref, "/inquiry?write=1&type=bulk");
});

test("all 72 guide articles have unique existing main photos, WebP thumbs, 1:1 squares, 1200x630 OG cards, and zero orphans", async () => {
  assert.equal(INFO_GUIDE_ARTICLES.length, 72);
  const banned = /분해세척|분해 세척|24시간|부하 시운전|UV|고온스팀/;
  const seenSrcs = new Set<string>();
  const seenHashes = new Map<string, string>();
  const expectedPhotos = new Set<string>();
  const expectedThumbs = new Set<string>();
  const expectedSquares = new Set<string>();
  const expectedOgs = new Set<string>(["guide-board.jpg"]);

  for (const article of INFO_GUIDE_ARTICLES) {
    const ctx = getGuideConversionContext(article);
    const thumb = resolveGuideThumbnail(article);

    assert.ok(ctx.eyebrow.length > 0, `eyebrow missing for ${article.slug}`);
    assert.ok(ctx.midBarTitle.length > 0, `midBarTitle missing for ${article.slug}`);
    assert.ok(ctx.midBarActionHref.startsWith("/"), `invalid midBarActionHref for ${article.slug}`);
    assert.ok(ctx.primaryCta.href.startsWith("/"), `invalid primaryCta href for ${article.slug}`);
    assert.ok(ctx.secondaryCta.href.startsWith("/"), `invalid secondaryCta href for ${article.slug}`);
    assert.equal(
      thumb.src,
      `/images/guide/photos/${article.slug}.jpg`,
      `expected unique photo path for ${article.slug}`
    );
    assert.equal(thumb.thumb400Src, `/images/guide/thumbs/${article.slug}-400w.webp`);
    assert.equal(thumb.thumb760Src, `/images/guide/thumbs/${article.slug}-760w.webp`);
    assert.equal(thumb.squareSrc, `/images/guide/square/${article.slug}-800.jpg`);
    assert.equal(thumb.ogSrc, `/images/guide/og/${article.slug}.jpg`);
    assert.ok(thumb.kind === "photo" || thumb.kind === "diagram");
    assert.ok(!seenSrcs.has(thumb.src), `duplicate thumbnail ${thumb.src} on ${article.slug}`);
    seenSrcs.add(thumb.src);

    expectedPhotos.add(`${article.slug}.jpg`);
    expectedThumbs.add(`${article.slug}-400w.webp`);
    expectedThumbs.add(`${article.slug}-760w.webp`);
    expectedSquares.add(`${article.slug}-800.jpg`);
    expectedOgs.add(`${article.slug}.jpg`);

    const diskPath = path.join(process.cwd(), "public", thumb.src.replace(/^\//, ""));
    assert.ok(fs.existsSync(diskPath), `missing guide photo on disk: ${diskPath}`);
    const fileBuf = fs.readFileSync(diskPath);
    assert.ok(fileBuf.length > 10_000, `guide photo too small (${fileBuf.length}B): ${diskPath}`);
    const photoMeta = await sharp(fileBuf).metadata();
    assert.equal(photoMeta.width, 1280, `photo width mismatch on ${article.slug}`);
    assert.equal(photoMeta.height, 720, `photo height mismatch on ${article.slug}`);

    const sha1 = crypto.createHash("sha1").update(fileBuf).digest("hex");
    assert.ok(
      !seenHashes.has(sha1),
      `duplicate image file bytes: ${article.slug} matches ${seenHashes.get(sha1)}`
    );
    seenHashes.set(sha1, article.slug);

    const thumb400Path = path.join(process.cwd(), "public", thumb.thumb400Src.replace(/^\//, ""));
    const thumb760Path = path.join(process.cwd(), "public", thumb.thumb760Src.replace(/^\//, ""));
    const squarePath = path.join(process.cwd(), "public", thumb.squareSrc.replace(/^\//, ""));
    const ogPath = path.join(process.cwd(), "public", thumb.ogSrc.replace(/^\//, ""));

    assert.ok(fs.existsSync(thumb400Path), `missing 400w webp: ${thumb400Path}`);
    assert.ok(fs.existsSync(thumb760Path), `missing 760w webp: ${thumb760Path}`);
    assert.ok(fs.existsSync(squarePath), `missing 1:1 square: ${squarePath}`);
    assert.ok(fs.existsSync(ogPath), `missing editorial OG: ${ogPath}`);

    const [sqMeta, ogMeta] = await Promise.all([
      sharp(squarePath).metadata(),
      sharp(ogPath).metadata(),
    ]);
    assert.equal(sqMeta.width, 800, `square width mismatch on ${article.slug}`);
    assert.equal(sqMeta.height, 800, `square height mismatch on ${article.slug}`);
    assert.equal(ogMeta.width, 1200, `og width mismatch on ${article.slug}`);
    assert.equal(ogMeta.height, 630, `og height mismatch on ${article.slug}`);

    assert.ok(thumb.alt.trim().length >= 10, `alt text too short on ${article.slug}`);
    assert.ok(!thumb.alt.includes("일러스트"), `outdated illustration alt on ${article.slug}`);
    assert.doesNotMatch(ctx.bottomDescription, banned, `banned wording in ${article.slug}`);
    assert.doesNotMatch(ctx.sidebarDesc, banned, `banned wording in sidebarDesc for ${article.slug}`);
    assert.doesNotMatch(ctx.midBarDesc, banned, `banned wording in midBarDesc for ${article.slug}`);
  }

  const boardOgPath = path.join(process.cwd(), "public", GUIDE_BOARD_OG_IMAGE_SRC.replace(/^\//, ""));
  assert.ok(fs.existsSync(boardOgPath), `missing board OG card: ${boardOgPath}`);
  const boardOgMeta = await sharp(boardOgPath).metadata();
  assert.equal(boardOgMeta.width, 1200);
  assert.equal(boardOgMeta.height, 630);

  const checkDirExact = (relDir: string, expected: Set<string>) => {
    const abs = path.join(process.cwd(), "public", "images", "guide", relDir);
    const actual = fs.readdirSync(abs).filter((f) => !f.startsWith("."));
    const orphans = actual.filter((f) => !expected.has(f));
    assert.deepEqual(orphans, [], `orphan files found in public/images/guide/${relDir}`);
    assert.equal(actual.length, expected.size, `file count mismatch in public/images/guide/${relDir}`);
  };

  checkDirExact("photos", expectedPhotos);
  checkDirExact("thumbs", expectedThumbs);
  checkDirExact("square", expectedSquares);
  checkDirExact("og", expectedOgs);

  assert.equal(seenSrcs.size, 72, "all 72 articles must have distinct main images");
});

test("guide image retry ladder escalates from Next.js optimizer retry to direct static recovery", () => {
  assert.deepEqual(resolveGuideImageAttempt(0, 85), { mode: "optimized", quality: 85 });
  assert.deepEqual(resolveGuideImageAttempt(1, 85), { mode: "optimized", quality: 80 });
  assert.deepEqual(resolveGuideImageAttempt(MAX_GUIDE_IMAGE_RETRY_STEP, 85), {
    mode: "direct",
    quality: 85,
  });
  assert.deepEqual(resolveGuideImageAttempt(1, 80), { mode: "optimized", quality: 75 });
  assert.equal(
    buildDirectStaticImageUrl("/images/guide/photos/voltage-220v-vs-380v.jpg", 828),
    "/images/guide/photos/voltage-220v-vs-380v.jpg?w=828",
  );
});
