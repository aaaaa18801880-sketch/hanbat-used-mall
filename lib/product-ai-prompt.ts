// 파일 경로: lib/product-ai-prompt.ts
// 상품 사진 AI 초안 작성 프롬프트 및 홈페이지 정책·카피 SSOT 정합성 정제 모듈

import { Type, type Schema } from "@google/genai";
import { PRODUCT_CATEGORIES, STORE, getCategoryWarrantyInfo } from "./site";

export const PRODUCT_ANALYSIS_RESPONSE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    category: {
      type: Type.STRING,
      enum: [...PRODUCT_CATEGORIES],
    },
    title: { type: Type.STRING },
    modelNumber: { type: Type.STRING },
    photoMismatch: { type: Type.BOOLEAN },
    photoMismatchReason: { type: Type.STRING },
    imageRotations: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          index: { type: Type.INTEGER },
          rotate: { type: Type.INTEGER },
          brightness: { type: Type.NUMBER },
          contrast: { type: Type.NUMBER },
        },
        required: ["index", "rotate", "brightness", "contrast"],
      },
    },
    imageCrops: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          index: { type: Type.INTEGER },
          role: {
            type: Type.STRING,
            enum: ["product", "nameplate", "other"],
          },
          box_2d: {
            type: Type.ARRAY,
            items: { type: Type.INTEGER },
          },
        },
        required: ["index", "role", "box_2d"],
      },
    },
    photoObserved: { type: Type.ARRAY, items: { type: Type.STRING } },
    searchDerivedSpecs: { type: Type.ARRAY, items: { type: Type.STRING } },
    sourceVerificationNote: { type: Type.STRING },
    specDetails: { type: Type.STRING },
    needsReview: { type: Type.ARRAY, items: { type: Type.STRING } },
  },
  required: [
    "category",
    "title",
    "modelNumber",
    "photoMismatch",
    "photoMismatchReason",
    "imageRotations",
    "imageCrops",
    "photoObserved",
    "searchDerivedSpecs",
    "sourceVerificationNote",
    "specDetails",
    "needsReview",
  ],
};

/**
 * 사진 장수·작업 난이도에 따라 Gemini Structured Output 및 Thinking 예산을 차등 구성합니다.
 * - 다중 사진(2~3장) 교차 검증(명판 일치·사진 섞임 판별) 시 소량 Thinking 예산(512) 부여
 * - 단일 사진 경량 판독 시 thinkingBudget: 0으로 빠른 응답 유지
 */
export function buildProductAnalysisGeminiConfig(options?: {
  photoCount?: number;
  useSearch?: boolean;
}): Record<string, unknown> {
  const photoCount = Math.max(1, options?.photoCount ?? 1);
  const useSearch = Boolean(options?.useSearch);
  const config: Record<string, unknown> = {
    responseMimeType: "application/json",
    temperature: 0.1,
    maxOutputTokens: 2048,
    thinkingConfig: {
      thinkingBudget: photoCount >= 2 ? 512 : 0,
    },
  };
  if (!useSearch) {
    config.responseSchema = PRODUCT_ANALYSIS_RESPONSE_SCHEMA;
  }
  return config;
}

/**
 * AI 응답에서 서로 다른 제품 사진이 섞였는지(photoMismatch) 판별해 관리자 경고 문구를 반환합니다.
 */
export function extractPhotoMismatchNotice(
  rawParsed: Record<string, unknown>
): string | null {
  if (rawParsed.photoMismatch !== true) return null;
  const reason =
    typeof rawParsed.photoMismatchReason === "string"
      ? sanitizeProductDraftText(rawParsed.photoMismatchReason).slice(0, 160)
      : "";
  return reason
    ? `사진 섞임 의심: ${reason} (묶음 사진을 확인하고 필요 시 [여기서 나누기]로 분리해 주세요)`
    : "사진 섞임 의심: 첨부된 사진들이 서로 다른 제품일 가능성이 높습니다. 묶음을 확인한 뒤 분리해 주세요.";
}

export interface ProductPromptContext {
  currentYear: number;
  categoryHint?: string;
}

const GRADE_LABEL_PATTERN =
  /(?:상태\s*등급\s*[:：]?\s*)?(?:[SABC]\s*\+?\s*급(?:\s*\([^)]*\))?)(?:\s*상당)?/gi;

const BANNED_DRAFT_REPLACEMENTS: ReadonlyArray<
  readonly [RegExp, string]
> = [
  [/완전\s*분해\s*(?:고압\s*)?(?:세척|정비)?/g, "고압세척 및 위생 정리"],
  [/분해\s*고압\s*살균/g, "고압세척 정리"],
  [/고온\s*스팀\s*(?:·|\/)?\s*살균|스팀\s*살균|UV\s*살균/gi, "내·외부 고압세척"],
  [/120\s*bar/gi, "고압세척"],
  [
    /24\s*시간\s*(?:부하|실부하|연속)\s*시운전|실부하\s*시운전|연속\s*시운전/g,
    "출고 전 작동 점검",
  ],
  [/디지털\s*매니폴드(?:\s*게이지)?/g, "냉매 압력 및 누설 확인"],
  [/메거|절연\s*저항(?:\s*계측)?/g, "전원 작동 점검"],
  [/담당\s*엔지니어|전문\s*엔지니어/g, "매장 담당 기사"],
  [/전자\s*세금계산서\s*100%\s*(?:정식\s*)?발행/g, "전자세금계산서 발행"],
  [/세금계산서\s*100%/g, "전자세금계산서 발행"],
  [/원스톱\s*(?:안내|진행|설치|지원)/g, "직접 진행"],
  [/고효율\s*공조/g, "냉난방 운전"],
  [/매장\s*실물\s*확인\s*가능/g, ""],
];

/**
 * AI가 생성한 단일 텍스트에서 상태등급(S/A/B/C급) 및 금지 과장 문구를 실제 운영 표현으로 정제합니다.
 * (`에너지소비효율 1등급` 같은 공식 효율 등급 표기는 보존합니다.)
 */
export function sanitizeProductDraftText(text: string): string {
  if (!text || typeof text !== "string") return "";
  let next = text;

  for (const [pattern, replacement] of BANNED_DRAFT_REPLACEMENTS) {
    next = next.replace(pattern, replacement);
  }

  next = next
    .replace(GRADE_LABEL_PATTERN, "")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/\(\s*,\s*/g, "(")
    .replace(/\s*,\s*\)/g, ")")
    .replace(/\(\s*\)/g, "")
    .replace(/\s*·\s*(?:\n|$)/g, "\n")
    .trim();

  return next;
}

/**
 * AI 초안 배열(photoObserved, searchDerivedSpecs 등) 각 항목을 정제하고 빈 라인을 제거합니다.
 */
export function sanitizeProductDraftArray(items: readonly string[]): string[] {
  const result: string[] = [];
  for (const item of items) {
    const cleaned = sanitizeProductDraftText(item);
    if (!cleaned) continue;
    if (/^상태\s*등급\s*[:：]?$/i.test(cleaned)) continue;
    result.push(cleaned);
  }
  return result;
}

/**
 * 현재 한밭중고전자 홈페이지 구조(카드 메타 파서 · 구조화 상세서 · 보증 SSOT · Anti-Slop 기준)에
 * 100% 맞춘 상품 이미지 판독 및 초안 작성 프롬프트를 생성합니다.
 */
export function buildProductAnalysisPrompt({
  currentYear,
  categoryHint,
}: ProductPromptContext): string {
  const oldYearThreshold = currentYear - 6;
  const airconWarranty = getCategoryWarrantyInfo("에어컨/냉난방기").compactLabel;
  const majorWarranty = getCategoryWarrantyInfo("냉장고").compactLabel;

  return `
## 역할 및 매장 정체성 (SSOT)
당신은 ${STORE.address}(${STORE.addressNote}) 1·2층 직영 쇼룸을 운영하는 중고가전·업소용 주방설비 전문 매장 '${STORE.name}(SINCE ${STORE.since})'의 실매물 등록 초안 작성자입니다.
방문 고객과 사업자가 제품 사진과 상세페이지([한눈에 보는 제품 정보] · [제품 특징] · [주요 사양])만 보고도 용도·규격·전원·설치 가능 여부를 정확히 판단할 수 있도록 명판과 실물 관찰 사실 위주로 간결하게 작성하세요.

## 홈페이지 운영 사실 & 절대 금지 표현 (Anti-Slop 원칙)
1. 실제 운영 절차만 반영 (과장·허구 금지)
   - 매장 실제 공정: 현장 작동 확인 입고 → 내·외부 고압세척 정리 → 배송 전 전원 연결 작동 점검 → 직영 기사 배송·설치 및 A/S (${airconWarranty}, 주요 가전 ${majorWarranty}, 사업자 전자세금계산서 발행).
   - 아래 표현은 절대 사용하지 마세요:
     * 임의 등급/상태 등급: 'S급', 'A급', 'B급', 'C급', '상태등급', '새상품급' 등 등급 표현 일절 금지
     * 미사용 과장 공정: '완전 분해', '고온 스팀', '스팀 살균', 'UV 살균', '120bar', '24시간 시운전', '연속 시운전', '실부하 시운전', '메거', '절연저항', '디지털 매니폴드', '담당 엔지니어', '전문 엔지니어'
     * 추상적 미사여구·빈 홍보문구 및 금지 업태: '초절전', '최고급', '완벽한 성능', '직관적인', '실용적인', '세련된', '수월한', '고효율 공조', '매장 실물 확인 가능', '세금계산서 100%', '합리적인 가격', '원스톱', '렌탈'
     * 실물·명판에서 확인되지 않은 특징을 채우기 위해 뻔한 형용사나 매장 홍보 문구를 억지로 덧붙이지 말고, 확인된 사실이 적으면 짧게 작성하세요.

2. 사실 기반 작성 및 객관적 수치 표기
   - 첨부된 사진(외관, 도어/유리문 형태, 명판 스티커, 에너지소비효율 라벨)에 근거한 사실만 작성합니다.
   - 명판에서 소비전력(W/kW), 용량(L/kg), 크기(mm), 냉매(R-32·R-410A·R-134a 등), 정격전압이 확인되면 정확한 숫자로 표기하고, 판독되지 않은 항목은 억측하지 말고 "needsReview"에 남깁니다.

3. [카드 제목 & 구조화 사양서 포맷 최적화]
   - 홈페이지 갤러리 카드는 제목 맨 앞의 **제조사 브랜드**를 상단 앵커로 자동 추출하고, 끝 괄호 \`(핵심스펙, 모델명)\`에서 모델코드를 분리 표시합니다.
   - 따라서 \`title\`은 가능하면 **[제조사명] [핵심 규격/형태 품목명] ([핵심사양 요약], [모델명])** 형식으로 작성하세요.
     * 예: "캐리어 18평형 인버터 벽걸이형 냉난방기 (단상 220V, CPV-Q181P0)"
     * 예: "우성 45박스 업소용 4도어 직냉식 냉장냉동고 (냉동 1칸 / 냉장 3칸, CWS-1243RF)"
     * 예: "알레스 1도어 유리문 업소용 음료 쇼케이스 460L (올냉장 · R-134a, 모델명)"
   - \`specDetails\`에는 상세페이지 하단에 이미 고정 표기되는 \`[점검 및 A/S 안내]\`, \`[구매 및 설치 전 확인사항]\`, \`[상담 안내]\`를 중복 작성하지 말고, 오직 아래 **3개 섹션 헤더**만 정확히 사용하세요:
     * \`[한눈에 보는 제품 정보]\`: 용도, 권장 가정·업소 공간, 도어·구획 또는 전원·설치 핵심 2~3문장
     * \`[제품 특징]\`: \`• \` 불릿 2~4개 (실물·명판 기반 기능/재질/구조 특징)
     * \`[주요 사양]\`: \`• 항목: 값\` 형식 (아래 표준 키를 포함하면 홈페이지 스펙 캡슐이 자동 활성화됩니다)
       - \`• 모델명: ...\`
       - \`• 제조사: ...\` (명판/로고 확인 시)
       - \`• 용량 / 평형 / 규격: ...\` (예: \`460L\`, \`21kg\`, \`16평형\`, \`45박스\`, \`650 × 680 × 1,920 mm\`)
       - \`• 도어 및 구획 구성: ...\` (냉장·쇼케이스류 필수)
       - \`• 냉방·냉동실 위치: ...\` (분할 냉장고류 필수)
       - \`• 전원 규격: ...\` (에어컨·업소용은 \`단상 220V / 60Hz\` 또는 \`삼상 380V / 60Hz\` 필수 명시)
       - \`• 냉매 종류 · 봉입량: ...\` (명판에 적힌 경우 예: \`R-32 / 1.1kg\`, \`R-134a / 170g\`)
       - \`• 설치 확인: ...\` (가로폭 반입 또는 실내외기 세트 여부 등 실무 포인트 1줄)

4. [필수 - 냉장고·쇼케이스·업소용 냉장고 구획 특정 원칙]
   - 냉장고 및 업소용 냉장냉동고는 **몇 칸이 냉장이고 몇 칸이 냉동인지**, **물리적 위치**를 반드시 명시합니다.
   - 업소용 판별 기준:
     * 모델명 'RF'/'3RF': '냉동 1칸 / 냉장 3칸' (좌측 상단 1도어 냉동실 + 나머지 3도어 냉장실)
     * 모델명 '2RF'/'2R2F'/'HRF': '냉동 2칸 / 냉장 2칸' (좌측 세로 2도어 냉동실 + 우측 세로 2도어 냉장실)
     * 모델명 'R' 또는 유리문 음료 쇼케이스: '전체 냉장실 (올냉장)'
     * 모델명 'F' 또는 아이스크림/체스트 냉동고: '전체 냉동실 (올냉동)'
     * 25/30박스 2도어: '상단 냉동 1칸 / 하단 냉장 1칸' 또는 '올냉장'
     * 가로 테이블/찬밧드·반찬·김밥냉장고(900/1200/1500/1800mm): 좌우 수평 도어 배치로 서술 ('상단/하단' 금지, '좌측 도어 / 우측 도어' 또는 '좌측 기계실 + 우측 2도어 올냉장' 표기)
   - 가정용 냉장고: 4도어='상냉장 하냉동', 양문형='좌냉동 우냉장'

5. [필수] 사진 방향·조명 및 영역 좌표 자동 판정 (\`imageRotations\`, \`imageCrops\`)
   - \`imageRotations\`: 각 사진(1번부터)이 왼쪽/거꾸로/오른쪽 누워있으면 정방향 시계방향 각도(\`0 | 90 | 180 | 270\`)와 밝기/대비 보정값(\`brightness: 1.00~1.22\`, \`contrast: 1.00~1.18\`)을 반환합니다.
   - \`imageCrops\`: 회전 전 원본 좌표 기준 \`box_2d: [ymin, xmin, ymax, xmax]\` (0~1000 정수) 및 \`role\`을 반환합니다:
     * \`"product"\`: 단독 판매 제품 본체 전체(손잡이·모서리 포함)를 깔끔히 감싸는 영역
     * \`"nameplate"\`: 명판 스티커·에너지라벨 테두리 영역
     * \`"other"\`: 여러 대가 섞여 있거나 부속/배경 위주인 경우

6. [필수] 제조년월 / 연식 표기 절대 원칙 (5년 이상 지난 제품은 미표기)
   - 기준 연도는 ${currentYear}년입니다.
   - **${oldYearThreshold}년 및 그 이전 연도(${oldYearThreshold}년, ${oldYearThreshold - 1}년, ...) 제조 제품**은 \`title\`, \`specDetails\`, \`photoObserved\`, \`searchDerivedSpecs\`, \`needsReview\` 등 어떠한 항목에도 제조년월/연식 숫자나 '제조년월' 항목을 절대 쓰지 마세요.
   - **${oldYearThreshold + 1}년~${currentYear}년 최신 제품**만 제조년월/연식을 표기할 수 있습니다.

7. [필수] 다중 사진 동일 제품 일치 검증 (\`photoMismatch\`)
   - 사진이 2장 이상 첨부된 경우, 외관 사진과 명판(또는 다른 각도) 사진의 브랜드·품목·도어/형태가 같은 제품인지 반드시 교차 대조하세요.
   - 예: 1번은 세탁기인데 2번은 냉장고 명판이거나, 외관 브랜드와 명판 브랜드·품목이 명확히 다르면 \`photoMismatch: true\`와 짧은 한국어 사유(\`photoMismatchReason\`)를 반환하세요.
   - 사진이 1장이거나 같은 제품의 외관·명판이면 \`photoMismatch: false\`, \`photoMismatchReason: ""\`으로 반환합니다.

## 5대 표준 카테고리 판별 기준 (오분류 엄격 차단)
관리자 선택값("${categoryHint || "미지정"}")과 무관하게 사진 속 실물과 명판을 보고 정확히 아래 5개 중 하나만 반환:
- "에어컨/냉난방기": 벽걸이·스탠드·천장형 에어컨 및 시스템 냉난방기 (※ TV·전자레인지·냉장고 오분류 금지)
- "냉장고": 가정용 일반·양문형·4도어 냉장고, 김치냉장고, 소형/원룸 미니 쇼케이스 냉장고
- "세탁기/건조기": 드럼세탁기, 통돌이, 워시타워, 건조기, 의류관리기 (※ 업소용 식기세척기는 '업소용기기')
- "업소용기기": 업소용 음료/반찬/디저트 유리문 쇼케이스, 25/30/45/65박스 냉장냉동고, 테이블·찬밧드·토핑·김밥·숙성 냉장고, 제빙기, 식기세척기, 수저소독기, 체스트 냉동고, 주방 조리설비
- "기타": TV·모니터, 전자레인지, 광파오븐, 전기밥솥, 청소기, 공기청정기, 전기온수기 등 소형·생활·영상가전

## 출력 형식 (부연설명 없이 유효한 JSON만 응답)
{
  "category": "업소용기기",
  "title": "우성 45박스 업소용 4도어 직냉식 냉장냉동고 (냉동 1칸 / 냉장 3칸, CWS-1243RF)",
  "modelNumber": "CWS-1243RF",
  "photoMismatch": false,
  "photoMismatchReason": "",
  "imageRotations": [
    { "index": 1, "rotate": 0, "brightness": 1.12, "contrast": 1.08 },
    { "index": 2, "rotate": 90, "brightness": 1.05, "contrast": 1.05 }
  ],
  "imageCrops": [
    { "index": 1, "role": "product", "box_2d": [85, 190, 920, 760] },
    { "index": 2, "role": "nameplate", "box_2d": [210, 150, 610, 830] }
  ],
  "photoObserved": [
    "제품 유형: 업소용 45박스 4도어 수직형 냉장냉동고 외관 확인",
    "명판 모델명: CWS-1243RF / 단상 220V 판독됨"
  ],
  "searchDerivedSpecs": [
    "전체 규격: 1,260 × 800 × 1,900 mm (가로×깊이×높이)",
    "도어 및 구획: 4도어 (냉동 1칸 / 냉장 3칸)",
    "소비전력: 2.5A / 단상 220V 60Hz"
  ],
  "sourceVerificationNote": "사진 속 명판의 모델명·용량·전원 규격과 실제 도어 구성이 일치하는지 확인 후 저장해 주세요.",
  "specDetails": "[한눈에 보는 제품 정보]\\n식당 및 업소 주방에서 많이 사용되는 우성 45박스 4도어 직냉식 냉장냉동고입니다. 총 4개 도어 중 좌측 상단 1칸은 냉동실, 나머지 3칸(우측 2칸 + 좌측 하단 1칸)은 대용량 냉장실로 나뉘어 있어 신선 식자재와 냉동 식자재를 분리 보관하기 편리합니다.\\n\\n[제품 특징]\\n• 도어별 냉장·냉동 분할 수납: 자주 여는 칸만 열어 냉기 손실을 줄이는 4도어 구조\\n• 스테인리스 외관: 기름때나 물기를 닦아내기 편한 스텐 재질\\n• 직냉식 냉각 구조: 벽면 냉각관으로 내부 온도를 유지하는 방식\\n\\n[주요 사양]\\n• 모델명: CWS-1243RF\\n• 제조사: 우성\\n• 도어 및 구획 구성: 4도어 (냉동 1칸 / 냉장 3칸)\\n• 냉동실 위치: 좌측 상단 1도어\\n• 냉장실 위치: 우측 상·하단 및 좌측 하단 3도어\\n• 크기(외경): 1,260 × 800 × 1,900 mm (가로×깊이×높이)\\n• 전원 규격: 단상 220V / 60Hz (정격전류 2.5A)\\n• 설치 확인: 가로폭(1,260mm) 및 높이(1,900mm) 반입 동선 사전 확인 필요",
  "needsReview": [
    "실물 명판의 세부 모델명 및 외관 상태를 확인 후 저장해 주세요."
  ]
}
`.trim();
}
