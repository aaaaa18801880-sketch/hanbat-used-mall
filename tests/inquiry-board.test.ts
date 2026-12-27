import test from "node:test";
import assert from "node:assert/strict";
import {
  buildPageWindow,
  countInquiriesByTab,
  filterRegularInquiries,
  formatInquiryBoardTitle,
  getVisibleInquiryTabs,
  parseInquiryQueryParams,
  summarizeInquiryBoardMetrics,
} from "../lib/inquiry-board";

const SAMPLE_ITEMS = [
  { inquiry_type: "구매 문의", category: "삼성 18평 스탠드 에어컨 재고 문의" },
  { inquiry_type: "내 물건 팔기", category: "LG 드럼세탁기 방문 매입 요청" },
  { inquiry_type: "대량·업소용 상담", category: "카페 45박스·제빙기 일괄 견적" },
  { inquiry_type: "기타 문의", category: "배송 일정 변경 요청" },
  { inquiry_type: "매입 신청", category: "냉장고 수거 문의" },
];

test("countInquiriesByTab counts each inquiry category accurately", () => {
  const counts = countInquiriesByTab(SAMPLE_ITEMS);
  assert.equal(counts["전체"], 5);
  assert.equal(counts["구매 문의"], 1);
  assert.equal(counts["내 물건 팔기"], 2);
  assert.equal(counts["대량·업소용 상담"], 1);
  assert.equal(counts["기타 문의"], 1);
});

test("filterRegularInquiries filters by tab and keyword case-insensitively", () => {
  const sellOnly = filterRegularInquiries(SAMPLE_ITEMS, "내 물건 팔기", "");
  assert.equal(sellOnly.length, 2);

  const searchLg = filterRegularInquiries(SAMPLE_ITEMS, "전체", "  lg ");
  assert.equal(searchLg.length, 1);
  assert.equal(searchLg[0].category, "LG 드럼세탁기 방문 매입 요청");

  const combinedMiss = filterRegularInquiries(
    SAMPLE_ITEMS,
    "구매 문의",
    "드럼세탁기"
  );
  assert.equal(combinedMiss.length, 0);
});

test("buildPageWindow inserts ellipses for large page counts", () => {
  assert.deepEqual(buildPageWindow(1, 3), [1, 2, 3]);
  assert.deepEqual(buildPageWindow(1, 8), [1, 2, "…", 8]);
  assert.deepEqual(buildPageWindow(4, 8), [1, "…", 3, 4, 5, "…", 8]);
  assert.deepEqual(buildPageWindow(8, 8), [1, "…", 7, 8]);
});

test("parseInquiryQueryParams handles product prefill, bundle, and explicit type", () => {
  const idle = parseInquiryQueryParams("");
  assert.equal(idle.shouldOpenWrite, false);
  assert.equal(idle.linkedProduct, null);

  const productQuery = parseInquiryQueryParams(
    "?write=1&type=buy&title=%EC%97%90%EC%96%B4%EC%BB%A8&model=AR13&productId=p-1&envNote=2%EC%B8%B5"
  );
  assert.equal(productQuery.shouldOpenWrite, true);
  assert.equal(productQuery.defaultType, "구매 문의");
  assert.deepEqual(productQuery.linkedProduct, {
    productId: "p-1",
    productTitle: "에어컨",
    modelName: "AR13",
    category: undefined,
    useBundle: false,
    envNote: "2층",
  });

  const bundleQuery = parseInquiryQueryParams("?bundle=1");
  assert.equal(bundleQuery.shouldOpenWrite, true);
  assert.equal(bundleQuery.defaultType, "대량·업소용 상담");
  assert.equal(bundleQuery.linkedProduct?.useBundle, true);
});

test("formatInquiryBoardTitle strips redundant category prefixes while keeping meaningful prefixes", () => {
  assert.equal(
    formatInquiryBoardTitle("[구매 문의] 세탁기/건조기 견적 신청", "구매 문의"),
    "세탁기/건조기 견적 신청"
  );
  assert.equal(
    formatInquiryBoardTitle(
      "[내 물건 팔기] 에어컨/냉난방기 · 냉장고 견적 신청",
      "내 물건 팔기"
    ),
    "에어컨/냉난방기 · 냉장고 견적 신청"
  );
  assert.equal(
    formatInquiryBoardTitle("[매입 신청] 드럼세탁기 방문 수거", "내 물건 팔기"),
    "드럼세탁기 방문 수거"
  );
  assert.equal(
    formatInquiryBoardTitle(
      "[대량·업소용 상담] 카페 장비 일괄 견적",
      "대량·업소용 상담"
    ),
    "카페 장비 일괄 견적"
  );
  assert.equal(
    formatInquiryBoardTitle("[상품문의] [냉장고] 삼성 비스포크 4도어", "구매 문의"),
    "[상품문의] [냉장고] 삼성 비스포크 4도어"
  );
  assert.equal(
    formatInquiryBoardTitle("[유사매물 재고문의] [에어컨/냉난방기] LG 18평", "구매 문의"),
    "[유사매물 재고문의] [에어컨/냉난방기] LG 18평"
  );
  assert.equal(
    formatInquiryBoardTitle("[구매 문의]", "구매 문의"),
    "[구매 문의]"
  );
  assert.equal(formatInquiryBoardTitle("   ", "구매 문의"), "문의드립니다.");
  assert.equal(
    formatInquiryBoardTitle("[특별상담] 설치 일정 문의", "특별상담"),
    "설치 일정 문의"
  );
});

test("summarizeInquiryBoardMetrics counts total, answered, and active inquiries", () => {
  const metrics = summarizeInquiryBoardMetrics([
    { status: "답변완료" },
    { status: "답변 완료" },
    { status: "상담중" },
    { status: "접수" },
    { status: null },
  ]);
  assert.deepEqual(metrics, {
    totalCount: 5,
    answeredCount: 2,
    activeCount: 3,
  });

  assert.deepEqual(summarizeInquiryBoardMetrics([]), {
    totalCount: 0,
    answeredCount: 0,
    activeCount: 0,
  });
});

test("getVisibleInquiryTabs hides empty inactive tabs while keeping active and all tabs", () => {
  const counts = countInquiriesByTab([
    { inquiry_type: "구매 문의" },
    { inquiry_type: "내 물건 팔기" },
    { inquiry_type: "대량·업소용 상담" },
  ]);

  assert.deepEqual(getVisibleInquiryTabs(counts, "전체"), [
    "전체",
    "구매 문의",
    "내 물건 팔기",
    "대량·업소용 상담",
  ]);
  assert.deepEqual(getVisibleInquiryTabs(counts, "기타 문의"), [
    "전체",
    "구매 문의",
    "내 물건 팔기",
    "대량·업소용 상담",
    "기타 문의",
  ]);
});
