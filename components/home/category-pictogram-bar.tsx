// 파일 경로: components/home/category-pictogram-bar.tsx
"use client";

import React, { useCallback, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { trackEvent } from "../../lib/site";
import { Icon, ICON } from "../../lib/icons";
import { buildHomeGallerySearchHref } from "../../lib/home-showroom-filter";
import {
  SHOWROOM_CATEGORIES,
  computeRailDragScroll,
  getShowroomCategoryWarrantyLabel,
  matchesShowroomCategory,
  type PictogramKey,
  type ShowroomCategoryItem,
} from "../../lib/showroom-categories";

export {
  SHOWROOM_CATEGORIES,
  getShowroomCategoryWarrantyLabel,
  matchesShowroomCategory,
  type PictogramKey,
  type ShowroomCategoryItem,
};

export function CategoryPictogramBar({
  selectedKey = "all",
  onSelectCategory,
  categoryCounts,
  searchQuery = "",
  onSearchQueryChange,
  filteredCount,
  embedded = false,
}: {
  selectedKey?: PictogramKey;
  onSelectCategory?: (item: ShowroomCategoryItem) => void;
  categoryCounts?: Partial<Record<PictogramKey, number>>;
  searchQuery?: string;
  onSearchQueryChange?: (value: string) => void;
  onQuickKeywordSelect?: (keyword: string) => void;
  filteredCount?: number;
  embedded?: boolean;
}) {
  const railRef = useRef<HTMLDivElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const suppressClickRef = useRef(false);
  const momentumRafRef = useRef<number | null>(null);
  const dragCleanupRef = useRef<(() => void) | null>(null);

  const cancelMomentum = useCallback(() => {
    if (momentumRafRef.current !== null) {
      window.cancelAnimationFrame(momentumRafRef.current);
      momentumRafRef.current = null;
    }
  }, []);

  const setRailRef = useCallback(
    (node: HTMLDivElement | null) => {
      railRef.current = node;
      if (!node) {
        cancelMomentum();
        dragCleanupRef.current?.();
      }
    },
    [cancelMomentum]
  );

  const visibleItems = SHOWROOM_CATEGORIES;

  const selectedItem =
    SHOWROOM_CATEGORIES.find((c) => c.key === selectedKey) ||
    SHOWROOM_CATEGORIES[0];
  const trimmedSearch = searchQuery.trim();
  const selectedCount =
    trimmedSearch && typeof filteredCount === "number"
      ? filteredCount
      : typeof categoryCounts?.[selectedItem.key] === "number"
      ? categoryCounts[selectedItem.key]
      : categoryCounts?.all;
  const cardViewHref = buildHomeGallerySearchHref({
    baseHref: selectedItem.href || "/gallery",
    searchQuery: trimmedSearch,
    view: "card",
  });

  const handleRailMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    const el = railRef.current;
    if (!el) return;
    const maxScrollLeft = el.scrollWidth - el.clientWidth;
    if (maxScrollLeft <= 4) return;

    cancelMomentum();
    dragCleanupRef.current?.();

    const startX = e.clientX;
    const startScrollLeft = el.scrollLeft;
    let moved = false;
    let lastX = e.clientX;
    let lastTime = e.timeStamp;
    let velocityPxPerMs = 0;

    const handleMouseMove = (moveEv: MouseEvent) => {
      const currentMaxScroll = el.scrollWidth - el.clientWidth;
      const result = computeRailDragScroll({
        startX,
        currentX: moveEv.clientX,
        startScrollLeft,
        maxScrollLeft: currentMaxScroll,
      });

      const dt = Math.max(1, moveEv.timeStamp - lastTime);
      const instantVelocity = (lastX - moveEv.clientX) / dt;
      velocityPxPerMs = velocityPxPerMs * 0.5 + instantVelocity * 0.5;
      lastX = moveEv.clientX;
      lastTime = moveEv.timeStamp;

      if (!result.isDragging) return;

      if (!moved) {
        moved = true;
        suppressClickRef.current = true;
        el.style.scrollBehavior = "auto";
        setIsDragging(true);
      }

      moveEv.preventDefault();
      el.scrollLeft = result.nextScrollLeft;
    };

    const finishDrag = () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", finishDrag);
      window.removeEventListener("blur", finishDrag);
      dragCleanupRef.current = null;

      if (!moved) return;

      setIsDragging(false);

      window.requestAnimationFrame(() => {
        suppressClickRef.current = false;
      });

      let frameVelocity = velocityPxPerMs * 16;
      if (Math.abs(frameVelocity) > 1.2) {
        const glideStep = () => {
          const maxScroll = el.scrollWidth - el.clientWidth;
          const next = Math.min(
            maxScroll,
            Math.max(0, el.scrollLeft + frameVelocity)
          );
          el.scrollLeft = next;
          frameVelocity *= 0.91;

          const hitEdge = next <= 0 || next >= maxScroll;
          if (!hitEdge && Math.abs(frameVelocity) > 0.35) {
            momentumRafRef.current = window.requestAnimationFrame(glideStep);
          } else {
            momentumRafRef.current = null;
            el.style.scrollBehavior = "";
          }
        };
        momentumRafRef.current = window.requestAnimationFrame(glideStep);
      } else {
        el.style.scrollBehavior = "";
      }
    };

    dragCleanupRef.current = () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", finishDrag);
      window.removeEventListener("blur", finishDrag);
      el.style.scrollBehavior = "";
    };

    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", finishDrag);
    window.addEventListener("blur", finishDrag);
  };

  const handleRailClickCapture = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!suppressClickRef.current) return;
    e.preventDefault();
    e.stopPropagation();
    suppressClickRef.current = false;
  };

  const handleCategoryClick = (
    item: ShowroomCategoryItem,
    buttonEl?: HTMLButtonElement | null
  ) => {
    trackEvent("filter_gallery", {
      category: item.label,
      location: "top_pictogram_bar",
    });

    if (buttonEl && railRef.current) {
      const container = railRef.current;
      if (container.scrollWidth > container.clientWidth + 4) {
        buttonEl.scrollIntoView({
          behavior: "smooth",
          block: "nearest",
          inline: "center",
        });
      }
    }

    if (onSelectCategory) {
      onSelectCategory(item);
    }
  };

  const Wrapper = embedded ? "div" : "section";

  return (
    <Wrapper
      id="category-section"
      aria-label="취급 품목 및 쇼룸 카테고리"
      className={
        embedded
          ? "bg-white pt-14 pb-6 sm:pt-20 sm:pb-7"
          : "bg-white pt-14 pb-8 sm:pt-20 sm:pb-10"
      }
    >
      <div className="hb-container">
        {/* 1. 간결한 쇼룸 헤더 & 갤러리 바로가기 */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <p className="hb-eyebrow inline-flex items-center gap-2.5 mb-2">
              <span className="h-px w-5 bg-hb-brand" aria-hidden="true" />
              <span>실시간 보유 재고 · 카테고리 쇼룸</span>
            </p>
            <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
              <h2
                id={embedded ? "category-heading" : "featured-heading"}
                className="text-hb-2xl sm:text-hb-3xl font-extrabold text-hb-ink tracking-[-0.032em] leading-[1.18] break-keep [text-wrap:balance]"
              >
                {selectedItem.key === "all"
                  ? "찾으시는 품목을 선택해 보세요"
                  : selectedItem.label}
              </h2>
              {typeof selectedCount === "number" && (
                <span className="font-mono text-hb-xs sm:text-hb-sm font-bold text-hb-text-muted tabular-nums">
                  {trimmedSearch
                    ? `${selectedCount}건 검색됨`
                    : `${selectedCount}건 전시중`}
                </span>
              )}
              {(selectedItem.key !== "all" || trimmedSearch) &&
                onSelectCategory && (
                  <button
                    type="button"
                    onClick={() => {
                      onSelectCategory(SHOWROOM_CATEGORIES[0]);
                      onSearchQueryChange?.("");
                    }}
                    className="rounded text-hb-xs font-bold text-hb-brand-text hover:underline underline-offset-4 cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation]"
                  >
                    {trimmedSearch ? "검색 초기화" : "전체 보기"}
                  </button>
                )}
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0 text-hb-xs sm:text-hb-sm">
            <Link
              href={cardViewHref}
              className="inline-flex items-center gap-1 rounded font-bold text-hb-ink hover:text-hb-brand-text transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink"
            >
              <span>전체 갤러리 보기</span>
              <Icon d={ICON.right} className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* 2. 스퀘어 아키텍처 카테고리 레일 (스튜디오 스퀘어 플린스 썸네일) */}
        <div className="mt-6 sm:mt-8">
          <div
            ref={setRailRef}
            onMouseDown={handleRailMouseDown}
            onClickCapture={handleRailClickCapture}
            onDragStart={(e) => e.preventDefault()}
            data-dragging={isDragging ? "true" : "false"}
            className={`flex items-start gap-3 sm:gap-4 lg:gap-3.5 overflow-x-auto lg:overflow-visible [overscroll-behavior-x:contain] snap-x snap-mandatory scrollbar-none py-2 px-1 -mx-1 select-none lg:justify-between ${
              isDragging
                ? "scroll-auto cursor-grabbing"
                : "scroll-smooth cursor-pointer"
            }`}
          >
            {visibleItems.map((item) => {
              const isSelected = selectedItem.key === item.key;
              const count = categoryCounts?.[item.key];
              return (
                <button
                  key={item.key}
                  type="button"
                  aria-pressed={isSelected}
                  data-active={isSelected ? "true" : "false"}
                  onClick={(e) => handleCategoryClick(item, e.currentTarget)}
                  className={`group snap-start shrink-0 w-[96px] sm:w-[116px] lg:w-auto lg:flex-1 lg:max-w-[138px] flex flex-col items-center text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink focus-visible:ring-offset-4 rounded-lg py-1 [touch-action:manipulation] ${
                    isDragging ? "cursor-grabbing" : "cursor-pointer"
                  }`}
                >
                  {/* 정사각 스튜디오 썸네일: 아키텍처 플린스 프레임 + 상단/하단 활성 라인 */}
                  <span
                    className={`relative grid h-[84px] w-[84px] sm:h-[104px] sm:w-[104px] lg:h-[118px] lg:w-[118px] xl:h-[124px] xl:w-[124px] rounded-lg overflow-hidden bg-hb-canvas transition-[transform,box-shadow,border-color] duration-200 ${
                      isSelected
                        ? "ring-2 ring-hb-ink ring-offset-2 ring-offset-white"
                        : "border border-hb-border group-hover:border-hb-ink/40 group-hover:-translate-y-0.5"
                    }`}
                  >
                    <Image
                      src={item.imageSrc}
                      alt={item.imageAlt}
                      fill
                      draggable={false}
                      sizes="(max-width: 640px) 84px, (max-width: 1024px) 104px, 124px"
                      referrerPolicy="no-referrer"
                      className="object-cover transition-transform duration-300 group-hover:scale-[1.05]"
                    />
                    {isSelected && (
                      <span
                        aria-hidden="true"
                        className="absolute inset-x-0 bottom-0 h-[3px] bg-hb-brand"
                      />
                    )}
                  </span>

                  <span
                    className={`mt-2.5 block w-full text-hb-xs sm:text-hb-sm leading-snug tracking-tight truncate transition-colors ${
                      isSelected
                        ? "text-hb-brand-text"
                        : "text-hb-ink group-hover:text-hb-brand-text"
                    }`}
                  >
                    <strong className="font-bold">{item.label}</strong>
                  </span>
                  <span className="mt-0.5 block font-mono text-hb-xs text-hb-text-muted tabular-nums">
                    {typeof count === "number"
                      ? `${count}건`
                      : item.group === "biz"
                      ? "업소"
                      : "전체"}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </Wrapper>
  );
}
