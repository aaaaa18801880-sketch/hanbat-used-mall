// 파일 경로: scripts/check-design-tokens.mjs
// 실행: node scripts/check-design-tokens.mjs
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const ROOT = process.cwd();
const tailwindConfig = require(path.join(ROOT, "tailwind.config.js"));
const HB_COLORS = tailwindConfig?.theme?.extend?.colors?.hb ?? {};
const VALID_HB_COLORS = new Set(Object.keys(HB_COLORS));
const VALID_HB_FONT_SIZES = new Set(
  Object.keys(tailwindConfig?.theme?.extend?.fontSize ?? {})
    .filter((k) => k.startsWith("hb-"))
    .map((k) => k.slice(3))
);

const GLOBAL_DIRS = ["app", "components", "lib"];
const CUSTOMER_UI_EXCLUDED_PREFIXES = [
  "app/admin/",
  "components/admin/",
  "app/api/",
];
const IGNORE_MARK = "design-token-ignore";
const OPACITY_OK = new Set([0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80, 85, 90, 95, 100]);
// Unicode directional arrows (\u2190-\u21FF, e.g. ↔, ↕, ↗) are allowed in SVG diagrams/wayfinding;
// all other Extended_Pictographic UI emojis remain blocked across customer TSX files.
const DISALLOWED_UI_EMOJI_RE = /(?![\u2190-\u21FF])\p{Extended_Pictographic}/u;

const walk = (dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => {
    const p = path.join(dir, d.name);
    if (d.isDirectory()) return walk(p);
    return /\.(tsx|ts)$/.test(d.name) ? [p] : [];
  });

const toPosixRel = (absPath) =>
  path.relative(ROOT, absPath).split(path.sep).join("/");

const discoverCustomerUiFiles = () => {
  const discovered = [
    ...walk(path.join(ROOT, "app")),
    ...walk(path.join(ROOT, "components")),
  ]
    .filter((abs) => abs.endsWith(".tsx"))
    .map(toPosixRel)
    .filter(
      (rel) =>
        !CUSTOMER_UI_EXCLUDED_PREFIXES.some((prefix) => rel.startsWith(prefix))
    );

  const uiPrimRel = "lib/ui.tsx";
  if (fs.existsSync(path.join(ROOT, uiPrimRel))) {
    discovered.push(uiPrimRel);
  }

  return Array.from(new Set(discovered)).sort();
};

const SCOPED = discoverCustomerUiFiles();

const errors = [];
const report = (file, line, msg) =>
  errors.push(`${path.relative(ROOT, file)}:${line}  ${msg}`);

// 0) tailwind.config.js hb-* 컬러의 <alpha-value> 지원 여부 검증
for (const [token, value] of Object.entries(HB_COLORS)) {
  if (typeof value !== "string" || !value.includes("<alpha-value>")) {
    report(
      path.join(ROOT, "tailwind.config.js"),
      1,
      `hb-${token} 컬러에 <alpha-value> 누락 (v3 불투명도 수식어 미생성 위험): ${String(value)}`
    );
  }
}

// 1) 전역: Tailwind v3에서 무효인 클래스 및 미등록 hb-* 컬러 토큰 검증
const invalidRules = [
  [
    /\b(?:h|w|min-h|min-w|p|px|py|pt|pb|pl|pr|m|mx|my|mt|mb|ml|mr|gap|gap-x|gap-y|top|bottom|left|right|inset)-(?:4|5|6|7|8|9|10|11|12|14|16)\.5\b/g,
    "v3 스케일에 없는 x.5 값",
  ],
  [/\b(?:p|px|py|pt|pb|m|mt|mb)-0\.2\b/g, "v3 스케일에 없는 0.2 값"],
  [/\boutline-hidden\b/g, "v4 전용 클래스(outline-hidden) → focus:outline-none 사용"],
];

const HB_COLOR_UTILITY_RE =
  /(?:^|[\s"'`:])(bg|text|border(?:-[trblxy])?|ring(?:-offset)?|divide|from|via|to|fill|stroke|placeholder|outline|decoration|accent|caret)-hb-([a-z0-9-]+)(?:\/[\w.\[\]]+)?\b/g;

for (const dir of GLOBAL_DIRS) {
  for (const file of walk(path.join(ROOT, dir))) {
    const lines = fs.readFileSync(file, "utf8").split(/\r?\n/);
    lines.forEach((ln, i) => {
      if (ln.includes(IGNORE_MARK)) return;
      for (const [re, msg] of invalidRules) {
        for (const m of ln.matchAll(re)) report(file, i + 1, `${msg}: ${m[0]}`);
      }
      for (const m of ln.matchAll(
        /\b(?:bg|text|border|ring|divide|from|via|to|fill|stroke|placeholder)-[\w#\[\]-]+\/(\d+)\b/g
      )) {
        if (!OPACITY_OK.has(Number(m[1]))) {
          report(
            file,
            i + 1,
            `v3 불투명도 스케일 밖: ${m[0]} (예: /10, /15 또는 /[0.12])`
          );
        }
      }
      for (const m of ln.matchAll(HB_COLOR_UTILITY_RE)) {
        const utility = m[1];
        const token = m[2];
        if (utility === "text" && VALID_HB_FONT_SIZES.has(token)) continue;
        if (!VALID_HB_COLORS.has(token)) {
          report(
            file,
            i + 1,
            `tailwind.config.js에 미등록된 hb 컬러 토큰: ${utility}-hb-${token}`
          );
        }
      }
    });
  }
}

// 2) 적용 범위: 임의 글자 크기·이모지 금지
for (const rel of SCOPED) {
  const file = path.join(ROOT, rel);
  if (!fs.existsSync(file)) continue;
  const lines = fs.readFileSync(file, "utf8").split(/\r?\n/);
  lines.forEach((ln, i) => {
    if (ln.includes(IGNORE_MARK)) return;
    for (const m of ln.matchAll(/\btext-\[\d+(?:\.\d+)?px\]/g)) {
      report(file, i + 1, `임의 글자 크기 → text-hb-* 토큰 사용: ${m[0]}`);
    }
    const trimmed = ln.trim();
    const isSmsOrComment =
      trimmed.startsWith("//") ||
      trimmed.startsWith("*") ||
      /smsHref\(|`\[한밭중고전자/.test(ln);
    if (!isSmsOrComment && DISALLOWED_UI_EMOJI_RE.test(ln)) {
      report(file, i + 1, "화면 텍스트 이모지 → Icon SVG 사용");
    }
  });
}

if (errors.length) {
  console.error(`❌ 디자인 토큰 위반 ${errors.length}건`);
  for (const e of errors) console.error("  - " + e);
  process.exit(1);
}
console.log("✅ 디자인 토큰 검사 통과");
