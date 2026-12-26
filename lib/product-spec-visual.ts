// 파일 경로: lib/product-spec-visual.ts
// 제품 상세 페이지 '주요 제원 · 치수 · 설치 규격' 브로셔 시각화용 순수 팩트 파서
// - DB에 실제로 존재하는 객관적 수치(모델명·용량·소비전력/전류·전원·치수·등급)만 추출
// - 없는 수치는 억측하거나 생성하지 않음 (copyright-free & zero AI slop)

import {
  extractManufacturerBrand,
  extractModelName,
  extractWidthMmFromText,
  normalizeProductCategory,
} from "./site";
import {
  buildProductSpecMatrix,
  type SpecMatrixItem,
} from "./product-spec-matrix";

export type ApplianceVisualShape =
  | "aircon-stand"
  | "aircon-wall"
  | "aircon-ceiling"
  | "fridge-4door"
  | "fridge-table"
  | "fridge-stand"
  | "washer"
  | "dryer"
  | "tv"
  | "generic";

export interface VisualDimensions {
  widthMm: number | null;
  depthMm: number | null;
  heightMm: number | null;
  sourceLabel: string | null;
  doorwayNote: string | null;
}

export interface VisualHeadlineMetric {
  label: string;
  value: string;
  sub: string | null;
  scale: {
    minLabel: string;
    maxLabel: string;
    markerLabel: string;
    pct: number;
  } | null;
}

export interface VisualPowerMetric {
  watts: number | null;
  amps: number | null;
  isEstimatedAmps: boolean;
  kwhPerHour: string | null;
  voltageLabel: string | null;
  isThreePhase: boolean;
  outletStatus: string | null;
  outletNote: string | null;
  outletTone: "trust" | "warning" | "brand";
  loadPct: number | null;
}

export interface VisualEnergyOrCooling {
  energyGrade: number | null; // 1~5
  coolingType: "직냉식" | "간냉식" | null;
  note: string | null;
}

export interface ProductSpecBrochureData {
  shape: ApplianceVisualShape;
  shapeLabel: string;
  brand: string | null;
  modelCode: string | null;
  officialSearchUrl: string | null;
  officialSearchLabel: string | null;
  dimensions: VisualDimensions | null;
  headline: VisualHeadlineMetric | null;
  power: VisualPowerMetric | null;
  energy: VisualEnergyOrCooling | null;
  features: string[];
  basicItems: SpecMatrixItem[];
  installItems: SpecMatrixItem[];
  fallbackMemo: string | null;
  hasVisualContent: boolean;
}

const BOILERPLATE_SLOP_RE =
  /(?:최대\s*8개월|최대\s*4개월|무상\s*보증|무상\s*A\/S|출고\s*확인\s*기준|1:1\s*정품\s*세트|실외기\s*세트\s*구성\s*여부)/i;

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function parseNumberToken(raw: string): number | null {
  const num = Number(raw.replace(/,/g, "").trim());
  return Number.isFinite(num) && num > 0 ? num : null;
}

function detectApplianceShape(
  title: string,
  description: string,
  category: string
): { shape: ApplianceVisualShape; label: string } {
  const titleLower = title.toLowerCase();
  const combined = `${title} ${description}`.toLowerCase();

  // 1. TV / 대형 디스플레이
  if (
    /\b(?:tv|티비|qled|oled|uhd)\b/i.test(titleLower) ||
    /(?:인치|형)\s*(?:스마트\s*)?(?:tv|티비)/i.test(titleLower)
  ) {
    return { shape: "tv", label: "TV · 디스플레이" };
  }

  // 2. 에어컨 / 냉난방기
  if (
    category === "에어컨/냉난방기" ||
    /에어컨|냉난방기|냉방기/.test(titleLower)
  ) {
    if (/벽걸이|월마운트/i.test(titleLower)) {
      return { shape: "aircon-wall", label: "벽걸이 에어컨" };
    }
    if (/스탠드/i.test(titleLower)) {
      return { shape: "aircon-stand", label: "스탠드 에어컨 · 냉난방기" };
    }
    if (/천장형|천정형|4way|1way|카세트|시스템\s*(?:에어컨|냉난방)/i.test(titleLower)) {
      return { shape: "aircon-ceiling", label: "천장형 · 시스템 냉난방기" };
    }
    return { shape: "aircon-stand", label: "스탠드 에어컨 · 냉난방기" };
  }

  // 3. 세탁기 / 건조기
  if (category === "세탁기/건조기" || /세탁기|건조기|워시타워/.test(titleLower)) {
    if (/건조기/.test(titleLower) && !/세탁기/.test(titleLower)) {
      return { shape: "dryer", label: "의류 건조기" };
    }
    return { shape: "washer", label: "세탁기 · 건조기" };
  }

  // 4. 냉장고 / 업소용 냉장·냉동고
  const isNonFridgeCommercial =
    /구이기|그릴|튀김기|간택기|가스렌지|가스레인지|인덕션|하이라이트|버너|온수기|식기세척기|소독기|밥솥|제면기|반죽기|육절기|슬라이서|믹서기|싱크대|씽크대|후드|닥트|온장고|보온고|제빙기|커피머신|에스프레소/i.test(
      titleLower
    );

  if (
    !isNonFridgeCommercial &&
    (category === "냉장고" ||
      /냉장고|냉동고|김치냉장|쇼케이스|테이블냉장|작업대냉장|찬밧드|반찬냉장|토핑냉장|\b(?:25|30|45|65)\s*박스/.test(
        titleLower
      ))
  ) {
    if (
      /테이블|작업대|찬밧드|반찬|토핑|김밥|피자|cwt|cwsm|wst/i.test(titleLower)
    ) {
      return { shape: "fridge-table", label: "테이블 · 작업대 냉장고" };
    }
    if (
      /4도어|45\s*박스|65\s*박스|양문형|T9000|비스포크|오브제/i.test(combined) &&
      !/김치/.test(titleLower)
    ) {
      return { shape: "fridge-4door", label: "4도어 · 대용량 냉장고" };
    }
    return { shape: "fridge-stand", label: "스탠드 냉장 · 냉동고" };
  }

  return { shape: "generic", label: category || "가전 · 업소용 기기" };
}

function buildDoorwayNote(
  shape: ApplianceVisualShape,
  widthMm: number | null,
  depthMm: number | null
): string | null {
  if (shape === "tv" && widthMm && widthMm >= 1400) {
    return `가로 ${widthMm.toLocaleString()}mm · 엘리베이터 대각선 길이 사전 확인`;
  }
  if (widthMm && depthMm) {
    const minSide = Math.min(widthMm, depthMm);
    if (minSide <= 720) {
      return `일반 현관(800mm) 여유 통과 (최소폭 ${minSide.toLocaleString()}mm)`;
    }
    if (minSide <= 820) {
      return `출입구 문폭 ${(minSide + 50).toLocaleString()}mm 이상 확인 권장`;
    }
    return `출입구 문폭 ${(minSide + 50).toLocaleString()}mm 이상 사전 확인 필수`;
  }
  if (widthMm) {
    if (widthMm >= 900) {
      return `설치 자리 가로폭 ${widthMm.toLocaleString()}mm 이상 확보 필요`;
    }
    return `가로폭 ${widthMm.toLocaleString()}mm 기준 설치 공간 확인`;
  }
  return null;
}

function extractDimensions(
  shape: ApplianceVisualShape,
  basicItems: SpecMatrixItem[],
  installItems: SpecMatrixItem[],
  title: string,
  description: string
): VisualDimensions | null {
  const allItems = [...basicItems, ...installItems];
  const dimItem = allItems.find((item) =>
    /(?:크기|사이즈|규격|외경|치수|치수|실내기|실외기)/.test(item.label) &&
    /\d{2,4}\s*[×xX*]\s*\d{2,4}\s*[×xX*]\s*\d{2,4}/.test(
      `${item.value} ${item.note ?? ""}`
    )
  );

  const searchPool = dimItem
    ? `${dimItem.label} ${dimItem.value} ${dimItem.note ?? ""}`
    : `${title}\n${description}`;

  const tripleMatch = searchPool.match(
    /(\d{1,2},?\d{2,3}(?:\.\d+)?)\s*[×xX*]\s*(\d{1,2},?\d{2,3}(?:\.\d+)?)\s*[×xX*]\s*(\d{1,2},?\d{2,3}(?:\.\d+)?)\s*(mm|cm)?/i
  );

  if (tripleMatch) {
    const rawUnit = (tripleMatch[4] ?? "").toLowerCase();
    const mult = rawUnit === "cm" ? 10 : 1;
    const a = parseNumberToken(tripleMatch[1]);
    const b = parseNumberToken(tripleMatch[2]);
    const c = parseNumberToken(tripleMatch[3]);

    if (a && b && c) {
      const n1 = Math.round(a * mult);
      const n2 = Math.round(b * mult);
      const n3 = Math.round(c * mult);
      const validRange = (n: number) => n >= 100 && n <= 4000;

      if (validRange(n1) && validRange(n2) && validRange(n3)) {
        // 라벨/괄호에 W x H x D 또는 가로×높이×깊이 순서가 명시된 경우 반영
        const isWHD =
          /(?:W\s*[×xX*]\s*H\s*[×xX*]\s*D|가로\s*[×xX*]\s*높이\s*[×xX*]\s*깊이|폭\s*[×xX*]\s*높이\s*[×xX*]\s*깊이)/i.test(
            searchPool
          );
        const widthMm = n1;
        const depthMm = isWHD ? n3 : n2;
        const heightMm = isWHD ? n2 : n3;

        const sourceLabel = dimItem
          ? /실외기/.test(dimItem.label)
            ? "실외기 외관 치수"
            : /실내기/.test(dimItem.label)
            ? "실내기 외관 치수"
            : "외관 치수"
          : "외관 치수";

        return {
          widthMm,
          depthMm,
          heightMm,
          sourceLabel,
          doorwayNote: buildDoorwayNote(shape, widthMm, depthMm),
        };
      }
    }
  }

  // 개별 라벨 파싱 ("가로 912mm 깊이 930mm 높이 1780mm")
  const wIndividual = searchPool.match(
    /(?:가로|폭|넓이|W)\s*[:：]?\s*(\d{1,2},?\d{2,3})\s*(mm|cm)?/i
  );
  const dIndividual = searchPool.match(
    /(?:깊이|안길이|D)\s*[:：]?\s*(\d{1,2},?\d{2,3})\s*(mm|cm)?/i
  );
  const hIndividual = searchPool.match(
    /(?:높이|세로|H)\s*[:：]?\s*(\d{1,2},?\d{2,3})\s*(mm|cm)?/i
  );

  const toMm = (m: RegExpMatchArray | null): number | null => {
    if (!m) return null;
    const raw = parseNumberToken(m[1]);
    if (!raw) return null;
    const val = Math.round(raw * ((m[2] ?? "").toLowerCase() === "cm" ? 10 : 1));
    return val >= 100 && val <= 4000 ? val : null;
  };

  let widthMm = toMm(wIndividual);
  const depthMm = toMm(dIndividual);
  const heightMm = toMm(hIndividual);

  if (!widthMm) {
    const fallbackWidth = extractWidthMmFromText(`${title} ${description}`);
    if (fallbackWidth && fallbackWidth >= 300 && fallbackWidth <= 3500) {
      widthMm = fallbackWidth;
    }
  }

  if (widthMm || depthMm || heightMm) {
    return {
      widthMm,
      depthMm,
      heightMm,
      sourceLabel: "확인된 외관 치수",
      doorwayNote: buildDoorwayNote(shape, widthMm, depthMm),
    };
  }

  return null;
}

function extractHeadlineMetric(
  shape: ApplianceVisualShape,
  basicItems: SpecMatrixItem[],
  title: string,
  description: string
): VisualHeadlineMetric | null {
  const capItem = basicItems.find((i) =>
    /(?:용량|평형|화면|크기|냉방)/.test(i.label)
  );
  const combined = `${title} ${capItem ? `${capItem.value} ${capItem.note ?? ""}` : ""} ${description}`;

  // 1. 에어컨 평형
  if (
    shape === "aircon-stand" ||
    shape === "aircon-wall" ||
    shape === "aircon-ceiling"
  ) {
    const pyeongMatch = combined.match(/(\d{1,3})\s*평형?/);
    if (pyeongMatch) {
      const pyeong = Number(pyeongMatch[1]);
      if (pyeong >= 4 && pyeong <= 120) {
        const sqm = Math.round(pyeong * 3.3058);
        const coolingCapMatch = combined.match(
          /냉방\s*능력\s*[:：]?\s*(\d{1,2},?\d{3}(?:\.\d+)?\s*(?:W|kW))/i
        );
        const subParts = [`약 ${sqm}㎡ 대응`];
        if (coolingCapMatch?.[1]) {
          subParts.unshift(`정격 냉방능력 ${coolingCapMatch[1].trim()}`);
        }
        return {
          label: "냉방 평형 · 대응 면적",
          value: `${pyeong}평형`,
          sub: subParts.join(" · "),
          scale: {
            minLabel: "6평",
            maxLabel: "45평+",
            markerLabel: `${pyeong}평`,
            pct: clamp(Math.round(((pyeong - 4) / 41) * 100), 10, 96),
          },
        };
      }
    }
  }

  // 2. TV 인치
  if (shape === "tv") {
    const inchMatch = combined.match(/(\d{2,3})\s*(?:인치|형)/);
    if (inchMatch) {
      const inch = Number(inchMatch[1]);
      if (inch >= 24 && inch <= 115) {
        const cm = Math.round(inch * 2.54);
        const distMin = (inch * 0.03).toFixed(1);
        const distMax = (inch * 0.04).toFixed(1);
        return {
          label: "화면 크기 · 권장 시청거리",
          value: `${inch}인치`,
          sub: `대각선 약 ${cm}cm · 권장 거리 ${distMin}~${distMax}m`,
          scale: {
            minLabel: "32형",
            maxLabel: "98형",
            markerLabel: `${inch}형`,
            pct: clamp(Math.round(((inch - 32) / 66) * 100), 10, 96),
          },
        };
      }
    }
  }

  // 3. 업소용 박스 냉장고
  if (
    shape === "fridge-4door" ||
    shape === "fridge-stand" ||
    shape === "fridge-table"
  ) {
    const boxMatch = combined.match(/\b(25|30|45|65)\s*박스/);
    const literMatch = combined.match(
      /(?:^|[^\d,])(\d{1,2},\d{3}|\d{2,4})\s*(?:L|리터)\b/i
    );
    if (boxMatch) {
      const box = Number(boxMatch[1]);
      return {
        label: "업소용 규격 · 내용적",
        value: `${box}박스`,
        sub: literMatch ? `약 ${literMatch[1]}L 규격` : "업소용 표준 박스 규격",
        scale: {
          minLabel: "25박스",
          maxLabel: "65박스",
          markerLabel: `${box}박스`,
          pct: clamp(Math.round(((box - 20) / 50) * 100), 12, 95),
        },
      };
    }
    if (literMatch) {
      const liters = parseNumberToken(literMatch[1]);
      if (liters && liters >= 50 && liters <= 2500) {
        return {
          label: "저장 용량",
          value: `${liters.toLocaleString()}L`,
          sub: capItem?.note || null,
          scale: {
            minLabel: "150L",
            maxLabel: "1,000L+",
            markerLabel: `${liters.toLocaleString()}L`,
            pct: clamp(Math.round(((liters - 100) / 950) * 100), 10, 96),
          },
        };
      }
    }
  }

  // 4. 세탁기 / 건조기 kg
  if (shape === "washer" || shape === "dryer") {
    const kgMatch = combined.match(/(\d{1,2}(?:\.\d+)?)\s*kg/i);
    if (kgMatch) {
      const kg = Number(kgMatch[1]);
      if (kg >= 3 && kg <= 35) {
        const usageHint =
          kg >= 19
            ? "4인 이상 가족 · 대형 이불 대응"
            : kg >= 13
            ? "2~4인 가정 표준 용량"
            : "1~2인 가구 · 소형 공간 적합";
        return {
          label: shape === "dryer" ? "건조 용량" : "세탁 용량",
          value: `${kg}kg`,
          sub: usageHint,
          scale: {
            minLabel: "6kg",
            maxLabel: "25kg",
            markerLabel: `${kg}kg`,
            pct: clamp(Math.round(((kg - 5) / 20) * 100), 10, 96),
          },
        };
      }
    }
  }

  // 5. 기타 품목에 명시된 용량·평형 항목 그대로 사용
  if (capItem) {
    return {
      label: capItem.label,
      value: capItem.value,
      sub: capItem.note || null,
      scale: null,
    };
  }

  return null;
}

function extractPowerMetric(
  basicItems: SpecMatrixItem[],
  title: string,
  description: string
): VisualPowerMetric | null {
  const powerItem = basicItems.find((i) => /소비\s*전력/.test(i.label));
  const voltageItem = basicItems.find((i) => /전원/.test(i.label));
  const combined = `${title} ${description}`;

  const isThreePhase =
    /삼상\s*380\s*V|3상\s*380\s*V|380\s*V/i.test(
      `${voltageItem?.value ?? ""} ${voltageItem?.note ?? ""} ${combined}`
    );
  const has220V =
    /단상\s*220\s*V|220\s*V/i.test(
      `${voltageItem?.value ?? ""} ${voltageItem?.note ?? ""} ${combined}`
    );

  const voltageLabel =
    voltageItem?.value ||
    (isThreePhase ? "삼상 380V / 60Hz" : has220V ? "단상 220V / 60Hz" : null);

  // 주의: '냉방능력 7,200W'를 소비전력으로 오인하지 않도록 소비전력 행 또는 명시적 '소비전력:' 패턴에서만 추출
  const powerSourceText = powerItem
    ? `${powerItem.value} ${powerItem.note ?? ""}`
    : (() => {
        const lineMatch = description.match(/소비\s*전력\s*[:：][^\n]+/i);
        return lineMatch ? lineMatch[0] : "";
      })();

  let watts: number | null = null;
  if (powerSourceText) {
    const kwMatch = powerSourceText.match(/(\d+(?:\.\d+)?)\s*kW/i);
    const wMatch = powerSourceText.match(/(\d{1,2},?\d{2,4}(?:\.\d+)?)\s*W\b/i);
    if (kwMatch) {
      const kw = parseNumberToken(kwMatch[1]);
      if (kw && kw <= 30) watts = Math.round(kw * 1000);
    } else if (wMatch) {
      const w = parseNumberToken(wMatch[1]);
      if (w && w >= 10 && w <= 25000) watts = Math.round(w);
    }
  }

  // 전류(A) 추출: 소비전력 행, 전원 규격 행, 또는 본문의 정격/운전전류
  const ampSource = `${powerSourceText} ${voltageItem?.value ?? ""} ${voltageItem?.note ?? ""} ${
    description.match(/(?:운전|정격|소비)\s*전류[^\n]+/i)?.[0] ?? ""
  }`;
  const ampMatch = ampSource.match(/(\d{1,2}(?:\.\d+)?)\s*A\b/i);
  let amps: number | null = ampMatch ? Number(ampMatch[1]) : null;
  let isEstimatedAmps = false;

  if (amps !== null && (amps <= 0 || amps > 100)) {
    amps = null;
  }

  if (amps === null && watts !== null && !isThreePhase) {
    amps = Math.round((watts / 220) * 10) / 10;
    isEstimatedAmps = true;
  }

  if (!watts && !amps && !voltageLabel) {
    return null;
  }

  const kwhPerHour =
    watts !== null ? `${(watts / 1000).toFixed(watts >= 1000 ? 2 : 2)} kWh/h` : null;

  if (isThreePhase) {
    return {
      watts,
      amps,
      isEstimatedAmps,
      kwhPerHour,
      voltageLabel: voltageLabel || "삼상 380V / 60Hz",
      isThreePhase: true,
      outletStatus: "삼상 380V 동력 배선 필수",
      outletNote: "가정용 220V 콘센트 사용 불가 · 현장 분전함 3상 배선 확인 필요",
      outletTone: "brand",
      loadPct: null,
    };
  }

  if (amps !== null) {
    const loadPct = clamp(Math.round((amps / 16) * 100), 6, 100);
    if (amps >= 10) {
      return {
        watts,
        amps,
        isEstimatedAmps,
        kwhPerHour,
        voltageLabel,
        isThreePhase: false,
        outletStatus: "벽면 단독 콘센트 권장",
        outletNote: `${isEstimatedAmps ? "추정 " : "운전"}전류 ${amps}A · 멀티탭 대신 벽면 콘센트 직결 권장`,
        outletTone: "warning",
        loadPct,
      };
    }
    if (amps >= 7) {
      return {
        watts,
        amps,
        isEstimatedAmps,
        kwhPerHour,
        voltageLabel,
        isThreePhase: false,
        outletStatus: "단독 콘센트 사용 권장",
        outletNote: `${isEstimatedAmps ? "추정 " : "정격"}전류 ${amps}A · 고전력 기기와 멀티탭 동시 연결 지양`,
        outletTone: "warning",
        loadPct,
      };
    }
    return {
      watts,
      amps,
      isEstimatedAmps,
      kwhPerHour,
      voltageLabel,
      isThreePhase: false,
      outletStatus: "일반 220V 콘센트 사용 가능",
      outletNote: `${isEstimatedAmps ? "추정 " : "정격"}전류 ${amps}A · 16A 벽면 콘센트 여유 구간`,
      outletTone: "trust",
      loadPct,
    };
  }

  return {
    watts,
    amps: null,
    isEstimatedAmps: false,
    kwhPerHour,
    voltageLabel,
    isThreePhase: false,
    outletStatus: null,
    outletNote: null,
    outletTone: "trust",
    loadPct: null,
  };
}

function extractEnergyOrCooling(
  basicItems: SpecMatrixItem[],
  title: string,
  description: string
): VisualEnergyOrCooling | null {
  const energyItem = basicItems.find((i) => /에너지|등급/.test(i.label));
  const combined = `${title} ${energyItem ? `${energyItem.value} ${energyItem.note ?? ""}` : ""} ${description}`;

  const gradeMatch = combined.match(
    /(?:에너지\s*(?:소비\s*효율\s*)?)?([1-5])\s*등급/
  );
  const energyGrade = gradeMatch ? Number(gradeMatch[1]) : null;

  let coolingType: "직냉식" | "간냉식" | null = null;
  if (/간냉식|간접\s*냉각|노프로스트/.test(combined)) {
    coolingType = "간냉식";
  } else if (/직냉식|직접\s*냉각/.test(combined)) {
    coolingType = "직냉식";
  }

  if (!energyGrade && !coolingType) return null;

  const note =
    energyGrade !== null
      ? `에너지소비효율 ${energyGrade}등급`
      : coolingType === "간냉식"
      ? "팬 순환 방식 · 성에 발생이 적은 냉각 구조"
      : "내벽 직접 냉각 방식 · 식자재 수분 유지에 유리";

  return { energyGrade, coolingType, note };
}

function formatFeatureChip(item: SpecMatrixItem): string {
  const val = item.value.trim();
  if (!val || val === "O" || val === "○" || val === "예") {
    return item.label;
  }
  const parenMatch = val.match(/^O\s*\(([^)]+)\)$/);
  if (parenMatch?.[1]) {
    return `${item.label} · ${parenMatch[1].trim()}`;
  }
  return `${item.label} · ${val}`;
}

export function buildProductSpecBrochure(
  description: string | null | undefined,
  context?: {
    title?: string | null;
    category?: string | null;
  }
): ProductSpecBrochureData {
  const title = (context?.title ?? "").trim();
  const rawDescription = (description ?? "").trim();
  const category = normalizeProductCategory(context?.category);

  const { sections: rawSections, fallbackMemo } = buildProductSpecMatrix(
    rawDescription,
    { title, category }
  );

  const basicItems = rawSections.find((s) => s.id === "basic")?.items ?? [];
  const rawFeatures = rawSections.find((s) => s.id === "features")?.items ?? [];
  const installItems = (
    rawSections.find((s) => s.id === "install")?.items ?? []
  ).filter(
    (it) =>
      !BOILERPLATE_SLOP_RE.test(it.label) && !BOILERPLATE_SLOP_RE.test(it.value)
  );

  const brand =
    basicItems.find((i) => i.label === "제조사")?.value ||
    extractManufacturerBrand(`${title} ${rawDescription}`) ||
    null;

  const rawModelCode =
    extractModelName(rawDescription, title) ||
    basicItems.find((i) => i.label === "모델명")?.value ||
    null;
  const modelCode = rawModelCode
    ? rawModelCode.split(/\s*\(/)[0]?.trim() || null
    : null;

  const officialSearchQuery = [brand, modelCode, "상세스펙"]
    .filter(Boolean)
    .join(" ");
  const officialSearchUrl = modelCode
    ? `https://www.google.com/search?q=${encodeURIComponent(
        officialSearchQuery
      )}`
    : null;
  const officialSearchLabel = modelCode
    ? brand
      ? `${brand} 모델 스펙 검색`
      : "모델명 스펙 검색"
    : null;

  const { shape, label: shapeLabel } = detectApplianceShape(
    title,
    rawDescription,
    category
  );

  const dimensions = extractDimensions(
    shape,
    basicItems,
    installItems,
    title,
    rawDescription
  );
  const headline = extractHeadlineMetric(
    shape,
    basicItems,
    title,
    rawDescription
  );
  const power = extractPowerMetric(basicItems, title, rawDescription);
  const energy = extractEnergyOrCooling(basicItems, title, rawDescription);

  const features = rawFeatures
    .map(formatFeatureChip)
    .filter((f) => f.length <= 28 && !BOILERPLATE_SLOP_RE.test(f))
    .slice(0, 6);

  const hasVisualContent = Boolean(dimensions || headline || power || energy);

  return {
    shape,
    shapeLabel,
    brand,
    modelCode,
    officialSearchUrl,
    officialSearchLabel,
    dimensions,
    headline,
    power,
    energy,
    features,
    basicItems,
    installItems,
    fallbackMemo,
    hasVisualContent,
  };
}
