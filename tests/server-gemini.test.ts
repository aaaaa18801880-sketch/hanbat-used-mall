import test from "node:test";
import assert from "node:assert/strict";
import {
  checkGeminiDailyBudget,
  classifyGeminiError,
  GEMINI_MODELS,
  GeminiBillingQuotaError,
  GeminiBudgetExceededError,
  GeminiRateLimitError,
  generateGeminiWithFallback,
  getGeminiErrorStatus,
  parseGeminiJsonObject,
  resetGeminiRuntimeCachesForTest,
  resolveGeminiDailyLimit,
  resolveGeminiModel,
  resolvePublicGeminiDailyLimit,
} from "../lib/server-gemini";

function makeMockResponse(text: string) {
  return { text } as Awaited<
    ReturnType<
      import("@google/genai").GoogleGenAI["models"]["generateContent"]
    >
  >;
}

test("resolveGeminiDailyLimit은 기본값 500과 0(비활성) 및 상한 10000을 안전하게 파싱한다", () => {
  assert.equal(resolveGeminiDailyLimit(undefined), 500);
  assert.equal(resolveGeminiDailyLimit(""), 500);
  assert.equal(resolveGeminiDailyLimit("invalid"), 500);
  assert.equal(resolveGeminiDailyLimit("0"), 0);
  assert.equal(resolveGeminiDailyLimit("-10"), 0);
  assert.equal(resolveGeminiDailyLimit("300"), 300);
  assert.equal(resolveGeminiDailyLimit("99999"), 10000);
});

test("공개(public)와 관리자(admin) 일일 Gemini 예산 버킷이 독립 키로 분리된다", async () => {
  assert.equal(resolvePublicGeminiDailyLimit(undefined), 80);
  assert.equal(resolvePublicGeminiDailyLimit("9999"), 500);

  const seenKeys: Array<{ key: string; max: number }> = [];
  const fixedNow = Date.parse("2026-11-26T03:00:00Z");

  const pubBudget = await checkGeminiDailyBudget({
    budgetScope: "public",
    dailyLimit: 2,
    nowMs: fixedNow,
    rateLimitRunner: async (key, max) => {
      seenKeys.push({ key, max });
      return { allowed: false, retryAfterSec: 3600 };
    },
  });
  const adminBudget = await checkGeminiDailyBudget({
    budgetScope: "admin",
    dailyLimit: 500,
    nowMs: fixedNow,
    rateLimitRunner: async (key, max) => {
      seenKeys.push({ key, max });
      return { allowed: true, retryAfterSec: 0 };
    },
  });

  assert.equal(pubBudget.allowed, false);
  assert.equal(adminBudget.allowed, true);
  assert.equal(seenKeys.length, 2);
  assert.notEqual(seenKeys[0].key, seenKeys[1].key);
  assert.match(seenKeys[0].key, /^gemini_daily:public:/);
  assert.match(seenKeys[1].key, /^gemini_daily:admin:/);
});

test("classifyGeminiError는 429·404·thinking·503 에러를 정확히 구분한다", () => {
  assert.equal(classifyGeminiError(new Error("429 RESOURCE_EXHAUSTED")), "rate_limit");
  assert.equal(classifyGeminiError(new Error("404 model not found")), "model_not_found");
  assert.equal(
    classifyGeminiError(new Error("400 thinkingBudget is not supported")),
    "thinking_unsupported"
  );
  assert.equal(classifyGeminiError(new Error("503 Service Unavailable")), "transient");
  assert.equal(classifyGeminiError(new Error("403 API_KEY_INVALID")), "fatal");
});

test("일일 예산 초과 시 Gemini 모델 호출을 0회 실행하고 429 GeminiBudgetExceededError를 반환한다", async () => {
  resetGeminiRuntimeCachesForTest();
  let calls = 0;

  await assert.rejects(
    async () => {
      await generateGeminiWithFallback({
        apiKey: "test-key",
        defaultModel: "gemini-3.8-flash",
        fallbackModel: "gemini-3.5-flash-lite",
        prompt: "test",
        imageParts: [],
        budgetChecker: async () => ({
          allowed: false,
          dailyLimit: 500,
          retryAfterSec: 1800,
        }),
        callModel: async () => {
          calls += 1;
          return makeMockResponse('{"ok":true}');
        },
      });
    },
    (err: unknown) => {
      assert.ok(err instanceof GeminiBudgetExceededError);
      assert.equal(getGeminiErrorStatus(err), 429);
      return true;
    }
  );

  assert.equal(calls, 0);
});

test("429 속도 제한 발생 시 4개 모델 연쇄 호출 없이 백오프 후 동일 모델 1회만 재시도한다", async () => {
  resetGeminiRuntimeCachesForTest();
  const attemptedModels: string[] = [];
  const sleepCalls: number[] = [];

  await assert.rejects(
    async () => {
      await generateGeminiWithFallback({
        apiKey: "test-key",
        defaultModel: "gemini-3.8-flash",
        fallbackModel: "gemini-3.5-flash-lite",
        prompt: "test",
        imageParts: [],
        skipDailyBudget: true,
        rateLimitBackoffMs: 10,
        sleep: async (ms) => {
          sleepCalls.push(ms);
        },
        callModel: async ({ model }) => {
          attemptedModels.push(model);
          throw new Error("429 RESOURCE_EXHAUSTED");
        },
      });
    },
    (err: unknown) => {
      assert.ok(err instanceof GeminiRateLimitError);
      assert.equal(getGeminiErrorStatus(err), 429);
      return true;
    }
  );

  assert.deepEqual(attemptedModels, ["gemini-3.8-flash", "gemini-3.8-flash"]);
  assert.deepEqual(sleepCalls, [10]);
});

test("404 모델은 쿨다운 캐시에 기록되어 다음 요청부터 즉시 건너뛴다", async () => {
  resetGeminiRuntimeCachesForTest();
  const attemptedModels: string[] = [];

  const callModel = async ({ model }: { model: string }) => {
    attemptedModels.push(model);
    if (model === "gemini-missing-model") {
      throw new Error("404 model not found");
    }
    return makeMockResponse('{"ok":true}');
  };

  const first = await generateGeminiWithFallback({
    apiKey: "test-key",
    defaultModel: "gemini-missing-model",
    fallbackModel: "gemini-3.5-flash-lite",
    prompt: "first",
    imageParts: [],
    skipDailyBudget: true,
    callModel,
  });
  assert.equal(first.modelUsed, "gemini-3.5-flash-lite");

  const second = await generateGeminiWithFallback({
    apiKey: "test-key",
    defaultModel: "gemini-missing-model",
    fallbackModel: "gemini-3.5-flash-lite",
    prompt: "second",
    imageParts: [],
    skipDailyBudget: true,
    callModel,
  });
  assert.equal(second.modelUsed, "gemini-3.5-flash-lite");

  assert.deepEqual(attemptedModels, [
    "gemini-missing-model",
    "gemini-3.5-flash-lite",
    "gemini-3.5-flash-lite",
  ]);
});

test("thinkingConfig 미지원 모델은 캐시되어 두 번째 요청부터 thinkingConfig 없이 1회만 호출된다", async () => {
  resetGeminiRuntimeCachesForTest();
  const seenThinkingFlags: boolean[] = [];

  const callModel = async ({
    config,
  }: {
    model: string;
    config: Record<string, unknown>;
  }) => {
    const hasThinking = "thinkingConfig" in config;
    seenThinkingFlags.push(hasThinking);
    if (hasThinking) {
      throw new Error("400 thinkingBudget is not supported by this model");
    }
    return makeMockResponse('{"ok":true}');
  };

  await generateGeminiWithFallback({
    apiKey: "test-key",
    defaultModel: "gemini-3.8-flash",
    fallbackModel: "gemini-3.5-flash-lite",
    prompt: "first",
    imageParts: [],
    config: {
      responseMimeType: "application/json",
      thinkingConfig: { thinkingBudget: 0 },
    },
    skipDailyBudget: true,
    callModel,
  });

  await generateGeminiWithFallback({
    apiKey: "test-key",
    defaultModel: "gemini-3.8-flash",
    fallbackModel: "gemini-3.5-flash-lite",
    prompt: "second",
    imageParts: [],
    config: {
      responseMimeType: "application/json",
      thinkingConfig: { thinkingBudget: 0 },
    },
    skipDailyBudget: true,
    callModel,
  });

  assert.deepEqual(seenThinkingFlags, [true, false, false]);
});

test("resolveGeminiModel은 공백/미설정 환경변수 시 SSOT 기본 모델을 반환하고 오버라이드를 트림한다", () => {
  assert.equal(resolveGeminiModel(undefined), GEMINI_MODELS.defaultFlash);
  assert.equal(resolveGeminiModel("   "), GEMINI_MODELS.defaultFlash);
  assert.equal(
    resolveGeminiModel("", GEMINI_MODELS.groupFlashLite),
    GEMINI_MODELS.groupFlashLite
  );
  assert.equal(
    resolveGeminiModel("  gemini-2.5-flash  ", GEMINI_MODELS.defaultFlash),
    "gemini-2.5-flash"
  );
});

test("기본·폴백 모델이 모두 404여도 라이브 체인의 gemini-2.5-flash까지 폴백해 성공한다", async () => {
  resetGeminiRuntimeCachesForTest();
  const attemptedModels: string[] = [];

  const result = await generateGeminiWithFallback({
    apiKey: "test-key",
    defaultModel: "gemini-3.8-flash",
    fallbackModel: "gemini-3.5-flash-lite",
    prompt: "fallback test",
    imageParts: [],
    skipDailyBudget: true,
    callModel: async ({ model }) => {
      attemptedModels.push(model);
      if (model === "gemini-2.5-flash") {
        return makeMockResponse('{"ok":true}');
      }
      throw new Error(`404 models/${model} is not found`);
    },
  });

  assert.equal(result.modelUsed, "gemini-2.5-flash");
  assert.deepEqual(attemptedModels, [
    "gemini-3.8-flash",
    "gemini-3.5-flash-lite",
    "gemini-2.5-flash",
  ]);
});

test("결제·크레딧 잔액 또는 할당량 부족 오류는 불필요한 재시도 없이 즉시 429 GeminiBillingQuotaError를 반환한다", async () => {
  resetGeminiRuntimeCachesForTest();
  let calls = 0;

  await assert.rejects(
    async () => {
      await generateGeminiWithFallback({
        apiKey: "test-key",
        defaultModel: "gemini-3.8-flash",
        fallbackModel: "gemini-2.5-flash",
        prompt: "billing test",
        imageParts: [],
        skipDailyBudget: true,
        rateLimitBackoffMs: 10,
        callModel: async () => {
          calls += 1;
          throw new Error(
            "429 RESOURCE_EXHAUSTED: You exceeded your current quota, please check your plan and billing details."
          );
        },
      });
    },
    (err: unknown) => {
      assert.ok(err instanceof GeminiBillingQuotaError);
      assert.ok(err instanceof GeminiRateLimitError);
      assert.equal(getGeminiErrorStatus(err), 429);
      assert.match(err.message, /크레딧 잔액|결제/);
      return true;
    }
  );

  assert.equal(calls, 1);
});

test("parseGeminiJsonObject는 코드펜스·줄바꿈·중간 절단 JSON을 정규식 스크래핑 없이 구조적으로 복원한다", () => {
  const fenced = '```json\n{"category":"냉장고","title":"삼성\n양문형"}\n```';
  assert.deepEqual(parseGeminiJsonObject(fenced).parsed, {
    category: "냉장고",
    title: "삼성\n양문형",
  });

  const truncated =
    '{"category":"에어컨/냉난방기","title":"캐리어 스탠드","photoObserved":["실외기 포함","리모컨';
  assert.deepEqual(parseGeminiJsonObject(truncated).parsed, {
    category: "에어컨/냉난방기",
    title: "캐리어 스탠드",
    photoObserved: ["실외기 포함", "리모컨"],
  });

  assert.equal(parseGeminiJsonObject("plain non-json text").parsed, null);
});
