// 파일 경로: components/products/product-detail-nav.tsx
"use client";

import React, { useEffect, useRef, useState } from "react";
import { Icon, ICON } from "../../lib/icons";
import {
  STORE,
  telHref,
  trackEvent,
  triggerQuickInquiry,
} from "../../lib/site";

export interface ProductDetailSectionLink {
  id: string;
  label: string;
}

export interface ProductStickyDockContext {
  id: string;
  shortTitle: string;
  fullTitle: string;
  category: string;
  price: number | null;
  status: string | null;
  modelName: string | null;
  sold: boolean;
}

/**
 * 제품 상세 페이지 Sticky 섹션 바로가기 + 스크롤 미니 상담 바.
 * - 히어로 하단에 고정되며, 스크롤 위치에 맞춰 하단 언더라인 활성 탭을 동기화합니다.
 * - 히어로를 지나 본문 탐색 시 우측에 절제된 전화 링크와 단일 간편 견적 버튼을 노출합니다.
 */
export function ProductDetailNav({
  sections,
  productContext,
  className = "",
}: {
  sections: readonly ProductDetailSectionLink[];
  productContext?: ProductStickyDockContext;
  className?: string;
}) {
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const [isDocked, setIsDocked] = useState(false);
  const [activeId, setActiveId] = useState<string>(sections[0]?.id ?? "");

  // 히어로 통과 여부 감지 (우측 미니 상담 액션 표시 전환용 — 레이아웃 시프트 없음)
  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsDocked(!entry.isIntersecting && entry.boundingClientRect.top < 80);
      },
      { rootMargin: "-68px 0px 0px 0px", threshold: 0 }
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, []);

  // 현재 상단에 가장 가까운 섹션 활성 동기화
  useEffect(() => {
    if (sections.length === 0) return;

    const sectionEls = sections
      .map((s) => document.getElementById(s.id))
      .filter((el): el is HTMLElement => Boolean(el));

    if (sectionEls.length === 0) return;

    const syncFromScroll = () => {
      const anchorY = 165;
      let currentId = sectionEls[0].id;
      for (const el of sectionEls) {
        if (el.getBoundingClientRect().top <= anchorY) {
          currentId = el.id;
        }
      }
      setActiveId((prev) => (prev === currentId ? prev : currentId));
    };

    syncFromScroll();
    window.addEventListener("scroll", syncFromScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", syncFromScroll);
    };
  }, [sections]);

  if (sections.length === 0) return null;

  const handleOpenQuickInquiry = () => {
    if (!productContext) return;
    trackEvent("begin_buy_inquiry", {
      location: "product_detail_sticky_dock",
      product_id: productContext.id,
    });
    triggerQuickInquiry({
      type:
        productContext.category === "업소용기기"
          ? "대량·업소용 상담"
          : "구매 문의",
      productId: productContext.id,
      productTitle: productContext.fullTitle,
      modelName: productContext.modelName || undefined,
      category: productContext.category,
    });
  };

  return (
    <>
      <div
        ref={sentinelRef}
        aria-hidden="true"
        className={`h-px w-full ${className}`.trim()}
      />
      <div
        className={`sticky top-14 sm:top-16 z-20 -mx-4 px-4 sm:mx-0 sm:px-6 border-b border-hb-border bg-white/95 backdrop-blur-md transition-shadow duration-200 ${
          isDocked ? "shadow-xs" : "sm:rounded-xl"
        }`}
      >
        <div className="flex h-12 items-center justify-between gap-4">
          {/* 좌측 섹션 이동 탭 (크리스프 언더라인 스타일) */}
          <nav
            aria-label="제품 상세 섹션 이동"
            className="flex h-full items-center gap-5 sm:gap-7 overflow-x-auto scrollbar-none min-w-0"
          >
            {sections.map((section) => {
              const isActive = activeId === section.id;
              return (
                <a
                  key={section.id}
                  href={`#${section.id}`}
                  onClick={() => setActiveId(section.id)}
                  aria-current={isActive ? "true" : undefined}
                  className={`inline-flex h-full shrink-0 items-center border-b-2 text-hb-xs sm:text-hb-sm transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-hb-ink ${
                    isActive
                      ? "border-hb-ink font-semibold text-hb-ink"
                      : "border-transparent font-medium text-hb-text-muted hover:text-hb-ink"
                  }`}
                >
                  {section.label}
                </a>
              );
            })}
          </nav>

          {/* 우측 절제된 상담 액션 (데스크톱에서 히어로 통과 시 활성화) */}
          {productContext && (
            <div
              className={`hidden md:flex items-center gap-4 shrink-0 transition-opacity duration-200 ${
                isDocked
                  ? "opacity-100 pointer-events-auto"
                  : "opacity-0 pointer-events-none"
              }`}
              aria-hidden={!isDocked}
            >
              <span className="hidden xl:inline-block max-w-[220px] truncate text-hb-xs font-medium text-hb-text-muted">
                {productContext.shortTitle}
              </span>
              <a
                href={telHref(STORE.tel)}
                tabIndex={isDocked ? 0 : -1}
                className="inline-flex items-center gap-1.5 text-hb-xs font-medium text-hb-text-secondary hover:text-hb-ink transition-colors tabular-nums whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink rounded"
              >
                <Icon
                  d={ICON.phone}
                  className="h-3.5 w-3.5 text-hb-text-muted shrink-0"
                />
                <span>{STORE.tel}</span>
              </a>
              <button
                type="button"
                tabIndex={isDocked ? 0 : -1}
                onClick={handleOpenQuickInquiry}
                className="hb-btn-primary h-8 px-3.5 text-hb-xs font-semibold cursor-pointer whitespace-nowrap"
              >
                <span>
                  {productContext.sold ? "유사매물 문의" : "간편 견적"}
                </span>
              </button>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
