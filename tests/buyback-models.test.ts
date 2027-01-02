// 파일 경로: tests/buyback-models.test.ts
import test from "node:test";
import assert from "node:assert/strict";
import { PRODUCT_CATEGORIES } from "../lib/site";
import {
  BUYBACK_CATEGORY_ICONS,
  BUYBACK_CATEGORY_PLACEHOLDERS,
  BUYBACK_YEARS,
  getBrandsForSpecChoice,
  getBuybackBrandsForCategory,
  getBuybackModelsForSelection,
  getBuybackSpecChoices,
  getBuybackSpecGroupLabel,
  getPopularModelsForCategory,
  inferSamsungYearFromCode,
  searchBuybackModels,
} from "../lib/buyback-models";

test("모든 PRODUCT_CATEGORIES에 규격·브랜드·인기 모델·아이콘·플레이스홀더가 존재한다", () => {
  assert.ok(BUYBACK_YEARS.includes("2025년"));
  assert.ok(BUYBACK_YEARS.includes("2020년"));
  assert.ok(BUYBACK_YEARS.includes("잘 모름"));

  for (const cat of PRODUCT_CATEGORIES) {
    assert.ok(BUYBACK_CATEGORY_ICONS[cat].endsWith(".webp"));
    assert.ok(BUYBACK_CATEGORY_PLACEHOLDERS[cat].length > 5);
    assert.ok(getBuybackSpecGroupLabel(cat).length > 0);
    const specs = getBuybackSpecChoices(cat);
    assert.ok(specs.length >= 5, `규격 선택지 부족: ${cat}`);
    for (const s of specs) {
      const brands = getBrandsForSpecChoice(cat, s.id);
      assert.ok(brands.length >= 2, `제조사 부족: ${cat}/${s.id}`);
    }
    const brands = getBuybackBrandsForCategory(cat);
    assert.ok(brands.length >= 2, `브랜드 부족: ${cat}`);
    const popular = getPopularModelsForCategory(cat);
    assert.ok(popular.length >= 2, `인기 모델 부족: ${cat}`);
  }

  // 업소용기기는 25·30·45·65박스 및 테이블·쇼케이스·제빙기 등 전 규격과 우성/라셀르/유니크/부성을 지원
  const bizSpecs = getBuybackSpecChoices("업소용기기");
  for (const boxLabel of ["25박스", "30박스", "45박스", "65박스", "테이블", "쇼케이스", "제빙기"]) {
    assert.ok(
      bizSpecs.some((s) => s.label.includes(boxLabel)),
      `업소용 규격 누락: ${boxLabel}`
    );
  }
  const box25Brands = getBrandsForSpecChoice("업소용기기", "bz-25box");
  assert.ok(box25Brands.some((b) => b.includes("우성")));
  assert.ok(box25Brands.includes("라셀르"));
  assert.ok(box25Brands.includes("유니크대성"));
  assert.ok(box25Brands.includes("부성"));
});

test("연도·제조사 선택에 따라 해당 연도 대표 모델 목록이 정확히 필터링된다", () => {
  const ss2023Fridges = getBuybackModelsForSelection("냉장고", "삼성", "2023년");
  assert.ok(ss2023Fridges.some((m) => m.modelPrefix.includes("RF85C")));

  const ss2025Fridges = getBuybackModelsForSelection("냉장고", "삼성", "2025년");
  assert.ok(ss2025Fridges.some((m) => m.modelPrefix.includes("RM70F")));

  const lg2025Ac = getBuybackModelsForSelection(
    "에어컨/냉난방기",
    "LG",
    "2025년"
  );
  assert.ok(lg2025Ac.some((m) => m.modelPrefix.includes("FQ18F")));
});

test("모델명·시리즈·부분 모델코드 검색이 정확히 동작한다", () => {
  const r1 = searchBuybackModels("비스포크", "냉장고");
  assert.ok(r1.length > 0);
  assert.equal(r1[0].brand, "삼성");

  const r2 = searchBuybackModels("RF85C9121AP", "냉장고");
  assert.ok(r2.some((m) => m.modelPrefix.includes("RF85C")));

  const r3 = searchBuybackModels("우성 45박스", "업소용기기");
  assert.ok(r3.some((m) => m.modelPrefix.includes("CWSM-1243RF")));
});

test("삼성 가전 모델코드에서 출시 연도를 정확히 추정한다", () => {
  assert.equal(inferSamsungYearFromCode("RF85C9121AP"), "2023년");
  assert.equal(inferSamsungYearFromCode("RM70F60M1A"), "2025년");
  assert.equal(inferSamsungYearFromCode("AF18D7974GZ"), "2024년");
  assert.equal(inferSamsungYearFromCode("WF24A9500KV"), "2021년");
  assert.equal(inferSamsungYearFromCode("UNKNOWN123"), null);
});
