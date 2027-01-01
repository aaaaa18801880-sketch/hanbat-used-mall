// 파일 경로: app/api/admin/telegram-inbox/commit/route.ts
import { NextRequest, NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { submitIndexNowUrls } from "../../../../../lib/indexnow";
import { createAnonServerClient } from "../../../../../lib/supabase";
import {
  extractStorageFilesByBucket,
  PRODUCT_STATUS,
  sanitizeOldManufactureYear,
  STORAGE_BUCKETS,
} from "../../../../../lib/site";
import { buildProductMutationPayload } from "../../../../../lib/product-ops";
import { resolveAnalyzedProductCategory } from "../../../../../lib/product-category-audit";
import { parseAnalyzedImageCrops } from "../../../../../lib/image-smart-crop";
import {
  buildProductAnalysisGeminiConfig,
  buildProductAnalysisPrompt,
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
import {
  createAiVisionJpeg,
  processTelegramOriginalToProductWebp,
} from "../../../../../lib/server-image-sharp";
import {
  isGroupOrderCustomized,
  orderCommitInboxPhotos,
  orderCommitItemsWithPrimaryExterior,
  parseCommitDraftInput,
  resolveCommitTargetStatus,
  resolvePhotoCommitRotations,
  sanitizeManualRotationMap,
  TELEGRAM_MAX_PHOTOS_PER_PRODUCT,
  type TelegramInboxPhoto,
} from "../../../../../lib/telegram-inbox";

export const runtime = "nodejs";
export const maxDuration = 60;

const MAX_COMMIT_PHOTOS = TELEGRAM_MAX_PHOTOS_PER_PRODUCT;
const DEFAULT_GEMINI_MODEL = resolveGeminiModel(
  process.env.GEMINI_MODEL,
  GEMINI_MODELS.defaultFlash
);
const FALLBACK_GEMINI_MODEL = resolveGeminiModel(
  process.env.GEMINI_FALLBACK_MODEL,
  GEMINI_MODELS.fallbackFlash
);

function extractErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof Error && err.message.trim()) {
    return err.message.trim();
  }
  if (err && typeof err === "object") {
    const rec = err as {
      message?: unknown;
      details?: unknown;
      code?: unknown;
    };
    const msg = typeof rec.message === "string" ? rec.message.trim() : "";
    const code = typeof rec.code === "string" ? rec.code.trim() : "";
    const details = typeof rec.details === "string" ? rec.details.trim() : "";
    if (msg) {
      const suffix = [code && `(${code})`, details].filter(Boolean).join(" ");
      return suffix ? `${msg} ${suffix}` : msg;
    }
  }
  return fallback;
}

function isStatusCheckConstraintError(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const rec = err as { code?: unknown; message?: unknown };
  const code = typeof rec.code === "string" ? rec.code : "";
  const message = typeof rec.message === "string" ? rec.message : "";
  return (
    code === "23514" &&
    /telegram_inbox_photos_status_check|status/i.test(message)
  );
}

/**
 * 단일 제품 묶음(1~3장)을 순차 커밋 처리:
 * 1) 텔레그램 고해상도 원본 병렬 다운로드
 * 2) 수집함 수동 회전 선적용 -> AI 제목·카테고리·모델명·스펙·회전·스마트크롭 좌표 판독
 * 3) 단일 패스 Sharp 고화질 WebP(1440px) 병렬 변환 + Supabase Storage 병렬 업로드
 * 4) products [검수대기] 비공개 저장 -> 수집함 committed 마킹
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
    `tg_commit:${adminCheck.email || getClientIp(req)}`,
    120,
    60 * 1000,
    { failureMode: "fail-open" }
  );
  if (!rate.allowed) {
    return NextResponse.json(
      { error: `요청이 너무 많습니다. ${rate.retryAfterSec}초 후 다시 시도해 주세요.` },
      { status: 429 }
    );
  }

  const apiKey = process.env.GEMINI_API_KEY;
  const botToken = getTelegramBotToken();
  if (!botToken) {
    return NextResponse.json(
      { error: "TELEGRAM_BOT_TOKEN 설정이 필요합니다." },
      { status: 503 }
    );
  }

  let body: {
    photoIds?: unknown;
    categoryHint?: unknown;
    manualRotations?: unknown;
    preserveOrder?: unknown;
    draft?: unknown;
    targetStatus?: unknown;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "잘못된 요청 형식입니다." }, { status: 400 });
  }

  const parsedDraftRes = parseCommitDraftInput(body.draft);
  if (!parsedDraftRes.ok) {
    return NextResponse.json({ error: parsedDraftRes.error }, { status: 400 });
  }
  const userDraft = parsedDraftRes.draft;
  const targetStatus = resolveCommitTargetStatus(
    body.targetStatus,
    Boolean(userDraft)
  );

  if (!userDraft && !apiKey) {
    return NextResponse.json(
      {
        error:
          "GEMINI_API_KEY가 설정되지 않았습니다. 수집함에서 제목을 직접 입력하면 AI 없이 바로 등록할 수 있습니다.",
      },
      { status: 503 }
    );
  }

  const rawPhotoIds = Array.isArray(body.photoIds)
    ? body.photoIds
        .map((id) => (typeof id === "string" ? id.trim() : ""))
        .filter(Boolean)
    : [];

  if (rawPhotoIds.length === 0) {
    return NextResponse.json(
      { error: "등록할 제품 묶음 사진 ID가 필요합니다." },
      { status: 400 }
    );
  }

  if (rawPhotoIds.length > MAX_COMMIT_PHOTOS) {
    return NextResponse.json(
      {
        error: `한 상품당 최대 ${MAX_COMMIT_PHOTOS}장까지만 등록할 수 있습니다 (현재 ${rawPhotoIds.length}장). [여기서 나누기]로 2~3장씩 분리해 주세요.`,
      },
      { status: 400 }
    );
  }

  const photoIds = rawPhotoIds;
  const manualRotationMap = sanitizeManualRotationMap(
    body.manualRotations,
    photoIds
  );

  const categoryHint =
    typeof body.categoryHint === "string"
      ? body.categoryHint.trim().slice(0, 60)
      : "";

  const supabase = createAnonServerClient(adminCheck.accessToken);
  const ingestChatId = getTelegramIngestChatId();
  const uploadedUrls: string[] = [];
  let claimedIds: string[] = [];

  let usedProcessingClaim = false;

  try {
    let claimQuery = supabase
      .from("telegram_inbox_photos")
      .update({ status: "processing" })
      .in("id", photoIds)
      .eq("status", "pending");
    if (ingestChatId) {
      claimQuery = claimQuery.eq("chat_id", ingestChatId);
    }
    const claimRes = await claimQuery.select("*");
    let claimedRows: TelegramInboxPhoto[] = [];

    if (claimRes.error) {
      // 구버전 DB 스키마(status CHECK에 'processing' 미포함) 호환 폴백
      if (isStatusCheckConstraintError(claimRes.error)) {
        let fallbackQuery = supabase
          .from("telegram_inbox_photos")
          .select("*")
          .in("id", photoIds)
          .eq("status", "pending");
        if (ingestChatId) {
          fallbackQuery = fallbackQuery.eq("chat_id", ingestChatId);
        }
        const fallbackRes = await fallbackQuery;
        if (fallbackRes.error) throw fallbackRes.error;
        claimedRows = (fallbackRes.data ?? []) as TelegramInboxPhoto[];
      } else {
        throw claimRes.error;
      }
    } else {
      usedProcessingClaim = true;
      claimedRows = (claimRes.data ?? []) as TelegramInboxPhoto[];
      claimedIds = claimedRows.map((p) => p.id);
    }

    if (claimedRows.length === 0) {
      return NextResponse.json(
        { error: "이미 등록되었거나 다른 탭에서 처리 중인 사진 묶음입니다." },
        { status: 409 }
      );
    }

    if (claimedRows.length !== photoIds.length) {
      if (usedProcessingClaim && claimedIds.length > 0) {
        await supabase
          .from("telegram_inbox_photos")
          .update({ status: "pending" })
          .in("id", claimedIds)
          .eq("status", "processing");
      }
      claimedIds = [];
      return NextResponse.json(
        {
          error:
            "선택한 사진 중 일부가 이미 처리 중이거나 등록 완료되었습니다. 수집함을 새로고침한 뒤 다시 시도해 주세요.",
        },
        { status: 409 }
      );
    }

    const ordered = orderCommitInboxPhotos(claimedRows, photoIds);
    const shouldPreserveOrder =
      body.preserveOrder === true || isGroupOrderCustomized(ordered);

    // 1) 텔레그램 원본 병렬 다운로드
    const downloadedOriginals = await Promise.all(
      ordered.map((p) =>
        fetchTelegramFileBuffer({
          botToken,
          fileId: p.file_id,
          timeoutMs: 12000,
        })
      )
    );

    // 2) 사용자 확정 초안이 있으면 Gemini 호출 생략(AI 비용 0원 · 3~5초 고속 등록)
    let modelUsed = "user-draft";
    let finalTitle = "";
    let finalCategoryResolved = "";
    let finalModelNumber = "";
    let finalDescription = "";
    let finalPrice = 0;
    let cropByIndex = new Map<
      number,
      ReturnType<typeof parseAnalyzedImageCrops>[number]
    >();
    const aiRotationByIndex = new Map<number, number>();
    let precomputedLumByIndex: Array<number | undefined> = [];

    if (userDraft) {
      finalTitle = userDraft.title;
      finalCategoryResolved = userDraft.category;
      finalModelNumber = userDraft.modelNumber;
      finalDescription = userDraft.description;
      finalPrice = userDraft.price;
      cropByIndex = new Map(
        userDraft.imageCrops.map((c) => [c.index - 1, c])
      );
      for (const r of userDraft.imageRotations) {
        aiRotationByIndex.set(r.index - 1, r.rotate);
      }
    } else {
      const aiTargetCount = Math.min(downloadedOriginals.length, 3);
      const visionPrepared = await Promise.all(
        downloadedOriginals.slice(0, aiTargetCount).map(async (item, idx) => {
          const manualDeg = manualRotationMap[ordered[idx].id] ?? 0;
          return createAiVisionJpeg(item.buffer, 960, manualDeg);
        })
      );
      precomputedLumByIndex = visionPrepared.map((v) => v.meanLum);

      const imageParts: GeminiInlineImagePart[] = visionPrepared.map(
        (vision) => ({
          inlineData: {
            mimeType: vision.mimeType,
            data: vision.buffer.toString("base64"),
          },
        })
      );

      const currentYear = new Date().getFullYear();
      const prompt = buildProductAnalysisPrompt({
        currentYear,
        categoryHint,
      });

      const aiRes = await generateGeminiWithFallback({
        apiKey: apiKey!,
        defaultModel: DEFAULT_GEMINI_MODEL,
        fallbackModel: FALLBACK_GEMINI_MODEL,
        prompt,
        imageParts,
        config: buildProductAnalysisGeminiConfig({
          photoCount: imageParts.length,
          useSearch: false,
        }),
        timeoutMs: 20000,
      });
      modelUsed = aiRes.modelUsed;

      const { parsed } = parseGeminiJsonObject(aiRes.text);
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
          : "중고 가전 실매물 (검수필요)");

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
          needsReview: [],
        },
        currentYear
      );

      finalTitle = yearCleaned.title || baseTitle;
      finalCategoryResolved = yearCleaned.category || finalCategory;
      finalModelNumber = modelNumber;
      finalDescription = yearCleaned.specDetails || rawSpecDetails;

      const parsedCrops = parseAnalyzedImageCrops(rawParsed.imageCrops);
      cropByIndex = new Map(parsedCrops.map((c) => [c.index - 1, c]));

      if (Array.isArray(rawParsed.imageRotations)) {
        for (const r of rawParsed.imageRotations as Array<{
          index?: unknown;
          rotate?: unknown;
        }>) {
          const idx = typeof r.index === "number" ? r.index - 1 : -1;
          const deg = typeof r.rotate === "number" ? r.rotate : 0;
          if (idx >= 0 && [90, 180, 270].includes(deg)) {
            aiRotationByIndex.set(idx, deg);
          }
        }
      }
    }

    // 3) 제품 외관 사진이 대표 1번(0번 인덱스)에 오도록 정렬 후 단일 패스 WebP 1440px 병렬 변환 및 업로드
    const preparedOriginals = downloadedOriginals.map((orig, i) => {
      const crop = cropByIndex.get(i) ?? null;
      const rot = resolvePhotoCommitRotations({
        manualDeg: manualRotationMap[ordered[i].id] ?? 0,
        aiDeg: aiRotationByIndex.get(i) ?? 0,
      });
      return {
        original: orig,
        rotateDegrees: rot.totalDeg,
        boxRotateDegrees: rot.postAiDeg,
        precomputedMeanLum: precomputedLumByIndex[i],
        crop,
        role: (crop?.role ?? "other") as "product" | "nameplate" | "other",
      };
    });

    const orderedPrepared = shouldPreserveOrder
      ? preparedOriginals
      : orderCommitItemsWithPrimaryExterior(preparedOriginals);

    const batchTs = Date.now();
    const orderedPublicUrls = new Array<string>(orderedPrepared.length);

    await Promise.all(
      orderedPrepared.map(async (item, i) => {
        const processed = await processTelegramOriginalToProductWebp({
          inputBuffer: item.original.buffer,
          rotateDegrees: item.rotateDegrees,
          boxRotateDegrees: item.boxRotateDegrees,
          precomputedMeanLum: item.precomputedMeanLum,
          crop: item.crop,
          maxEdge: 1440,
        });

        const fileName = `product_tg_${batchTs}_${i + 1}_${Math.random()
          .toString(36)
          .slice(2, 7)}.webp`;

        const { error: upErr } = await supabase.storage
          .from(STORAGE_BUCKETS.inquiries)
          .upload(fileName, processed.buffer, {
            contentType: "image/webp",
          });

        if (upErr) throw upErr;

        const { data: pubUrlData } = supabase.storage
          .from(STORAGE_BUCKETS.inquiries)
          .getPublicUrl(fileName);
        uploadedUrls.push(pubUrlData.publicUrl);
        orderedPublicUrls[i] = pubUrlData.publicUrl;
      })
    );

    uploadedUrls.length = 0;
    uploadedUrls.push(...orderedPublicUrls);

    // 4) products 테이블에 지정 상태('판매중' 즉시 공개 또는 '검수대기')로 저장
    const productPayload = buildProductMutationPayload({
      title: finalTitle,
      category: finalCategoryResolved,
      status: targetStatus,
      price: finalPrice,
      conditionGrade: null,
      description: finalDescription,
      modelName: finalModelNumber || null,
      imageUrls: uploadedUrls,
    });

    const { data: insertedProd, error: insertErr } = await supabase
      .from("products")
      .insert({
        ...productPayload,
        views: 0,
      })
      .select("id, title, category, status, description, image_url, price, views, created_at")
      .single();

    if (insertErr || !insertedProd) {
      throw insertErr || new Error("상품 DB 저장에 실패했습니다.");
    }

    // 5) 수집함 사진 상태를 committed로 전환
    const committedIds = ordered.map((p) => p.id);
    const { error: markErr } = await supabase
      .from("telegram_inbox_photos")
      .update({
        status: "committed",
        committed_product_id: insertedProd.id,
      })
      .in("id", committedIds);

    let markCommittedFailed = false;
    let markCommittedError: string | undefined;
    if (markErr) {
      markCommittedFailed = true;
      markCommittedError = markErr.message;
      console.error("[telegram-inbox/commit] 상태 업데이트 경고:", markErr.message);
    }
    claimedIds = [];

    // 6) 판매중 즉시 공개 시 공개 홈·갤러리·셀프견적 캐시만 선택 무효화 (사이트맵·LLMs 피드는 6시간 주기 ISR로 자연 반영)
    if (targetStatus !== PRODUCT_STATUS.PENDING_REVIEW) {
      try {
        for (const p of ["/", "/gallery", "/quote", "/aircon"]) {
          revalidatePath(p);
        }
        revalidateTag("products", "max");
      } catch (e) {
        console.error("[telegram-inbox/commit] 캐시 재검증 경고:", e);
      }

      const publishedId =
        insertedProd && typeof insertedProd === "object" && "id" in insertedProd
          ? String(insertedProd.id)
          : "";
      await submitIndexNowUrls(
        publishedId ? ["/", "/gallery", `/${publishedId}`] : ["/", "/gallery"]
      );
    }

    return NextResponse.json({
      ok: true,
      modelUsed,
      product: insertedProd,
      committedPhotoIds: committedIds,
      ...(markCommittedFailed
        ? {
            markCommittedFailed: true,
            markCommittedError,
          }
        : {}),
    });
  } catch (err: unknown) {
    if (claimedIds.length > 0) {
      try {
        await supabase
          .from("telegram_inbox_photos")
          .update({ status: "pending" })
          .in("id", claimedIds)
          .eq("status", "processing");
      } catch {
        // ignore status rollback failure
      }
    }

    // 업로드된 Storage 파일이 있다면 고아 파일 롤백 정리
    if (uploadedUrls.length > 0) {
      try {
        const { inquiries } = extractStorageFilesByBucket(uploadedUrls);
        if (inquiries.length > 0) {
          await supabase.storage.from(STORAGE_BUCKETS.inquiries).remove(inquiries);
        }
      } catch {
        // ignore rollback failure
      }
    }

    return NextResponse.json(
      {
        error: extractErrorMessage(
          err,
          "상품 일괄 등록 처리 중 오류가 발생했습니다."
        ),
      },
      { status: getGeminiErrorStatus(err) }
    );
  }
}
