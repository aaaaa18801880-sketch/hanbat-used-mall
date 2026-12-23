import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { STORE } from "../lib/site";
import {
  buildAdminReplySmsHref,
  buildAdminReplySmsText,
  buildAdminReplyStoreSignature,
  buildAdminReplyTemplateText,
  formatCustomerSmsPhone,
  formatSmsCustomerGreeting,
  getSmsByteInfo,
  maskSmsCustomerName,
  normalizeCustomerSmsPhone,
} from "../lib/admin-reply-sms";

describe("lib/admin-reply-sms 관리자 문의 답변 문자 연동 헬퍼", () => {
  it("국내 휴대폰·지역번호와 +82 국제형식을 정규화하고 마스킹·오류 번호를 차단한다", () => {
    assert.equal(normalizeCustomerSmsPhone("010-6890-3382"), "01068903382");
    assert.equal(normalizeCustomerSmsPhone("+82 10-6890-3382"), "01068903382");
    assert.equal(normalizeCustomerSmsPhone("042-523-8179"), "0425238179");
    assert.equal(normalizeCustomerSmsPhone("010-****-3382"), null);
    assert.equal(normalizeCustomerSmsPhone("1234"), null);
    assert.equal(normalizeCustomerSmsPhone(""), null);

    assert.equal(formatCustomerSmsPhone("+82 10-6890-3382"), "010-6890-3382");
    assert.equal(formatCustomerSmsPhone("0425238179"), "042-523-8179");
    assert.equal(formatCustomerSmsPhone("021234567"), "02-123-4567");
  });

  it("고객명은 항상 성(첫 글자)+XX 형태로 마스킹하여 인사말과 빠른 답변 템플릿에 반영한다", () => {
    assert.equal(maskSmsCustomerName("윤서린"), "윤XX");
    assert.equal(maskSmsCustomerName("윤서린님"), "윤XX");
    assert.equal(maskSmsCustomerName("윤XX"), "윤XX");
    assert.equal(maskSmsCustomerName("김철"), "김XX");
    assert.equal(maskSmsCustomerName("고객"), null);
    assert.equal(maskSmsCustomerName("정*린"), null);

    assert.equal(
      formatSmsCustomerGreeting("윤서린"),
      `안녕하세요, 윤XX님. ${STORE.name}입니다.`
    );
    assert.equal(
      formatSmsCustomerGreeting("정서린님"),
      `안녕하세요, 정XX님. ${STORE.name}입니다.`
    );
    assert.equal(
      formatSmsCustomerGreeting("고객"),
      `안녕하세요, ${STORE.name}입니다.`
    );
    assert.equal(
      formatSmsCustomerGreeting("정*린"),
      `안녕하세요, ${STORE.name}입니다.`
    );

    const personalized = buildAdminReplyTemplateText(
      `안녕하세요, ${STORE.name}입니다.\n문의 잘 확인했습니다.`,
      "김영수"
    );
    assert.equal(
      personalized,
      `안녕하세요, 김XX님. ${STORE.name}입니다.\n문의 잘 확인했습니다.`
    );
  });

  it("답변 본문에 인사말과 매장 서명을 중복 없이 안전하게 조립하고 기존 실명도 XX로 마스킹한다", () => {
    const plain = buildAdminReplySmsText({
      customerName: "정서린",
      replyText: "내일 오후 2시에 방문 가능합니다.",
      includeStoreSignature: true,
    });
    assert.match(plain, /^안녕하세요, 정XX님\. 한밭중고전자입니다\.\n내일 오후 2시에 방문 가능합니다\./);
    assert.ok(!plain.includes("정서린"));
    assert.ok(plain.includes(STORE.jibunAddress));
    assert.ok(plain.includes(STORE.naverMap));
    assert.ok(plain.includes(STORE.tel));

    const existingRealName = buildAdminReplySmsText({
      customerName: "윤서린",
      replyText: `안녕하세요, 윤서린님. ${STORE.name}입니다.\n사진 확인했습니다.`,
      includeStoreSignature: false,
    });
    assert.equal(
      existingRealName,
      `안녕하세요, 윤XX님. ${STORE.name}입니다.\n사진 확인했습니다.`
    );
    assert.ok(!existingRealName.includes("윤서린"));

    // 이미 매장 연락처가 포함된 경우 서명을 중복으로 붙이지 않는다
    const withExistingContact = buildAdminReplySmsText({
      customerName: "정서린",
      replyText: `안녕하세요, ${STORE.name}입니다.\n연락처는 ${STORE.tel}입니다.`,
      includeStoreSignature: true,
    });
    assert.equal(
      withExistingContact.split(STORE.tel).length - 1,
      1
    );
    assert.ok(withExistingContact.includes("안녕하세요, 정XX님."));
    assert.ok(!withExistingContact.includes(buildAdminReplyStoreSignature()));
  });

  it("EUC-KR 기준 SMS(90B 이하)와 LMS(초과)를 정확히 구분한다", () => {
    const shortInfo = getSmsByteInfo("안녕하세요 123");
    assert.equal(shortInfo.eucKrBytes, 14);
    assert.equal(shortInfo.kind, "SMS");

    const longInfo = getSmsByteInfo("가".repeat(46));
    assert.equal(longInfo.eucKrBytes, 92);
    assert.equal(longInfo.kind, "LMS");
  });

  it("Android/Windows(?body=)와 iOS(&body=)에 맞는 sms: 링크를 생성한다", () => {
    const androidHref = buildAdminReplySmsHref(
      "010-6890-3382",
      "안녕하세요 테스트",
      "Mozilla/5.0 (Linux; Android 14; SM-A536N)"
    );
    assert.equal(
      androidHref,
      `sms:01068903382?body=${encodeURIComponent("안녕하세요 테스트")}`
    );

    const iosHref = buildAdminReplySmsHref(
      "+82 10-6890-3382",
      "안녕하세요 테스트",
      "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)"
    );
    assert.equal(
      iosHref,
      `sms:01068903382&body=${encodeURIComponent("안녕하세요 테스트")}`
    );

    assert.equal(buildAdminReplySmsHref("010-****-1234", "테스트"), null);
  });
});
