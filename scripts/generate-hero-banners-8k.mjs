#!/usr/bin/env node
// Resumable small-batch generator for 6 flagship 8K hero banners using gemini-nano-banana-3.
// Usage: node scripts/generate-hero-banners-8k.mjs [slideId ...] [--force]

import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { GoogleGenAI } from "@google/genai";

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return;
  const content = fs.readFileSync(filePath, "utf8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq === -1) continue;
    const key = line.slice(0, eq).trim();
    let val = line.slice(eq + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

loadEnvFile(path.join(process.cwd(), ".env.local"));
loadEnvFile(path.join(process.cwd(), ".env"));

const OUTPUT_DIR = path.join(process.cwd(), "public", "images", "banners");

const SLIDES = [
  {
    id: "aircon",
    filename: "hero-aircon-v6.webp",
    prompt:
      "Ultra-sharp 8K flagship commercial studio photography in Apple and DJI showroom aesthetic, aspect ratio 16:9. On the right 55% of the frame, stage an elevated collection of modern Korean cooling appliances: a sculptural matte-white floor-standing tower air conditioner with sleek vertical diffuser, a minimalist floating wall-mounted air conditioner cleanly positioned upper-right, a refined cylindrical white air purifier, and a compact matte-white dehumidifier arranged on layered frosted-glass and pale architectural stone pedestals with a soft ice-blue architectural halo ring light behind them. Subtle optical cool daylight caustics on the podium. Keep the left 45% of the frame completely open, clean, smooth pale glacial-blue studio negative space (#EFF8FD to #E2F2FB) for headline typography. Crisp studio daylight, realistic brushed aluminum and matte polymer micro-textures, soft grounded contact shadows. Strictly no text, no brand logos, no letters, no numbers, no stickers, no watermarks.",
  },
  {
    id: "home",
    filename: "hero-home-v6.webp",
    prompt:
      "Ultra-sharp 8K flagship commercial studio photography in Apple gallery showroom aesthetic, aspect ratio 16:9. On the right 55% of the frame, stage an elevated Korean residential appliance collection: a bespoke satin-ivory 4-door French refrigerator, a stacked minimalist WashTower washer-dryer in warm sand-beige and brushed silver, a sleek freestanding matte-cream kimchi refrigerator, and a refined modern matte microwave arranged on layered warm travertine architectural plinths framed by a soft sunlit champagne-gold architectural arch. Keep the left 45% of the frame completely open, clean, smooth luminous champagne-cream studio negative space (#FBF8F1 to #F4ECDC) for headline typography. Warm natural gallery key lighting, crisp satin glass and anodized metal finishes, delicate grounded contact shadows. Strictly no text, no brand logos, no labels, no numbers, no watermarks.",
  },
  {
    id: "commercial",
    filename: "hero-commercial-v6.webp",
    prompt:
      "Ultra-sharp 8K flagship industrial product photography in DJI precision engineering showroom aesthetic, aspect ratio 16:9. On the right 55% of the frame, stage heavy-duty spotless Korean commercial kitchen equipment: a 4-door 45-box brushed stainless steel upright commercial refrigerator, an illuminated upright clear-glass beverage showcase chiller, a commercial stainless steel cube ice maker, and an undercounter stainless prep worktable refrigerator positioned on a monolithic dark architectural slate stage under crisp precision overhead linear spotlights. Keep the left 45% of the frame completely open, clean, smooth deep midnight-navy studio negative space (#040C20 to #081A40) for white headline typography. Museum-grade metallic specular highlights, realistic brushed stainless grain, clean glass reflections, zero clutter. Strictly no text, no brand logos, no stickers, no labels, no watermarks.",
  },
  {
    id: "cafe",
    filename: "hero-cafe-v6.webp",
    prompt:
      "Ultra-sharp 8K flagship commercial studio photography in Apple and contemporary Korean architectural gallery aesthetic, aspect ratio 16:9. On the right 55% of the frame, stage pristine modern cafe and hospitality equipment: a tall crystal-clear glass chilled beverage showcase refrigerator with soft neutral-white LED interior shelf illumination containing minimalist unbranded clear glass cold-brew bottles and plain matte metallic cans, paired beside a sleek brushed stainless steel undercounter cafe chiller and a compact stainless commercial ice maker on pale sage-limestone geometric pedestals. Keep the left 45% of the frame completely open, clean, smooth pale sage-mist studio negative space (#EFF6F1 to #E1ECE4) for dark headline typography. Soft diffused architectural daylight, crystal glass reflections, spotless steel finish. Strictly no text, no brand logos, no drink labels, no letters, no watermarks.",
  },
  {
    id: "bundle",
    filename: "hero-bundle-v8.webp",
    prompt:
      "Ultra-sharp 8K photorealistic architectural interior photography of a real sunlit modern Korean apartment (newlywed move-in home), shot with a 35mm architectural lens, aspect ratio 16:9. Real lived-in Korean apartment atmosphere—NOT a studio, NOT a pedestal, NO showroom ring lights. Keep the left 42% of the frame calm, open, uncluttered warm-cream matte plaster apartment wall and soft pale oak wood floor bathed in gentle morning daylight (#FBF8F1 to #F3EBDC tonal harmony, subtle natural window light gradient) to provide clean negative space for dark headline typography. Across the right 58% of the frame, capture a cohesive open-plan Korean living room seamlessly flowing into a modern kitchen and tidy glass-framed utility alcove, with three essential modern Korean home appliances naturally installed in their real everyday spots: (1) standing naturally on the pale oak wood floor beside a sunlit balcony window with soft sheer white linen curtains and a small ceramic potted olive tree, a sleek modern Korean matte-ivory floor-standing tower air conditioner with a completely smooth spotless satin-matte flat front panel and two clean circular recessed upper cooling outlets (zero perforated blotches, zero weird textures); (2) built cleanly and flush into warm cream-white matte modern Korean kitchen cabinetry, a bespoke satin-ivory and warm sand-beige 4-door French refrigerator beside a minimal light stone kitchen counter with subtle everyday ceramic tableware; (3) glimpsed neatly through a clean framed open utility/laundry alcove doorway on the far right, a sleek warm-beige and satin-silver stacked front-load washer-dryer unit naturally installed in the home. Authentic natural morning sunlight, warm airy Korean residential architecture, true-to-life wood grain and satin glass reflections, natural grounded contact shadows, tidy realistic lived-in feel. Strictly no people, no text, no brand logos, no labels, no numbers, no stickers, no watermarks.",
  },
  {
    id: "showroom",
    filename: "hero-showroom-v6.webp",
    referenceImage: "public/assets/aistudio/store-exterior-front_3cd1f533.webp",
    prompt:
      "Ultra-sharp 8K photorealistic architectural remaster and high-resolution enhancement of this EXACT real Korean appliance store building photo, aspect ratio 16:9. Faithfully preserve 100% of the exact building structure, proportions, perspective, and real details from the reference image: the exact two-story metal-clad showroom building, the exact blue rectangular roof sign panels reading '한', '밭', '에', '어', '컨' in crisp clean white Korean block letters, the left side yellow-and-white banner reading '한밭중고전자', the right sign reading '고객센터', the horizontal orange accent stripe on the left exterior wall, the second-floor blue-tinted windows and balcony railing, the warm glowing first-floor glass showroom interior, the neatly lined stainless commercial refrigerators, chest freezers, and air conditioner outdoor units in front, the white Hyundai Porter pickup truck parked on the right, and the wide paved front parking lot. Elevate ONLY the photographic sharpness, lighting clarity, and 8K micro-detail: crisp architectural lens sharpness, clean atmospheric early-twilight sky with deeper calm evening tone on the far left for headline contrast, warm inviting interior showroom lighting, spotless cleanly resurfaced parking lot asphalt. Do NOT alter, misspell, or garble any Korean letters; do NOT invent new buildings or change the store architecture.",
  },
];

async function callNanoBanana8K(ai, slide) {
  const parts = [];
  if (slide.referenceImage) {
    const refPath = path.join(process.cwd(), slide.referenceImage);
    if (!fs.existsSync(refPath)) {
      throw new Error(`Reference image not found: ${slide.referenceImage}`);
    }
    const refBuf = fs.readFileSync(refPath);
    const ext = path.extname(refPath).toLowerCase();
    const mimeType =
      ext === ".webp"
        ? "image/webp"
        : ext === ".png"
          ? "image/png"
          : "image/jpeg";
    parts.push({
      inlineData: {
        data: refBuf.toString("base64"),
        mimeType,
      },
    });
  }
  parts.push({ text: slide.prompt });

  let lastErr;
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      return await ai.models.generateContent({
        model: "gemini-nano-banana-3",
        contents: { parts },
        config: {
          imageConfig: {
            aspectRatio: "16:9",
            imageSize: "8K",
          },
        },
      });
    } catch (err) {
      lastErr = err;
      const msg = String(err?.message || err);
      if (attempt < 2 && /429|500|503|RESOURCE_EXHAUSTED|UNAVAILABLE/i.test(msg)) {
        console.warn(`[RETRY] transient error (${msg.slice(0, 120)}), waiting 5s...`);
        await new Promise((r) => setTimeout(r, 5000));
        continue;
      }
      throw err;
    }
  }
  throw lastErr;
}

const MIPMAP_WIDTHS = [1600, 2560, 3840];

async function buildMipmapsForSlide(slide, force) {
  const masterPath = path.join(OUTPUT_DIR, slide.filename);
  if (!fs.existsSync(masterPath)) {
    throw new Error(`Master 8K file missing: ${slide.filename}`);
  }
  const baseName = slide.filename.replace(/\.webp$/i, "");
  const results = [];
  for (const width of MIPMAP_WIDTHS) {
    const outPath = path.join(OUTPUT_DIR, `${baseName}-${width}w.webp`);
    if (!force && fs.existsSync(outPath) && fs.statSync(outPath).size > 20_000) {
      results.push(`${width}w(skip)`);
      continue;
    }
    const height = Math.round((width * 9) / 16);
    await sharp(masterPath)
      .resize(width, height, {
        fit: "cover",
        kernel: sharp.kernel.lanczos3,
      })
      .webp({ quality: 90, effort: 5, smartSubsample: true })
      .toFile(outPath);
    const kb = Math.round(fs.statSync(outPath).size / 1024);
    results.push(`${width}w(${kb}KB)`);
  }
  console.log(`[MIP ] ${slide.id} -> ${results.join(", ")} + 10880w(8K master)`);
}

async function generateOne(ai, slide, force) {
  const outPath = path.join(OUTPUT_DIR, slide.filename);
  if (!force && fs.existsSync(outPath) && fs.statSync(outPath).size > 50_000) {
    const meta = await sharp(outPath).metadata();
    console.log(
      `[SKIP] ${slide.id} -> ${slide.filename} (${meta.width}x${meta.height}, ${(fs.statSync(outPath).size / 1024).toFixed(0)}KB)`
    );
    await buildMipmapsForSlide(slide, force);
    return;
  }

  console.log(`[GEN ] ${slide.id} requesting 8K 16:9 via gemini-nano-banana-3...`);
  const started = Date.now();
  const response = await callNanoBanana8K(ai, slide);

  const parts = response.candidates?.[0]?.content?.parts ?? [];
  let imagePart = null;
  for (const part of parts) {
    if (part.thought) continue;
    if (part.inlineData?.data) {
      imagePart = part.inlineData;
      break;
    }
  }

  if (!imagePart) {
    throw new Error(`No image returned for slide "${slide.id}"`);
  }

  const rawBuf = Buffer.from(imagePart.data, "base64");
  const rawMeta = await sharp(rawBuf).metadata();

  await sharp(rawBuf)
    .webp({ quality: 88, effort: 4 })
    .toFile(outPath);

  const outStat = fs.statSync(outPath);
  const outMeta = await sharp(outPath).metadata();
  const sec = ((Date.now() - started) / 1000).toFixed(1);
  console.log(
    `[DONE] ${slide.id} -> ${slide.filename} | raw=${rawMeta.width}x${rawMeta.height} (${(rawBuf.length / 1024 / 1024).toFixed(2)}MB) | webp=${outMeta.width}x${outMeta.height} (${(outStat.size / 1024).toFixed(0)}KB) in ${sec}s`
  );
  await buildMipmapsForSlide(slide, true);
}

function applyToHeroBannersConfig() {
  const missing = SLIDES.filter((s) => {
    const p = path.join(OUTPUT_DIR, s.filename);
    return !fs.existsSync(p) || fs.statSync(p).size < 50_000;
  });
  if (missing.length > 0) {
    console.error(
      `[APPLY SKIPPED] Missing generated files: ${missing.map((m) => m.filename).join(", ")}`
    );
    process.exit(1);
  }

  const configPath = path.join(process.cwd(), "lib", "hero-banners.ts");
  let src = fs.readFileSync(configPath, "utf8");
  const replacements = [
    ["/images/banners/hero-aircon-v5.webp", "/images/banners/hero-aircon-v6.webp"],
    ["/images/banners/hero-home-v5.webp", "/images/banners/hero-home-v6.webp"],
    ["/images/banners/hero-commercial-v5.webp", "/images/banners/hero-commercial-v6.webp"],
    ["/images/banners/hero-cafe-v5.webp", "/images/banners/hero-cafe-v6.webp"],
    ["/images/banners/hero-bundle-v5.webp", "/images/banners/hero-bundle-v6.webp"],
    ["/images/store-exterior-front.webp", "/images/banners/hero-showroom-v6.webp"],
  ];

  let changed = 0;
  for (const [from, to] of replacements) {
    if (src.includes(from)) {
      src = src.replace(from, to);
      changed++;
    }
  }

  fs.writeFileSync(configPath, src, "utf8");
  console.log(`[APPLY] Updated lib/hero-banners.ts (${changed} imageSrc entries switched to v6.webp).`);
}

async function main() {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });

  const args = process.argv.slice(2);
  const force = args.includes("--force");
  const shouldApply = args.includes("--apply");
  const mipmapsOnly = args.includes("--mipmaps");
  const requestedIds = args.filter((a) => !a.startsWith("--"));
  const targets =
    requestedIds.length > 0
      ? SLIDES.filter((s) => requestedIds.includes(s.id))
      : SLIDES;

  if (targets.length === 0) {
    console.error("No matching slide IDs. Valid:", SLIDES.map((s) => s.id).join(", "));
    process.exit(1);
  }

  if (mipmapsOnly) {
    for (const slide of targets) {
      await buildMipmapsForSlide(slide, force);
    }
    return;
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.error("ERROR: GEMINI_API_KEY is not set in environment or .env.local.");
    process.exit(1);
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });

  for (const slide of targets) {
    await generateOne(ai, slide, force);
  }

  if (shouldApply) {
    applyToHeroBannersConfig();
  }
}

main().catch((err) => {
  console.error("Generation failed:", err?.message || err);
  process.exit(1);
});
