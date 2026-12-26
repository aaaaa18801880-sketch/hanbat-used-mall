import test from "node:test";
import assert from "node:assert/strict";
import { buildProductSpecBrochure } from "../lib/product-spec-visual";

test("스탠드 에어컨: 냉방능력(7,200W)과 소비전력(2,250W · 10.3A)을 정확히 구분하고 16A 단독 콘센트 경고를 생성한다", () => {
  const desc = `
[제품 주요 사양]
• 모델명: CP-A182SC10 (시스템코드: CP-A182SC)
• 제조사: 캐리어
• 용량 / 평형 / 규격: 약 18평형 (정격 냉방능력 7,200W)
• 소비전력: 2,250W (운전전류 10.3A)
• 전원 규격: 단상 220V / 60Hz

[제품 특징]
• 인버터 제어: 실내 온도 안정 시 소비전력 절감
• 제습 운전: 장마철 실내 습도 조절
`;
  const data = buildProductSpecBrochure(desc, {
    title: "캐리어 18평 스탠드 에어컨",
    category: "에어컨/냉난방기",
  });

  assert.equal(data.shape, "aircon-stand");
  assert.equal(data.brand, "캐리어");
  assert.equal(data.modelCode, "CP-A182SC10");
  assert.ok(data.officialSearchUrl?.startsWith("https://www.google.com/search?q="));
  assert.ok(data.officialSearchUrl?.includes("CP-A182SC10"));
  assert.equal(data.dimensions, null);

  assert.equal(data.headline?.value, "18평형");
  assert.ok(data.headline?.sub?.includes("7,200W"));
  assert.ok(data.headline?.sub?.includes("60㎡"));

  assert.equal(data.power?.watts, 2250);
  assert.equal(data.power?.amps, 10.3);
  assert.equal(data.power?.isEstimatedAmps, false);
  assert.equal(data.power?.outletStatus, "벽면 단독 콘센트 권장");
  assert.equal(data.power?.outletTone, "warning");
  assert.equal(data.power?.loadPct, 64);
  assert.equal(data.hasVisualContent, true);
});

test("업소용 45박스 냉장고: 가로×깊이×높이(mm) 3D 치수와 출입구 문폭 반입 체크, 직냉식 냉각방식을 추출한다", () => {
  const desc = `
[주요 사양]
• 모델명: CWS-1243RF
• 제조사: 우성
• 용량 / 평형 / 규격: 45박스 (4도어 · 냉동 1칸 / 냉장 3칸)
• 크기(외경): 1,260 × 800 × 1,900 mm (가로×깊이×높이)
• 전원 규격: 단상 220V / 60Hz (정격전류 2.5A)
`;
  const data = buildProductSpecBrochure(desc, {
    title: "우성 45박스 4도어 직냉식 냉장냉동고",
    category: "업소용기기",
  });

  assert.equal(data.shape, "fridge-4door");
  assert.deepEqual(
    [
      data.dimensions?.widthMm,
      data.dimensions?.depthMm,
      data.dimensions?.heightMm,
    ],
    [1260, 800, 1900]
  );
  assert.ok(data.dimensions?.doorwayNote?.includes("850mm"));
  assert.equal(data.headline?.value, "45박스");
  assert.equal(data.power?.amps, 2.5);
  assert.equal(data.power?.outletTone, "trust");
  assert.equal(data.energy?.coolingType, "직냉식");
});

test("W x H x D 명시 라벨 순서와 삼상 380V 동력 배선, 에너지 1등급을 정확히 판별한다", () => {
  const desc = `
• 모델명: AP140ANPDHH1
• 제조사: 삼성전자
• 실외기 사이즈(W x H x D mm): 920 x 699 x 380
• 소비전력: 3.8kW
• 전원 규격: 삼상 380V / 60Hz
• 에너지소비효율등급: 1등급
`;
  const data = buildProductSpecBrochure(desc, {
    title: "삼성 40평형 스탠드 냉난방기",
    category: "에어컨/냉난방기",
  });

  assert.equal(data.dimensions?.widthMm, 920);
  assert.equal(data.dimensions?.heightMm, 699);
  assert.equal(data.dimensions?.depthMm, 380);
  assert.equal(data.power?.watts, 3800);
  assert.equal(data.power?.isThreePhase, true);
  assert.equal(data.power?.loadPct, null);
  assert.equal(data.power?.outletStatus, "삼상 380V 동력 배선 필수");
  assert.equal(data.energy?.energyGrade, 1);
});

test("TV 85인치 및 빈 설명 폴백이 억측 수치 없이 안전하게 동작한다", () => {
  const tv = buildProductSpecBrochure("• 모델명: KQ85QA60AFXKR\n• 소비전력: 285W\n• 에너지소비효율등급: 1등급", {
    title: "삼성 QLED 4K 85인치 스마트 TV",
    category: "기타",
  });
  assert.equal(tv.shape, "tv");
  assert.equal(tv.headline?.value, "85인치");
  assert.ok(tv.headline?.sub?.includes("216cm"));
  assert.equal(tv.power?.watts, 285);
  assert.equal(tv.power?.isEstimatedAmps, true);
  assert.equal(tv.energy?.energyGrade, 1);

  const empty = buildProductSpecBrochure("", { title: "", category: "기타" });
  assert.equal(empty.hasVisualContent, false);
  assert.equal(empty.dimensions, null);
  assert.equal(empty.officialSearchUrl, null);
});
