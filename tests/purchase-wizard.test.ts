// 파일 경로: tests/purchase-wizard.test.ts
import test from "node:test";
import assert from "node:assert/strict";
import { INQUIRY_TYPES, PRODUCT_CATEGORIES } from "../lib/site";
import {
  BUYBACK_SPEC_CATALOG,
  WIZARD_CATEGORY_META,
  WIZARD_INQUIRY_TYPE_META,
  WIZARD_OTHER_CATEGORY,
  WIZARD_PRIMARY_CATEGORIES,
  WIZARD_QUICK_REGIONS,
  applyQuickRegion,
  buildBuybackSpecLines,
  combineVisitAddress,
  formatBuybackSpecItemSummary,
  formatCompactPickerProductTitle,
  getBuybackSpecOptions,
  getStep1PrimaryCta,
  getStep3Readiness,
  getWizardDisplayStep,
  getWizardPreviousStep,
  getWizardProgressPercent,
  getWizardStepCount,
  validateDetailedVisitAddress,
} from "../lib/purchase-wizard";

test("모든 PRODUCT_CATEGORIES 항목에 친절한 메타 라벨과 예시 힌트가 존재한다", () => {
  for (const cat of PRODUCT_CATEGORIES) {
    const meta = WIZARD_CATEGORY_META[cat];
    assert.ok(meta, `누락된 카테고리 메타: ${cat}`);
    assert.ok(meta.label.trim().length > 0);
    assert.ok(meta.hint.trim().length > 0);
  }
  assert.equal(WIZARD_PRIMARY_CATEGORIES.length, 4);
  assert.equal(WIZARD_OTHER_CATEGORY, "기타");
  assert.deepEqual(
    [...WIZARD_PRIMARY_CATEGORIES, WIZARD_OTHER_CATEGORY],
    [...PRODUCT_CATEGORIES]
  );

  for (const type of INQUIRY_TYPES) {
    const meta = WIZARD_INQUIRY_TYPE_META[type];
    assert.ok(meta, `누락된 상담 유형 메타: ${type}`);
    assert.ok(meta.label.trim().length > 0);
    assert.ok(meta.hint.trim().length > 0);
  }
});

test("매입 모드에서는 사진 유무와 무관하게 2단계 흐름으로 압축되고 진행률이 정확히 계산된다", () => {
  assert.equal(getWizardStepCount(true, 0), 2);
  assert.equal(getWizardDisplayStep(1, true, 0), 1);
  assert.equal(getWizardDisplayStep(3, true, 0), 2);
  assert.equal(getWizardProgressPercent(1, true, 0), 50);
  assert.equal(getWizardProgressPercent(3, true, 0), 100);

  assert.equal(getWizardStepCount(true, 1), 2);
  assert.equal(getWizardDisplayStep(1, true, 1), 1);
  assert.equal(getWizardDisplayStep(3, true, 1), 2);
  assert.equal(getWizardProgressPercent(1, true, 1), 50);
  assert.equal(getWizardProgressPercent(3, true, 1), 100);

  assert.equal(getWizardStepCount(false, 2), 3);
});

test("유형 선택 단계(hasTypeStep)가 켜지면 2x2 유형 -> 품목 -> 사진/연락처 순으로 진행률과 이전 단계가 정확하다", () => {
  // 일반 문의: 0(1/4) -> 1(2/4) -> 2(3/4) -> 3(4/4)
  assert.equal(getWizardStepCount(false, 0, true), 4);
  assert.equal(getWizardDisplayStep(0, false, 0, true), 1);
  assert.equal(getWizardDisplayStep(1, false, 0, true), 2);
  assert.equal(getWizardDisplayStep(2, false, 0, true), 3);
  assert.equal(getWizardDisplayStep(3, false, 0, true), 4);
  assert.equal(getWizardProgressPercent(0, false, 0, true), 25);
  assert.equal(getWizardProgressPercent(1, false, 0, true), 50);

  // 매입 문의: 0(1/3) -> 1(2/3) -> 3(3/3)
  assert.equal(getWizardStepCount(true, 0, true), 3);
  assert.equal(getWizardDisplayStep(0, true, 0, true), 1);
  assert.equal(getWizardDisplayStep(1, true, 0, true), 2);
  assert.equal(getWizardDisplayStep(3, true, 0, true), 3);
  assert.equal(getWizardProgressPercent(3, true, 0, true), 100);

  // 이전 단계 복귀
  assert.equal(getWizardPreviousStep(0, false, true), null);
  assert.equal(getWizardPreviousStep(1, false, true), 0);
  assert.equal(getWizardPreviousStep(1, false, false), null);
  assert.equal(getWizardPreviousStep(2, false, true), 1);
  assert.equal(getWizardPreviousStep(3, false, true), 2);
  assert.equal(getWizardPreviousStep(3, true, true), 1);
});

test("Step 1 CTA 라벨과 준비 상태가 선택 품목·사진 여부에 따라 명확히 바뀐다", () => {
  assert.deepEqual(
    getStep1PrimaryCta({ isSell: true, selectedCategoriesCount: 0, selectedFilesCount: 0 }),
    { label: "사진을 올리거나 품목을 골라주세요", ready: false }
  );
  assert.deepEqual(
    getStep1PrimaryCta({ isSell: true, selectedCategoriesCount: 2, selectedFilesCount: 0 }),
    { label: "2개 품목 선택됨 · 연락처 입력하기", ready: true }
  );
  assert.deepEqual(
    getStep1PrimaryCta({ isSell: true, selectedCategoriesCount: 0, selectedFilesCount: 1 }),
    { label: "바로 연락처 입력하기", ready: true }
  );
});

test("빠른 지역 선택 칩은 기존 동 주소를 보존하며 구/시 접두사만 깔끔하게 교체한다", () => {
  assert.ok(WIZARD_QUICK_REGIONS.includes("대전 중구"));
  assert.equal(applyQuickRegion("", "대전 서구"), "대전 서구");
  assert.equal(applyQuickRegion("대전 서구", "대전 유성구"), "대전 유성구");
  assert.equal(applyQuickRegion("대전 서구 둔산동", "대전 중구"), "대전 중구 둔산동");
  assert.equal(applyQuickRegion("중촌동", "대전 중구"), "대전 중구 중촌동");
  assert.equal(applyQuickRegion("대전 중구 중촌동", "대전 중구"), "대전 중구 중촌동");
});

test("방문 주소 검증은 시·구만 뭉뚱그려 입력한 경우를 거부하고 동·건물 상세 주소를 요구한다", () => {
  assert.equal(combineVisitAddress("대전 중구", "중촌동 144 1층"), "대전 중구 중촌동 144 1층");
  assert.equal(combineVisitAddress("대전 중구", "대전 중구 중촌동 144"), "대전 중구 중촌동 144");

  assert.equal(validateDetailedVisitAddress("", "").valid, false);
  assert.equal(validateDetailedVisitAddress("대전 중구", "").valid, false);
  assert.equal(validateDetailedVisitAddress("대전 중구", "대전 중구").valid, false);
  assert.equal(validateDetailedVisitAddress("대전 서구", "둔산").valid, false);

  const ok = validateDetailedVisitAddress("대전 서구", "둔산동 큰마을아파트 102동 5층");
  assert.equal(ok.valid, true);
  assert.equal(ok.fullAddress, "대전 서구 둔산동 큰마을아파트 102동 5층");
  assert.equal(ok.error, null);
});

test("Step 3 제출 준비 검사가 필수 항목과 비밀번호 조건을 순서대로 안내한다", () => {
  assert.equal(
    getStep3Readiness({ name: "", phone: "", password: "", agreed: false }).ready,
    false
  );
  assert.equal(
    getStep3Readiness({
      name: "홍길동",
      phone: "010-1234-5678",
      password: "1234",
      agreed: true,
      requireRegion: true,
      region: "",
    }).ready,
    false
  );
  assert.equal(
    getStep3Readiness({ name: "홍길동", phone: "010-123", password: "1234", agreed: true }).phoneValid,
    false
  );
  assert.equal(
    getStep3Readiness({ name: "홍길동", phone: "010-1234-5678", password: "", agreed: true }).ready,
    false
  );
  assert.equal(
    getStep3Readiness({ name: "홍길동", phone: "010-1234-5678", password: "12", agreed: true }).ready,
    false
  );
  assert.equal(
    getStep3Readiness({ name: "홍길동", phone: "010-1234-5678", password: "1234", agreed: false }).ready,
    false
  );
  assert.deepEqual(
    getStep3Readiness({
      name: "홍길동",
      phone: "010-1234-5678",
      password: "1234",
      agreed: true,
      requireRegion: true,
      region: "대전 중구",
    }),
    { ready: true, phoneValid: true, missingHint: null }
  );
});

test("formatCompactPickerProductTitle은 매물 선택 목록용으로 괄호·중복 수식어를 간략화하고 모델코드를 분리한다", () => {
  assert.deepEqual(
    formatCompactPickerProductTitle(
      "캐리어 18평형 스탠드 에어컨 실내기 (냉방전용 · 정격 7200W, CP-A182SC10)"
    ),
    { shortTitle: "캐리어 18평 스탠드 에어컨", modelCode: "CP-A182SC10" }
  );
  assert.deepEqual(
    formatCompactPickerProductTitle(
      "삼성 QLED 4K 85인치 스마트 TV (에너지 1등급 · 듀얼LED, KQ85QT67AFXKR)"
    ),
    { shortTitle: "삼성 QLED 85인치 스마트 TV", modelCode: "KQ85QT67AFXKR" }
  );
  assert.deepEqual(
    formatCompactPickerProductTitle(
      "삼성 무풍 9평형 인버터 벽걸이 에어컨 (정격 3600W · 에너지 1등급, AR09N5170HZ)"
    ),
    { shortTitle: "삼성 무풍 9평 인버터 벽걸이 에어컨", modelCode: "AR09N5170HZ" }
  );
  assert.deepEqual(
    formatCompactPickerProductTitle(
      "우성 45박스 업소용 4도어 직냉식 냉장냉동고 (냉동 1칸 / 냉장 3칸, CWS-1243RF)"
    ),
    { shortTitle: "우성 45박스 4도어 냉장냉동고", modelCode: "CWS-1243RF" }
  );
  assert.deepEqual(
    formatCompactPickerProductTitle(
      "LG 트롬 24kg 대용량 드럼세탁기 (하부 서랍장 수납형 · 에너지 1등급, FX24WS)"
    ),
    { shortTitle: "LG 트롬 24kg 드럼세탁기", modelCode: "FX24WS" }
  );
  assert.deepEqual(
    formatCompactPickerProductTitle(
      "캐리어 30평형 인버터 4way 천장형 카세트 냉난방기 실내기 (냉방 11.0kW · 난방 13.2kW, CTV-Q1102FXB)"
    ),
    { shortTitle: "캐리어 30평 인버터 4way 천장형 냉난방기", modelCode: "CTV-Q1102FXB" }
  );
});

test("BUYBACK_SPEC_CATALOG는 모든 PRODUCT_CATEGORIES에 제조사·규격 옵션을 제공하고 요약 문장을 정확히 생성한다", () => {
  for (const cat of PRODUCT_CATEGORIES) {
    const cfg = getBuybackSpecOptions(cat);
    assert.ok(BUYBACK_SPEC_CATALOG[cat]);
    assert.ok(cfg.shortLabel.trim().length > 0);
    assert.ok(cfg.brands.length >= 3);
    assert.ok(cfg.specs.length >= 4);
  }

  assert.equal(
    formatBuybackSpecItemSummary({
      category: "에어컨/냉난방기",
      brand: "캐리어",
      spec: "스탠드",
      year: "2021~2023년",
      quantity: 1,
    }),
    "캐리어 · 스탠드 · 2021~2023년"
  );

  assert.equal(
    formatBuybackSpecItemSummary({
      category: "업소용기기",
      brand: "우성",
      spec: "45박스",
      year: "2021~2023년",
      quantity: 2,
    }),
    "우성 · 45박스 · 2021~2023년 (2대)"
  );

  assert.deepEqual(
    buildBuybackSpecLines([
      {
        id: "1",
        category: "냉장고",
        brand: "LG",
        spec: "4도어",
        year: "2024년 이후",
        quantity: 1,
      },
      {
        id: "2",
        category: "업소용기기",
        brand: "라셀르",
        spec: "30박스",
        year: "2021~2023년",
        quantity: 3,
      },
    ]),
    [
      "• 매입 품목 1: [냉장고] LG · 4도어 · 2024년 이후",
      "• 매입 품목 2: [업소용] 라셀르 · 30박스 · 2021~2023년 (3대)",
    ]
  );
});
