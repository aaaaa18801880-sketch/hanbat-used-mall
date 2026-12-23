// 파일 경로: app/api/analyze-delivery/route.ts
import { NextRequest, NextResponse } from "next/server";
import { Type, type Schema } from "@google/genai";
import { STORE } from "../../../lib/site";
import {
  checkRateLimit,
  getClientIp,
  verifyAdminRequest,
} from "../../../lib/server-security";
import {
  extractValidatedImageParts,
  generateGeminiWithFallback,
  getGeminiErrorStatus,
  parseGeminiJsonObject,
  resolveGeminiModel,
} from "../../../lib/server-gemini";

export const runtime = "nodejs";
export const maxDuration = 60;

const MAX_FILES = 2;
const MAX_FILE_SIZE = 8 * 1024 * 1024; // 8MB
const DEFAULT_GEMINI_MODEL = resolveGeminiModel(
  process.env.GEMINI_MODEL,
  "gemini-3.8-flash"
);
const FALLBACK_GEMINI_MODEL = resolveGeminiModel(
  process.env.GEMINI_FALLBACK_MODEL,
  "gemini-2.5-flash"
);

const DELIVERY_ANALYSIS_RESPONSE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    title: { type: Type.STRING },
    observedElements: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    needsReview: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
  },
  required: ["title", "observedElements", "needsReview"],
};

export async function POST(req: NextRequest) {
  try {
    const adminCheck = await verifyAdminRequest(req);
    if (!adminCheck.ok) {
      return NextResponse.json(
        { error: adminCheck.error || "관리자 권한이 필요합니다." },
        { status: adminCheck.status }
      );
    }

    const ip = getClientIp(req);
    const rate = await checkRateLimit(
      `analyze_delivery:${adminCheck.email || ip}`,
      10,
      60 * 1000,
      { failureMode: "fail-closed" }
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
    if (!apiKey) {
      return NextResponse.json(
        {
          success: false,
          skipped: true,
          error:
            "서버에 GEMINI_API_KEY가 설정되어 있지 않아 분석을 수행할 수 없습니다.",
        },
        { status: 503 }
      );
    }

    const formData = await req.formData();
    const imgResult = await extractValidatedImageParts(formData, {
      maxFiles: MAX_FILES,
      maxFileSizeBytes: MAX_FILE_SIZE,
      fallbackErrorMessage: "배송/설치 사진을 올바르게 첨부해 주세요.",
      supportSingleFileField: true,
    });
    if (!imgResult.ok) {
      return NextResponse.json({ error: imgResult.error }, { status: 400 });
    }

    const prompt = `
당신은 대전 중촌동 직영 전시장('${STORE.name}')의 배송·설치 사례 등록 보조자입니다.
첨부된 현장 사진에서 실제로 확인할 수 있는 '제품 유형'과 '배송·운반·현장 배치 상황'에만 근거하여 [배송·설치 사례 제목 초안]을 1문장(18~38자 내외)으로 작성하세요.

[절대 준수 지침 - 임의 창작 및 과장 금지]
1. 사진만으로 알 수 없는 정확한 지역명(예: 대전 둔산동, 세종시 등), 고객 실명/상호명, 정확한 제품 모델명, 최종 설치 완료 여부를 임의로 단정하거나 지어내지 마세요.
2. '완전 분해', '고온 스팀', '24시간 시운전', '엔지니어' 같은 과장·미사용 표현은 쓰지 말고, 사진이 운반 중이면 '운반·반입 현장', 자리 배치 상태면 '직배송 및 현장 배치'처럼 보이는 사실 수준으로만 서술하세요.
3. 사진에서 직접 확인한 요소("observedElements")와 관리자가 게시 전에 확인·보충하면 좋은 항목("needsReview")을 함께 반환하세요.

반드시 다른 부연설명 없이 아래 JSON 규격으로만 응답하세요:
{
  "title": "업소용 45박스 수직 냉장고 주방 현장 반입 및 배치",
  "observedElements": ["업소용 4도어 수직 냉장고", "상업용 주방 타일 바닥 배치 상태"],
  "needsReview": ["배송 지역명이나 구체적인 업종을 표기하려면 제목을 수정해 주세요."]
}
`;

    const { text: responseText, modelUsed } = await generateGeminiWithFallback({
      apiKey,
      defaultModel: DEFAULT_GEMINI_MODEL,
      fallbackModel: FALLBACK_GEMINI_MODEL,
      prompt,
      imageParts: imgResult.imageParts,
      config: {
        responseMimeType: "application/json",
        responseSchema: DELIVERY_ANALYSIS_RESPONSE_SCHEMA,
        temperature: 0.1,
        maxOutputTokens: 512,
        thinkingConfig: { thinkingBudget: 0 },
      },
    });

    const { parsed: raw } = parseGeminiJsonObject(responseText);
    let parsedTitle = "중고가전 현장 배송 및 배치 사례";
    let observedElements: string[] = [];
    let needsReview: string[] = [
      "AI가 작성한 제목 초안입니다. 실제 배송 지역이나 제품명을 확인 후 게시해 주세요.",
    ];

    if (raw) {
      if (raw.title && typeof raw.title === "string") {
        parsedTitle = raw.title.trim();
      }
      if (Array.isArray(raw.observedElements)) {
        observedElements = raw.observedElements
          .map((x: unknown) => String(x).trim())
          .filter(Boolean);
      }
      if (Array.isArray(raw.needsReview) && raw.needsReview.length > 0) {
        needsReview = raw.needsReview
          .map((x: unknown) => String(x).trim())
          .filter(Boolean);
      }
    }

    return NextResponse.json({
      isDraft: true,
      modelUsed,
      title: parsedTitle,
      observedElements,
      needsReview,
    });
  } catch (error: unknown) {
    const status = getGeminiErrorStatus(error);
    console.error(
      "배송 사진 분석 에러:",
      error instanceof Error ? error.message : "Unknown error"
    );
    return NextResponse.json(
      {
        error:
          status === 429 && error instanceof Error
            ? error.message
            : "배송 사진 분석에 실패했습니다. 직접 제목을 입력해 주세요.",
      },
      { status }
    );
  }
}