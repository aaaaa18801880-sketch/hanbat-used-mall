// 파일 경로: components/products/product-detail-nav.tsx
"use client";

import React, { useEffect, useRef, useState } from "react";
import { Icon, ICON } from "../../lib/icons";
import {
  STORE,
  buildProductInquirySmsBody,
  telHref,
  trackEvent,
  triggerQuickInquiry,
} from "../../lib/site";
import { copyTextAndOpenKakao } from "../../lib/ui";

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
 * 풀와이드 제품 상세 페이지 Sticky 섹션 바로가기 + 스크롤 미니 상담 바.
 * - 히어로 하단에 고정되며, 사용자가 히어로를 지나 아래 상세를 탐색할 때 우측에 컴팩트한
 *   전화·카카오톡·간편 견적 버튼을 노출해 우측 빈 여백 없이 전환 동선을 유지합니다.
 * - Chrome/Edge 140+는 CSS `scroll-target-group: auto`를 사용하고 미지원 브라우저는
 *   `IntersectionObserver`로 `.target-current`와 `aria-current="true"`를 동기화합니다.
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
  const navRef = useRef<HTMLElement | null>(null);
  const [isDocked, setIsDocked] = useState(false);

  // 히어로 통과 여부 감지 (우측 미니 상담 버튼 표시 전환용 — 레이아웃 시프트 없음)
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

  // 현재 상단에 가장 가까운 섹션 활성 동기화 (스크롤 위치와 활성 탭 오차 방지)
  useEffect(() => {
    const navEl = navRef.current;
    if (!navEl || sections.length === 0) return;

    const links = Array.from(
      navEl.querySelectorAll<HTMLAnchorElement>("a[href^='#']")
    );
    if (links.length === 0) return;

    const setActiveLink = (activeHref: string) => {
      links.forEach((link) => {
        const isActive = link.getAttribute("href") === activeHref;
        link.classList.toggle("target-current", isActive);
        if (isActive) {
          link.setAttribute("aria-current", "true");
        } else {
          link.removeAttribute("aria-current");
        }
      });
    };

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
      setActiveLink(`#${currentId}`);
    };

    syncFromScroll();
    window.addEventListener("scroll", syncFromScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", syncFromScroll);
    };
  }, [sections]);

  if (sections.length === 0) return null;

  const smsBody = productContext
    ? buildProductInquirySmsBody({
        id: productContext.id,
        title: productContext.fullTitle,
        category: productContext.category,
        price: productContext.price,
        status: productContext.status,
        modelName: productContext.modelName,
      })
    : "";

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
      <div className="sticky top-14 sm:top-16 z-20 py-2.5 bg-hb-canvas/90 backdrop-blur-sm">
        <div
          className={`flex items-center justify-between gap-3 rounded-full border bg-white px-2 py-1.5 transition-[box-shadow,border-color] duration-200 ${
            isDocked
              ? "border-hb-border-strong shadow-card-hover"
              : "border-hb-border shadow-2xs"
          }`}
        >
          {/* 좌측 섹션 이동 탭 */}
          <nav
            ref={navRef}
            aria-label="제품 상세 섹션 이동"
            className="hb-pdp-scrollspy flex items-center gap-1 overflow-x-auto no-scrollbar min-w-0"
          >
            {sections.map((section) => (
              <a
                key={section.id}
                href={`#${section.id}`}
                className="inline-flex h-8 shrink-0 items-center justify-center rounded-full px-3.5 text-hb-xs sm:text-hb-sm font-semibold text-hb-text-secondary transition-colors hover:bg-hb-canvas hover:text-hb-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink"
              >
                {section.label}
              </a>
            ))}
          </nav>

          {/* 우측 미니 상담 바 (데스크톱에서 히어로 통과 시 활성화) */}
          {productContext && (
            <div
              className={`hidden md:flex items-center gap-2 shrink-0 pr-1 transition-opacity duration-200 ${
                isDocked
                  ? "opacity-100 pointer-events-auto"
                  : "opacity-0 pointer-events-none"
              }`}
              aria-hidden={!isDocked}
            >
              <span className="hidden xl:inline-block max-w-[240px] truncate text-hb-xs font-bold text-hb-ink pr-1">
                {productContext.shortTitle}
              </span>
              <a
                href={telHref(STORE.tel)}
                tabIndex={isDocked ? 0 : -1}
                className="inline-flex h-8 items-center gap-1.5 rounded-full bg-hb-ink hover:bg-hb-navy-hover px-3 text-hb-xs font-bold text-white transition-colors tabular-nums whitespace-nowrap"
              >
                <Icon
                  d={ICON.phone}
                  className="h-3.5 w-3.5 text-hb-orange-light shrink-0"
                />
                <span>{STORE.tel}</span>
              </a>
              <button
                type="button"
                tabIndex={isDocked ? 0 : -1}
                onClick={() =>
                  void copyTextAndOpenKakao(smsBody, "click_kakao_consult", {
                    location: "product_detail_sticky_dock",
                    product_id: productContext.id,
                  })
                }
                className="inline-flex h-8 items-center gap-1.5 rounded-full bg-hb-kakao hover:bg-hb-kakao-hover px-3 text-hb-xs font-bold text-hb-kakao-text transition-colors cursor-pointer whitespace-nowrap"
              >
                <Icon d={ICON.chat} className="h-3.5 w-3.5 shrink-0" />
                <span>카톡 상담</span>
              </button>
              <button
                type="button"
                tabIndex={isDocked ? 0 : -1}
                onClick={handleOpenQuickInquiry}
                className="inline-flex h-8 items-center gap-1 rounded-full bg-hb-orange hover:bg-hb-orange-hover px-3 text-hb-xs font-bold text-white transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>{productContext.sold ? "유사매물 문의" : "간편 견적"}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
