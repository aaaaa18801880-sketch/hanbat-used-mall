// 파일 경로: components/gallery/appliance-category-tiles.tsx
"use client";

import React from "react";
import Image from "next/image";
import {
  CATEGORIES_WITH_ALL,
  getApplianceSubTypeOptions,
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

const SHORT_CATEGORY_LABELS: Record<string, string> = {
  전체: "전체 실매물",
  "에어컨/냉난방기": "에어컨·냉난방",
  냉장고: "냉장고·김치",
  "세탁기/건조기": "세탁기·건조기",
  업소용기기: "업소용 설비",
  기타: "TV·소형가전",
};

const CATEGORY_STUDIO_THUMBNAILS: Record<string, { src: string; alt: string }> = {
  전체: {
    src: "/images/showroom/all.jpg",
    alt: "에어컨·냉장고·세탁기 전 품목 스튜디오 대표 이미지",
  },
  "에어컨/냉난방기": {
    src: "/images/showroom/aircon.jpg",
    alt: "스탠드 및 벽걸이 인버터 에어컨 스튜디오 이미지",
  },
  냉장고: {
    src: "/images/showroom/fridge.jpg",
    alt: "4도어 프렌치 냉장고 스튜디오 이미지",
  },
  "세탁기/건조기": {
    src: "/images/showroom/washer.jpg",
    alt: "드럼 세탁기 스튜디오 이미지",
  },
  업소용기기: {
    src: "/images/showroom/biz-fridge.jpg",
    alt: "업소용 45박스 스텐 4도어 냉장고 스튜디오 이미지",
  },
  기타: {
    src: "/images/showroom/small.jpg",
    alt: "TV와 전자레인지 소형가전 스튜디오 이미지",
  },
};

/**
 * 판매 제품 상단 쇼룸 스튜디오 썸네일 카테고리 셸프.
 * - 1단: 주요 품목을 원형 스튜디오 실사 썸네일로 직관 탐색 (메인 S3 쇼룸과 시각 톤 통일)
 * - 2단: 품목 선택 시 세부 유형(냉방기·냉난방기·스탠드·벽걸이·천장형 등)을 깔끔한 세그먼트 버튼으로 즉시 필터링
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
      className="mb-6 sm:mb-8 pb-5 sm:pb-6 border-b border-hb-border"
    >
      {/* 1단: 스튜디오 정사각 썸네일 품목 셸프 (메인 쇼룸과 동일 스위스 규격) */}
      <div
        role="tablist"
        aria-label="주요 가전 품목 선택"
        className="flex items-start justify-start sm:justify-center gap-3.5 sm:gap-5 lg:gap-7 overflow-x-auto scrollbar-none py-1.5 px-1"
      >
        {CATEGORIES_WITH_ALL.map((cat) => {
          const isActive = activeCategory === cat;
          const count = categoryCounts[cat] ?? 0;
          const shortLabel = SHORT_CATEGORY_LABELS[cat] ?? cat;
          const thumb = CATEGORY_STUDIO_THUMBNAILS[cat];

          return (
            <button
              key={cat}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onSelectCategory(cat)}
              className="group flex flex-col items-center shrink-0 min-w-[84px] sm:min-w-[100px] cursor-pointer [touch-action:manipulation] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink focus-visible:ring-offset-2 rounded-md py-0.5"
            >
              <span
                className={`relative block w-20 h-20 sm:w-[92px] sm:h-[92px] rounded-md overflow-hidden bg-white border transition-[transform,border-color,box-shadow] duration-200 ${
                  isActive
                    ? "border-hb-ink shadow-card"
                    : "border-hb-border group-hover:-translate-y-0.5 group-hover:border-hb-border-strong group-hover:shadow-card-hover"
                }`}
              >
                {thumb ? (
                  <Image
                    src={thumb.src}
                    alt={thumb.alt}
                    fill
                    sizes="(max-width: 640px) 80px, 92px"
                    loading="eager"
                    referrerPolicy="no-referrer"
                    className="object-cover transition-transform duration-300 ease-out group-hover:scale-[1.04]"
                  />
                ) : (
                  <span className="flex w-full h-full items-center justify-center">
                    <ApplianceCategoryIllustration
                      category={cat}
                      className="w-10 h-10 text-hb-text-muted"
                    />
                  </span>
                )}
              </span>

              <span
                className={`mt-2.5 text-hb-xs sm:text-hb-sm font-bold tracking-[-0.018em] whitespace-nowrap leading-tight transition-colors ${
                  isActive
                    ? "text-hb-ink"
                    : "text-hb-text-secondary group-hover:text-hb-ink"
                }`}
              >
                {shortLabel}
              </span>
              <span
                className={`mt-0.5 font-mono text-hb-xs tabular-nums leading-none ${
                  isActive
                    ? "font-bold text-hb-brand-text"
                    : "text-hb-text-muted"
                }`}
              >
                {count}건
              </span>
              <span
                aria-hidden="true"
                className={`mt-1.5 block h-[2px] transition-[width,opacity] duration-200 ${
                  isActive
                    ? "w-6 bg-hb-orange opacity-100"
                    : "w-0 bg-hb-border-strong opacity-0 group-hover:w-4 group-hover:opacity-60"
                }`}
              />
            </button>
          );
        })}
      </div>

      {/* 2단: 세부 유형 필터 바 (스위스 4px 각 세그먼트 버튼) */}
      {subTypeOptions.length > 0 && (
        <div className="mt-4 pt-4 border-t border-hb-border">
          <div
            role="tablist"
            aria-label={`${activeCategory} 세부 유형 선택`}
            className="flex items-center justify-start sm:justify-center gap-1.5 overflow-x-auto scrollbar-none pb-0.5"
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
                  className={`inline-flex items-center gap-1.5 min-h-[36px] rounded px-3.5 py-1.5 text-hb-xs sm:text-hb-sm font-semibold whitespace-nowrap shrink-0 transition-[background-color,border-color,color,transform] duration-150 cursor-pointer [touch-action:manipulation] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink focus-visible:ring-offset-2 active:scale-[0.98] ${
                    isSelected
                      ? "bg-hb-ink text-white border border-hb-ink"
                      : "bg-hb-canvas text-hb-text-secondary border border-hb-border hover:border-hb-border-strong hover:text-hb-ink"
                  }`}
                >
                  <span>{opt.label}</span>
                  <span
                    className={`font-mono text-hb-xs tabular-nums ${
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
