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
          ? "bg-white pt-16 pb-6 sm:pt-24 sm:pb-8"
          : "bg-white pt-16 pb-8 sm:pt-24 sm:pb-10"
      }
    >
      <div className="hb-container">
        {/* 1. 정돈된 에디토리얼 쇼룸 헤더 & 갤러리 바로가기 */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <p className="text-hb-xs font-semibold tracking-[0.04em] text-hb-text-muted mb-2">
              실시간 보유 재고 · 카테고리 쇼룸
            </p>
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <h2
                id={embedded ? "category-heading" : "featured-heading"}
                className="text-hb-2xl sm:text-hb-3xl font-extrabold text-hb-ink tracking-[-0.032em] leading-[1.18] break-keep [text-wrap:balance]"
              >
                {selectedItem.key === "all"
                  ? "품목별 실매물 쇼룸"
                  : selectedItem.label}
              </h2>
              {typeof selectedCount === "number" && (
                <span className="text-hb-sm sm:text-hb-base font-semibold text-hb-text-muted tabular-nums">
                  {trimmedSearch
                    ? `검색 ${selectedCount}건`
                    : `${selectedCount}건`}
                </span>
              )}
              {trimmedSearch && onSelectCategory && (
                <button
                  type="button"
                  onClick={() => {
                    onSelectCategory(SHOWROOM_CATEGORIES[0]);
                    onSearchQueryChange?.("");
                  }}
                  className="rounded text-hb-xs font-semibold text-hb-brand-text hover:underline underline-offset-4 cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink focus-visible:ring-offset-2 [touch-action:manipulation]"
                >
                  검색 초기화
                </button>
              )}
            </div>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <Link
              href={cardViewHref}
              className="group inline-flex items-center gap-1.5 py-1 text-hb-xs sm:text-hb-sm font-semibold text-hb-ink hover:text-hb-brand-text transition-colors whitespace-nowrap rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink focus-visible:ring-offset-4 [touch-action:manipulation]"
            >
              <span className="border-b border-hb-ink/25 pb-0.5 transition-colors group-hover:border-hb-brand-text">
                전체 갤러리 보기
              </span>
              <Icon
                d={ICON.arrow}
                className="w-3.5 h-3.5 text-hb-text-muted transition-[transform,color] duration-200 group-hover:translate-x-0.5 group-hover:text-hb-brand-text"
              />
            </Link>
          </div>
        </div>

        {/* 2. 아키텍처 스튜디오 카테고리 쇼룸 레일 */}
        <div className="relative mt-7 sm:mt-9">
          <div
            ref={setRailRef}
            onMouseDown={handleRailMouseDown}
            onClickCapture={handleRailClickCapture}
            onDragStart={(e) => e.preventDefault()}
            data-dragging={isDragging ? "true" : "false"}
            className={`flex items-start gap-3.5 sm:gap-4 lg:grid lg:grid-cols-8 lg:gap-5 overflow-x-auto lg:overflow-visible [overscroll-behavior-x:contain] snap-x snap-mandatory scrollbar-none py-1 pl-1 pr-8 lg:px-0 -mx-1 lg:mx-0 select-none ${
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
                  className={`group snap-start shrink-0 w-[92px] sm:w-[112px] lg:w-full flex flex-col items-center text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink focus-visible:ring-offset-4 rounded-2xl py-1 [touch-action:manipulation] ${
                    isDragging ? "cursor-grabbing" : "cursor-pointer"
                  }`}
                >
                  {/* 정제된 스튜디오 플린스 타일 */}
                  <span
                    className={`hb-showroom-tile-stage relative block w-[86px] h-[86px] sm:w-[106px] sm:h-[106px] lg:w-full lg:h-auto lg:aspect-square rounded-2xl overflow-hidden hb-studio-backdrop transition-[transform,box-shadow] duration-200 ease-out group-active:scale-[0.97] after:pointer-events-none after:absolute after:inset-0 after:z-[2] after:rounded-2xl after:transition-shadow after:duration-200 ${
                      isSelected
                        ? "shadow-card-hover after:ring-1 after:ring-inset after:ring-hb-ink/35"
                        : "after:ring-1 after:ring-inset after:ring-black/5 group-hover:-translate-y-0.5 group-hover:shadow-card-hover group-hover:after:ring-hb-ink/15"
                    }`}
                  >
                    <Image
                      src={`${item.imageSrc}?v=2`}
                      alt={item.imageAlt}
                      fill
                      draggable={false}
                      sizes="(max-width: 640px) 86px, (max-width: 1024px) 106px, 144px"
                      referrerPolicy="no-referrer"
                      className={`hb-showroom-tile-img object-cover transition-[transform,opacity] duration-300 ease-out ${
                        isSelected
                          ? "scale-[1.03] opacity-100"
                          : "opacity-90 group-hover:opacity-100 group-hover:scale-[1.05]"
                      }`}
                    />
                  </span>

                  <span
                    className={`mt-3 block w-full text-hb-xs sm:text-hb-sm leading-snug tracking-[-0.018em] truncate transition-colors ${
                      isSelected
                        ? "font-bold text-hb-ink"
                        : "font-medium text-hb-text-secondary group-hover:text-hb-ink"
                    }`}
                  >
                    {item.label}
                  </span>
                  <span
                    className={`mt-0.5 block text-hb-xs leading-none tabular-nums transition-colors ${
                      isSelected
                        ? "font-semibold text-hb-brand-text"
                        : "font-normal text-hb-text-muted/80 group-hover:text-hb-text-muted"
                    }`}
                  >
                    {typeof count === "number"
                      ? `${count}건`
                      : item.group === "biz"
                      ? "업소"
                      : "전체"}
                  </span>
                  <span
                    aria-hidden="true"
                    className={`mt-2 block h-[2px] rounded-full transition-[width,opacity] duration-200 ${
                      isSelected
                        ? "w-6 bg-hb-ink opacity-100"
                        : "w-0 bg-hb-border-strong opacity-0 group-hover:w-4 group-hover:opacity-60"
                    }`}
                  />
                </button>
              );
            })}
          </div>

          {/* 모바일·태블릿 가로 스크롤 안내 우측 소프트 페이드 */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-white to-transparent lg:hidden"
          />
        </div>

        {/* 3. 세부 품목 선택 시 노출되는 절제된 검수·보증 요약 바 */}
        {selectedItem.key !== "all" && (
          <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-xl border border-hb-border/80 bg-hb-canvas/70 px-4 py-3 sm:px-5">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 min-w-0">
              <span className="inline-flex items-center gap-1.5 text-hb-xs font-bold text-hb-trust whitespace-nowrap shrink-0">
                <Icon d={ICON.shieldCheck} className="w-3.5 h-3.5 shrink-0" />
                <span>{getShowroomCategoryWarrantyLabel(selectedItem)}</span>
              </span>
              <span className="hidden sm:inline text-hb-border-strong" aria-hidden="true">
                ·
              </span>
              <p className="text-hb-xs sm:text-hb-sm font-medium text-hb-ink break-keep">
                {selectedItem.tagline}
              </p>
              <span className="hidden lg:inline text-hb-xs text-hb-text-muted">
                · {selectedItem.specPoint}
              </span>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              {onSelectCategory && (
                <button
                  type="button"
                  onClick={() => {
                    onSelectCategory(SHOWROOM_CATEGORIES[0]);
                    onSearchQueryChange?.("");
                  }}
                  className="text-hb-xs font-semibold text-hb-text-secondary hover:text-hb-ink transition-colors cursor-pointer whitespace-nowrap rounded py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink focus-visible:ring-offset-2 [touch-action:manipulation]"
                >
                  전체 보기
                </button>
              )}
              <Link
                href={cardViewHref}
                className="inline-flex h-8 items-center justify-center gap-1 rounded-lg bg-hb-ink px-3 text-hb-xs font-semibold text-white hover:bg-hb-navy-hover active:scale-[0.97] transition-[background-color,transform] duration-150 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink focus-visible:ring-offset-2 [touch-action:manipulation]"
              >
                <span>{selectedItem.label} 상세 필터</span>
                <Icon d={ICON.right} className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        )}
      </div>
    </Wrapper>
  );
}
