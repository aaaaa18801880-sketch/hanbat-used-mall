// 파일 경로: components/gallery/appliance-category-tiles.tsx
"use client";

import React from "react";
import {
  CATEGORIES_WITH_ALL,
  getApplianceSubTypeOptions,
  type ApplianceSubTypeOption,
} from "../../lib/gallery-filter";

interface ApplianceCategoryTilesProps {
  activeCategory: string;
  activeSubType: string;
  categoryCounts: Record<string, number>;
  subTypeCounts: Record<string, number>;
  onSelectCategory: (category: string) => void;
  onSelectSubType: (subType: string) => void;
}

/** 카테고리별 미니멀 라인아트 가전 일러스트 (1.5px 균일 스트로크, currentColor 연동) */
export function ApplianceCategoryIllustration({
  category,
  className = "w-10 h-10",
}: {
  category: string;
  className?: string;
}) {
  switch (category) {
    case "에어컨/냉난방기":
      return (
        <svg
          viewBox="0 0 48 48"
          fill="none"
          aria-hidden="true"
          className={className}
        >
          {/* 스탠드형 에어컨 타워 + 3연 원형 송풍구 */}
          <rect
            x="16"
            y="6"
            width="16"
            height="34"
            rx="2.5"
            stroke="currentColor"
            strokeWidth="1.6"
          />
          <circle cx="24" cy="13.5" r="3.2" stroke="currentColor" strokeWidth="1.4" />
          <circle cx="24" cy="21.5" r="3.2" stroke="currentColor" strokeWidth="1.4" />
          <circle cx="24" cy="29.5" r="3.2" stroke="currentColor" strokeWidth="1.4" />
          <path d="M13 40H35" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );

    case "냉장고":
      return (
        <svg
          viewBox="0 0 48 48"
          fill="none"
          aria-hidden="true"
          className={className}
        >
          {/* 4도어 양문형 냉장고 */}
          <rect
            x="12"
            y="6"
            width="24"
            height="35"
            rx="2.5"
            stroke="currentColor"
            strokeWidth="1.6"
          />
          <path d="M24 6V41" stroke="currentColor" strokeWidth="1.5" />
          <path d="M12 24.5H36" stroke="currentColor" strokeWidth="1.5" />
          <path d="M20.5 14V20" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M27.5 14V20" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M20.5 28.5V34" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M27.5 28.5V34" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );

    case "세탁기/건조기":
      return (
        <svg
          viewBox="0 0 48 48"
          fill="none"
          aria-hidden="true"
          className={className}
        >
          {/* 드럼 세탁기 */}
          <rect
            x="10"
            y="7"
            width="28"
            height="34"
            rx="2.5"
            stroke="currentColor"
            strokeWidth="1.6"
          />
          <path d="M10 14.5H38" stroke="currentColor" strokeWidth="1.4" />
          <circle cx="15" cy="10.8" r="1.2" fill="currentColor" />
          <circle cx="19" cy="10.8" r="1.2" fill="currentColor" />
          <rect x="29" y="9.5" width="5" height="2.6" rx="1" stroke="currentColor" strokeWidth="1.2" />
          <circle cx="24" cy="27.5" r="8.5" stroke="currentColor" strokeWidth="1.6" />
          <circle cx="24" cy="27.5" r="5" stroke="currentColor" strokeWidth="1.2" strokeDasharray="3 2.5" />
        </svg>
      );

    case "업소용기기":
      return (
        <svg
          viewBox="0 0 48 48"
          fill="none"
          aria-hidden="true"
          className={className}
        >
          {/* 업소용 45박스 스테인리스 4도어 냉장냉동고 */}
          <rect
            x="9"
            y="7"
            width="30"
            height="31"
            rx="2"
            stroke="currentColor"
            strokeWidth="1.6"
          />
          <path d="M9 13H39" stroke="currentColor" strokeWidth="1.4" />
          <path d="M24 13V38" stroke="currentColor" strokeWidth="1.4" />
          <path d="M9 25.5H39" stroke="currentColor" strokeWidth="1.4" />
          <path d="M15 9.8H21" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
          <path d="M29 9.8H33" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
          <path d="M13 38V41.5M35 38V41.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );

    case "기타":
      return (
        <svg
          viewBox="0 0 48 48"
          fill="none"
          aria-hidden="true"
          className={className}
        >
          {/* TV / 전자레인지 등 생활·주방 가전 */}
          <rect
            x="8"
            y="11"
            width="32"
            height="22"
            rx="2.5"
            stroke="currentColor"
            strokeWidth="1.6"
          />
          <rect
            x="12"
            y="15"
            width="18"
            height="14"
            rx="1.5"
            stroke="currentColor"
            strokeWidth="1.3"
          />
          <circle cx="34.5" cy="18.5" r="1.4" fill="currentColor" />
          <circle cx="34.5" cy="23" r="1.4" fill="currentColor" />
          <path d="M33 27.5H36" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M15 33V36.5M33 33V36.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );

    default:
      // 전체 매물 그리드 아이콘
      return (
        <svg
          viewBox="0 0 48 48"
          fill="none"
          aria-hidden="true"
          className={className}
        >
          <rect x="9" y="9" width="12.5" height="12.5" rx="2.5" stroke="currentColor" strokeWidth="1.6" />
          <rect x="26.5" y="9" width="12.5" height="12.5" rx="2.5" stroke="currentColor" strokeWidth="1.6" />
          <rect x="9" y="26.5" width="12.5" height="12.5" rx="2.5" stroke="currentColor" strokeWidth="1.6" />
          <rect x="26.5" y="26.5" width="12.5" height="12.5" rx="2.5" stroke="currentColor" strokeWidth="1.6" />
        </svg>
      );
  }
}

/** 세부 유형별 라인아트 가전 일러스트 */
function SubTypeIllustration({
  iconKey,
  className = "w-9 h-9",
}: {
  iconKey: ApplianceSubTypeOption["iconKey"];
  className?: string;
}) {
  switch (iconKey) {
    case "ac_cooling":
      return (
        <svg viewBox="0 0 48 48" fill="none" aria-hidden="true" className={className}>
          <rect x="17" y="6" width="14" height="33" rx="2" stroke="currentColor" strokeWidth="1.6" />
          <circle cx="24" cy="13.5" r="3" stroke="currentColor" strokeWidth="1.4" />
          <circle cx="24" cy="21" r="3" stroke="currentColor" strokeWidth="1.4" />
          <circle cx="24" cy="28.5" r="3" stroke="currentColor" strokeWidth="1.4" />
          <path d="M14 39.5H34" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case "ac_heat_cool":
      return (
        <svg viewBox="0 0 48 48" fill="none" aria-hidden="true" className={className}>
          {/* 상부 그릴형 업소/가정용 냉난방기 */}
          <rect x="15" y="6" width="18" height="34" rx="2.5" stroke="currentColor" strokeWidth="1.6" />
          <path d="M19 11H29M19 14H29M19 17H29" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
          <rect x="20.5" y="22" width="7" height="2.8" rx="0.8" stroke="currentColor" strokeWidth="1.3" />
          <path d="M19 31.5H29M19 35H29" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
          <path d="M13 40.5H35" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case "ac_stand":
      return (
        <svg viewBox="0 0 48 48" fill="none" aria-hidden="true" className={className}>
          <rect x="16" y="7" width="16" height="33" rx="3" stroke="currentColor" strokeWidth="1.6" />
          <circle cx="24" cy="16" r="4.2" stroke="currentColor" strokeWidth="1.4" />
          <path d="M20 27H28" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M22 31H26" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
    case "ac_wall":
      return (
        <svg viewBox="0 0 48 48" fill="none" aria-hidden="true" className={className}>
          {/* 벽걸이 실내기 + 바람 흐름 */}
          <rect x="7" y="13" width="34" height="13" rx="2.5" stroke="currentColor" strokeWidth="1.6" />
          <path d="M11 22H37" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
          <path d="M31 17.5H36" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
          <path d="M16 30.5L14 35M24 30.5V35.5M32 30.5L34 35" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      );
    case "ac_ceiling":
      return (
        <svg viewBox="0 0 48 48" fill="none" aria-hidden="true" className={className}>
          {/* 4-Way 천장형 카세트 */}
          <rect x="9" y="9" width="30" height="30" rx="3" stroke="currentColor" strokeWidth="1.6" />
          <rect x="16" y="16" width="16" height="16" rx="1.5" stroke="currentColor" strokeWidth="1.4" />
          <path d="M16 12.5H32M16 35.5H32M12.5 16V32M35.5 16V32" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      );
    case "fridge_4door":
      return <ApplianceCategoryIllustration category="냉장고" className={className} />;
    case "fridge_general":
      return (
        <svg viewBox="0 0 48 48" fill="none" aria-hidden="true" className={className}>
          {/* 2도어 일반/원룸 냉장고 */}
          <rect x="15" y="7" width="18" height="34" rx="2.5" stroke="currentColor" strokeWidth="1.6" />
          <path d="M15 19H33" stroke="currentColor" strokeWidth="1.5" />
          <path d="M19 12V15.5M19 23V29" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    case "fridge_kimchi":
      return (
        <svg viewBox="0 0 48 48" fill="none" aria-hidden="true" className={className}>
          {/* 3단 스탠드 김치냉장고 */}
          <rect x="13" y="6" width="22" height="35" rx="2.5" stroke="currentColor" strokeWidth="1.6" />
          <path d="M13 21H35M13 31H35" stroke="currentColor" strokeWidth="1.5" />
          <path d="M24 6V21" stroke="currentColor" strokeWidth="1.4" />
          <path d="M20 26H28M20 36H28" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
    case "washer_drum":
      return <ApplianceCategoryIllustration category="세탁기/건조기" className={className} />;
    case "washer_top":
      return (
        <svg viewBox="0 0 48 48" fill="none" aria-hidden="true" className={className}>
          {/* 통돌이 일반세탁기 */}
          <rect x="12" y="10" width="24" height="31" rx="2.5" stroke="currentColor" strokeWidth="1.6" />
          <path d="M12 16H36" stroke="currentColor" strokeWidth="1.5" />
          <path d="M15 10L17 7H31L33 10" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
          <rect x="17" y="21" width="14" height="10" rx="1.5" stroke="currentColor" strokeWidth="1.3" />
        </svg>
      );
    case "washer_dryer":
      return (
        <svg viewBox="0 0 48 48" fill="none" aria-hidden="true" className={className}>
          {/* 건조기 / 워시타워 */}
          <rect x="13" y="5.5" width="22" height="37" rx="2.5" stroke="currentColor" strokeWidth="1.6" />
          <path d="M13 24H35" stroke="currentColor" strokeWidth="1.5" />
          <circle cx="24" cy="14.8" r="5.3" stroke="currentColor" strokeWidth="1.5" />
          <circle cx="24" cy="33.2" r="5.3" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      );
    case "biz_fridge":
      return <ApplianceCategoryIllustration category="업소용기기" className={className} />;
    case "biz_showcase":
      return (
        <svg viewBox="0 0 48 48" fill="none" aria-hidden="true" className={className}>
          {/* 유리 도어 쇼케이스 */}
          <rect x="11" y="7" width="26" height="33" rx="2.2" stroke="currentColor" strokeWidth="1.6" />
          <rect x="14.5" y="10.5" width="19" height="22" rx="1.2" stroke="currentColor" strokeWidth="1.3" />
          <path d="M15 18H33M15 25H33" stroke="currentColor" strokeWidth="1.3" />
          <path d="M14 40V42M34 40V42" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case "biz_kitchen":
      return (
        <svg viewBox="0 0 48 48" fill="none" aria-hidden="true" className={className}>
          {/* 제빙기 / 업소용 주방 기기 */}
          <rect x="12" y="8" width="24" height="31" rx="2.2" stroke="currentColor" strokeWidth="1.6" />
          <path d="M12 19H36" stroke="currentColor" strokeWidth="1.5" />
          <path d="M16 13.5H28" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          <rect x="17" y="24" width="14" height="9" rx="1.5" stroke="currentColor" strokeWidth="1.3" />
          <path d="M15 39V41.5M33 39V41.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    default:
      return <ApplianceCategoryIllustration category="전체" className={className} />;
  }
}

const SHORT_CATEGORY_LABELS: Record<string, string> = {
  전체: "전체",
  "에어컨/냉난방기": "에어컨·냉난방",
  냉장고: "냉장고",
  "세탁기/건조기": "세탁기·건조기",
  업소용기기: "업소용 기기",
  기타: "기타 가전",
};

/**
 * 판매 제품 상단 가전 라인아트 이미지 타일 탐색 바.
 * - 1단: 주요 품목(전체/에어컨·냉난방/냉장고/세탁기·건조기/업소용/기타)을 직관적인 아이콘 카드로 선택
 * - 2단: 품목 선택 시 세부 유형(예: 냉방기·냉난방기·스탠드·벽걸이·천장형)을 이미지 카드로 즉시 필터링
 */
export function ApplianceCategoryTiles({
  activeCategory,
  activeSubType,
  categoryCounts,
  subTypeCounts,
  onSelectCategory,
  onSelectSubType,
}: ApplianceCategoryTilesProps) {
  const subTypeOptions = getApplianceSubTypeOptions(activeCategory);

  return (
    <section
      aria-label="가전 품목별 시각 탐색"
      className="mb-5 sm:mb-7 rounded-2xl border border-hb-border-warm bg-white px-3.5 py-4 sm:px-6 sm:py-5 shadow-2xs"
    >
      {/* 1단: 주요 품목 이미지 타일 */}
      <div
        role="tablist"
        aria-label="주요 가전 품목 선택"
        className="flex items-stretch justify-start sm:justify-center gap-2 sm:gap-3 overflow-x-auto scrollbar-none pb-0.5"
      >
        {CATEGORIES_WITH_ALL.map((cat) => {
          const isActive = activeCategory === cat;
          const count = categoryCounts[cat] ?? 0;
          const shortLabel = SHORT_CATEGORY_LABELS[cat] ?? cat;

          return (
            <button
              key={cat}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onSelectCategory(cat)}
              className={`group flex flex-col items-center justify-center min-w-[84px] sm:min-w-[116px] rounded-2xl px-3 py-3 sm:px-4 sm:py-3.5 transition-all duration-150 shrink-0 cursor-pointer [touch-action:manipulation] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink focus-visible:ring-offset-2 ${
                isActive
                  ? "bg-hb-ink text-white shadow-md"
                  : "bg-transparent text-hb-ink hover:bg-hb-canvas"
              }`}
            >
              <ApplianceCategoryIllustration
                category={cat}
                className={`w-9 h-9 sm:w-11 sm:h-11 transition-colors ${
                  isActive
                    ? "text-white"
                    : "text-hb-text-muted group-hover:text-hb-ink"
                }`}
              />
              <span className="mt-2 text-hb-xs sm:text-hb-sm font-bold tracking-[-0.02em] whitespace-nowrap leading-tight">
                {shortLabel}
              </span>
              <span
                className={`mt-0.5 font-mono text-hb-xs tabular-nums leading-none ${
                  isActive ? "text-white/75" : "text-hb-text-muted"
                }`}
              >
                {count}건
              </span>
            </button>
          );
        })}
      </div>

      {/* 2단: 세부 유형 이미지 타일 (품목 선택 시 노출 — 냉방기 / 냉난방기 등) */}
      {subTypeOptions.length > 0 && (
        <div className="mt-4 border-t border-hb-border-warm pt-4">
          <div
            role="tablist"
            aria-label={`${activeCategory} 세부 유형 선택`}
            className="flex items-stretch justify-start sm:justify-center gap-2 sm:gap-3 overflow-x-auto scrollbar-none pb-0.5"
          >
            {subTypeOptions.map((opt) => {
              const isSelected = activeSubType === opt.value;
              const count = subTypeCounts[opt.value] ?? 0;

              return (
                <button
                  key={opt.value}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => onSelectSubType(opt.value)}
                  className={`group flex flex-col items-center justify-center min-w-[78px] sm:min-w-[104px] rounded-2xl px-3 py-2.5 sm:px-3.5 sm:py-3 transition-all duration-150 shrink-0 cursor-pointer [touch-action:manipulation] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink focus-visible:ring-offset-2 ${
                    isSelected
                      ? "bg-hb-ink text-white shadow-sm"
                      : "bg-hb-canvas/70 text-hb-ink hover:bg-hb-warm"
                  }`}
                >
                  <SubTypeIllustration
                    iconKey={opt.iconKey}
                    className={`w-8 h-8 sm:w-9 sm:h-9 transition-colors ${
                      isSelected
                        ? "text-white"
                        : "text-hb-text-muted group-hover:text-hb-ink"
                    }`}
                  />
                  <span className="mt-1.5 text-hb-xs font-bold tracking-[-0.02em] whitespace-nowrap leading-tight">
                    {opt.label}
                  </span>
                  <span
                    className={`mt-0.5 font-mono text-hb-xs tabular-nums leading-none ${
                      isSelected ? "text-white/75" : "text-hb-text-muted"
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
