// 파일 경로: components/gallery/appliance-category-tiles.tsx
"use client";

import React from "react";
import {
  CATEGORIES_WITH_ALL,
  getApplianceSubTypeOptions,
} from "../../lib/gallery-filter";
import { UNIFIED_CATEGORY_THUMBNAILS } from "../../lib/showroom-categories";

interface ApplianceCategoryTilesProps {
  activeCategory: string;
  activeSubType: string;
  categoryCounts: Record<string, number>;
  subTypeCounts: Record<string, number>;
  onSelectCategory: (category: string) => void;
  onSelectSubType: (subType: string) => void;
  className?: string;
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

const SHORT_CATEGORY_LABELS: Record<string, string> = {
  전체: "전체",
  "에어컨/냉난방기": "에어컨/냉난방기",
  냉장고: "냉장고",
  "세탁기/건조기": "세탁기/건조기",
  업소용기기: "업소용기기",
  기타: "TV·소형·기타",
};

/**
 * 판매 제품 상단 쇼룸 실사 썸네일 카테고리 셸프.
 * - 1단: 정사각 스튜디오 라운드 타일(rounded-xl)로 직관 탐색
 * - 2단: 품목 선택 시 세부 유형(냉방기·냉난방기·스탠드·벽걸이·천장형 등)을 깔끔한 캡슐 버튼으로 즉시 필터링
 */
export function ApplianceCategoryTiles({
  activeCategory,
  activeSubType,
  categoryCounts,
  subTypeCounts,
  onSelectCategory,
  onSelectSubType,
  className = "",
}: ApplianceCategoryTilesProps) {
  const subTypeOptions = getApplianceSubTypeOptions(activeCategory);

  return (
    <section
      aria-label="가전 품목별 시각 탐색"
      className={`mb-5 sm:mb-6 ${className}`}
    >
      {/* 1단: 스튜디오 정사각 타일 품목 셸프 */}
      <div
        role="tablist"
        aria-label="주요 가전 품목 선택"
        className="grid grid-cols-3 gap-2 sm:flex sm:items-start sm:justify-center sm:gap-5 sm:overflow-x-auto scrollbar-none py-1 px-0.5"
      >
        {CATEGORIES_WITH_ALL.map((cat) => {
          const isActive = activeCategory === cat;
          const count = categoryCounts[cat] ?? 0;
          const shortLabel = SHORT_CATEGORY_LABELS[cat] ?? cat;
          const thumb = UNIFIED_CATEGORY_THUMBNAILS[cat];

          return (
            <button
              key={cat}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onSelectCategory(cat)}
              className="group flex flex-col items-center min-w-0 sm:shrink-0 sm:min-w-[88px] cursor-pointer [touch-action:manipulation] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink focus-visible:ring-offset-2 rounded-xl py-0.5"
            >
              <span
                className={`relative block w-14 h-14 sm:w-20 sm:h-20 rounded-xl overflow-hidden bg-hb-canvas border transition-[transform,border-color,box-shadow] duration-200 ${
                  isActive
                    ? "border-transparent ring-2 ring-hb-ink ring-offset-2 ring-offset-hb-canvas shadow-card"
                    : "border-hb-border/80 shadow-2xs group-hover:-translate-y-0.5 group-hover:border-hb-border-strong group-hover:shadow-card"
                }`}
              >
                {thumb ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={thumb.src}
                    alt={thumb.alt}
                    width={160}
                    height={160}
                    loading="eager"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover object-center"
                  />
                ) : (
                  <span className="flex w-full h-full items-center justify-center bg-white">
                    <ApplianceCategoryIllustration
                      category={cat}
                      className="w-8 h-8 sm:w-9 sm:h-9 text-hb-text-muted"
                    />
                  </span>
                )}
              </span>

              <span
                className={`mt-1.5 sm:mt-2 text-hb-xs tracking-[-0.015em] whitespace-nowrap leading-tight transition-colors ${
                  isActive
                    ? "font-semibold text-hb-ink"
                    : "font-medium text-hb-text-secondary group-hover:text-hb-ink"
                }`}
              >
                {shortLabel}
              </span>
              <span
                className={`mt-0.5 text-hb-xs tabular-nums leading-none ${
                  isActive
                    ? "font-semibold text-hb-brand-text"
                    : "text-hb-text-muted"
                }`}
              >
                {count}건
              </span>
            </button>
          );
        })}
      </div>

      {/* 2단: 세부 유형 필터 바 (캡슐형 통일 버튼) */}
      {subTypeOptions.length > 0 && (
        <div className="mt-3.5">
          <div
            role="tablist"
            aria-label={`${SHORT_CATEGORY_LABELS[activeCategory] ?? activeCategory} 세부 유형 선택`}
            className="flex flex-wrap items-center justify-start sm:justify-center gap-1.5 pb-0.5"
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
                  className={`inline-flex items-center gap-1.5 min-h-[34px] rounded-full px-3 sm:px-3.5 py-1.5 text-hb-xs whitespace-nowrap shrink-0 transition-[background-color,border-color,color,transform] duration-150 cursor-pointer [touch-action:manipulation] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink focus-visible:ring-offset-2 active:scale-[0.98] ${
                    isSelected
                      ? "bg-hb-ink text-white border border-hb-ink font-semibold shadow-2xs"
                      : "bg-white text-hb-text-secondary border border-hb-border font-medium hover:border-hb-border-strong hover:text-hb-ink"
                  }`}
                >
                  <span>{opt.label}</span>
                  <span
                    className={`text-hb-xs tabular-nums ${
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
