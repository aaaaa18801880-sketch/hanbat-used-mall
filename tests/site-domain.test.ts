// 파일 경로: tests/site-domain.test.ts
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  STORE,
  STORE_NAVIGATION,
  STORE_MERCHANT_POLICY,
  PRODUCT_CATEGORIES,
  NAVER_WCS_ACCOUNT_ID,
  mapEventToNaverConversion,
  formatPhone,
  isValidPhone,
  maskName,
  maskPhone,
  formatOfferPriceValidUntil,
  formatProductPrice,
  extractModelName,
  extractManufacturerBrand,
  extractWidthMmFromText,
  extractSpecCapsules,
  getCategoryFaqs,
  isValidProductRouteId,
  matchesSearchQuery,
  sanitizeOldManufactureYear,
  normalizeProductCategory,
  getCategoryWarrantyInfo,
  formatStructuredInquiryDescription,
  parseStructuredInquiryDescription,
  toProductCardSummary,
  mightHaveRefrigeratorDiagram,
  canUseNextImageUrl,
} from "../lib/site";
import {
  INFO_GUIDE_ARTICLES,
  INFO_GUIDE_CATEGORY_LIST,
  getInfoGuideBySlug,
  getGuideCommerceBridge,
  getRelatedInfoGuides,
  sortGuidesByPriority,
  toGuideBoardSummary,
} from "../lib/info-guides";
import {
  LEGACY_GUIDE_CATEGORY_ALIASES,
  splitReadableParagraphs,
} from "../lib/guides/meta";
import { VALID_GUIDE_SLUGS, isKnownGuideSlug } from "../lib/guides/slugs";
import {
  SLUG_TO_GUIDE_TOOL,
  hasGuideInteractiveTool,
} from "../lib/guides/tool-slugs";
import {
  computeGuidePopularityScore,
  computeTopGuideRanks,
} from "../lib/guide-stats";

describe("lib/site 도메인 파서·검증·SSOT 테스트", () => {
  it("STORE 상수 및 보증 정책 SSOT 정합성을 유지한다", () => {
    assert.equal(STORE.name, "한밭중고전자");
    assert.equal(STORE.tel, "042-523-8179");
    assert.equal(STORE.mobile, "010-6631-8179");
    assert.match(STORE_MERCHANT_POLICY.warrantyAircon, /8개월/);
    assert.match(STORE_MERCHANT_POLICY.warrantyMajor, /4개월/);
    assert.doesNotMatch(
      `${STORE_MERCHANT_POLICY.warrantyAircon} ${STORE_MERCHANT_POLICY.warrantyMajor} ${STORE_MERCHANT_POLICY.warrantyGeneral}`,
      /계약조건별|계약별/
    );

    const airconWarranty = getCategoryWarrantyInfo("에어컨/냉난방기");
    assert.match(airconWarranty.shortLabel, /8개월/);
    assert.doesNotMatch(airconWarranty.shortLabel, /계약별/);
    const fridgeWarranty = getCategoryWarrantyInfo("냉장고");
    assert.match(fridgeWarranty.shortLabel, /4개월/);
    assert.doesNotMatch(fridgeWarranty.shortLabel, /계약별/);

    const encodedName = encodeURIComponent(STORE.name);
    assert.ok(
      STORE_NAVIGATION.naverTo.startsWith("https://map.naver.com/p/directions/-/"),
      "네이버 길찾기 URL이 도착지 자동 설정 경로여야 합니다."
    );
    assert.ok(STORE_NAVIGATION.naverTo.includes(`,${encodedName},${STORE.naverPlaceId},PLACE_POI/-/car`));
    assert.equal(
      STORE_NAVIGATION.kakaoTo,
      `https://map.kakao.com/link/to/${encodedName},${STORE.geo.lat},${STORE.geo.lng}`
    );
    assert.ok(STORE_NAVIGATION.tmapUrl.startsWith("tmap://route?"));
    assert.ok(STORE_NAVIGATION.tmapUrl.includes(`rGoName=${encodedName}`));
    assert.ok(STORE_NAVIGATION.tmapUrl.includes(`rGoX=${STORE.geo.lng}&rGoY=${STORE.geo.lat}`));
    assert.ok(STORE_NAVIGATION.tmapUrl.includes(`goalname=${encodedName}`));
    assert.ok(STORE_NAVIGATION.tmapUrl.includes(`goalx=${STORE.geo.lng}&goaly=${STORE.geo.lat}`));
  });

  it("전화번호 포맷팅·검증·마스킹이 정상 동작한다", () => {
    assert.equal(formatPhone("01066318179"), "010-6631-8179");
    assert.equal(formatPhone("0425238179"), "042-523-8179");
    assert.equal(isValidPhone("010-6631-8179"), true);
    assert.equal(isValidPhone("042-523-8179"), true);
    assert.equal(isValidPhone("123-45"), false);

    assert.equal(maskName("김철수"), "김*수");
    assert.equal(maskName("홍길동이"), "홍**이");
    assert.equal(maskPhone("010-6631-8179"), "010-****-8179");
  });

  it("모델명·가로폭·스펙 캡슐·가격 포맷팅을 정확히 추출한다", () => {
    const title = "삼성 양문형 냉장고 RS84T5071B4 846L 1등급";
    const desc = "사이즈 가로 912mm 깊이 930mm 상태 양호";

    assert.equal(extractModelName(desc, title), "RS84T5071B4");
    assert.equal(extractWidthMmFromText(`${title} ${desc}`), 912);
    assert.equal(formatProductPrice(450000, "냉장고"), "450,000원");
    assert.equal(formatProductPrice(null, "냉장고"), "배송·설치 맞춤 견적");

    const capsules = extractSpecCapsules(title, desc, 4, "냉장고");
    assert.ok(capsules.includes("846L"));
    assert.ok(capsules.includes("1등급"));
    assert.ok(capsules.includes("양문형"));

    const tableCapsules = extractSpecCapsules(
      "라셀르 업소용 테이블냉장고 1500mm",
      "카페 주방용",
      4,
      "업소용기기"
    );
    assert.ok(tableCapsules.includes("폭 1500mm"));
  });

  it("다중 토큰 검색 매칭과 과도한 구연식 치환을 수행한다", () => {
    assert.equal(normalizeProductCategory("냉난방기"), "에어컨/냉난방기");
    assert.equal(
      matchesSearchQuery("삼성 인버터", "삼성 투인원 인버터 에어컨", "무풍"),
      true
    );
    assert.equal(
      matchesSearchQuery("LG 스탠드", "삼성 45박스 간냉식 냉동고"),
      false
    );

    const sanitized = sanitizeOldManufactureYear({
      title: "2018년식 삼성 냉장고",
      specDetails: "제조년월: 2018년 3월",
      photoObserved: ["제조일자: 2019년 확인"],
    });
    assert.equal(sanitized.title?.includes("2018년식"), false);
    assert.equal(sanitized.specDetails?.includes("2018년"), false);
  });

  it("구조화 문의 설명 포맷·파싱 라운드트립이 일치한다", () => {
    const formatted = formatStructuredInquiryDescription({
      inquiryType: "대량·업소용 상담",
      customerContent: "설치 일정 조율 희망합니다.",
      applianceCategory: "업소용기기",
      modelNumber: "AP140ANPDHH1",
      region: "대전 유성구",
      businessType: "카페 창업",
      bulkItems: [{ category: "스탠드 에어컨", requestedQuantity: "2대" }],
    });

    const parsed = parseStructuredInquiryDescription(formatted);
    assert.equal(parsed.isStructured, true);
    assert.equal(parsed.customerContent, "설치 일정 조율 희망합니다.");
    assert.ok(
      parsed.structuredLines.some((line) => line.value.includes("대전 유성구"))
    );
    assert.ok(
      parsed.bulkItems.some((line) => line.includes("스탠드 에어컨"))
    );
  });

  it("네이버 검색광고 전환 추적(wcs.trans) 이벤트 매핑이 정확하다", () => {
    assert.equal(NAVER_WCS_ACCOUNT_ID, "s_eb72639dace");
    assert.equal(mapEventToNaverConversion("submit_inquiry_success"), "lead");
    assert.equal(mapEventToNaverConversion("send_showroom_visit_sms"), "schedule");
    assert.equal(mapEventToNaverConversion("send_showroom_visit_kakao"), "schedule");
    assert.equal(mapEventToNaverConversion("click_tel_consult"), "custom001");
    assert.equal(mapEventToNaverConversion("click_kakao_consult"), "custom002");
    assert.equal(mapEventToNaverConversion("click_quote_basket_kakao"), "custom002");
    assert.equal(mapEventToNaverConversion("click_sms_consult"), "custom003");
    assert.equal(mapEventToNaverConversion("click_quote_document_sms"), "custom003");
    assert.equal(mapEventToNaverConversion("view_item"), null);
  });
});

describe("정보 가이드 데이터 및 계산기 브릿지 무결성 테스트", () => {
  it("72개 가이드의 번호와 slug가 모두 고유하고 순차적이다", () => {
    assert.equal(INFO_GUIDE_ARTICLES.length, 72);
    assert.equal(INFO_GUIDE_CATEGORY_LIST.length, 6);
    const activeCategories = new Set<string>(
      INFO_GUIDE_CATEGORY_LIST.filter((c) => c !== "전체")
    );
    for (const mapped of Object.values(LEGACY_GUIDE_CATEGORY_ALIASES)) {
      assert.ok(activeCategories.has(mapped));
    }

    const numbers = new Set<number>();
    const slugs = new Set<string>();
    for (const article of INFO_GUIDE_ARTICLES) {
      assert.ok(
        activeCategories.has(article.category),
        `미정의 소분류 사용: ${article.slug} (${article.category})`
      );
      assert.equal(numbers.has(article.number), false);
      assert.equal(slugs.has(article.slug), false);
      numbers.add(article.number);
      slugs.add(article.slug);

      const bridge = getGuideCommerceBridge(article);
      assert.ok(bridge.galleryHref.startsWith("/gallery"));

      assert.ok(
        article.verification,
        `누락된 검증·출처 메타데이터: #${article.number} ${article.slug}`
      );
      assert.ok(article.verification.verifiedAt.length >= 10);
      assert.ok(article.verification.contentTypes.length >= 1);
      assert.ok(
        article.verification.primarySources.length >= 2,
        `출처 2건 미만: #${article.number} ${article.slug}`
      );
      assert.ok(article.verification.fieldNote.length > 10);

      const headlineText = [article.title, article.summary, ...article.keyPoints].join(" ");
      assert.equal(
        /동계학술|복사열 분율|보충공기\(MUA\)|현열·잠열|임피던스 분압|중성점 전위 이동|100% 떨어/.test(
          headlineText
        ),
        false,
        `소비자 가독성 위배 문구 발견: #${article.number} ${article.slug}`
      );

      // 모든 72편은 최소 1개 이상의 비교표와 시각 다이어그램, 그리고 유효한 내부 링크를 유지해야 한다
      assert.ok(
        article.sections.some((sec) => Boolean(sec.table)),
        `비교표(table) 누락: #${article.number} ${article.slug}`
      );
      assert.ok(
        article.sections.some((sec) => Boolean(sec.diagram)),
        `시각 도해(diagram) 누락: #${article.number} ${article.slug}`
      );
      const validGalleryCategories = new Set<string>(PRODUCT_CATEGORIES);
      for (const cta of article.ctas) {
        const catMatch = cta.href.match(/^\/gallery\?category=(.+)$/);
        if (catMatch) {
          const decodedCat = decodeURIComponent(catMatch[1]);
          assert.ok(
            validGalleryCategories.has(decodedCat),
            `잘못된 갤러리 카테고리 CTA: #${article.number} ${article.slug} -> ${cta.href}`
          );
        }
        if (cta.href.startsWith("/guide/")) {
          const targetSlug = cta.href.replace("/guide/", "");
          assert.ok(
            isKnownGuideSlug(targetSlug),
            `존재하지 않는 가이드 CTA 링크: #${article.number} ${article.slug} -> ${cta.href}`
          );
        }
      }
    }

    for (const slug of Object.keys(SLUG_TO_GUIDE_TOOL)) {
      assert.ok(getInfoGuideBySlug(slug), `누락된 계산기 slug: ${slug}`);
      assert.equal(hasGuideInteractiveTool(slug), true);
    }
    assert.equal(hasGuideInteractiveTool("non-existent-slug"), false);
  });

  it("전체 가이드가 1순위(매입·판매·계약)와 2순위(관리·고장·안전)로 누락 없이 분류·정렬된다", () => {
    const tier1Roles = new Set(["매입·처분", "구매·선택", "설치·계약"]);
    const tier2Roles = new Set(["고장·점검", "안전·관리"]);
    const tier1Ranks = new Set<number>();

    let tier1Count = 0;
    let tier2Count = 0;

    for (const article of INFO_GUIDE_ARTICLES) {
      assert.ok(article.priorityTier === 1 || article.priorityTier === 2);
      assert.ok(article.priorityRank > 0);
      if (article.priorityTier === 1) {
        tier1Count += 1;
        assert.ok(
          tier1Roles.has(article.priorityRole),
          `1순위 역할 오류: ${article.slug} (${article.priorityRole})`,
        );
        assert.equal(
          tier1Ranks.has(article.priorityRank),
          false,
          `1순위 rank 중복: ${article.priorityRank}`,
        );
        tier1Ranks.add(article.priorityRank);
      } else {
        tier2Count += 1;
        assert.ok(
          tier2Roles.has(article.priorityRole),
          `2순위 역할 오류: ${article.slug} (${article.priorityRole})`,
        );
      }
    }

    assert.equal(tier1Count, 38);
    assert.equal(tier2Count, 34);
    assert.equal(tier1Count + tier2Count, INFO_GUIDE_ARTICLES.length);

    const sorted = sortGuidesByPriority(INFO_GUIDE_ARTICLES);
    assert.equal(VALID_GUIDE_SLUGS.size, INFO_GUIDE_ARTICLES.length);
    for (const article of INFO_GUIDE_ARTICLES) {
      assert.equal(
        isKnownGuideSlug(article.slug),
        true,
        `VALID_GUIDE_SLUGS 누락: ${article.slug}`
      );
    }
    assert.equal(sorted.length, INFO_GUIDE_ARTICLES.length);

    let seenTier2 = false;
    for (const article of sorted) {
      if (article.priorityTier === 2) seenTier2 = true;
      if (article.priorityTier === 1) {
        assert.equal(
          seenTier2,
          false,
          `2순위 뒤에 1순위 노출: ${article.slug}`,
        );
      }
    }

    assert.equal(sorted[0]?.slug, "appliance-buyback-no-deduction-guide");
    assert.equal(sorted[1]?.slug, "why-used-over-new-and-store-over-p2p");
  });

  it("가이드별 최신 updatedAt이 유지되고 관련 글 추천이 앞번호에 쏠리지 않는다", () => {
    const newSetGuide = getInfoGuideBySlug("one-room-used-appliance-set-guide");
    assert.ok(newSetGuide);
    assert.equal(newSetGuide.updatedAt, "2026-12-26");

    const refrigerantGuide = getInfoGuideBySlug("aircon-refrigerant-r22-r410a-r32-guide");
    const windowGuide = getInfoGuideBySlug("window-portable-vs-wall-aircon");
    assert.ok(refrigerantGuide && windowGuide);

    const refRelated = getRelatedInfoGuides(refrigerantGuide, 3).map((a) => a.slug);
    const winRelated = getRelatedInfoGuides(windowGuide, 3).map((a) => a.slug);
    assert.equal(refRelated.length, 3);
    assert.equal(winRelated.length, 3);
    assert.notDeepEqual(
      refRelated,
      winRelated,
      "같은 카테고리 내 서로 다른 주제의 글은 주제 유사도 기반의 서로 다른 관련 글을 추천해야 합니다."
    );
  });

  it("가이드 조회수 및 도움됐어요 가중치와 인기 TOP 3 산출이 정확하다", () => {
    assert.equal(computeGuidePopularityScore(10, 2), 20);
    assert.equal(computeGuidePopularityScore(-3, -1), 0);

    const zeroRanks = computeTopGuideRanks({
      a: { slug: "a", views: 0, helpfulCount: 0 },
      b: { slug: "b", views: 0, helpfulCount: 0 },
    });
    assert.deepEqual(zeroRanks, {});

    const ranks = computeTopGuideRanks({
      "alpha-guide": { slug: "alpha-guide", views: 5, helpfulCount: 1 }, // score 10
      "beta-guide": { slug: "beta-guide", views: 20, helpfulCount: 0 }, // score 20
      "gamma-guide": { slug: "gamma-guide", views: 3, helpfulCount: 4 }, // score 23 -> #1
      "delta-guide": { slug: "delta-guide", views: 10, helpfulCount: 2 }, // score 20, helpful 2 > beta helpful 0 -> #2
      "zero-guide": { slug: "zero-guide", views: 0, helpfulCount: 0 },
    });

    assert.equal(ranks["gamma-guide"], 1);
    assert.equal(ranks["delta-guide"], 2);
    assert.equal(ranks["beta-guide"], 3);
    assert.equal(ranks["alpha-guide"], undefined);
    assert.equal(ranks["zero-guide"], undefined);
  });

  it("목록 요약 DTO 및 이미지·도어구조도 조건 분기 헬퍼가 정확히 동작한다", () => {
    const rawProduct = {
      id: "prod-1",
      title: "라셀르 45박스 간냉식 업소용 냉장고 1140L",
      category: "업소용기기",
      description:
        "• 모델명: LS-1140R\n• 용량: 1140L\n• 가로폭: 1260mm\n매우 긴 상세 검수 소견 원문",
      image_url: "https://example.supabase.co/storage/v1/object/public/products/a.jpg",
      price: 950000,
      status: "판매중",
      condition_grade: "S급",
      created_at: "2026-10-01T00:00:00Z",
      views: 12,
    };

    const summary = toProductCardSummary(rawProduct);
    assert.equal("description" in summary, false);
    assert.equal(summary.model_name, "LS-1140R");
    assert.equal(summary.width_mm, 1260);
    assert.equal(summary.commercial_hint, "bizFridge");
    assert.ok(Array.isArray(summary.spec_capsules) && summary.spec_capsules.length > 0);

    assert.equal(
      isValidProductRouteId("550e8400-e29b-41d4-a716-446655440000"),
      true
    );
    assert.equal(isValidProductRouteId("12345"), false);
    assert.equal(isValidProductRouteId("favicon.ico"), false);

    assert.equal(extractManufacturerBrand("스타리온 45박스 냉장고"), "스타리온");
    assert.equal(extractManufacturerBrand("아이스트로 제빙기 50kg"), "아이스트로");
    assert.equal(
      getCategoryFaqs("에어컨/냉난방기").some((f) =>
        f.a.includes("판매 계약 조건에 따라")
      ),
      false
    );
    assert.equal(
      formatOfferPriceValidUntil(
        "2024-01-01T00:00:00Z",
        Date.parse("2026-11-26T00:00:00Z")
      ),
      "2027-02-24"
    );

    assert.equal(
      mightHaveRefrigeratorDiagram(rawProduct.title, rawProduct.description, rawProduct.category),
      true
    );
    assert.equal(
      mightHaveRefrigeratorDiagram("린나이 4구 가스레인지", "도시가스 LNG", "업소용기기"),
      false
    );
    assert.equal(
      mightHaveRefrigeratorDiagram("LG 트롬 드럼세탁기 21kg", "", "세탁기/건조기"),
      false
    );

    assert.equal(canUseNextImageUrl("/store-exterior.jpg"), true);
    assert.equal(
      canUseNextImageUrl("https://abc123.supabase.co/storage/v1/object/public/products/1.webp"),
      true
    );
    assert.equal(canUseNextImageUrl("http://insecure.example.com/1.jpg"), false);
    assert.equal(canUseNextImageUrl(""), false);

    const firstGuide = INFO_GUIDE_ARTICLES[0];
    const boardSummary = toGuideBoardSummary(firstGuide);
    assert.equal(boardSummary.slug, firstGuide.slug);
    assert.equal("sections" in boardSummary, false);
    assert.equal("checklist" in boardSummary, false);
    assert.equal(boardSummary.hasTable, true);
    assert.equal(boardSummary.hasDiagram, true);

    const longPara =
      "전선에도 전기 저항이 있어 전기가 흐르면 무조건 열이 발생합니다. 줄을 길게 바닥에 다 풀어 놓으면 열이 공기로 바로 빠져나가 문제가 없지만, 둥글게 감겨 있는 상태에서는 안쪽 전선의 열이 겹겹이 갇혀 온도가 급격히 올라갑니다. 소방청과 소방본부의 실제 재연 실험에서도 정격을 넘는 고전력 기기를 감긴 릴선에 연결하면 불과 수 분(약 7~12분) 만에 중심부 온도가 100~180℃ 이상 치솟아 피복이 녹고 스파크 화재로 이어지는 것이 확인됐습니다.";
    const chunks = splitReadableParagraphs(longPara);
    assert.equal(chunks.length, 2);
    assert.equal(chunks.join(" "), longPara);
    const twoSentenceDense =
      "과거 2000년대 중반~2010년대 초 모델에 쓰이던 1세대 R-22는 오존층 파괴 및 지구온난화 규제로 국내 신규 생산과 수입이 단계적으로 제한되어 현재 보충 단가가 매우 비쌉니다. 따라서 중고 에어컨을 고를 때는 실외기 측면 명판에서 R-410A 또는 R-32 냉매 표기를 먼저 확인하고 구매하는 편이 향후 유지비 면에서 훨씬 유리합니다.";
    const denseChunks = splitReadableParagraphs(twoSentenceDense);
    assert.equal(denseChunks.length, 2);
    assert.equal(denseChunks.join(" "), twoSentenceDense);
    assert.deepEqual(
      splitReadableParagraphs("짧은 문장은 그대로 유지됩니다."),
      ["짧은 문장은 그대로 유지됩니다."]
    );
  });
});
