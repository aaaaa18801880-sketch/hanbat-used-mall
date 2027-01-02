import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { HERO_BANNER_SLIDES } from "../lib/hero-banners";

const ROOT = process.cwd();
const require = createRequire(import.meta.url);

function walkSourceFiles(relDir: string): string[] {
  const absDir = path.join(ROOT, relDir);
  if (!fs.existsSync(absDir)) return [];
  const out: string[] = [];
  for (const entry of fs.readdirSync(absDir, { withFileTypes: true })) {
    const relPath = path.join(relDir, entry.name).replace(/\\/g, "/");
    if (entry.isDirectory()) {
      out.push(...walkSourceFiles(relPath));
    } else if (/\.(ts|tsx|mjs|js)$/.test(entry.name)) {
      out.push(relPath);
    }
  }
  return out;
}

const ALL_CODE_FILES = [
  ...walkSourceFiles("app"),
  ...walkSourceFiles("components"),
  ...walkSourceFiles("lib"),
];

test("next.config.ts preserves images.unoptimized: true, /aircon redirect, and production HSTS/CSP security headers", () => {
  const cfg = fs.readFileSync(path.join(ROOT, "next.config.ts"), "utf8");
  assert.match(
    cfg,
    /images:\s*\{[\s\S]*?unoptimized:\s*true/,
    "next.config.ts must keep images.unoptimized: true to prevent Vercel Hobby HTTP 402 image failures"
  );
  assert.match(
    cfg,
    /source:\s*["']\/aircon["'][\s\S]*?destination:\s*["']\/gallery\?category=%EC%97%90%EC%96%B4%EC%BB%A8%2F%EB%83%89%EB%82%9C%EB%B0%A9%EA%B8%B0["']/,
    "next.config.ts must redirect /aircon directly to the filtered aircon gallery"
  );
  for (const requiredHeader of [
    "Strict-Transport-Security",
    "X-Content-Type-Options",
    "frame-ancestors 'self'",
    "base-uri 'self'",
    "object-src 'none'",
  ]) {
    assert.ok(
      cfg.includes(requiredHeader),
      `next.config.ts missing required production security header token: ${requiredHeader}`
    );
  }
});

test("admin and Gemini analysis API routes enforce verifyAdminRequest and model contract", () => {
  const adminRoutes = walkSourceFiles("app/api/admin").filter((p) =>
    p.endsWith("/route.ts")
  );
  const protectedRoutes = [
    ...adminRoutes,
    "app/api/analyze-product/route.ts",
    "app/api/analyze-delivery/route.ts",
    "app/api/alimtalk/route.ts",
  ];

  for (const rel of protectedRoutes) {
    const content = fs.readFileSync(path.join(ROOT, rel), "utf8");
    assert.ok(
      content.includes("verifyAdminRequest"),
      `${rel} must enforce verifyAdminRequest`
    );
  }

  for (const rel of [
    "app/api/analyze-product/route.ts",
    "app/api/analyze-delivery/route.ts",
  ]) {
    const content = fs.readFileSync(path.join(ROOT, rel), "utf8");
    assert.ok(
      content.includes("gemini-3.8-flash") && content.includes("gemini-2.5-flash"),
      `${rel} must keep gemini-3.8-flash primary and gemini-2.5-flash fallback`
    );
  }

  const attachmentsLib = fs.readFileSync(
    path.join(ROOT, "lib/inquiry-attachments.ts"),
    "utf8"
  );
  assert.ok(
    attachmentsLib.includes("isValidStorageObjectPath"),
    "lib/inquiry-attachments.ts must keep storage path validation"
  );
});

test("all /images/... references in app, components, lib, and app/globals.css point to non-empty files under public/", () => {
  const missing: string[] = [];
  const imgRefRe = /["'`](\/images\/[A-Za-z0-9_.\-/]+)["'`]/g;

  for (const rel of ALL_CODE_FILES) {
    const content = fs.readFileSync(path.join(ROOT, rel), "utf8");
    for (const match of content.matchAll(imgRefRe)) {
      const imgPath = match[1];
      if (imgPath.endsWith("/")) continue;
      const absAsset = path.join(ROOT, "public", imgPath);
      if (!fs.existsSync(absAsset) || fs.statSync(absAsset).size === 0) {
        missing.push(`${rel} -> ${imgPath}`);
      }
    }
  }

  const globalsCssRel = "app/globals.css";
  const globalsCss = fs.readFileSync(path.join(ROOT, globalsCssRel), "utf8");
  const cssUrlImgRe = /url\(\s*["']?(\/images\/[A-Za-z0-9_.\-/]+)["']?\s*\)/g;
  for (const match of globalsCss.matchAll(cssUrlImgRe)) {
    const imgPath = match[1];
    if (imgPath.endsWith("/")) continue;
    const absAsset = path.join(ROOT, "public", imgPath);
    if (!fs.existsSync(absAsset) || fs.statSync(absAsset).size === 0) {
      missing.push(`${globalsCssRel} -> ${imgPath}`);
    }
  }

  assert.deepEqual(missing, [], `Ghost /images/ references found: ${missing.join(", ")}`);
});

test("hero banner assets are valid non-empty WebP files", () => {
  for (const slide of HERO_BANNER_SLIDES) {
    assert.ok(
      slide.imageSrc.endsWith(".webp"),
      `Hero slide ${slide.id} should serve WebP, got ${slide.imageSrc}`
    );
    const absPath = path.join(ROOT, "public", slide.imageSrc);
    const buf = fs.readFileSync(absPath);
    assert.ok(
      buf.length > 12 &&
        buf.subarray(0, 4).toString("ascii") === "RIFF" &&
        buf.subarray(8, 12).toString("ascii") === "WEBP",
      `Hero asset ${slide.imageSrc} is not a valid non-empty WebP file`
    );
  }
});

test("no Next.js 16 deprecated <Image priority> JSX attribute remains in app/ or components/", () => {
  const violations: string[] = [];
  const imageTagRe = /<Image\b[\s\S]*?\/>/g;

  for (const rel of ALL_CODE_FILES.filter((f) => f.endsWith(".tsx"))) {
    const content = fs
      .readFileSync(path.join(ROOT, rel), "utf8")
      .replace(/\/\*[\s\S]*?\*\//g, "");
    for (const match of content.matchAll(imageTagRe)) {
      if (/\bpriority(?:\s*=|\s|\/?>)/.test(match[0])) {
        violations.push(rel);
        break;
      }
    }
  }

  assert.deepEqual(
    violations,
    [],
    `Deprecated Next.js 16 <Image priority> found in: ${violations.join(", ")}`
  );
});

test("store phone numbers are not hardcoded outside lib/site.ts", () => {
  const violations: string[] = [];
  for (const rel of ALL_CODE_FILES) {
    if (rel === "lib/site.ts") continue;
    const content = fs.readFileSync(path.join(ROOT, rel), "utf8");
    if (content.includes("042-523-8179") || content.includes("010-6631-8179")) {
      violations.push(rel);
    }
  }
  assert.deepEqual(
    violations,
    [],
    `Hardcoded store phone found outside lib/site.ts: ${violations.join(", ")}`
  );
});

test("customer-facing UI contains zero banned cool-gray (#FAFBFD / #E2E6EC) Tailwind utilities", () => {
  const violations: string[] = [];
  const coolGrayRe = /(?:bg|border|divide|text|ring)-\[#(?:FAFBFD|E2E6EC)\]/i;

  for (const rel of ALL_CODE_FILES) {
    if (
      rel.startsWith("app/admin/") ||
      rel.startsWith("components/admin/") ||
      rel === "components/gallery/gallery-admin-upload-modal.tsx" ||
      rel.includes("diagram")
    ) {
      continue;
    }
    const content = fs.readFileSync(path.join(ROOT, rel), "utf8");
    const hit = content.match(coolGrayRe);
    if (hit) {
      violations.push(`${rel}: ${hit[0]}`);
    }
  }

  assert.deepEqual(
    violations,
    [],
    `Banned cool-gray utility found in customer UI: ${violations.join(", ")}`
  );
});

test("every tailwind.config.js hb-* RGB CSS variable is defined in app/globals.css", () => {
  const tw = require(path.join(ROOT, "tailwind.config.js"));
  const hbColors: Record<string, string> = tw?.theme?.extend?.colors?.hb ?? {};
  const globalsCss = fs.readFileSync(path.join(ROOT, "app/globals.css"), "utf8");

  const missing: string[] = [];
  const invalid: string[] = [];

  for (const [token, value] of Object.entries(hbColors)) {
    const m = String(value).match(/var\((--hb-[a-z0-9-]+-rgb)\)/);
    if (!m) {
      invalid.push(`hb-${token} does not reference an --hb-*-rgb variable: ${value}`);
      continue;
    }
    const cssVar = m[1];
    const defMatch = globalsCss.match(new RegExp(`${cssVar}\\s*:\\s*([^;]+);`));
    if (!defMatch) {
      missing.push(cssVar);
      continue;
    }
    const rawVal = defMatch[1].trim();
    if (!/^(?:\d{1,3}\s+\d{1,3}\s+\d{1,3}|var\(--hb-[a-z0-9-]+-rgb\))$/.test(rawVal)) {
      invalid.push(`${cssVar} has invalid RGB triplet value: ${rawVal}`);
    }
  }

  assert.deepEqual(missing, [], `Missing RGB CSS vars in app/globals.css: ${missing.join(", ")}`);
  assert.deepEqual(invalid, [], `Invalid RGB CSS vars: ${invalid.join("; ")}`);
});

test("tracked code, scripts, and active root docs contain zero hardcoded personal absolute paths", () => {
  const absPathRe = /file:\/\/\/[a-z]:\/Users\/|[A-Z]:\\Users\\[A-Za-z0-9_-]+\\/i;
  const targets = [
    ...ALL_CODE_FILES,
    ...walkSourceFiles("scripts"),
    "AGENTS.md",
    "README.md",
  ].filter((rel) => fs.existsSync(path.join(ROOT, rel)));

  const violations: string[] = [];
  for (const rel of targets) {
    const content = fs.readFileSync(path.join(ROOT, rel), "utf8");
    if (absPathRe.test(content)) {
      violations.push(rel);
    }
  }
  assert.deepEqual(
    violations,
    [],
    `Hardcoded personal absolute paths found in: ${violations.join(", ")}`
  );
});

test("every <Image fill> in app/ and components/ declares sizes or spreads props", () => {
  const violations: string[] = [];
  const imageTagRe = /<Image\b[\s\S]*?\/>/g;

  for (const rel of ALL_CODE_FILES.filter((f) => f.endsWith(".tsx"))) {
    const content = fs
      .readFileSync(path.join(ROOT, rel), "utf8")
      .replace(/\/\*[\s\S]*?\*\//g, "");
    for (const match of content.matchAll(imageTagRe)) {
      const tag = match[0];
      if (
        /\bfill(?:\s*=|\s|\/?>)/.test(tag) &&
        !/\bsizes\s*=/.test(tag) &&
        !/\{\s*\.\.\./.test(tag)
      ) {
        violations.push(`${rel}: ${tag.slice(0, 90).replace(/\s+/g, " ")}`);
      }
    }
  }

  assert.deepEqual(
    violations,
    [],
    `<Image fill> missing sizes attribute: ${violations.join("; ")}`
  );
});

test("static /images/ references do not bypass an existing pre-optimized .webp sibling", () => {
  const violations: string[] = [];
  const rasterRefRe = /["'`](\/images\/[A-Za-z0-9_.\-/]+\.(?:jpg|jpeg|png))["'`]/gi;

  for (const rel of ALL_CODE_FILES) {
    const content = fs.readFileSync(path.join(ROOT, rel), "utf8");
    for (const match of content.matchAll(rasterRefRe)) {
      const imgPath = match[1];
      const webpPath = imgPath.replace(/\.(?:jpg|jpeg|png)$/i, ".webp");
      if (fs.existsSync(path.join(ROOT, "public", webpPath))) {
        violations.push(`${rel}: ${imgPath} (use ${webpPath})`);
      }
    }
  }

  assert.deepEqual(
    violations,
    [],
    `Unoptimized raster image referenced where sibling .webp exists: ${violations.join(", ")}`
  );
});

test("store road address is not hardcoded outside SSOT files", () => {
  const allowed = new Set([
    "lib/site.ts",
    "lib/store-directions.ts",
    "components/showroom/directions-vector-svg.tsx",
  ]);
  const violations: string[] = [];

  for (const rel of ALL_CODE_FILES) {
    if (allowed.has(rel)) continue;
    const content = fs.readFileSync(path.join(ROOT, rel), "utf8");
    if (/대전천서로\s*691-62/.test(content)) {
      violations.push(rel);
    }
  }

  assert.deepEqual(
    violations,
    [],
    `Hardcoded store road address found outside SSOT: ${violations.join(", ")}`
  );
});

test("every <button> in app/ and components/ declares an explicit type attribute", () => {
  const violations: string[] = [];
  const buttonOpenRe = /<button\b([^>]*)>/g;

  for (const rel of ALL_CODE_FILES.filter((f) => f.endsWith(".tsx"))) {
    const content = fs
      .readFileSync(path.join(ROOT, rel), "utf8")
      .replace(/\/\*[\s\S]*?\*\//g, "");
    for (const match of content.matchAll(buttonOpenRe)) {
      const attrs = match[1];
      if (!/\btype\s*=/.test(attrs) && !/\.\.\./.test(attrs)) {
        violations.push(`${rel}: ${match[0].slice(0, 80).replace(/\s+/g, " ")}`);
      }
    }
  }

  assert.deepEqual(
    violations,
    [],
    `<button> missing explicit type attribute: ${violations.join("; ")}`
  );
});

test("DESIGN.md stays synced with globals.css tokens and components/home avoids legacy raw hex drift", () => {
  const designMdPath = path.join(ROOT, "DESIGN.md");
  assert.ok(fs.existsSync(designMdPath), "Root DESIGN.md must exist");
  const designMd = fs.readFileSync(designMdPath, "utf8").toLowerCase();
  const globalsCss = fs.readFileSync(path.join(ROOT, "app/globals.css"), "utf8").toLowerCase();

  for (const hex of ["#e8521a", "#c24112", "#17212d", "#0f766e", "#f7f7f5", "#e5e7eb"]) {
    assert.ok(
      designMd.includes(hex) && globalsCss.includes(hex),
      `Core token hex ${hex} must stay synchronized between DESIGN.md and app/globals.css`
    );
  }

  assert.equal(
    /#e6e1d6|#f2eee7/.test(globalsCss),
    false,
    "app/globals.css should not retain legacy warm-beige spec-table hexes"
  );

  const homeFiles = walkSourceFiles("components/home");
  const legacyHexViolations: string[] = [];
  for (const rel of homeFiles) {
    const content = fs.readFileSync(path.join(ROOT, rel), "utf8");
    if (/#141A23|#0F766E/i.test(content)) {
      legacyHexViolations.push(rel);
    }
  }
  assert.deepEqual(
    legacyHexViolations,
    [],
    `Legacy raw hex drift found in components/home (use hb-ink / hb-trust tokens): ${legacyHexViolations.join(", ")}`
  );
});

test("Vercel Hobby protection: public view/engagement APIs do not call revalidatePath and ISR intervals stay >= 3600s", () => {
  const stripComments = (src: string) =>
    src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");

  const viewRoute = stripComments(
    fs.readFileSync(
      path.join(ROOT, "app/api/products/[id]/view/route.ts"),
      "utf8"
    )
  );
  assert.equal(
    /\brevalidate(?:Path|Tag)\b/.test(viewRoute),
    false,
    "app/api/products/[id]/view/route.ts must not call revalidatePath/revalidateTag on visitor views"
  );

  const guideEngRoute = stripComments(
    fs.readFileSync(
      path.join(ROOT, "app/api/guides/[slug]/engagement/route.ts"),
      "utf8"
    )
  );
  assert.equal(
    /\brevalidate(?:Path|Tag)\b/.test(guideEngRoute),
    false,
    "app/api/guides/[slug]/engagement/route.ts must not call revalidatePath/revalidateTag on user clicks"
  );

  for (const rel of [
    "app/page.tsx",
    "app/gallery/layout.tsx",
    "app/quote/page.tsx",
    "app/inquiry/page.tsx",
    "app/[id]/page.tsx",
    "app/guide/page.tsx",
    "app/guide/[slug]/page.tsx",
    "app/event/[season]/page.tsx",
    "app/llms.txt/route.ts",
    "app/llms-full.txt/route.ts",
    "app/sitemap.ts",
    "app/feed.xml/route.ts",
  ]) {
    const content = fs.readFileSync(path.join(ROOT, rel), "utf8");
    const m = content.match(/export\s+const\s+revalidate\s*=\s*(\d+)/);
    assert.ok(m, `${rel} must declare a numeric export const revalidate`);
    const sec = Number(m[1]);
    assert.ok(
      sec >= 3600,
      `${rel} revalidate=${sec}s is too aggressive for Vercel Hobby ISR Writes (must be >= 3600s)`
    );
  }

  for (const feedRel of ["app/sitemap.ts", "app/feed.xml/route.ts"]) {
    const feedCode = fs.readFileSync(path.join(ROOT, feedRel), "utf8");
    assert.equal(
      /\bnew\s+Date\s*\(\s*\)/.test(feedCode),
      false,
      `${feedRel} must not use non-deterministic new Date() inside ISR output`
    );
  }
});
