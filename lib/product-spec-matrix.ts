// 파일 경로: lib/product-spec-matrix.ts
// 구구절절한 서술형 제품 설명을 스펙 중심의 사양표(좌측 섹션명 + 우측 다열 항목/값 그리드)로 정규화하는 순수 파서

import {
  extractModelName,
  parseProductDescription,
} from "./site";
import {
  extractProductCapacityMetric,
  extractProductManufactureDateValue,
  extractProductVoltage,
} from "./gallery-filter";

export interface SpecMatrixItem {
  label: string;
  value: string;
  note?: string;
}

export interface SpecMatrixSection {
  id: "basic" | "features" | "install";
  title: string;
  items: SpecMatrixItem[];
}

export interface ProductSpecMatrixResult {
  sections: SpecMatrixSection[];
  fallbackMemo: string | null;
}

const INSTALL_SPEC_LABEL_RE =
  /(?:부속품|구성품|설치|배송|확인|점검|보증|A\/S|AS|참고)/i;

const LABEL_NORMALIZATION_MAP: ReadonlyArray<[RegExp, string]> = [
  [/^모델명(?:\s*\/\s*코드)?$/i, "모델명"],
  [/^제조사(?:\s*\/\s*브랜드)?$/i, "제조사"],
  [/^용량\s*\/\s*평형\s*\/\s*규격$/i, "용량 · 평형"],
  [/^전원\s*규격$/i, "전원 규격"],
  [/^소비\s*전력$/i, "소비전력"],
  [/^에너지\s*(?:소비효율\s*)?등급$/i, "에너지효율등급"],
  [/^제조\s*(?:년월|연식)$/i, "제조년월"],
  [/^부속품(?:\s*\/\s*구성품)?$/i, "부속품"],
  [/^설치\s*확인$/i, "설치 확인"],
];

function normalizeSpecLabel(rawLabel: string): string {
  const trimmed = rawLabel.replace(/\s+/g, " ").trim();
  for (const [pattern, replacement] of LABEL_NORMALIZATION_MAP) {
    if (pattern.test(trimmed)) return replacement;
  }
  return trimmed;
}

function splitValueAndNote(rawValue: string): { value: string; note?: string } {
  const cleaned = rawValue.replace(/\s+/g, " ").trim();
  if (!cleaned) return { value: "-" };

  // 명시적 주석('* ...')이 있는 경우 본값과 주석 분리
  const starIdx = cleaned.indexOf("*");
  if (starIdx > 1) {
    const main = cleaned.slice(0, starIdx).trim().replace(/[.,;]+$/, "");
    const note = cleaned.slice(starIdx + 1).trim();
    if (main && note) return { value: main, note };
  }

  // 길이가 긴 괄호 설명(16자 이상)은 보조 주석으로 분리해 본값 시인성 강화
  const parenMatch = cleaned.match(/^([^(]{2,36})\s*\(([^)]{14,})\)$/);
  if (parenMatch) {
    return {
      value: parenMatch[1].trim(),
      note: parenMatch[2].trim(),
    };
  }

  return { value: cleaned };
}

/**
 * 서술형 특징 문장("무풍 냉방 패널: 전면 미세 에어홀을 통해 직접적인 바람 자극 없이 쾌적한 냉기 유지")을
 * 사양표 셀에 적합한 간결한 항목명 + 값("O" 또는 핵심 규격 요약)으로 압축합니다.
 */
function parseFeatureToSpecItem(rawLine: string): SpecMatrixItem | null {
  const cleaned = rawLine.replace(/^[•\-*✔✅]\s*/, "").replace(/\s+/g, " ").trim();
  if (!cleaned) return null;

  const colonIdx = cleaned.indexOf(":");
  if (colonIdx > 1 && colonIdx <= 26) {
    const label = cleaned.slice(0, colonIdx).trim();
    const detail = cleaned.slice(colonIdx + 1).trim();
    if (!detail) return { label, value: "O" };

    // 수치·규격(W, kW, L, kg, 평, 단계, V, Hz, 등급 등)이 포함된 경우 핵심 수치만 우선 추출
    const specTokenMatch = detail.match(
      /(\d+(?:,\d{3})*(?:\.\d+)?\s*(?:kW|W|L|리터|kg|평형?|단계|도어|박스|mm|cm|V|Hz|등급|개월|년))/i
    );

    if (detail.length <= 22) {
      return { label, value: detail.replace(/[.]+$/, "") };
    }

    if (specTokenMatch) {
      return {
        label,
        value: `O (${specTokenMatch[1].trim()})`,
      };
    }

    // "자동", "인버터", "타이머", "스마트" 등 핵심 방식 키워드 감지
    const modeMatch = detail.match(
      /(자동|인버터|정속형|타이머|무풍|간냉식|직냉식|고압세척|절전|제습|취침|스마트|리모컨|양문|4도어)/
    );
    if (modeMatch && !label.includes(modeMatch[1])) {
      return {
        label,
        value: `O (${modeMatch[1]})`,
      };
    }

    return { label, value: "O" };
  }

  // 콜론이 없는 짧은 기능명
  if (cleaned.length <= 22) {
    return { label: cleaned.replace(/[.]+$/, ""), value: "O" };
  }

  // 콜론이 없는 긴 문장은 첫 구절을 항목명으로 정제
  const firstClause = cleaned.split(/[,·/]|(?:\s+(?:통해|으로|하여|지원|가능))/)[0]?.trim();
  if (firstClause && firstClause.length >= 2 && firstClause.length <= 24) {
    return { label: firstClause, value: "O" };
  }

  return null;
}

function parseCheckOrInspectionItem(
  rawLine: string,
  fallbackPrefix: string,
  index: number
): SpecMatrixItem | null {
  const cleaned = rawLine.replace(/^[•\-*✔✅]\s*/, "").replace(/\s+/g, " ").trim();
  if (!cleaned) return null;

  const colonIdx = cleaned.indexOf(":");
  if (colonIdx > 1 && colonIdx <= 22) {
    const label = normalizeSpecLabel(cleaned.slice(0, colonIdx));
    const { value, note } = splitValueAndNote(cleaned.slice(colonIdx + 1));
    return { label, value, note };
  }

  // 키워드 기반 라벨 자동 부여
  if (/(?:보증|무상|A\/S|AS)/i.test(cleaned)) {
    return { label: "무상 보증", value: cleaned.replace(/[.]+$/, "") };
  }
  if (/(?:세척|살균|점검|테스트|시운전)/i.test(cleaned)) {
    return { label: "출고 전 점검", value: cleaned.replace(/[.]+$/, "") };
  }
  if (/(?:실외기|배관|타공|설치)/i.test(cleaned)) {
    return { label: "설치 환경", value: cleaned.replace(/[.]+$/, "") };
  }
  if (/(?:전원|220V|380V|차단기|전기)/i.test(cleaned)) {
    return { label: "전원 확인", value: cleaned.replace(/[.]+$/, "") };
  }
  if (/(?:문폭|엘리베이터|사다리|진입|배송)/i.test(cleaned)) {
    return { label: "반입 · 배송", value: cleaned.replace(/[.]+$/, "") };
  }
  if (/(?:리모컨|부속|구성품|호스|선반)/i.test(cleaned)) {
    return { label: "구성 · 부속품", value: cleaned.replace(/[.]+$/, "") };
  }

  return {
    label: index === 0 ? fallbackPrefix : `${fallbackPrefix} ${index + 1}`,
    value: cleaned.replace(/[.]+$/, ""),
  };
}

function pushUniqueItem(target: SpecMatrixItem[], item: SpecMatrixItem | null) {
  if (!item || !item.label.trim() || !item.value.trim()) return;
  const key = item.label.replace(/\s+/g, "").toLowerCase();
  if (
    target.some(
      (existing) => existing.label.replace(/\s+/g, "").toLowerCase() === key
    )
  ) {
    return;
  }
  target.push(item);
}

/**
 * 상품 상세 설명(description)에서 서술형 문장을 배제하고
 * '기본 사양 / 주요 기능 / 설치 · 점검' 3단 스펙 매트릭스를 생성합니다.
 */
export function buildProductSpecMatrix(
  description?: string | null,
  context?: {
    title?: string | null;
    category?: string | null;
  }
): ProductSpecMatrixResult {
  const rawText = (description ?? "").trim();
  const parsed = parseProductDescription(rawText);

  const basicItems: SpecMatrixItem[] = [];
  const featureItems: SpecMatrixItem[] = [];
  const installItems: SpecMatrixItem[] = [];

  // 1) [제품 주요 사양] 분류 (설치/부속품 항목은 '설치 · 점검' 섹션으로 분리)
  for (const spec of parsed.specs) {
    const label = normalizeSpecLabel(spec.label);
    const { value, note } = splitValueAndNote(spec.value);
    const entry: SpecMatrixItem = { label, value, note };

    if (INSTALL_SPEC_LABEL_RE.test(label)) {
      pushUniqueItem(installItems, entry);
    } else {
      pushUniqueItem(basicItems, entry);
    }
  }

  // 2) 비정형 원문(rawRest) 내 "라벨: 값" 라인도 사양표로 자동 승격
  const leftoverRawLines: string[] = [];
  for (const rawLine of parsed.rawRest) {
    const cleaned = rawLine.replace(/^[•\-*✔✅]\s*/, "").trim();
    if (!cleaned) continue;
    const colonIdx = cleaned.indexOf(":");
    if (colonIdx > 1 && colonIdx <= 22) {
      const label = normalizeSpecLabel(cleaned.slice(0, colonIdx));
      const { value, note } = splitValueAndNote(cleaned.slice(colonIdx + 1));
      if (INSTALL_SPEC_LABEL_RE.test(label)) {
        pushUniqueItem(installItems, { label, value, note });
      } else {
        pushUniqueItem(basicItems, { label, value, note });
      }
    } else {
      leftoverRawLines.push(cleaned);
    }
  }

  // 3) [제품 특징] -> 간결한 항목 + O / 핵심 수치 그리드로 변환
  for (const featureLine of parsed.features) {
    pushUniqueItem(featureItems, parseFeatureToSpecItem(featureLine));
  }

  // 4) [점검 및 A/S 안내] + [구매 및 설치 전 확인사항] -> '설치 · 점검' 섹션
  parsed.inspectionAndAs.forEach((line, idx) => {
    pushUniqueItem(installItems, parseCheckOrInspectionItem(line, "점검 안내", idx));
  });
  parsed.checkPoints.forEach((line, idx) => {
    pushUniqueItem(installItems, parseCheckOrInspectionItem(line, "확인 사항", idx));
  });

  // 5) 기본 사양이 비어 있을 때 제목/설명에서 모델명·전원·용량·제조년월 자동 보완
  if (basicItems.length === 0 && (rawText || context?.title)) {
    const model = extractModelName(rawText, context?.title);
    if (model) {
      pushUniqueItem(basicItems, { label: "모델명", value: model });
    }
    const capacity = extractProductCapacityMetric(
      context?.title,
      rawText,
      context?.category
    );
    if (capacity) {
      pushUniqueItem(basicItems, {
        label: "용량 · 평형",
        value: `${capacity.value}${capacity.unit}`,
      });
    }
    const voltage = extractProductVoltage(context?.title, rawText);
    if (voltage) {
      pushUniqueItem(basicItems, {
        label: "전원 규격",
        value: voltage === "380v" ? "삼상 380V" : "단상 220V",
      });
    }
    const mfg = extractProductManufactureDateValue(context?.title, rawText);
    if (mfg) {
      const year = Math.floor(mfg / 100);
      const month = mfg % 100;
      pushUniqueItem(basicItems, {
        label: "제조년월",
        value: month > 0 ? `${year}년 ${month}월` : `${year}년`,
      });
    }
  }

  const sections: SpecMatrixSection[] = [];
  if (basicItems.length > 0) {
    sections.push({ id: "basic", title: "기본 사양", items: basicItems });
  }
  if (featureItems.length > 0) {
    sections.push({ id: "features", title: "주요 기능", items: featureItems });
  }
  if (installItems.length > 0) {
    sections.push({ id: "install", title: "설치 · 점검", items: installItems });
  }

  const fallbackMemo =
    sections.length === 0 && leftoverRawLines.length > 0
      ? leftoverRawLines.join("\n")
      : null;

  return { sections, fallbackMemo };
}
