import test from "node:test";
import assert from "node:assert/strict";
import { buildProductSpecMatrix } from "../lib/product-spec-matrix";

test("buildProductSpecMatrix converts structured Korean product descriptions into crisp spec bands without narrative summary fluff", () => {
  const sampleDescription = `
[한눈에 보는 제품 정보]
원룸, 안방, 소형 사무실 등에 적합한 삼성 9평형 인버터 벽걸이 에어컨입니다. 미세한 마이크로홀을 통한 무풍 냉방 기능을 지원하여 찬바람이 직접 몸에 닿지 않으면서도 쾌적한 실내 온도를 유지하기 좋습니다.

[제품 주요 사양]
• 모델명: AR09M5170HZ
• 제조사: 삼성전자
• 용량 / 평형 / 규격: 9평형 (정격 냉방 능력 3,600W)
• 전원 규격: 단상 220V / 60Hz
• 부속품: 전용 리모컨 포함
• 설치 확인: 실내외기 세트 구성 및 설치 환경(배관 길이, 타공 여부) 사전 확인 필요

[제품 특징]
• 무풍 냉방 패널: 전면 미세 에어홀을 통해 직접적인 바람 자극 없이 쾌적한 냉기 유지
• 인버터 냉방 시스템: 실내 설정 온도 도달 후 가변 운전으로 불필요한 전력 소모 저감
• 실속형 9평형 용량: 정격 냉방 능력 3,600W로 침실 및 소형 공간에 안정적인 냉각 지원

[점검 및 A/S 안내]
• 고압세척 및 냉매 압력 점검 완료

[상담 안내]
• 매장 전화로 문의 주시면 빠르게 안내해 드립니다.
`;

  const result = buildProductSpecMatrix(sampleDescription);
  assert.equal(result.fallbackMemo, null);
  assert.deepEqual(
    result.sections.map((s) => s.id),
    ["basic", "features", "install"]
  );

  const basic = result.sections[0];
  assert.equal(basic.title, "기본 사양");
  assert.deepEqual(
    basic.items.map((i) => i.label),
    ["모델명", "제조사", "용량 · 평형", "전원 규격"]
  );
  assert.equal(basic.items[0].value, "AR09M5170HZ");
  assert.equal(basic.items[2].value, "9평형");
  assert.equal(basic.items[2].note, "정격 냉방 능력 3,600W");

  const features = result.sections[1];
  assert.equal(features.title, "주요 기능");
  assert.equal(features.items.length, 3);
  assert.equal(features.items[0].label, "무풍 냉방 패널");
  assert.equal(features.items[0].value, "O");
  assert.equal(features.items[1].label, "인버터 냉방 시스템");
  assert.equal(features.items[1].value, "O");
  assert.equal(features.items[2].label, "실속형 9평형 용량");
  assert.equal(features.items[2].value, "O (3,600W)");

  const install = result.sections[2];
  assert.equal(install.title, "설치 · 점검");
  assert.deepEqual(
    install.items.map((i) => i.label),
    ["부속품", "설치 확인", "출고 전 점검"]
  );
});

test("buildProductSpecMatrix promotes legacy bullet key-value lines and splits asterisk footnotes", () => {
  const legacy = `
• 모델명: CSV-Q161AW
• 실외기 사이즈(W x H x D mm): 920 x 699 x 380 * 설치 시 실외기에 서비스밸브(+폭 70mm) 추가
• 에너지소비효율등급: 1등급
`;
  const result = buildProductSpecMatrix(legacy);
  assert.equal(result.sections.length, 1);
  assert.equal(result.sections[0].id, "basic");
  assert.equal(result.sections[0].items[1].value, "920 x 699 x 380");
  assert.equal(
    result.sections[0].items[1].note,
    "설치 시 실외기에 서비스밸브(+폭 70mm) 추가"
  );
});

test("buildProductSpecMatrix extracts core specs from unstructured title/description fallback", () => {
  const result = buildProductSpecMatrix("깔끔한 외관, 2024년 4월 제조, 단상 220V", {
    title: "캐리어 18평형 인버터 스탠드 에어컨 (CS-A182V)",
    category: "에어컨/냉난방기",
  });
  assert.equal(result.sections.length, 1);
  assert.equal(result.sections[0].id, "basic");
  assert.deepEqual(
    result.sections[0].items.map((i) => [i.label, i.value]),
    [
      ["모델명", "CS-A182V"],
      ["용량 · 평형", "18평"],
      ["전원 규격", "단상 220V"],
      ["제조년월", "2024년 4월"],
    ]
  );
});
