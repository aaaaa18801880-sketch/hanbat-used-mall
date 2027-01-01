// 파일 경로: app/api/admin/cleanup-sold-photos/route.ts
import { revalidatePath, revalidateTag } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import {
  createAnonServerClient,
  createServiceRoleClient,
} from "../../../../lib/supabase";
import {
  extractStorageFilesByBucket,
  STORAGE_BUCKETS,
} from "../../../../lib/site";
import {
  checkRateLimit,
  getClientIp,
  verifyAdminRequest,
} from "../../../../lib/server-security";
import { detectOldSoldProductCleanupTargets } from "../../../../lib/telegram-inbox";

export const runtime = "nodejs";
export const maxDuration = 60;

const MAX_PRODUCTS_PER_RUN = 100;
const DB_UPDATE_CONCURRENCY = 10;
const STORAGE_REMOVE_CHUNK = 50;

async function filterUnreferencedCleanupPaths(
  serviceClient: ReturnType<typeof createServiceRoleClient>,
  paths: string[]
): Promise<{ safePaths: string[]; skippedReferencedCount: number; failedCheck: boolean }> {
  if (paths.length === 0) {
    return { safePaths: [], skippedReferencedCount: 0, failedCheck: false };
  }

  try {
    const { data: rpcReferenced, error: rpcErr } = await serviceClient.rpc(
      "get_referenced_storage_paths",
      {
        p_paths: paths,
        p_exclude_inquiry_id: null,
      }
    );
    if (!rpcErr && Array.isArray(rpcReferenced)) {
      const refSet = new Set(rpcReferenced.map((item: unknown) => String(item)));
      const safePaths = paths.filter((p) => !refSet.has(p));
      return {
        safePaths,
        skippedReferencedCount: paths.length - safePaths.length,
        failedCheck: false,
      };
    }
  } catch {
    // RPC 미배포 환경에서는 아래 제한적 조건 조회 폴백 사용
  }

  const orCandidates = paths.filter((p) =>
    /^[a-zA-Z0-9][a-zA-Z0-9._/-]{0,199}$/.test(p) && !p.includes("..")
  );
  if (orCandidates.length !== paths.length) {
    return { safePaths: [], skippedReferencedCount: 0, failedCheck: true };
  }

  const orFilter = orCandidates.map((p) => `image_url.ilike.*${p}*`).join(",");
  const [prodRes, inqUrlRes] = await Promise.all([
    serviceClient.from("products").select("image_url").or(orFilter).limit(50),
    serviceClient
      .from("purchase_requests")
      .select("image_url")
      .or(orFilter)
      .limit(50),
  ]);

  if (prodRes.error || inqUrlRes.error) {
    console.warn(
      "[cleanup-sold-photos] 참조 확인 실패로 Storage 삭제 생략:",
      prodRes.error?.message || inqUrlRes.error?.message
    );
    return { safePaths: [], skippedReferencedCount: 0, failedCheck: true };
  }

  const haystacks: string[] = [];
  for (const row of prodRes.data ?? []) {
    if (typeof row.image_url === "string") haystacks.push(row.image_url);
  }
  for (const row of inqUrlRes.data ?? []) {
    if (typeof row.image_url === "string") haystacks.push(row.image_url);
  }

  const safePaths = paths.filter(
    (filePath) => !haystacks.some((refText) => refText.includes(filePath))
  );
  return {
    safePaths,
    skippedReferencedCount: paths.length - safePaths.length,
    failedCheck: false,
  };
}

/**
 * 판매완료 후 90일+ 경과한 매물의 2번 이후 보조사진을 Storage에서 정리해 무료 1GB 한도를 절약합니다.
 * - 1번 대표 사진은 보존하여 판매 이력 및 SEO 썸네일이 깨지지 않습니다.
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
    `admin_cleanup_sold:${adminCheck.email || getClientIp(req)}`,
    10,
    60 * 1000,
    { failureMode: "fail-open" }
  );
  if (!rate.allowed) {
    return NextResponse.json(
      { error: `사진 정리 요청이 너무 많습니다. ${rate.retryAfterSec}초 후 다시 시도해 주세요.` },
      { status: 429 }
    );
  }

  let body: { dryRun?: unknown; confirmDelete?: unknown; minAgeDays?: unknown } = {};
  try {
    body = await req.json();
  } catch {
    body = {};
  }

  const dryRun = body.dryRun !== false || body.confirmDelete !== true;
  const minAgeDays =
    typeof body.minAgeDays === "number" &&
    Number.isFinite(body.minAgeDays) &&
    body.minAgeDays >= 30
      ? Math.min(365, Math.round(body.minAgeDays))
      : 90;

  try {
    const supabase = createAnonServerClient(adminCheck.accessToken);
    const cutoffIso = new Date(
      Date.now() - minAgeDays * 24 * 60 * 60 * 1000
    ).toISOString();
    const { data, error } = await supabase
      .from("products")
      .select("id, title, category, status, image_url, created_at")
      .eq("status", "판매완료")
      .neq("category", "배송인증")
      .lt("created_at", cutoffIso)
      .order("created_at", { ascending: true })
      .limit(500);

    if (error) throw error;

    const targets = detectOldSoldProductCleanupTargets(data ?? [], {
      minAgeDays,
    });

    const totalRemovablePhotos = targets.reduce(
      (sum, t) => sum + t.removableUrls.length,
      0
    );

    if (dryRun || targets.length === 0) {
      return NextResponse.json({
        ok: true,
        dryRun: true,
        minAgeDays,
        targetCount: targets.length,
        removablePhotoCount: totalRemovablePhotos,
        previewTitles: targets.slice(0, 8).map((t) => t.title),
      });
    }

    const batchTargets = targets.slice(0, MAX_PRODUCTS_PER_RUN);
    let cleanedProductCount = 0;
    let deletedFileCount = 0;
    const cleanedProductIds: string[] = [];
    const removableUrlsFromCleaned: string[] = [];

    // 1) DB 업데이트를 10건 단위 병렬 배치로 처리해 N+1 순차 타임아웃 방지
    for (let i = 0; i < batchTargets.length; i += DB_UPDATE_CONCURRENCY) {
      const chunk = batchTargets.slice(i, i + DB_UPDATE_CONCURRENCY);
      const results = await Promise.all(
        chunk.map(async (target) => {
          const { error: updErr } = await supabase
            .from("products")
            .update({ image_url: target.primaryImageUrl })
            .eq("id", target.productId);
          return updErr ? null : target;
        })
      );
      for (const succeeded of results) {
        if (!succeeded) continue;
        cleanedProductCount++;
        cleanedProductIds.push(succeeded.productId);
        removableUrlsFromCleaned.push(...succeeded.removableUrls);
      }
    }

    let storageErrorCount = 0;
    let skippedReferencedCount = 0;

    // 2) 성공한 상품의 보조사진 경로를 버킷별로 집계해 참조 확인 후 50개 청크 단위 삭제
    if (removableUrlsFromCleaned.length > 0) {
      const { inquiries, productImages, attachments } =
        extractStorageFilesByBucket(removableUrlsFromCleaned);
      const bucketBatches: Array<[string, string[]]> = [
        [STORAGE_BUCKETS.inquiries, Array.from(new Set(inquiries))],
        [STORAGE_BUCKETS.legacyProductImages, Array.from(new Set(productImages))],
        [STORAGE_BUCKETS.inquiryAttachments, Array.from(new Set(attachments))],
      ];
      const serviceClient = createServiceRoleClient();

      await Promise.all(
        bucketBatches.map(async ([bucket, paths]) => {
          for (let i = 0; i < paths.length; i += STORAGE_REMOVE_CHUNK) {
            const slice = paths.slice(i, i + STORAGE_REMOVE_CHUNK);
            if (slice.length === 0) continue;
            const refCheck = await filterUnreferencedCleanupPaths(
              serviceClient,
              slice
            );
            skippedReferencedCount += refCheck.skippedReferencedCount;
            if (refCheck.failedCheck) {
              storageErrorCount += slice.length;
              continue;
            }
            if (refCheck.safePaths.length === 0) continue;
            const { data: delData, error: delErr } = await supabase.storage
              .from(bucket)
              .remove(refCheck.safePaths);
            if (delErr) {
              console.warn(
                `[cleanup-sold-photos] Storage(${bucket}) 삭제 실패:`,
                delErr.message
              );
              storageErrorCount += refCheck.safePaths.length;
            } else if (delData) {
              deletedFileCount += delData.length;
            }
          }
        })
      );
    }

    if (cleanedProductCount > 0) {
      for (const productId of cleanedProductIds) {
        revalidatePath(`/${productId}`);
      }
      revalidatePath("/gallery");
      revalidatePath("/quote");
      revalidatePath("/aircon");
      revalidatePath("/");
      revalidateTag("products", "max");
    }

    return NextResponse.json({
      ok: true,
      dryRun: false,
      minAgeDays,
      targetCount: targets.length,
      processedCount: batchTargets.length,
      remainingCount: Math.max(0, targets.length - batchTargets.length),
      cleanedProductCount,
      deletedFileCount,
      skippedReferencedCount,
      storageErrorCount,
    });
  } catch (err: unknown) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "오래된 판매완료 보조사진 정리 중 오류가 발생했습니다.",
      },
      { status: 500 }
    );
  }
}
