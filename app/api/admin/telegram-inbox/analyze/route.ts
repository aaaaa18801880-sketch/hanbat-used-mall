// 파일 경로: app/api/admin/telegram-inbox/analyze/route.ts
import { NextRequest, NextResponse } from "next/server";
import { createAnonServerClient } from "../../../../../lib/supabase";
import { PRODUCT_STATUS, sanitizeOldManufactureYear } from "../../../../../lib/site";
import { resolveAnalyzedProductCategory } from "../../../../../lib/product-category-audit";
import { parseAnalyzedImageCrops } from "../../../../../lib/image-smart-crop";
import {
  buildProductAnalysisGeminiConfig,
  buildProductAnalysisPrompt,
  extractPhotoMismatchNotice,
  sanitizeProductDraftArray,
  sanitizeProductDraftText,
} from "../../../../../lib/product-ai-prompt";
import {
  checkRateLimit,
  getClientIp,
  verifyAdminRequest,
} from "../../../../../lib/server-security";
import {
  GEMINI_MODELS,
  generateGeminiWithFallback,
  getGeminiErrorStatus,
  parseGeminiJsonObject,
  resolveGeminiModel,
  type GeminiInlineImagePart,
} from "../../../../../lib/server-gemini";
import {
  fetchTelegramFileBuffer,
  getTelegramBotToken,
  getTelegramIngestChatId,
} from "../../../../../lib/telegram-server";
import { createAiVisionJpeg } from "../../../../../lib/server-image-sharp";
import {
  normalizeQuarterTurnDegrees,
  orderCommitInboxPhotos,
  sanitizeManualRotationMap,
  TELEGRAM_MAX_PHOTOS_PER_PRODUCT,
  type TelegramAnalyzedRotation,
  type TelegramInboxDraft,
  type TelegramInboxPhoto,
} from "../../../../../lib/telegram-inbox";

export const runtime = "nodejs";
export const maxDuration = 45;

const DEFAULT_GEMINI_MODEL = resolveGeminiModel(
  process.env.GEMINI_MODEL,
  GEMINI_MODELS.defaultFlash
);
const FALLBACK_GEMINI_MODEL = resolveGeminiModel(
  process.env.GEMINI_FALLBACK_MODEL,
  GEMINI_MODELS.fallbackFlash
);

/**
 * 수집함 묶음(1~3장)에 대해 DB 잠금·Storage 업로드 없이 AI 상품 초안만 경량 생성합니다.
 * - 타임아웃이나 Gemini 429가 발생해도 사진 상태('pending')가 전혀 오염되지 않습니다.
 * - 반환된 초안은 수집함 카드/드로어에서 수정 후 commit API로 즉시 '판매중' 등록(AI 0회)할 수 있습니다.
 */
export async function POST(req: NextRequest) {
  const adminCheck = await verifyAdminRequest(req);
  if (!adminCheck.ok) {
    return NextResponse.json(
      { error: adminCheck.error || "관리자 권한이 필요합니다." },
      { status: adminCheck.status }
    );
  }

  const rate = await checkRateLimit(
    `tg_analyze:${adminCheck.email || getClientIp(req)}`,
    120,
    60 * 1000,
    { failureMode: "fail-open" }
  );
  if (!rate.allowed) {
    return NextResponse.json(
      {
        error: `요청이 너무 많습니다. ${rate.retryAfterSec}초 후 다시 시도해 주세요.`,
      },
      { status: 429 }
    );
  }

  const apiKey = process.env.GEMINI_API_KEY;
  const botToken = getTelegramBotToken();
  if (!apiKey || !botToken) {
    return NextResponse.json(
      { error: "GEMINI_API_KEY 또는 TELEGRAM_BOT_TOKEN 설정이 필요합니다." },
      { status: 503 }
    );
  }

  let body: {
    photoIds?: unknown;
    categoryHint?: unknown;
    manualRotations?: unknown;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: "잘못된 요청 형식입니다." },
      { status: 400 }
    );
  }

  const photoIds = Array.isArray(body.photoIds)
    ? body.photoIds
        .map((id) => (typeof id === "string" ? id.trim() : ""))
        .filter(Boolean)
    : [];

  if (photoIds.length === 0) {
    return NextResponse.json(
      { error: "초안을 생성할 사진 ID가 필요합니다." },
      { status: 400 }
    );
  }

  if (photoIds.length > TELEGRAM_MAX_PHOTOS_PER_PRODUCT) {
    return NextResponse.json(
      {
        error: `한 상품당 최대 ${TELEGRAM_MAX_PHOTOS_PER_PRODUCT}장까지만 초안을 생성할 수 있습니다.`,
      },
      { status: 400 }
    );
  }

  const manualRotationMap = sanitizeManualRotationMap(
    body.manualRotations,
    photoIds
  );
  const categoryHint =
    typeof body.categoryHint === "string"
      ? body.categoryHint.trim().slice(0, 60)
      : "";

  try {
    const supabase = createAnonServerClient(adminCheck.accessToken);
    const ingestChatId = getTelegramIngestChatId();

    let query = supabase
      .from("telegram_inbox_photos")
      .select("*")
      .in("id", photoIds)
      .eq("status", "pending");
    if (ingestChatId) {
      query = query.eq("chat_id", ingestChatId);
    }

    const { data, error } = await query;
    if (error) throw error;

    const rows = (data ?? []) as TelegramInboxPhoto[];
    if (rows.length === 0) {
      return NextResponse.json(
        { error: "이미 등록되었거나 찾을 수 없는 사진 묶음입니다." },
        { status: 404 }
      );
    }

    const ordered = orderCommitInboxPhotos(rows, photoIds);

    const downloaded = await Promise.all(
      ordered.map((p) =>
        fetchTelegramFileBuffer({
          botToken,
          fileId: p.file_id,
          timeoutMs: 12000,
        })
      )
    );

    const visionPrepared = await Promise.all(
      downloaded.map((item, idx) => {
        const manualDeg = manualRotationMap[ordered[idx].id] ?? 0;
        return createAiVisionJpeg(item.buffer, 960, manualDeg);
      })
    );

    const imageParts: GeminiInlineImagePart[] = visionPrepared.map((vision) => ({
      inlineData: {
        mimeType: vision.mimeType,
        data: vision.buffer.toString("base64"),
      },
    }));

    const currentYear = new Date().getFullYear();
    const prompt = buildProductAnalysisPrompt({
      currentYear,
      categoryHint,
    });

    const { text: aiText, modelUsed } = await generateGeminiWithFallback({
      apiKey,
      defaultModel: DEFAULT_GEMINI_MODEL,
      fallbackModel: FALLBACK_GEMINI_MODEL,
      prompt,
      imageParts,
      config: buildProductAnalysisGeminiConfig({
        photoCount: ordered.length,
      }),
      timeoutMs: 25000,
    });

    const { parsed } = parseGeminiJsonObject(aiText);
    const rawParsed = parsed ?? {};

    const aiCategory =
      typeof rawParsed.category === "string" ? rawParsed.category.trim() : "";
    const rawTitle =
      typeof rawParsed.title === "string" ? rawParsed.title.trim() : "";
    const finalCategory = resolveAnalyzedProductCategory({
      aiCategory,
      title: rawTitle,
      categoryHint,
    });

    let modelNumber = rawParsed.modelNumber
      ? String(rawParsed.modelNumber).trim()
      : "";
    if (modelNumber === "미확인") modelNumber = "";

    const baseTitle =
      rawTitle ||
      (modelNumber
        ? `${finalCategory} (${modelNumber})`
        : `${finalCategory} 실매물`);

    const rawSpecDetails =
      typeof rawParsed.specDetails === "string"
        ? rawParsed.specDetails.trim()
        : "";

    const yearCleaned = sanitizeOldManufactureYear(
      {
        category: finalCategory,
        title: sanitizeProductDraftText(baseTitle) || baseTitle,
        specDetails: sanitizeProductDraftText(rawSpecDetails),
        modelNumber,
        photoObserved: sanitizeProductDraftArray(
          Array.isArray(rawParsed.photoObserved)
            ? rawParsed.photoObserved.map(String)
            : []
        ),
        searchDerivedSpecs: sanitizeProductDraftArray(
          Array.isArray(rawParsed.searchDerivedSpecs)
            ? rawParsed.searchDerivedSpecs.map(String)
            : []
        ),
        needsReview: sanitizeProductDraftArray(
          Array.isArray(rawParsed.needsReview)
            ? rawParsed.needsReview.map(String)
            : []
        ),
      },
      currentYear
    );

    const imageCrops = parseAnalyzedImageCrops(rawParsed.imageCrops);
    const imageRotations: TelegramAnalyzedRotation[] = [];
    if (Array.isArray(rawParsed.imageRotations)) {
      for (const r of rawParsed.imageRotations as Array<{
        index?: unknown;
        rotate?: unknown;
      }>) {
        const index = Number(r.index);
        const rotate = normalizeQuarterTurnDegrees(r.rotate);
        if (
          Number.isInteger(index) &&
          index >= 1 &&
          index <= ordered.length &&
          rotate !== 0
        ) {
          imageRotations.push({ index, rotate });
        }
      }
    }

    const mismatchNotice = extractPhotoMismatchNotice(rawParsed);
    const mergedNeedsReview = mismatchNotice
      ? [mismatchNotice, ...(yearCleaned.needsReview ?? [])]
      : yearCleaned.needsReview ?? [];

    const draft: TelegramInboxDraft = {
      title: yearCleaned.title || baseTitle,
      category: yearCleaned.category || finalCategory,
      modelNumber: yearCleaned.modelNumber || modelNumber,
      price: "",
      description: yearCleaned.specDetails || rawSpecDetails,
      targetStatus: PRODUCT_STATUS.SELLING,
      photoObserved: yearCleaned.photoObserved ?? [],
      needsReview: mergedNeedsReview,
      imageRotations,
      imageCrops,
      modelUsed,
      analyzedAt: new Date().toISOString(),
    };

    return NextResponse.json({
      ok: true,
      modelUsed,
      draft,
    });
  } catch (err: unknown) {
    return NextResponse.json(
      {
        error:
          err instanceof Error && err.message.trim()
            ? err.message.trim()
            : "AI 초안 생성 중 오류가 발생했습니다. 직접 입력해 등록할 수 있습니다.",
      },
      { status: getGeminiErrorStatus(err) }
    );
  }
}
