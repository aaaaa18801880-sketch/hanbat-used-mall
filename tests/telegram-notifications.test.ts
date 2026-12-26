import test from "node:test";
import assert from "node:assert/strict";
import {
  buildTelegramInquiryText,
  postTelegramInquiryMessage,
} from "../lib/server-notifications";

test("buildTelegramInquiryText: 제목·문의 내용·전화번호(비마스킹)·첨부사진 수량을 깔끔히 조립하고 4000자 제한을 지킨다", () => {
  const text = buildTelegramInquiryText({
    inquiryId: "12345678-aaaa-bbbb-cccc-1234567890ab",
    name: "홍길동",
    phone: "01012345678",
    type: "내 물건 팔기",
    title: "삼성 양문형 냉장고 846L 매입 문의",
    description: "2023년식 정상 작동합니다.\n\n\n\n대전 유성구 1층 수거 희망합니다.",
    region: "대전 유성구",
    model: "RS84T5071B4",
    photoCount: 3,
  });

  assert.ok(text.includes("• 구분: 내 물건 팔기"));
  assert.ok(text.includes("• 제목: 삼성 양문형 냉장고 846L 매입 문의"));
  assert.ok(text.includes("• 접수자: 홍길동"));
  assert.ok(text.includes("• 전화번호: 010-1234-5678"));
  assert.equal(text.includes("****"), false);
  assert.ok(text.includes("• 모델명: RS84T5071B4"));
  assert.equal(text.includes("• 지역: 대전 유성구"), false, "본문에 이미 포함된 지역은 중복 표기하지 않음");
  assert.ok(text.includes("• 첨부사진: 3장"));
  assert.ok(text.includes("[문의 내용]"));
  assert.ok(text.includes("2023년식 정상 작동합니다."));
  assert.ok(text.includes("• 접수번호: #12345678"));

  const huge = buildTelegramInquiryText({
    name: "김철수",
    phone: "010-9999-8888",
    type: "구매 문의",
    title: "대량 문의",
    description: "가".repeat(6000),
  });
  assert.ok(huge.length <= 4000);
  assert.ok(huge.includes("이하 내용은 관리자 페이지에서 확인"));
});

test("postTelegramInquiryMessage: 사진 1장은 sendPhoto, 2장 이상은 sendMediaGroup 앨범으로 전송한다", async () => {
  const prevFetch = globalThis.fetch;
  const calls: Array<{ url: string; body: unknown }> = [];

  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    const body =
      typeof init?.body === "string" ? JSON.parse(init.body) : init?.body;
    calls.push({ url, body });
    return new Response(JSON.stringify({ ok: true, result: {} }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  }) as typeof fetch;

  try {
    const single = await postTelegramInquiryMessage({
      botToken: "123456:ABC-TOKEN",
      chatId: "-100999",
      inquiryId: "abcd1234-0000",
      name: "이영희",
      phone: "010-2222-3333",
      type: "구매 문의",
      title: "18평 스탠드 에어컨 문의",
      description: "설치 일정 문의드립니다.",
      photoUrls: ["https://proj.supabase.co/storage/v1/object/sign/inquiry-attachments/inquiries/1.jpg?token=a"],
    });

    assert.equal(single.outcome, "sent");
    if (single.outcome === "sent") {
      assert.equal(single.photosSent, 1);
      assert.equal(single.photosTotal, 1);
    }
    assert.equal(calls.length, 2);
    assert.equal(calls[0].url, "https://api.telegram.org/bot123456:ABC-TOKEN/sendMessage");
    assert.equal(calls[1].url, "https://api.telegram.org/bot123456:ABC-TOKEN/sendPhoto");
    assert.ok(String((calls[0].body as { text: string }).text).includes("010-2222-3333"));

    calls.length = 0;
    const album = await postTelegramInquiryMessage({
      botToken: "123456:ABC-TOKEN",
      chatId: "-100999",
      inquiryId: "efgh5678-0000",
      name: "박민수",
      phone: "010-4444-5555",
      type: "내 물건 팔기",
      title: "냉장고 + 세탁기 매입",
      description: "사진 2장 첨부합니다.",
      photoUrls: [
        "https://proj.supabase.co/storage/v1/object/sign/inquiry-attachments/inquiries/1.jpg?token=a",
        "https://proj.supabase.co/storage/v1/object/sign/inquiry-attachments/inquiries/2.jpg?token=b",
      ],
    });

    assert.equal(album.outcome, "sent");
    if (album.outcome === "sent") {
      assert.equal(album.photosSent, 2);
      assert.equal(album.photosTotal, 2);
    }
    assert.equal(calls.length, 2);
    assert.equal(calls[1].url, "https://api.telegram.org/bot123456:ABC-TOKEN/sendMediaGroup");
    const media = (calls[1].body as { media: Array<{ type: string; media: string; caption?: string }> }).media;
    assert.equal(media.length, 2);
    assert.ok(media[0].caption?.includes("[첨부사진 2장]"));
    assert.equal(media[1].caption, undefined);
  } finally {
    globalThis.fetch = prevFetch;
  }
});

test("postTelegramInquiryMessage: URL 기반 sendMediaGroup 실패 시 자사 Supabase Storage 사진만 multipart 폴백 업로드하고 외부 URL(SSRF)은 차단한다", async () => {
  const prevFetch = globalThis.fetch;
  const prevSupabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  process.env.NEXT_PUBLIC_SUPABASE_URL = "https://ownproj.supabase.co";

  const seenUrls: string[] = [];
  let multipartUploadCalled = false;

  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    seenUrls.push(url);

    if (url.endsWith("/sendMessage")) {
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    }
    if (url.endsWith("/sendMediaGroup") && typeof init?.body === "string") {
      return new Response(
        JSON.stringify({ ok: false, description: "Bad Request: failed to get HTTP URL content" }),
        { status: 400 }
      );
    }
    if (url.startsWith("https://ownproj.supabase.co/storage/v1/object/")) {
      return new Response(new Uint8Array([0xff, 0xd8, 0xff, 0xd9]), {
        status: 200,
        headers: { "Content-Type": "image/jpeg" },
      });
    }
    if (url.endsWith("/sendPhoto") && init?.body instanceof FormData) {
      multipartUploadCalled = true;
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    }
    return new Response(JSON.stringify({ ok: false }), { status: 500 });
  }) as typeof fetch;

  try {
    const res = await postTelegramInquiryMessage({
      botToken: "123456:ABC-TOKEN",
      chatId: "-100999",
      name: "최지훈",
      phone: "010-7777-8888",
      type: "내 물건 팔기",
      title: "폴백 테스트",
      description: "사진 확인 부탁드립니다.",
      photoUrls: [
        "https://ownproj.supabase.co/storage/v1/object/sign/inquiry-attachments/inquiries/ok.jpg?token=1",
        "https://evil.example.com/storage/v1/object/sign/inquiry-attachments/ssrf.jpg",
      ],
    });

    assert.equal(res.outcome, "sent");
    if (res.outcome === "sent") {
      assert.equal(res.photosSent, 1);
      assert.equal(res.photosTotal, 2);
    }
    assert.equal(multipartUploadCalled, true);
    assert.equal(
      seenUrls.some((u) => u.includes("evil.example.com")),
      false,
      "외부 호스트 URL은 서버 측 폴백 다운로드에서 절대 fetch하면 안 됩니다."
    );
  } finally {
    globalThis.fetch = prevFetch;
    if (prevSupabaseUrl === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    else process.env.NEXT_PUBLIC_SUPABASE_URL = prevSupabaseUrl;
  }
});
