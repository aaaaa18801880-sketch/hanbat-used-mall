// 파일 경로: lib/related-products.ts
// 현재 보고 있는 제품과 동일한 세부 유형(스탠드/벽걸이/천장형/드럼/통돌이/김치냉장고/쇼케이스/TV 등)과
// 유사 용량·평형을 우선 추천하는 순수 유사 매물 선별 모듈

import { normalizeProductCategory } from "./site";
import { extractProductCapacityMetric } from "./gallery-filter";

export interface RelatedProductCandidate {
  id: string;
  title: string;
  category: string | null;
  description?: string | null;
  created_at?: string | null;
}

export interface ProductSubtypeInfo {
  id: string;
  label: string;
  relatedIds?: readonly string[];
}

const AIRCON_HEATING_RE = /냉난방기?|냉·?난방|히트펌프|난방/i;

export function detectProductSubtype(
  title?: string | null,
  description?: string | null,
  category?: string | null
): ProductSubtypeInfo | null {
  const cat = normalizeProductCategory(category);
  const primaryText = (title ?? "").trim();
  const fullText = `${primaryText} ${(description ?? "").slice(0, 260)}`;

  if (cat === "에어컨/냉난방기") {
    if (
      /천장형|4\s*way|4웨이|1\s*way|1웨이|카세트|시스템\s*에어컨/i.test(
        primaryText
      ) ||
      /천장형|4\s*way|카세트/i.test(fullText)
    ) {
      return { id: "aircon_ceiling", label: "천장형 에어컨" };
    }
    if (/2\s*in\s*1|투인원|멀티\s*에어컨|\d+\s*\+\s*\d+\s*평/i.test(primaryText)) {
      return {
        id: "aircon_2in1",
        label: "투인원 에어컨",
        relatedIds: ["aircon_stand"],
      };
    }
    if (/벽걸이/i.test(primaryText) || /벽걸이/i.test(fullText)) {
      return { id: "aircon_wall", label: "벽걸이 에어컨" };
    }
    if (/스탠드|타워/i.test(primaryText) || /스탠드/i.test(fullText)) {
      return {
        id: "aircon_stand",
        label: "스탠드 에어컨",
        relatedIds: ["aircon_2in1"],
      };
    }
    if (/창문형|이동식/i.test(primaryText)) {
      return { id: "aircon_window", label: "창문형·이동식 에어컨" };
    }
    return null;
  }

  if (cat === "냉장고") {
    if (/김치\s*냉장고|딤채/i.test(primaryText)) {
      return { id: "fridge_kimchi", label: "김치냉장고" };
    }
    if (/냉동고|올냉동/i.test(primaryText)) {
      return { id: "fridge_freezer", label: "냉동고" };
    }
    if (/4\s*도어|양문형|T타입/i.test(primaryText)) {
      return {
        id: "fridge_large",
        label: "4도어·양문형 냉장고",
        relatedIds: ["fridge_general"],
      };
    }
    if (/냉장고/i.test(primaryText)) {
      return {
        id: "fridge_general",
        label: "냉장고",
        relatedIds: ["fridge_large"],
      };
    }
    return null;
  }

  if (cat === "세탁기/건조기") {
    if (/워시타워|워시콤보|세탁건조기/i.test(primaryText)) {
      return {
        id: "laundry_tower",
        label: "워시타워·일체형",
        relatedIds: ["laundry_drum"],
      };
    }
    if (/건조기/i.test(primaryText) && !/세탁기/i.test(primaryText)) {
      return { id: "laundry_dryer", label: "건조기" };
    }
    if (/드럼|트롬|그랑데/i.test(primaryText)) {
      return {
        id: "laundry_drum",
        label: "드럼세탁기",
        relatedIds: ["laundry_tower"],
      };
    }
    if (/통돌이|전자동|일반\s*세탁기/i.test(primaryText)) {
      return { id: "laundry_topload", label: "통돌이 세탁기" };
    }
    return null;
  }

  if (cat === "업소용기기") {
    if (/쇼케이스|음료\s*냉장고/i.test(primaryText)) {
      return { id: "biz_showcase", label: "쇼케이스" };
    }
    if (/제빙기|눈꽃/i.test(primaryText)) {
      return { id: "biz_icemaker", label: "제빙기" };
    }
    if (/테이블\s*냉장|반찬\s*냉장|토핑|밧드|배트|언더카운터/i.test(primaryText)) {
      return {
        id: "biz_table_fridge",
        label: "테이블·반찬냉장고",
        relatedIds: ["biz_upright_fridge"],
      };
    }
    if (
      /\d+\s*박스|냉장냉동고|올냉장|올냉동|수직형\s*냉장|업소용.*냉장|업소용.*냉동/i.test(
        primaryText
      )
    ) {
      return {
        id: "biz_upright_fridge",
        label: "업소용 냉장·냉동고",
        relatedIds: ["biz_table_fridge"],
      };
    }
    if (/식기세척기/i.test(primaryText)) {
      return { id: "biz_dishwasher", label: "업소용 식기세척기" };
    }
    if (/소독기/i.test(primaryText)) {
      return { id: "biz_sterilizer", label: "업소용 소독기" };
    }
    if (/국솥|튀김기|화구|가스.*렌지|그릴|오븐|디스펜서/i.test(primaryText)) {
      return { id: "biz_kitchen", label: "업소용 주방기기" };
    }
    return null;
  }

  if (/\bTV\b|티비|\d+\s*인치|QLED|OLED/i.test(primaryText)) {
    return { id: "etc_tv", label: "TV" };
  }
  if (/전자레인지|광파오븐|오븐/i.test(primaryText)) {
    return { id: "etc_oven", label: "전자레인지·오븐" };
  }
  if (/청소기/i.test(primaryText)) {
    return { id: "etc_vacuum", label: "청소기" };
  }
  if (/공기청정기|제습기|스타일러|의류관리기/i.test(primaryText)) {
    return { id: "etc_aircare", label: "공기청정·의류관리기" };
  }

  return null;
}

function getAirconThermalMode(
  title?: string | null,
  description?: string | null
): "heatcool" | "coolonly" | null {
  const combined = `${title ?? ""} ${(description ?? "").slice(0, 200)}`;
  if (AIRCON_HEATING_RE.test(combined)) return "heatcool";
  if (/냉방전용|에어컨/i.test(combined)) return "coolonly";
  return null;
}

/**
 * 동일 품목 후보군에서 세부 유형 일치 > 유사 용량/평형 > 냉방/냉난방 방식 > 최신순으로 상위 N건을 선별합니다.
 */
export function selectRelatedProducts<T extends RelatedProductCandidate>(
  current: RelatedProductCandidate,
  candidates: readonly T[],
  limit = 4
): {
  items: T[];
  headingLabel: string;
  subtype: ProductSubtypeInfo | null;
} {
  const currentSubtype = detectProductSubtype(
    current.title,
    current.description,
    current.category
  );
  const currentCap = extractProductCapacityMetric(
    current.title,
    current.description,
    current.category
  );
  const isAircon = normalizeProductCategory(current.category) === "에어컨/냉난방기";
  const currentThermal = isAircon
    ? getAirconThermalMode(current.title, current.description)
    : null;

  const scored = candidates
    .filter((item) => String(item.id) !== String(current.id))
    .map((item, originalIndex) => {
      const sub = detectProductSubtype(item.title, item.description, item.category);
      let score = 0;
      let exactSubtypeMatch = false;

      if (currentSubtype && sub) {
        if (sub.id === currentSubtype.id) {
          score += 100;
          exactSubtypeMatch = true;
        } else if (currentSubtype.relatedIds?.includes(sub.id)) {
          score += 45;
        }
      }

      if (isAircon && currentThermal) {
        const itemThermal = getAirconThermalMode(item.title, item.description);
        if (itemThermal && itemThermal === currentThermal) {
          score += 15;
        }
      }

      if (currentCap && currentCap.value > 0) {
        const itemCap = extractProductCapacityMetric(
          item.title,
          item.description,
          item.category
        );
        if (itemCap && itemCap.unit === currentCap.unit && itemCap.value > 0) {
          const ratio = Math.abs(itemCap.value - currentCap.value) / currentCap.value;
          if (ratio === 0) score += 30;
          else if (ratio <= 0.15) score += 24;
          else if (ratio <= 0.3) score += 16;
          else if (ratio <= 0.5) score += 8;
        }
      }

      return { item, score, exactSubtypeMatch, originalIndex };
    });

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.originalIndex - b.originalIndex;
  });

  const picked = scored.slice(0, limit);
  const exactMatchCount = picked.filter((entry) => entry.exactSubtypeMatch).length;
  const headingLabel =
    currentSubtype && exactMatchCount >= 2
      ? `비슷한 ${currentSubtype.label} 실매물`
      : "같은 품목의 다른 실매물";

  return {
    items: picked.map((entry) => entry.item),
    headingLabel,
    subtype: currentSubtype,
  };
}
