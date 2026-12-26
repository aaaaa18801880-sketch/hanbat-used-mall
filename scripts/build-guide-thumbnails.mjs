// 파일 경로: scripts/build-guide-thumbnails.mjs
// 실행: node --import ./tests/register-ts.mjs scripts/build-guide-thumbnails.mjs [--only=slug1,slug2]
// 정보 게시판 72편 전체에 대해:
//   1) 반응형 목록 WebP: public/images/guide/thumbs/{slug}-{400w,760w}.webp
//   2) 네이버 1:1 · JSON-LD 스퀘어: public/images/guide/square/{slug}-800.jpg
//   3) 카카오톡·SNS 1200x630 에디토리얼 OG: public/images/guide/og/{slug}.jpg (+ guide-board.jpg)
// 를 결정론적·멱등적으로 사전 생성하는 정적 빌드 스크립트

import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { ImageResponse } from "next/og.js";
import { INFO_GUIDE_ARTICLES } from "../lib/info-guides";
import { resolveGuideThumbnail } from "../lib/guides/thumbnails";

const ROOT = process.cwd();
const PHOTOS_DIR = path.join(ROOT, "public", "images", "guide", "photos");
const THUMBS_DIR = path.join(ROOT, "public", "images", "guide", "thumbs");
const SQUARE_DIR = path.join(ROOT, "public", "images", "guide", "square");
const OG_DIR = path.join(ROOT, "public", "images", "guide", "og");

const FONT_REGULAR_PATH = "C:/Windows/Fonts/malgun.ttf";
const FONT_BOLD_PATH = "C:/Windows/Fonts/malgunbd.ttf";

const CATEGORY_ACCENT = {
  "구매 · 매입 · 창업": { bar: "#EA580C", text: "#C2410C", pillBg: "#FFF7ED", pillBorder: "#FED7AA" },
  "에어컨 · 냉난방": { bar: "#0F766E", text: "#0F766E", pillBg: "#F0FDFA", pillBorder: "#99F6E4" },
  "전기 · 시공 · 반입": { bar: "#1D4ED8", text: "#1E40AF", pillBg: "#EFF6FF", pillBorder: "#BFDBFE" },
  "냉장고 · 세탁기": { bar: "#334155", text: "#1E293B", pillBg: "#F8FAFC", pillBorder: "#CBD5E1" },
  "업소용 주방설비": { bar: "#B45309", text: "#92400E", pillBg: "#FFFBEB", pillBorder: "#FDE68A" },
};

function h(type, style, ...children) {
  const flat = children.flat().filter((c) => c !== null && c !== undefined && c !== false);
  return {
    type,
    props: {
      style,
      children: flat.length === 0 ? undefined : flat.length === 1 ? flat[0] : flat,
    },
  };
}

function truncateKorean(text, maxChars) {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= maxChars) return clean;
  const slice = clean.slice(0, maxChars - 1);
  const sp = slice.lastIndexOf(" ");
  const cut = sp >= Math.floor(maxChars * 0.65) ? slice.slice(0, sp) : slice;
  return `${cut.replace(/[,·/\s]+$/, "")}…`;
}

function pickTitleFontSize(title) {
  const len = title.length;
  if (len <= 14) return 38;
  if (len <= 20) return 33;
  if (len <= 28) return 30;
  return 27;
}

async function buildResponsiveWebp(srcBuf, slug, kind) {
  const isDiagram = kind === "diagram";
  const webpOpts = {
    quality: isDiagram ? 88 : 84,
    effort: 5,
    smartSubsample: !isDiagram,
  };

  const [buf400, buf760] = await Promise.all([
    sharp(srcBuf).resize(400, 225, { fit: "cover", position: "center" }).webp(webpOpts).toBuffer(),
    sharp(srcBuf).resize(760, 428, { fit: "cover", position: "center" }).webp(webpOpts).toBuffer(),
  ]);

  fs.writeFileSync(path.join(THUMBS_DIR, `${slug}-400w.webp`), buf400);
  fs.writeFileSync(path.join(THUMBS_DIR, `${slug}-760w.webp`), buf760);
}

async function buildNaverSquare800(srcBuf, slug, kind) {
  let outBuf;
  if (kind === "photo") {
    outBuf = await sharp(srcBuf)
      .resize(800, 800, { fit: "cover", position: "center" })
      .jpeg({ quality: 86, mozjpeg: true, progressive: true })
      .toBuffer();
  } else {
    // 도표 39편: 원본 외곽 매트 톤(#F7F9FB)과 자연스럽게 어우러지도록
    // 800x800 캔버스 중앙에 760x428 도표를 단일 액자로 배치 (네이버 1:1 크롭 시 글자 잘림 0px)
    const imgW = 760;
    const imgH = 428;
    const imgLeft = Math.round((800 - imgW) / 2);
    const imgTop = Math.round((800 - imgH) / 2);

    const innerImg = await sharp(srcBuf)
      .resize(imgW, imgH, { fit: "contain", background: { r: 247, g: 249, b: 251, alpha: 1 } })
      .png()
      .toBuffer();

    const frameSvg = Buffer.from(
      `<svg width="800" height="800" xmlns="http://www.w3.org/2000/svg">
        <rect width="800" height="800" fill="#F7F9FB"/>
      </svg>`
    );

    outBuf = await sharp(frameSvg)
      .composite([{ input: innerImg, left: imgLeft, top: imgTop }])
      .jpeg({ quality: 88, mozjpeg: true, progressive: true })
      .toBuffer();
  }

  fs.writeFileSync(path.join(SQUARE_DIR, `${slug}-800.jpg`), outBuf);
}

async function buildEditorialOgCard(article, thumb, srcBuf, fonts) {
  const accent = CATEGORY_ACCENT[article.category] ?? CATEGORY_ACCENT["구매 · 매입 · 창업"];
  const titleSize = pickTitleFontSize(article.title);
  const summaryLine = truncateKorean(article.summary, 50);

  let rightPanelNode;
  if (thumb.kind === "photo") {
    const rightImgBuf = await sharp(srcBuf)
      .resize(644, 630, { fit: "cover", position: "center" })
      .jpeg({ quality: 88, mozjpeg: true })
      .toBuffer();
    const dataUri = `data:image/jpeg;base64,${rightImgBuf.toString("base64")}`;

    rightPanelNode = h(
      "div",
      {
        width: 644,
        height: 630,
        display: "flex",
        overflow: "hidden",
        backgroundColor: "#E2E8F0",
      },
      {
        type: "img",
        props: {
          src: dataUri,
          width: 644,
          height: 630,
          style: { width: 644, height: 630, objectFit: "cover" },
        },
      }
    );
  } else {
    const diagBuf = await sharp(srcBuf)
      .resize(560, 315, { fit: "contain", background: { r: 255, g: 255, b: 255, alpha: 1 } })
      .png()
      .toBuffer();
    const dataUri = `data:image/png;base64,${diagBuf.toString("base64")}`;

    rightPanelNode = h(
      "div",
      {
        width: 644,
        height: 630,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "#F1F5F9",
        padding: "32px",
      },
      h(
        "div",
        {
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#FFFFFF",
          border: "2px solid #CBD5E1",
          borderRadius: 20,
          padding: 12,
          boxShadow: "0 12px 28px rgba(15, 23, 42, 0.06)",
        },
        {
          type: "img",
          props: {
            src: dataUri,
            width: 560,
            height: 315,
            style: { width: 560, height: 315, borderRadius: 10 },
          },
        }
      )
    );
  }

  const rootNode = h(
    "div",
    {
      width: 1200,
      height: 630,
      display: "flex",
      flexDirection: "row",
      backgroundColor: "#FAFBFD",
      fontFamily: "MalgunGothic",
    },
    // Left Editorial Typography Panel (556px)
    h(
      "div",
      {
        width: 556,
        height: 630,
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: "46px 40px 42px 48px",
        borderRight: "1px solid #E2E8F0",
        backgroundColor: "#FAFBFD",
      },
      // Top Category + Read Time
      h(
        "div",
        { display: "flex", alignItems: "center", gap: 12 },
        h(
          "div",
          {
            display: "flex",
            alignItems: "center",
            gap: 8,
            padding: "6px 14px",
            borderRadius: 999,
            backgroundColor: accent.pillBg,
            border: `1px solid ${accent.pillBorder}`,
          },
          h("div", {
            width: 8,
            height: 8,
            borderRadius: 999,
            backgroundColor: accent.bar,
          }),
          h(
            "span",
            { fontSize: 17, fontWeight: 700, color: accent.text },
            article.category
          )
        ),
        h(
          "span",
          { fontSize: 17, fontWeight: 400, color: "#64748B" },
          `${article.readMinutes}분 가이드`
        )
      ),
      // Middle Title & Concise Summary
      h(
        "div",
        {
          display: "flex",
          flexDirection: "column",
          gap: 18,
          marginTop: 8,
          marginBottom: 8,
        },
        h(
          "div",
          {
            fontSize: titleSize,
            fontWeight: 700,
            lineHeight: 1.32,
            letterSpacing: "-0.02em",
            color: "#0F172A",
            wordBreak: "keep-all",
          },
          article.title
        ),
        h(
          "div",
          {
            fontSize: 18,
            fontWeight: 400,
            lineHeight: 1.56,
            color: "#475569",
            wordBreak: "keep-all",
          },
          summaryLine
        )
      ),
      // Bottom Brand Colophon
      h(
        "div",
        {
          display: "flex",
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          borderTop: "1px solid #E2E8F0",
          paddingTop: 20,
        },
        h(
          "div",
          { display: "flex", flexDirection: "column", gap: 3 },
          h(
            "span",
            { fontSize: 19, fontWeight: 700, color: "#0F172A" },
            "한밭중고전자"
          ),
          h(
            "span",
            { fontSize: 14, fontWeight: 400, color: "#64748B" },
            "1995년 개업 · 대전 직영 전시장"
          )
        ),
        h(
          "span",
          { fontSize: 15, fontWeight: 700, color: "#94A3B8" },
          "hanbatmall.com/guide"
        )
      )
    ),
    rightPanelNode
  );

  const response = new ImageResponse(rootNode, {
    width: 1200,
    height: 630,
    fonts,
  });
  const pngBuf = Buffer.from(await response.arrayBuffer());
  const jpgBuf = await sharp(pngBuf)
    .jpeg({ quality: 88, mozjpeg: true, progressive: true })
    .toBuffer();

  fs.writeFileSync(path.join(OG_DIR, `${article.slug}.jpg`), jpgBuf);
}

async function buildGuideBoardIndexOg(fonts) {
  const flagshipSlugs = [
    "appliance-buyback-no-deduction-guide",
    "why-used-over-new-and-store-over-p2p",
    "ladder-truck-and-clearance",
    "voltage-220v-vs-380v",
  ];
  const tileDataUris = await Promise.all(
    flagshipSlugs.map(async (slug) => {
      const p = path.join(PHOTOS_DIR, `${slug}.jpg`);
      const buf = await sharp(p)
        .resize(294, 286, { fit: "cover", position: "center" })
        .jpeg({ quality: 86, mozjpeg: true })
        .toBuffer();
      return `data:image/jpeg;base64,${buf.toString("base64")}`;
    })
  );

  const rootNode = h(
    "div",
    {
      width: 1200,
      height: 630,
      display: "flex",
      flexDirection: "row",
      backgroundColor: "#FAFBFD",
      fontFamily: "MalgunGothic",
    },
    h(
      "div",
      {
        width: 556,
        height: 630,
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: "48px 42px 44px 48px",
        borderRight: "1px solid #E2E8F0",
      },
      h(
        "div",
        {
          display: "flex",
          alignItems: "center",
          gap: 8,
          padding: "7px 15px",
          borderRadius: 999,
          backgroundColor: "#FFF7ED",
          border: "1px solid #FED7AA",
          alignSelf: "flex-start",
        },
        h("div", { width: 8, height: 8, borderRadius: 999, backgroundColor: "#EA580C" }),
        h("span", { fontSize: 17, fontWeight: 700, color: "#C2410C" }, "현장 실전 가이드 72편")
      ),
      h(
        "div",
        { display: "flex", flexDirection: "column", gap: 18 },
        h(
          "div",
          {
            display: "flex",
            flexDirection: "column",
            fontSize: 40,
            fontWeight: 700,
            lineHeight: 1.28,
            letterSpacing: "-0.025em",
            color: "#0F172A",
          },
          h("span", {}, "가전 · 전기 · 설치"),
          h("span", {}, "정보 게시판")
        ),
        h(
          "div",
          {
            fontSize: 19,
            fontWeight: 400,
            lineHeight: 1.58,
            color: "#475569",
            wordBreak: "keep-all",
          },
          "에어컨 평형·220V/380V 전기·사다리차·중고가전 매입과 업소용 주방 설비 기준을 현장 경험으로 정리했습니다."
        )
      ),
      h(
        "div",
        {
          display: "flex",
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          borderTop: "1px solid #E2E8F0",
          paddingTop: 20,
        },
        h(
          "div",
          { display: "flex", flexDirection: "column", gap: 3 },
          h("span", { fontSize: 20, fontWeight: 700, color: "#0F172A" }, "한밭중고전자"),
          h("span", { fontSize: 14, fontWeight: 400, color: "#64748B" }, "1995년 개업 · 대전 중구 중촌동 직영 매장")
        ),
        h("span", { fontSize: 15, fontWeight: 700, color: "#94A3B8" }, "hanbatmall.com/guide")
      )
    ),
    h(
      "div",
      {
        width: 644,
        height: 630,
        display: "flex",
        flexWrap: "wrap",
        gap: 14,
        padding: 21,
        backgroundColor: "#F1F5F9",
        alignContent: "center",
        justifyContent: "center",
      },
      ...tileDataUris.map((uri) =>
        h(
          "div",
          {
            width: 294,
            height: 286,
            display: "flex",
            borderRadius: 14,
            overflow: "hidden",
            border: "1px solid #CBD5E1",
          },
          {
            type: "img",
            props: {
              src: uri,
              width: 294,
              height: 286,
              style: { width: 294, height: 286, objectFit: "cover" },
            },
          }
        )
      )
    )
  );

  const response = new ImageResponse(rootNode, {
    width: 1200,
    height: 630,
    fonts,
  });
  const pngBuf = Buffer.from(await response.arrayBuffer());
  const jpgBuf = await sharp(pngBuf)
    .jpeg({ quality: 88, mozjpeg: true, progressive: true })
    .toBuffer();

  fs.writeFileSync(path.join(OG_DIR, "guide-board.jpg"), jpgBuf);
}

async function main() {
  fs.mkdirSync(THUMBS_DIR, { recursive: true });
  fs.mkdirSync(SQUARE_DIR, { recursive: true });
  fs.mkdirSync(OG_DIR, { recursive: true });

  if (!fs.existsSync(FONT_REGULAR_PATH) || !fs.existsSync(FONT_BOLD_PATH)) {
    throw new Error(`Korean TTF fonts required for OG generation: ${FONT_REGULAR_PATH}, ${FONT_BOLD_PATH}`);
  }

  const fonts = [
    { name: "MalgunGothic", data: fs.readFileSync(FONT_REGULAR_PATH), weight: 400, style: "normal" },
    { name: "MalgunGothic", data: fs.readFileSync(FONT_BOLD_PATH), weight: 700, style: "normal" },
  ];

  const onlyArg = process.argv.find((arg) => arg.startsWith("--only="));
  const onlySet = onlyArg
    ? new Set(
        onlyArg
          .slice("--only=".length)
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean)
      )
    : null;

  const targets = onlySet
    ? INFO_GUIDE_ARTICLES.filter((a) => onlySet.has(a.slug))
    : INFO_GUIDE_ARTICLES;

  console.log(`Building guide thumbnails for ${targets.length} article(s)...`);
  const startedAt = Date.now();
  const batchSize = 6;

  for (let i = 0; i < targets.length; i += batchSize) {
    const batch = targets.slice(i, i + batchSize);
    await Promise.all(
      batch.map(async (article) => {
        const thumb = resolveGuideThumbnail(article);
        const srcPath = path.join(PHOTOS_DIR, `${article.slug}.jpg`);
        if (!fs.existsSync(srcPath)) {
          throw new Error(`Missing source photo: ${srcPath}`);
        }
        const srcBuf = fs.readFileSync(srcPath);
        await Promise.all([
          buildResponsiveWebp(srcBuf, article.slug, thumb.kind),
          buildNaverSquare800(srcBuf, article.slug, thumb.kind),
          buildEditorialOgCard(article, thumb, srcBuf, fonts),
        ]);
      })
    );
  }

  if (!onlySet || onlySet.has("guide-board")) {
    await buildGuideBoardIndexOg(fonts);
  }

  const elapsedSec = ((Date.now() - startedAt) / 1000).toFixed(1);
  console.log(`Done in ${elapsedSec}s (${targets.length} guides + board OG).`);
}

main().catch((err) => {
  console.error("[build-guide-thumbnails] failed:", err);
  process.exit(1);
});
