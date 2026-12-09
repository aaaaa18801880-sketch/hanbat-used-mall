#!/usr/bin/env node
// Resumable small-batch generator for homepage studio assets using gemini-nano-banana-3 (1K/2K).
// Usage: node scripts/generate-site-assets-nb3.mjs --group intent [--force]
//        node scripts/generate-site-assets-nb3.mjs --group showroom [--force]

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

const GROUPS = {
  intent: {
    imageSize: "2K",
    aspectRatio: "4:3",
    outWidth: 1200,
    outHeight: 900,
    format: "webp",
    items: [
      {
        id: "buyback",
        output: "public/images/intent/buyback-3d.webp",
        prompt:
          "Flagship commercial studio photography in Apple and DJI showroom aesthetic, aspect ratio 4:3. Inside a bright warm-stone architectural Korean studio room with soft travertine plinth and gentle diagonal natural morning window light on a clean warm plaster wall, stage two spotless modern Korean home appliances side by side with generous clean margins: on the left a sleek matte-white front-load drum washing machine with minimalist dark tinted glass door, and on the right a refined champagne-beige bespoke 4-door refrigerator with satin matte glass panels. Clean studio clarity, realistic satin metal and glass micro-textures, soft grounded contact shadows, zero clutter. Strictly no text, no brand logos, no stickers, no numbers, no watermarks.",
      },
      {
        id: "showroom",
        output: "public/images/intent/showroom-3d.webp",
        prompt:
          "Flagship commercial studio photography in Apple gallery showroom aesthetic, aspect ratio 4:3. On a clean sculpted warm travertine stone architectural podium against a serene, luminous pale studio gallery backdrop (#F4F6FA with soft warm architectural light), stage two immaculate Korean flagship appliances side by side with generous clean margins: a refined matte-beige 4-door French refrigerator and a sleek modern Korean matte-white standing tower air conditioner featuring a completely smooth spotless flat front panel and two clean circular recessed upper cooling outlets (like a flagship LG Whisen standing air conditioner, zero mottled texture). Crisp soft gallery key lighting, pristine satin surfaces, subtle grounded shadows. Strictly no text, no brand logos, no labels, no stickers, no watermarks.",
      },
      {
        id: "commercial",
        output: "public/images/intent/commercial-3d.webp",
        prompt:
          "Flagship commercial studio photography in DJI precision engineering and warm architectural showroom aesthetic, aspect ratio 4:3. Inside a clean modern Korean warm-stone architectural interior with travertine wall and smooth matte stone floor, stage two spotless commercial kitchen appliances side by side with generous clean margins: a pristine heavy-duty Korean 45-box 4-door brushed stainless steel upright commercial refrigerator and a tall crystal-clear glass chilled beverage showcase refrigerator with soft neutral-white LED interior shelf lighting holding plain unbranded clear glass bottles and plain matte metallic cans. Crisp gallery daylight, refined brushed steel specular highlights, clean glass reflections, grounded contact shadows. Strictly no text, no brand logos, no drink labels, no stickers, no watermarks.",
      },
    ],
  },
  showroom: {
    imageSize: "1K",
    aspectRatio: "1:1",
    outWidth: 512,
    outHeight: 512,
    format: "jpeg",
    items: [
      {
        id: "all",
        output: "public/images/showroom/all.jpg",
        prompt:
          "Minimalist Apple-store style 1:1 square studio product thumbnail on a clean uniform soft light-gray studio backdrop (#F4F5F7). Neatly arranged compact hero trio of spotless Korean home appliances centered with generous padding: a matte-beige 4-door refrigerator, a sleek white front-load drum washing machine, and a slim white standing tower air conditioner with smooth front panel. Crisp soft diffused overhead studio lighting, subtle soft contact shadows on seamless #F4F5F7 floor. Strictly no text, no brand logos, no badges, no watermarks.",
      },
      {
        id: "aircon",
        output: "public/images/showroom/aircon.jpg",
        prompt:
          "Minimalist Apple-store style 1:1 square studio product thumbnail on a clean uniform soft light-gray studio backdrop (#F4F5F7). Centered with generous margins: a sleek modern Korean matte-white standing tower air conditioner (smooth spotless front panel with two clean circular upper cooling outlets) paired cleanly with a compact white wall-mounted inverter air conditioner floating slightly upper-right. Crisp diffused studio lighting, soft grounded shadow on seamless #F4F5F7 surface. Strictly no text, no brand logos, no watermarks.",
      },
      {
        id: "fridge",
        output: "public/images/showroom/fridge.jpg",
        prompt:
          "Minimalist Apple-store style 1:1 square studio product thumbnail on a clean uniform soft light-gray studio backdrop (#F4F5F7). Centered with generous margins: a flagship Korean bespoke matte-beige and satin-white 4-door French refrigerator angled slightly at a refined 3/4 view. Crisp diffused studio lighting, pristine satin glass panels, subtle soft contact shadow on seamless #F4F5F7 floor. Strictly no text, no brand logos, no watermarks.",
      },
      {
        id: "washer",
        output: "public/images/showroom/washer.jpg",
        prompt:
          "Minimalist Apple-store style 1:1 square studio product thumbnail on a clean uniform soft light-gray studio backdrop (#F4F5F7). Centered with generous margins: a spotless modern Korean matte-white front-load drum washing machine with sleek dark tinted circular glass door at a subtle 3/4 studio angle. Crisp diffused overhead studio lighting, soft grounded shadow on seamless #F4F5F7 floor. Strictly no text, no brand logos, no watermarks.",
      },
      {
        id: "small",
        output: "public/images/showroom/small.jpg",
        prompt:
          "Minimalist Apple-store style 1:1 square studio product thumbnail on a clean uniform soft light-gray studio backdrop (#F4F5F7). Centered with generous margins: a sleek bezel-less modern flat-screen smart TV on a minimalist metal stand paired neatly beside a compact matte-white modern countertop microwave oven. Crisp diffused studio lighting, subtle soft contact shadows on seamless #F4F5F7 floor. Strictly no text, no brand logos, no screen UI text, no watermarks.",
      },
      {
        id: "biz-fridge",
        output: "public/images/showroom/biz-fridge.jpg",
        prompt:
          "Minimalist Apple-store style 1:1 square studio product thumbnail on a clean uniform soft light-gray studio backdrop (#F4F5F7). Centered with generous margins: a spotless Korean commercial 45-box 4-door brushed stainless steel upright kitchen refrigerator at a clean subtle 3/4 studio angle. Crisp diffused studio lighting, refined metallic sheen, subtle soft contact shadow on seamless #F4F5F7 floor. Strictly no text, no brand logos, no stickers, no watermarks.",
      },
      {
        id: "showcase",
        output: "public/images/showroom/showcase.jpg",
        prompt:
          "Minimalist Apple-store style 1:1 square studio product thumbnail on a clean uniform soft light-gray studio backdrop (#F4F5F7). Centered with generous margins: a tall pristine Korean commercial clear-glass chilled beverage showcase refrigerator with soft neutral-white interior shelf lighting and spotless empty white wire racks at a subtle 3/4 view. Crisp diffused studio lighting, crystal-clear glass reflections, soft grounded shadow on seamless #F4F5F7 floor. Strictly no text, no brand logos, no watermarks.",
      },
      {
        id: "kitchen",
        output: "public/images/showroom/kitchen.jpg",
        prompt:
          "Minimalist Apple-store style 1:1 square studio product thumbnail on a clean uniform soft light-gray studio backdrop (#F4F5F7). Centered with generous margins: a spotless Korean commercial brushed stainless steel cube ice maker paired neatly beside a sleek stainless undercounter commercial dishwasher at a subtle 3/4 angle. Crisp diffused studio lighting, clean brushed steel finish, subtle soft contact shadows on seamless #F4F5F7 floor. Strictly no text, no brand logos, no watermarks.",
      },
    ],
  },
  purchase: {
    imageSize: "2K",
    aspectRatio: "16:9",
    outWidth: 1280,
    outHeight: 720,
    format: "jpeg",
    items: [
      {
        id: "eligible",
        output: "public/images/purchase/eligible-appliances.jpg",
        prompt:
          "Editorial architectural photography of immaculate modern Korean home appliances, aspect ratio 16:9. Inside a bright, sunlit contemporary Korean apartment living-kitchen space with warm oak wood flooring and clean matte plaster walls, display three spotless well-kept modern appliances neatly arranged with clean spacing: a champagne-beige bespoke 4-door French refrigerator, a crisp matte-white front-load drum washing machine with dark glass door, and a sleek matte-white standing tower air conditioner featuring a completely smooth flat front panel and two clean circular recessed upper outlets (zero mottled texture). Natural morning daylight, razor-sharp editorial realism, calm clean composition. Strictly no text, no brand logos, no stickers, no watermarks.",
      },
      {
        id: "excluded",
        output: "public/images/purchase/excluded-appliances.jpg",
        prompt:
          "Realistic documentary editorial photography showing clearly worn-out, unsellable old home appliances for a buyback exclusion guide, aspect ratio 16:9. Inside a dimly lit utility balcony / basement storage corner with raw concrete floor, show an heavily aged yellowed 1990s-style refrigerator with visible rust corrosion along the bottom door seam and dented side panel next to an old cracked, heavily weathered top-load washing machine with a broken lid hinge. Natural overcast ambient light, crisp documentary realism, authentic wear and tear without gross filth or graphic trash. Strictly no text, no brand logos, no labels, no watermarks.",
      },
      {
        id: "faq-photo",
        output: "public/images/purchase/faq-photo.jpg",
        prompt:
          "Clean modern Korean lifestyle editorial photography, aspect ratio 16:9. Inside a bright sunlit contemporary Korean apartment kitchen with warm beige cabinetry, an over-the-shoulder medium shot of a person's hands neatly holding a sleek modern smartphone horizontally to take a clear front-facing photo of a spotless matte champagne-beige 4-door refrigerator. The smartphone screen clearly shows the refrigerator framed neatly inside a clean camera viewfinder with no unreadable UI text. Warm natural daylight, shallow depth of field, crisp commercial clarity. Strictly no text, no brand logos, no watermarks.",
      },
      {
        id: "faq-pickup",
        output: "public/images/purchase/faq-pickup.jpg",
        prompt:
          "Clean editorial documentary photography in a modern sunlit Korean residential neighborhood street, aspect ratio 16:9. Two professional Korean appliance delivery technicians wearing neat dark-navy polo work shirts and work gloves carefully loading a large modern refrigerator wrapped securely in thick navy-blue quilted padded moving blankets onto the hydraulic liftgate of a spotless white 1-ton Korean cargo box truck (clean plain white truck body with zero lettering or logos). Bright clear morning daylight, authentic trustworthy service mood, crisp commercial photography. Strictly no text, no Korean characters, no license plate numbers, no logos, no watermarks.",
      },
      {
        id: "faq-commercial",
        output: "public/images/purchase/faq-commercial.jpg",
        prompt:
          "Editorial architectural photography of a spotless modern Korean cafe and restaurant commercial kitchen, aspect ratio 16:9. Bright, well-organized stainless steel commercial kitchen with warm matte tiled walls and clean gray epoxy floor showcasing a heavy-duty 45-box 4-door brushed stainless steel upright refrigerator, an illuminated glass-door beverage showcase chiller stocked with plain unbranded glass bottles, and a brushed stainless undercounter cube ice maker lined up neatly. Crisp neutral daylight, clean brushed steel reflections, trustworthy commercial quality. Strictly no text, no brand logos, no drink labels, no stickers, no watermarks.",
      },
    ],
  },
  refurbish: {
    imageSize: "2K",
    aspectRatio: "4:3",
    outWidth: 1200,
    outHeight: 900,
    format: "jpeg",
    items: [
      {
        id: "intake",
        output: "public/images/field-intake-check.jpg",
        prompt:
          "Editorial commercial documentary photography in bright sunlit Korean home interior, aspect ratio 4:3. A friendly professional Korean appliance technician in his 30s wearing a clean plain dark-navy polo work shirt and neat work gloves kneels beside a modern matte-white Korean standing tower air conditioner (smooth clean front panel with two circular upper cooling outlets) in a sunlit Korean apartment living room, carefully inspecting cool airflow and checking a digital diagnostic temperature/pressure meter in his hand. Natural morning daylight, warm oak flooring, crisp depth of field, trustworthy precision service atmosphere. Strictly no text, no brand logos, no legible numbers on screen, no watermarks.",
      },
      {
        id: "wash",
        output: "public/images/high-pressure-wash.jpg",
        prompt:
          "Editorial commercial documentary photography in a clean, brightly lit modern Korean appliance workshop cleaning bay, aspect ratio 4:3. A professional Korean technician wearing a neat plain dark-navy polo shirt, waterproof apron, and rubber gloves uses a precision high-pressure water spray lance to thoroughly rinse and clean the gleaming stainless steel drum and open front filter housing of a modern white front-load washing machine and an adjacent clean air conditioner cooling fin assembly, with fine crisp water mist catching bright clean studio daylight on a clean gray drained tile floor. Hygienic, spotless, trustworthy workshop aesthetic. Strictly no text, no brand logos, no watermarks.",
      },
      {
        id: "precheck",
        output: "public/images/precheck-operation.jpg",
        prompt:
          "Editorial commercial documentary photography inside a bright, orderly modern Korean appliance showroom inspection bay, aspect ratio 4:3. A professional Korean technician wearing a clean plain dark-navy polo work shirt and white inspection gloves stands beside a spotless champagne-beige bespoke 4-door French refrigerator with its upper doors open showing crisp glowing neutral-white LED interior lighting and immaculate glass shelves, using a compact infrared thermometer to verify cold cooling performance before delivery. Bright clean showroom daylight, polished floor, razor-sharp commercial clarity. Strictly no text, no brand logos, no stickers, no watermarks.",
      },
      {
        id: "delivery",
        output: "public/images/direct-delivery-install.jpg",
        prompt:
          "Editorial commercial documentary photography inside a bright, sunlit contemporary Korean apartment kitchen, aspect ratio 4:3. Two professional Korean appliance delivery technicians wearing matching clean plain dark-navy polo work shirts and grip gloves carefully position and check the level alignment of a spotless matte champagne-beige 4-door refrigerator into a clean warm-wood kitchen alcove, with a small bubble level resting neatly near the edge. Warm natural daylight through apartment windows, spotless oak floors, trustworthy direct delivery and installation craftsmanship. Strictly no text, no brand logos, no stickers, no watermarks.",
      },
    ],
  },
};

async function callNanoBanana(ai, prompt, aspectRatio, imageSize) {
  let lastErr;
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      return await ai.models.generateContent({
        model: "gemini-nano-banana-3",
        contents: { parts: [{ text: prompt }] },
        config: {
          imageConfig: {
            aspectRatio,
            imageSize,
          },
        },
      });
    } catch (err) {
      lastErr = err;
      const msg = String(err?.message || err);
      if (attempt < 2 && /429|500|503|RESOURCE_EXHAUSTED|UNAVAILABLE/i.test(msg)) {
        await new Promise((r) => setTimeout(r, 5000));
        continue;
      }
      throw err;
    }
  }
  throw lastErr;
}

async function generateItem(ai, group, item, force) {
  const outPath = path.join(process.cwd(), item.output);
  if (!force && fs.existsSync(outPath) && fs.statSync(outPath).size > 10_000) {
    console.log(`[SKIP] ${item.id} -> ${item.output}`);
    return;
  }

  console.log(
    `[GEN ] ${item.id} (${group.imageSize} ${group.aspectRatio}) via gemini-nano-banana-3...`
  );
  const started = Date.now();
  const response = await callNanoBanana(
    ai,
    item.prompt,
    group.aspectRatio,
    group.imageSize
  );

  const parts = response.candidates?.[0]?.content?.parts ?? [];
  let imageData = null;
  for (const part of parts) {
    if (part.thought) continue;
    if (part.inlineData?.data) {
      imageData = part.inlineData.data;
      break;
    }
  }
  if (!imageData) {
    throw new Error(`No image returned for "${item.id}"`);
  }

  const rawBuf = Buffer.from(imageData, "base64");
  const rawMeta = await sharp(rawBuf).metadata();

  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  const pipeline = sharp(rawBuf).resize(group.outWidth, group.outHeight, {
    fit: "cover",
    kernel: sharp.kernel.lanczos3,
  });

  if (group.format === "webp") {
    await pipeline
      .webp({ quality: 90, effort: 5, smartSubsample: true })
      .toFile(outPath);
  } else {
    await pipeline.jpeg({ quality: 92, mozjpeg: true }).toFile(outPath);
  }

  const kb = Math.round(fs.statSync(outPath).size / 1024);
  const sec = ((Date.now() - started) / 1000).toFixed(1);
  console.log(
    `[DONE] ${item.id} -> ${item.output} | raw=${rawMeta.width}x${rawMeta.height} -> out=${group.outWidth}x${group.outHeight} (${kb}KB) in ${sec}s`
  );
}

async function main() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.error("ERROR: GEMINI_API_KEY is not set.");
    process.exit(1);
  }

  const args = process.argv.slice(2);
  const force = args.includes("--force");
  const groupIdx = args.indexOf("--group");
  const groupName = groupIdx !== -1 ? args[groupIdx + 1] : "";
  const group = GROUPS[groupName];
  if (!group) {
    console.error("Usage: --group <intent|showroom> [id ...] [--force]");
    process.exit(1);
  }

  const ids = args.filter(
    (a, idx) => !a.startsWith("--") && idx !== groupIdx + 1
  );
  const targets =
    ids.length > 0 ? group.items.filter((it) => ids.includes(it.id)) : group.items;

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { "User-Agent": "aistudio-build" } },
  });

  for (const item of targets) {
    await generateItem(ai, group, item, force);
  }
}

main().catch((err) => {
  console.error("Failed:", err?.message || err);
  process.exit(1);
});
