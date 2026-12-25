// 파일 경로: tests/related-products.test.ts
import test from "node:test";
import assert from "node:assert/strict";
import {
  detectProductSubtype,
  selectRelatedProducts,
  type RelatedProductCandidate,
} from "../lib/related-products";

test("detectProductSubtype는 스탠드·벽걸이·천장형·드럼·통돌이·업소용·TV 세부 유형을 정확히 구분한다", () => {
  assert.equal(
    detectProductSubtype(
      "캐리어 18평형 스탠드 에어컨 실내기 (냉방전용 · 정격 7200W, CP-A182SC10)",
      null,
      "에어컨/냉난방기"
    )?.id,
    "aircon_stand"
  );
  assert.equal(
    detectProductSubtype(
      "삼성 무풍 9평형 인버터 벽걸이 에어컨 (정격 3600W, AR09N5170HZ)",
      null,
      "에어컨/냉난방기"
    )?.id,
    "aircon_wall"
  );
  assert.equal(
    detectProductSubtype(
      "LG 휘센 30평형 천장형 4way 인버터 냉난방기",
      null,
      "에어컨/냉난방기"
    )?.id,
    "aircon_ceiling"
  );
  assert.equal(
    detectProductSubtype(
      "LG 트롬 24kg 대용량 드럼세탁기",
      null,
      "세탁기/건조기"
    )?.id,
    "laundry_drum"
  );
  assert.equal(
    detectProductSubtype("LG 통돌이 전자동 세탁기", null, "세탁기/건조기")?.id,
    "laundry_topload"
  );
  assert.equal(
    detectProductSubtype(
      "우성 45박스 업소용 4도어 직냉식 냉장냉동고",
      null,
      "업소용기기"
    )?.id,
    "biz_upright_fridge"
  );
  assert.equal(
    detectProductSubtype("삼성 QLED 4K 85인치 스마트 TV", null, "기타")?.id,
    "etc_tv"
  );
});

test("selectRelatedProducts는 스탠드 에어컨에 벽걸이/천장형보다 유사 평수 스탠드 에어컨을 우선 추천한다", () => {
  const current: RelatedProductCandidate = {
    id: "cur-stand-18",
    title: "캐리어 18평형 스탠드 에어컨 실내기 (냉방전용 · 정격 7200W, CP-A182SC10)",
    category: "에어컨/냉난방기",
  };

  const candidates: RelatedProductCandidate[] = [
    {
      id: "wall-9",
      title: "삼성 무풍 9평형 인버터 벽걸이 에어컨 (냉방전용)",
      category: "에어컨/냉난방기",
    },
    {
      id: "ceiling-30",
      title: "LG 휘센 30평형 천장형 4way 인버터 냉난방기",
      category: "에어컨/냉난방기",
    },
    {
      id: "stand-40",
      title: "삼성 40평형 중대형 스탠드 인버터 냉난방기",
      category: "에어컨/냉난방기",
    },
    {
      id: "stand-18",
      title: "LG 휘센 18평형 스탠드 에어컨 (정격냉방 7,200W)",
      category: "에어컨/냉난방기",
    },
    {
      id: "stand-17",
      title: "삼성 무풍 슬림 17평형 인버터 스탠드 에어컨 (냉방전용)",
      category: "에어컨/냉난방기",
    },
    {
      id: "stand-19",
      title: "삼성 무풍에어컨 클래식 19평형 인버터 스탠드 에어컨",
      category: "에어컨/냉난방기",
    },
  ];

  const result = selectRelatedProducts(current, candidates, 4);
  assert.equal(result.headingLabel, "비슷한 스탠드 에어컨 실매물");
  assert.deepEqual(
    result.items.map((x) => x.id),
    ["stand-18", "stand-17", "stand-19", "stand-40"]
  );
});

test("selectRelatedProducts는 벽걸이 에어컨에 벽걸이 매물을 우선 추천하고 제목을 맞춤 표기한다", () => {
  const current: RelatedProductCandidate = {
    id: "cur-wall-9",
    title: "삼성 무풍 9평형 인버터 벽걸이 에어컨",
    category: "에어컨/냉난방기",
  };
  const candidates: RelatedProductCandidate[] = [
    {
      id: "stand-18",
      title: "캐리어 18평형 스탠드 에어컨",
      category: "에어컨/냉난방기",
    },
    {
      id: "wall-7",
      title: "캐리어 7평형 인버터 벽걸이형 냉난방기",
      category: "에어컨/냉난방기",
    },
    {
      id: "wall-9b",
      title: "LG 휘센 9평형 인버터 벽걸이 에어컨",
      category: "에어컨/냉난방기",
    },
  ];

  const result = selectRelatedProducts(current, candidates, 3);
  assert.equal(result.headingLabel, "비슷한 벽걸이 에어컨 실매물");
  assert.equal(result.items[0].id, "wall-9b");
  assert.equal(result.items[1].id, "wall-7");
  assert.equal(result.items[2].id, "stand-18");
});
