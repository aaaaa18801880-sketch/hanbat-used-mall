import test from "node:test";
import assert from "node:assert/strict";
import {
  detectRefrigeratorLayout,
  type RefrigeratorLayoutData,
} from "../components/products/refrigerator-compartment-diagram";

function collectAllLayoutText(layout: RefrigeratorLayoutData): string {
  return [
    layout.title,
    layout.subtitle,
    layout.coolingDesc,
    ...layout.compartments.flatMap((c) => [
      c.positionLabel,
      c.shortPos,
      c.roleName,
      c.features ?? "",
      ...c.recommendedItems,
    ]),
  ].join("\n");
}

test("가정용 4도어 냉장고(LG 오브제컬렉션·삼성 비스포크)는 상냉장·하냉동 가정용 구조도로 정확히 판별되며 업소용 문구가 없다", () => {
  const lgObjet = detectRefrigeratorLayout(
    "LG 디오스 오브제컬렉션 4도어 냉장고 832L (상냉장 하냉동, S834BW12)",
    "간냉식 인버터 리니어 컴프레서 탑재 가정용 4도어 모델",
    "냉장고"
  );

  assert.ok(lgObjet);
  assert.equal(lgObjet.type, "4door_grid");
  assert.equal(
    lgObjet.title,
    "4도어 상냉장 · 하냉동 구조도 (냉장 2칸 / 냉동 2칸)"
  );
  assert.equal(lgObjet.capacity, "832L");
  assert.equal(lgObjet.coolingType, "간냉식");
  assert.deepEqual(
    lgObjet.compartments.map((c) => [c.id, c.role]),
    [
      ["tl", "fridge"],
      ["tr", "fridge"],
      ["bl", "freezer"],
      ["br", "freezer"],
    ]
  );

  const lgText = collectAllLayoutText(lgObjet);
  assert.equal(lgText.includes("업소용"), false);
  assert.equal(lgText.includes("주방 조리 소스"), false);
  assert.equal(lgText.includes("주류"), false);
  assert.ok(lgText.includes("채소·과일"));
  assert.ok(lgText.includes("데일리 반찬"));
  assert.ok(lgText.includes("가정용 냉동식품"));

  // 상냉장/하냉동 문구가 제목·설명에 없어도 가정용 4도어(비스포크·냉장고 카테고리)로 정확히 판별
  const bespoke = detectRefrigeratorLayout(
    "삼성 비스포크 4도어 냉장고 875L (RF85B9121AP)",
    "코타 화이트 패널, 독립 냉각 시스템",
    "냉장고"
  );

  assert.ok(bespoke);
  assert.equal(bespoke.type, "4door_grid");
  assert.equal(
    bespoke.title,
    "4도어 상냉장 · 하냉동 구조도 (냉장 2칸 / 냉동 2칸)"
  );
  assert.equal(bespoke.capacity, "875L");
  assert.deepEqual(
    bespoke.compartments.map((c) => [c.id, c.role]),
    [
      ["tl", "fridge"],
      ["tr", "fridge"],
      ["bl", "freezer"],
      ["br", "freezer"],
    ]
  );

  const bespokeText = collectAllLayoutText(bespoke);
  assert.equal(bespokeText.includes("업소용"), false);
  assert.equal(bespokeText.includes("주방 조리 소스"), false);
  assert.equal(bespokeText.includes("주류"), false);

  // 카테고리 미전달 시에도 매직스페이스/디오스 등 가정용 라인업 키워드로 판별
  const magicSpace = detectRefrigeratorLayout(
    "LG 디오스 매직스페이스 4도어 냉장고 870L",
    null,
    null
  );
  assert.ok(magicSpace);
  assert.equal(
    magicSpace.title,
    "4도어 상냉장 · 하냉동 구조도 (냉장 2칸 / 냉동 2칸)"
  );
});

test("업소용 45박스 4도어 냉장고(냉동1 냉장3 / 반반 2냉동 2냉장 / 올냉동 / 올냉장)는 기존 업소용 구조도를 유지한다", () => {
  const freeze1Fridge3 = detectRefrigeratorLayout(
    "우성 45박스 4도어 직냉식 냉장냉동고 (CWS-1243RF)",
    "용량: 45박스 (냉동 1칸 / 냉장 3칸)",
    "업소용기기"
  );
  assert.ok(freeze1Fridge3);
  assert.equal(freeze1Fridge3.type, "4door_grid");
  assert.equal(
    freeze1Fridge3.title,
    "업소용 4도어 구조도 (냉동 1칸 / 냉장 3칸)"
  );
  assert.equal(freeze1Fridge3.coolingType, "직냉식");
  assert.equal(freeze1Fridge3.capacity, "45박스");
  assert.deepEqual(
    freeze1Fridge3.compartments.map((c) => [c.id, c.role]),
    [
      ["tl", "freezer"],
      ["tr", "fridge"],
      ["bl", "fridge"],
      ["br", "fridge"],
    ]
  );

  const halfAndHalf = detectRefrigeratorLayout(
    "우성 45박스 4도어 간냉식 냉장냉동고 (반반 2냉동 2냉장)",
    "좌측 2칸 냉동 / 우측 2칸 냉장 수직 분할",
    "업소용기기"
  );
  assert.ok(halfAndHalf);
  assert.equal(halfAndHalf.type, "4door_grid");
  assert.equal(
    halfAndHalf.title,
    "업소용 4도어 수직 분할 구조도 (냉동 2칸 / 냉장 2칸)"
  );
  assert.equal(halfAndHalf.coolingType, "간냉식");
  assert.deepEqual(
    halfAndHalf.compartments.map((c) => [c.id, c.role]),
    [
      ["tl", "freezer"],
      ["tr", "fridge"],
      ["bl", "freezer"],
      ["br", "fridge"],
    ]
  );

  const allFreeze = detectRefrigeratorLayout(
    "그랜드우성 45박스 4도어 업소용 올냉동고",
    "4칸 전체 냉동",
    "업소용기기"
  );
  assert.ok(allFreeze);
  assert.equal(allFreeze.type, "4door_grid");
  assert.equal(allFreeze.title, "업소용 4도어 전칸 올냉동 구조도");
  assert.deepEqual(
    allFreeze.compartments.map((c) => c.role),
    ["freezer", "freezer", "freezer", "freezer"]
  );

  const allFridge = detectRefrigeratorLayout(
    "우성 45박스 4도어 업소용 올냉장고",
    "4칸 전체 냉장",
    "업소용기기"
  );
  assert.ok(allFridge);
  assert.equal(allFridge.type, "4door_grid");
  assert.equal(allFridge.title, "업소용 4도어 전칸 올냉장 구조도");
  assert.deepEqual(
    allFridge.compartments.map((c) => c.role),
    ["fridge", "fridge", "fridge", "fridge"]
  );
});

test("김치냉장고 3단, 2도어/테이블 냉장고 및 비냉장 가전 배제가 정상 동작한다", () => {
  const kimchi = detectRefrigeratorLayout(
    "위니아 딤채 4도어 스탠드형 김치냉장고 467L (WDQ48EPRJST)",
    "3룸 독립 냉각",
    "냉장고"
  );
  assert.ok(kimchi);
  assert.equal(kimchi.type, "kimchi_3tier");
  assert.equal(kimchi.title, "스탠드 3단 독립 냉각 구조도");
  assert.equal(kimchi.capacity, "467L");
  assert.equal(kimchi.compartments.length, 3);

  const commercial2Door = detectRefrigeratorLayout(
    "우성 25박스 2도어 업소용 직냉식 냉장냉동고",
    null,
    "업소용기기"
  );
  assert.ok(commercial2Door);
  assert.equal(commercial2Door.type, "2door_vertical");
  assert.equal(
    commercial2Door.title,
    "업소용 25박스 2도어 구조도 (상단 냉동 / 하단 냉장)"
  );

  const tableFridge = detectRefrigeratorLayout(
    "우성 1500 테이블 냉장고 올냉장 (CWT-1500R)",
    null,
    "업소용기기"
  );
  assert.ok(tableFridge);
  assert.equal(tableFridge.type, "table_horizontal");
  assert.equal(tableFridge.widthSpec, "폭 1500mm");
  assert.equal(tableFridge.hasMachineryRoom, true);

  // 비냉장 기기 및 제외 카테고리
  assert.equal(
    detectRefrigeratorLayout(
      "업소용 2구 가스튀김기 (도시가스 LNG)",
      "식당 주방 조리용",
      "업소용기기"
    ),
    null
  );
  assert.equal(
    detectRefrigeratorLayout(
      "LG 트롬 드럼 세탁기 21kg",
      "스팀 세탁 기능",
      "세탁기/건조기"
    ),
    null
  );
  assert.equal(
    detectRefrigeratorLayout(
      "삼성 무풍 18평 스탠드 에어컨",
      null,
      "에어컨/냉난방기"
    ),
    null
  );
  assert.equal(
    detectRefrigeratorLayout(
      "대신전기산업 6구 업소용 전기 수저소독기 (DSH-406)",
      null,
      "업소용기기"
    ),
    null
  );
});
