import test from "node:test";
import assert from "node:assert/strict";
import {
  ALL_SUBCATEGORY_ID,
  classifyProductSubcategory,
  computeCategorySubcategoryTabs,
  getSubcategoryLabel,
  type ProductSubcategoryInput,
} from "../lib/product-subcategories";

test("에어컨/냉난방기 소분류: 벽걸이 · 스탠드 · 천장형 · 투인원 · 실외기/기타 정확 판별", () => {
  const cases: Array<[ProductSubcategoryInput, string]> = [
    [
      {
        title: "삼성 무풍 13평형 인버터 벽걸이 에어컨 (냉방전용 · R-32, AR13B9150HZ)",
        category: "에어컨/냉난방기",
      },
      "wall",
    ],
    [
      {
        title: "LG 휘센 칸 스탠드 에어컨 17평형 (FQ17V7KWBN)",
        category: "에어컨/냉난방기",
      },
      "stand",
    ],
    [
      {
        title: "LG 휘센 30평형 원형 천장형 카세트 시스템 에어컨 실내기",
        category: "에어컨/냉난방기",
      },
      "ceiling",
    ],
    [
      {
        title: "LG 휘센 15평형 4웨이 천장형 카세트 인버터 냉난방기",
        category: "에어컨/냉난방기",
      },
      "ceiling",
    ],
    [
      {
        title: "삼성 무풍 갤러리 2in1 투인원 스탠드+벽걸이 에어컨 18+6평",
        category: "에어컨/냉난방기",
      },
      "two-in-one",
    ],
    [
      {
        title: "LG 30평형 인버터 시스템 냉난방기 실외기 (삼상 380V, TNW110QM9S)",
        category: "에어컨/냉난방기",
      },
      "etc",
    ],
  ];

  for (const [product, expectedId] of cases) {
    assert.equal(
      classifyProductSubcategory(product).id,
      expectedId,
      `Expected ${product.title} -> ${expectedId}`
    );
  }
});

test("업소용기기 소분류: 박스형 · 테이블/토핑 · 쇼케이스 · 제빙기/세척기 · 조리/집기 정확 판별", () => {
  const cases: Array<[ProductSubcategoryInput, string]> = [
    [
      {
        title: "우성 45박스 업소용 4도어 직냉식 냉장냉동고 1,120L",
        category: "업소용기기",
        spec_capsules: ["45박스", "1,120L", "4도어"],
        commercial_hint: "bizFridge",
      },
      "box-fridge",
    ],
    [
      {
        title: "우성 업소용 평대 슬라이딩 유리문 체스트 냉동고",
        category: "업소용기기",
        commercial_hint: "bizFridge",
      },
      "box-fridge",
    ],
    [
      {
        title: "유니크 1800 업소용 2도어 직냉식 테이블 냉장고",
        category: "업소용기기",
        spec_capsules: ["498L", "테이블냉장"],
        commercial_hint: "bizFridge",
      },
      "table-fridge",
    ],
    [
      {
        title: "부성 에베레스트 900 가로형 찬밧드 토핑냉장고 1도어",
        category: "업소용기기",
        commercial_hint: "bizFridge",
      },
      "table-fridge",
    ],
    [
      {
        title: "우성 45박스 업소용 4도어 유리문 쇼케이스 냉장고",
        category: "업소용기기",
        spec_capsules: ["45박스", "올냉장"],
        commercial_hint: "showcase",
      },
      "showcase",
    ],
    [
      {
        title: "우성 45박스 업소용 직냉식 4도어 유리문 정육숙성고",
        category: "업소용기기",
        commercial_hint: "showcase",
      },
      "showcase",
    ],
    [
      {
        title: "카이저 업소용 공랭식 제빙기 110kg",
        category: "업소용기기",
        spec_capsules: ["110kg", "제빙기"],
        commercial_hint: "kitchen",
      },
      "ice-washer",
    ],
    [
      {
        title: "동양셰프 미라클 업소용 도어타입 식기세척기 4kW",
        category: "업소용기기",
        spec_capsules: ["식기세척기"],
        commercial_hint: "kitchen",
      },
      "ice-washer",
    ],
    [
      {
        title: "업소용 탁상형 가스 그리들 평철판 조리기 (4열 버너)",
        category: "업소용기기",
        commercial_hint: "bizFridge",
      },
      "kitchen-etc",
    ],
    [
      {
        title: "GSK 업소용 1구 송풍 중화렌지",
        category: "업소용기기",
        commercial_hint: "kitchen",
      },
      "kitchen-etc",
    ],
  ];

  for (const [product, expectedId] of cases) {
    assert.equal(
      classifyProductSubcategory(product).id,
      expectedId,
      `Expected ${product.title} -> ${expectedId}`
    );
  }
});

test("냉장고 · 세탁기/건조기 · 기타 소분류 및 스펙 충돌 엣지케이스 판별", () => {
  // 냉장고
  assert.equal(
    classifyProductSubcategory({
      title: "LG 디오스 스탠드 김치냉장고 405L",
      category: "냉장고",
      spec_capsules: ["405L", "4도어"],
    }).id,
    "kimchi"
  );
  assert.equal(
    classifyProductSubcategory({
      title: "LG 디오스 오브제컬렉션 양문형 냉장고 832L",
      category: "냉장고",
    }).id,
    "large-door"
  );
  assert.equal(
    classifyProductSubcategory({
      title: "창홍 1도어 소형 미니 냉장고 92L",
      category: "냉장고",
    }).id,
    "compact-general"
  );

  // 세탁기/건조기: spec_capsules에 '드럼형'과 '통돌이'가 공존해도 제목의 '통돌이' 우선
  assert.equal(
    classifyProductSubcategory({
      title: "위니아 공기방울 4D 전자동 통돌이 세탁기 15kg 화이트",
      category: "세탁기/건조기",
      spec_capsules: ["15kg", "드럼형", "통돌이"],
    }).id,
    "top-load"
  );
  assert.equal(
    classifyProductSubcategory({
      title: "삼성 비스포크 그랑데 건조기 AI 19kg",
      category: "세탁기/건조기",
      spec_capsules: ["19kg", "드럼형"],
    }).id,
    "dryer"
  );
  assert.equal(
    classifyProductSubcategory({
      title: "LG 트롬 21kg 대용량 드럼세탁기",
      category: "세탁기/건조기",
    }).id,
    "drum"
  );
  assert.equal(
    classifyProductSubcategory({
      title: "세탁기 / 건조기 모음",
      category: "세탁기/건조기",
    }).id,
    "etc"
  );

  // 기타
  assert.equal(
    classifyProductSubcategory({
      title: "삼성전자 85인치 4K QLED TV 스탠드형",
      category: "기타",
    }).id,
    "tv"
  );
  assert.equal(
    classifyProductSubcategory({
      title: "LG 디오스 스마트 인버터 광파오븐 32L",
      category: "기타",
    }).id,
    "kitchen-small"
  );
  assert.equal(
    classifyProductSubcategory({
      title: "LG 퓨리케어 360° 공기청정기 플러스 2단",
      category: "기타",
    }).id,
    "living-etc"
  );
});

test("computeCategorySubcategoryTabs: 0건 항목 자동 숨김 및 합계 불변식 보장", () => {
  const sampleProducts: ProductSubcategoryInput[] = [
    { title: "삼성 벽걸이 에어컨 9평형", category: "에어컨/냉난방기" },
    { title: "LG 벽걸이 에어컨 7평형", category: "에어컨/냉난방기" },
    { title: "삼성 스탠드 에어컨 18평형", category: "에어컨/냉난방기" },
    { title: "LG 4way 천장형 냉난방기 30평형", category: "에어컨/냉난방기" },
    { title: "LG 양문형 냉장고 832L", category: "냉장고" },
  ];

  // 대분류 '전체'에서는 2단 바 미노출
  assert.deepEqual(
    computeCategorySubcategoryTabs(sampleProducts, "전체"),
    []
  );

  // 에어컨/냉난방기: 전체(4) + 벽걸이(2) + 스탠드(1) + 천장형(1), 0건인 투인원·실외기 미노출
  const airconTabs = computeCategorySubcategoryTabs(
    sampleProducts,
    "에어컨/냉난방기"
  );
  assert.deepEqual(airconTabs, [
    { id: ALL_SUBCATEGORY_ID, label: "전체", count: 4 },
    { id: "wall", label: "벽걸이", count: 2 },
    { id: "stand", label: "스탠드", count: 1 },
    { id: "ceiling", label: "천장형", count: 1 },
  ]);

  // 소분류 합계 === 전체 건수 불변식
  const subSum = airconTabs
    .filter((t) => t.id !== ALL_SUBCATEGORY_ID)
    .reduce((acc, t) => acc + t.count, 0);
  assert.equal(subSum, airconTabs[0].count);

  // 유효 소분류가 1개뿐인 대분류는 불필요한 2단 바 미노출
  assert.deepEqual(computeCategorySubcategoryTabs(sampleProducts, "냉장고"), []);

  // 라벨 조회
  assert.equal(getSubcategoryLabel("에어컨/냉난방기", "wall"), "벽걸이");
  assert.equal(getSubcategoryLabel("에어컨/냉난방기", "all"), "전체");
  assert.equal(getSubcategoryLabel("전체", "wall"), null);
});
