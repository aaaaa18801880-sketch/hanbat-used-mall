// 파일 경로: app/api/inquiries/route.ts
import { after, NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import {
  getInquiryTypeLabel,
  INQUIRY_TYPES,
  isValidPhone,
  STORE,
} from "../../../lib/site";
import {
  createAnonServerClient,
  createServiceRoleClient,
} from "../../../lib/supabase";
import { sanitizeAttributionSummary } from "../../../lib/attribution";
import {
  checkNotificationIdempotency,
  checkRateLimit,
  getClientIp,
  hashInquiryPasswordAsync,
  markNotificationFailed,
  markNotificationSent,
  verifyAdminRequest,
  verifySameOriginRequest,
} from "../../../lib/server-security";
import {
  sanitizeInquiryImageUrls,
  signInquiryImageLists,
} from "../../../lib/inquiry-attachments";
import {
  postTelegramInquiryMessage,
  TELEGRAM_DEDUP_WINDOW_MS,
} from "../../../lib/server-notifications";
import { fetchSanitizedInquiryList } from "../../../lib/server-inquiries";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  try {
    const adminCheck = await verifyAdminRequest(req);
    const isAdmin = adminCheck.ok;

    const url = new URL(req.url);
    const limitParam = Number(url.searchParams.get("limit") || "0");
    const effectiveLimit =
      limitParam > 0 && limitParam <= 300 ? limitParam : 200;

    // [SEC-005] 관리자는 본인 JWT(Anon Client)로 조회하고, 비관리자 공개 게시판 마스킹 목록은 서버 전용 클라이언트로 조회
    const { inquiries, error } = await fetchSanitizedInquiryList({
      isAdmin,
      limit: effectiveLimit,
      accessToken: adminCheck.accessToken,
    });

    if (error) {
      return NextResponse.json(
        { error: "문의 목록을 불러오지 못했습니다." },
        { status: 500 }
      );
    }

    return NextResponse.json(
      { inquiries, isAdmin },
      {
        headers: {
          "Cache-Control": "no-store, private",
          Vary: "Authorization",
        },
      }
    );
  } catch {
    return NextResponse.json(
      { error: "문의 목록 조회 중 서버 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    if (!verifySameOriginRequest(req)) {
      return NextResponse.json(
        { error: "허용되지 않은 요청 출처입니다." },
        { status: 403 }
      );
    }

    const ip = getClientIp(req);
    const rate = await checkRateLimit(`inquiry_create:${ip}`, 10, 60 * 1000, {
      failureMode: "fail-open",
    });
    if (!rate.allowed) {
      return NextResponse.json(
        {
          error: `요청이 너무 많습니다. ${rate.retryAfterSec}초 후 다시 시도해 주세요.`,
        },
        { status: 429 }
      );
    }

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { error: "요청 형식이 올바르지 않습니다." },
        { status: 400 }
      );
    }

    const isNotice = Boolean(body.is_notice);

    let adminAccessToken: string | undefined;
    if (isNotice) {
      const adminCheck = await verifyAdminRequest(req);
      if (!adminCheck.ok) {
        return NextResponse.json(
          { error: "공지사항 등록은 관리자 권한이 필요합니다." },
          { status: adminCheck.status }
        );
      }
      adminAccessToken = adminCheck.accessToken;
    }

    const title = String(body.category || body.title || "")
      .trim()
      .slice(0, 120);
    const description = String(body.description || body.content || "")
      .trim()
      .slice(0, 5000);
    const rawInquiryType = String(body.inquiry_type || "내 물건 팔기")
      .trim()
      .slice(0, 40);
    if (
      !isNotice &&
      !(INQUIRY_TYPES as readonly string[]).includes(rawInquiryType)
    ) {
      return NextResponse.json(
        { error: "허용되지 않는 문의 유형입니다." },
        { status: 400 }
      );
    }
    const inquiryType = isNotice ? "공지사항" : rawInquiryType;
    const name = isNotice
      ? String(body.name || STORE.name)
          .trim()
          .slice(0, 40)
      : String(body.name || "")
          .trim()
          .slice(0, 40);
    const phone = isNotice
      ? String(body.phone || STORE.tel)
          .trim()
          .slice(0, 20)
      : String(body.phone || "")
          .trim()
          .slice(0, 20);
    const rawPassword = String(body.password || "").trim();
    const region = String(body.region || "대전/기타")
      .trim()
      .slice(0, 80);
    const model = body.model ? String(body.model).trim().slice(0, 100) : null;
    const conditionGrade = body.condition_grade
      ? String(body.condition_grade).trim().slice(0, 40)
      : null;

    if (!title) {
      return NextResponse.json(
        { error: "문의하실 제목 또는 품목을 입력해 주세요." },
        { status: 400 }
      );
    }

    if (!isNotice) {
      if (!name || !phone || !rawPassword) {
        return NextResponse.json(
          { error: "성함, 연락처, 조회용 비밀번호를 모두 입력해 주세요." },
          { status: 400 }
        );
      }
      if (!isValidPhone(phone)) {
        return NextResponse.json(
          { error: "연락처 형식이 올바르지 않습니다. (예: 010-0000-0000)" },
          { status: 400 }
        );
      }
      if (rawPassword.length < 4 || rawPassword.length > 32) {
        return NextResponse.json(
          {
            error:
              "조회용 비밀번호는 4자리 이상 32자리 이하로 입력해 주세요.",
          },
          { status: 400 }
        );
      }
    }

    // 일반 고객 문의는 비공개 첨부 버킷(inquiry-attachments/inquiries/...)만 허용하여 공용 버킷 참조 조작을 차단합니다.
    const images = sanitizeInquiryImageUrls(body.images, {
      allowPublicBucket: isNotice,
    });

    const hashedPassword = isNotice
      ? await hashInquiryPasswordAsync(rawPassword || "0000")
      : await hashInquiryPasswordAsync(rawPassword);

    // [SEC-005] 관리자 공지 등록은 관리자 JWT(Anon Client)로, 일반 고객 문의 등록(RETURNING id 포함)은 서버 전용 클라이언트로 수행
    const supabase = isNotice
      ? createAnonServerClient(adminAccessToken)
      : createServiceRoleClient();
    const basePayload: Record<string, unknown> = {
      name,
      phone,
      password: hashedPassword,
      inquiry_type: inquiryType,
      category: title,
      region,
      description,
      images,
      is_notice: isNotice,
      status: isNotice ? "공지" : "접수",
    };

    const extendedPayload: Record<string, unknown> = { ...basePayload };
    if (model) extendedPayload.model = model;
    if (conditionGrade) extendedPayload.condition_grade = conditionGrade;

    let { data: insertedRows, error: insertError } = await supabase
      .from("purchase_requests")
      .insert(extendedPayload)
      .select("id, created_at");

    // DB에 model 또는 condition_grade 컬럼이 아직 없을 경우 기본 컬럼으로 즉시 폴백 재시도
    if (insertError && (model || conditionGrade)) {
      const retry = await supabase
        .from("purchase_requests")
        .insert(basePayload)
        .select("id, created_at");
      insertedRows = retry.data;
      insertError = retry.error;
    }

    if (insertError) {
      console.error("문의 저장 DB 오류:", insertError.message);
      return NextResponse.json(
        {
          error:
            "문의 접수 저장에 실패했습니다. 잠시 후 다시 시도하거나 전화로 문의해 주세요.",
        },
        { status: 500 }
      );
    }

    const createdId = insertedRows?.[0]?.id ?? null;

    try {
      revalidatePath("/");
      revalidatePath("/inquiry");
    } catch {
      // Non-blocking ISR refresh
    }

    // 일반 고객 문의인 경우 Next.js after()로 텔레그램 알림을 백그라운드 전송해 고객 응답 지연(최대 8.3s)을 제거합니다.
    const botToken = process.env.TELEGRAM_BOT_TOKEN;
    const chatId = process.env.TELEGRAM_CHAT_ID;
    const shouldDispatchTelegram = Boolean(!isNotice && botToken && chatId);

    if (shouldDispatchTelegram && botToken && chatId) {
      const displayType = getInquiryTypeLabel(inquiryType);
      const dedupKey = createdId
        ? String(createdId).trim()
        : `${displayType}:${name}:${title}`;

      const dispatchTelegramTask = async () => {
        try {
          const { isDuplicate } = await checkNotificationIdempotency(
            dedupKey,
            TELEGRAM_DEDUP_WINDOW_MS
          );
          if (isDuplicate) return;

          let signedPhotoUrls: string[] = [];
          if (images.length > 0) {
            try {
              const [signed] = await signInquiryImageLists(supabase, [images]);
              signedPhotoUrls = signed ?? [];
            } catch (signErr) {
              console.warn(
                "[inquiries POST] 텔레그램 첨부 사진 서명 URL 발급 실패:",
                signErr instanceof Error ? signErr.message : signErr
              );
            }
          }

          const attribution = sanitizeAttributionSummary(body.attribution);
          const telegramRes = await postTelegramInquiryMessage({
            botToken,
            chatId,
            inquiryId: createdId,
            name,
            phone,
            type: displayType,
            title,
            description,
            region,
            model,
            attribution,
            photoUrls: signedPhotoUrls,
            timeoutMs: 8000,
          });
          if (telegramRes.outcome === "sent") {
            if (telegramRes.photoError) {
              console.warn(
                "[inquiries POST] 텔레그램 텍스트 전송 완료, 사진 전송 일부 실패:",
                telegramRes.photoError
              );
            }
            await markNotificationSent(dedupKey, TELEGRAM_DEDUP_WINDOW_MS);
          } else {
            const failReason =
              telegramRes.outcome === "exception"
                ? telegramRes.error
                : `telegram_http_${telegramRes.statusCode}`;
            await markNotificationFailed(dedupKey, failReason);
            console.error(
              "[inquiries POST] 백그라운드 텔레그램 알림 실패:",
              failReason
            );
          }
        } catch (err) {
          console.error("[inquiries POST] 백그라운드 텔레그램 예외:", err);
        }
      };

      try {
        after(dispatchTelegramTask);
      } catch {
        void dispatchTelegramTask();
      }
    }

    return NextResponse.json({
      success: true,
      inquiryId: createdId,
      telegramNotified: shouldDispatchTelegram,
      createdAt: insertedRows?.[0]?.created_at ?? new Date().toISOString(),
    });
  } catch {
    return NextResponse.json(
      { error: "문의 접수 처리 중 일시적인 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}
