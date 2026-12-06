"use client";

import React, { useState, useEffect, useRef, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ICON, Icon } from "../../lib/icons";
import { STORE, telHref, trackEvent, triggerQuickInquiry } from "../../lib/site";
import { type HeroHeaderTone } from "../../lib/hero-banners";
import {
  HanbatBrandLogo,
  useQuoteBasket,
  closeTopLayerElement,
  isOutsideDialogBounds,
} from "./ui-primitives";

const HEADER_NAV = [
  { label: "판매 제품", href: "/gallery", matchPrefix: "/gallery" },
  { label: "셀프견적", href: "/quote", matchPrefix: "/quote" },
  { label: "가전 매입", href: "/purchase", matchPrefix: "/purchase" },
  { label: "문의 게시판", href: "/inquiry", matchPrefix: "/inquiry" },
  { label: "정보 게시판", href: "/guide", matchPrefix: "/guide" },
] as const;

const DRAWER_QUICK_CATEGORIES = [
  { label: "에어컨·냉난방기", href: "/gallery?category=에어컨/냉난방기" },
  { label: "냉장고·김치냉장고", href: "/gallery?category=냉장고" },
  { label: "세탁기·건조기", href: "/gallery?category=세탁기/건조기" },
  { label: "업소용 냉장·주방", href: "/gallery?category=업소용기기" },
  { label: "주방·소형가전", href: "/gallery?category=기타" },
  { label: "폐업·대량 매입", href: "/purchase#purchase-form" },
] as const;

const SCROLL_SWITCH_Y = 12;

function subscribeScrollState(onStoreChange: () => void) {
  if (typeof window === "undefined") return () => {};
  const handler = () => onStoreChange();
  window.addEventListener("scroll", handler, { passive: true });
  return () => window.removeEventListener("scroll", handler);
}

function getScrollSnapshot(): boolean {
  if (typeof window === "undefined") return false;
  return window.scrollY > SCROLL_SWITCH_Y;
}

function getServerScrollSnapshot(): boolean {
  return false;
}

export function SiteHeader({
  children,
  overlayHero = false,
  heroTone = "light",
}: {
  children?: React.ReactNode;
  overlayHero?: boolean;
  heroTone?: HeroHeaderTone;
}) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const basketCount = useQuoteBasket().length;
  const drawerRef = useRef<HTMLDialogElement>(null);
  const pressedOutsideRef = useRef(false);

  const isScrolled = useSyncExternalStore(
    subscribeScrollState,
    getScrollSnapshot,
    getServerScrollSnapshot
  );

  // 홈 최상단(스크롤 전)에서는 히어로 슬라이더 배경과 자연스럽게 통합, 스크롤 즉시 원색(화이트) 고정
  const isTransparentHero = overlayHero && !isScrolled;
  const isDarkHeroOverlay = isTransparentHero && heroTone === "dark";

  useEffect(() => {
    const drawer = drawerRef.current;
    if (!drawer) return;

    if (menuOpen) {
      drawer.removeAttribute("data-closing");
      if (!drawer.open) {
        try {
          drawer.showModal();
        } catch {
          // Ignore invalid dialog state during teardown
        }
      }
      return;
    }

    if (drawer.open) {
      void closeTopLayerElement(drawer);
    }
  }, [menuOpen]);

  const handleDrawerPointerDown = (e: React.PointerEvent<HTMLDialogElement>) => {
    if (!menuOpen) return;
    if (typeof HTMLDialogElement !== "undefined" && "closedBy" in HTMLDialogElement.prototype) {
      return;
    }
    pressedOutsideRef.current = isOutsideDialogBounds(
      e.clientX,
      e.clientY,
      e.currentTarget
    );
  };

  const handleDrawerPointerUp = (e: React.PointerEvent<HTMLDialogElement>) => {
    if (!menuOpen) {
      pressedOutsideRef.current = false;
      return;
    }
    if (typeof HTMLDialogElement !== "undefined" && "closedBy" in HTMLDialogElement.prototype) {
      pressedOutsideRef.current = false;
      return;
    }
    if (
      pressedOutsideRef.current &&
      isOutsideDialogBounds(e.clientX, e.clientY, e.currentTarget)
    ) {
      pressedOutsideRef.current = false;
      setMenuOpen(false);
      return;
    }
    pressedOutsideRef.current = false;
  };

  const headerPositionClass = overlayHero
    ? "fixed top-0 inset-x-0 z-50"
    : "sticky top-0 z-50";

  const headerSurfaceClass = isTransparentHero
    ? "bg-transparent border-b border-transparent"
    : isScrolled
    ? "hb-glass shadow-2xs"
    : "hb-glass";

  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-xl focus:bg-hb-ink focus:px-4 focus:py-2.5 focus:text-hb-sm focus:font-bold focus:text-white focus:shadow-floating"
      >
        본문 바로가기
      </a>

      <header
        data-overlay-hero={overlayHero ? "true" : "false"}
        data-scrolled={isScrolled ? "true" : "false"}
        className={`hb-header w-full transition-[background-color,border-color,box-shadow] duration-200 ${headerPositionClass} ${headerSurfaceClass}`}
      >
        <div className="mx-auto w-full max-w-[1360px] px-4 sm:px-6 lg:px-10 flex h-14 sm:h-16 lg:h-[68px] items-center justify-between gap-4 lg:gap-8">
          {/* Zone 1: Brand Wordmark */}
          <div className="flex items-center shrink-0">
            <Link
              href="/"
              className={`inline-flex items-center py-1 rounded-xl focus-visible:outline-none focus-visible:ring-2 ${
                isDarkHeroOverlay
                  ? "focus-visible:ring-white"
                  : "focus-visible:ring-hb-ink"
              }`}
              aria-label={`${STORE.name} 홈으로 이동`}
            >
              <HanbatBrandLogo dark={isDarkHeroOverlay} size="compact" />
            </Link>
          </div>

          {/* Zone 2: 5 Clean Single-Line Navigation Links (Apple HIG) */}
          <nav
            className="hidden lg:flex items-center justify-center gap-1 xl:gap-2"
            aria-label="주요 메뉴"
          >
            {HEADER_NAV.map((item) => {
              const isActive =
                item.matchPrefix && pathname?.startsWith(item.matchPrefix);

              const linkColorClass = isDarkHeroOverlay
                ? isActive
                  ? "text-white font-bold"
                  : "text-white/85 hover:text-white hover:bg-white/10"
                : isTransparentHero
                ? isActive
                  ? "text-hb-ink font-bold"
                  : "text-hb-ink/85 hover:text-hb-ink hover:bg-black/[0.04]"
                : isActive
                ? "text-hb-brand-text font-bold"
                : "text-hb-text-secondary hover:text-hb-ink hover:bg-hb-surface-muted";

              return (
                <Link
                  key={item.label}
                  href={item.href}
                  aria-current={isActive ? "page" : undefined}
                  className={`hb-tab-indicator relative px-3.5 py-2 text-hb-sm font-semibold tracking-[-0.016em] rounded-xl transition-[color,background-color,transform] duration-150 active:scale-[0.97] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 ${
                    isDarkHeroOverlay
                      ? "focus-visible:ring-white"
                      : "focus-visible:ring-hb-navy"
                  } ${linkColorClass}`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Zone 3: Focused Primary Action + Utility */}
          <div className="flex items-center justify-end gap-2 sm:gap-2.5 shrink-0">
            {basketCount > 0 && (
              <Link
                href="/quote"
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 h-9 text-hb-xs sm:text-hb-sm font-bold active:scale-[0.96] transition-[background-color,color,transform] duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 [touch-action:manipulation] ${
                  isDarkHeroOverlay
                    ? "bg-white/15 text-white backdrop-blur-sm hover:bg-white/25 focus-visible:ring-white"
                    : "bg-hb-surface-muted text-hb-ink hover:bg-hb-muted focus-visible:ring-hb-navy"
                }`}
                title="담아둔 관심 매물 셀프견적서 확인하기"
              >
                <Icon d={ICON.bag} className="w-4 h-4 shrink-0" />
                <span className="hidden sm:inline">견적함</span>
                <span
                  className={`inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full px-1 text-hb-xs font-bold tabular-nums leading-none ${
                    isDarkHeroOverlay
                      ? "bg-hb-orange-light text-hb-ink"
                      : "bg-hb-orange text-white"
                  }`}
                >
                  {basketCount}
                </span>
              </Link>
            )}

            <a
              href={telHref(STORE.tel)}
              onClick={() =>
                trackEvent("click_tel_consult", { location: "site_header" })
              }
              className={`hidden xl:inline-flex items-center gap-1.5 rounded-xl px-2.5 h-9 text-hb-sm font-semibold active:scale-[0.97] transition-colors whitespace-nowrap shrink-0 tabular-nums focus-visible:outline-none focus-visible:ring-2 [touch-action:manipulation] ${
                isDarkHeroOverlay
                  ? "text-white/90 hover:text-white hover:bg-white/10 focus-visible:ring-white"
                  : "text-hb-text-secondary hover:text-hb-ink hover:bg-hb-surface-muted focus-visible:ring-hb-navy"
              }`}
              aria-label={`전화 상담 ${STORE.tel}`}
            >
              <Icon
                d={ICON.phone}
                className={`w-4 h-4 shrink-0 ${
                  isDarkHeroOverlay ? "text-hb-orange-light" : "text-hb-brand-text"
                }`}
              />
              <span>{STORE.tel}</span>
            </a>

            <button
              type="button"
              onClick={() => {
                const isPurchase = Boolean(pathname?.startsWith("/purchase"));
                trackEvent(
                  isPurchase ? "begin_buyback_inquiry" : "begin_buy_inquiry",
                  { location: "site_header" }
                );
                triggerQuickInquiry({
                  type: isPurchase ? "내 물건 팔기" : "구매 문의",
                });
              }}
              className={`hidden lg:inline-flex items-center justify-center gap-1.5 rounded-full h-10 px-5 text-hb-sm font-bold tracking-[-0.01em] whitespace-nowrap shrink-0 cursor-pointer active:scale-[0.97] transition-[background-color,color,transform,box-shadow] duration-150 focus-visible:outline-none focus-visible:ring-2 [touch-action:manipulation] ${
                isDarkHeroOverlay
                  ? "bg-white text-hb-ink hover:bg-hb-surface-muted shadow-xs focus-visible:ring-white"
                  : "hb-btn-accent hb-btn-pill focus-visible:ring-hb-navy"
              }`}
            >
              <span>간편 견적</span>
            </button>

            {children}

            <a
              href={telHref(STORE.tel)}
              onClick={() =>
                trackEvent("click_tel_consult", {
                  location: "site_header_mobile",
                })
              }
              aria-label="대표전화 상담 연결"
              className={`inline-flex lg:hidden items-center gap-1 h-9 px-3 rounded-xl text-hb-xs font-bold active:scale-[0.96] transition-[background-color,color,transform] duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 [touch-action:manipulation] ${
                isDarkHeroOverlay
                  ? "bg-white/15 text-white backdrop-blur-sm hover:bg-white/25 focus-visible:ring-white"
                  : "bg-hb-surface-muted text-hb-ink hover:bg-hb-muted focus-visible:ring-hb-navy"
              }`}
            >
              <Icon
                d={ICON.phone}
                className={`w-3.5 h-3.5 shrink-0 ${
                  isDarkHeroOverlay ? "text-hb-orange-light" : "text-hb-brand-text"
                }`}
              />
              <span>전화</span>
            </a>

            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              className={`grid h-9 w-9 place-items-center rounded-xl lg:hidden focus-visible:outline-none focus-visible:ring-2 active:scale-[0.96] transition-[background-color,color,transform] duration-150 shrink-0 [touch-action:manipulation] ${
                isDarkHeroOverlay
                  ? "bg-white/15 text-white backdrop-blur-sm hover:bg-white/25 focus-visible:ring-white"
                  : "bg-hb-surface-muted text-hb-ink hover:bg-hb-muted focus-visible:ring-hb-navy"
              }`}
              aria-label="전체 메뉴 열기"
              aria-expanded={menuOpen}
            >
              <Icon d={ICON.menu} className="w-5 h-5" strokeWidth={2} />
            </button>
          </div>
        </div>
      </header>

      {/* Samsung One UI 스타일 모바일 하단 바텀시트 메뉴 (엄지 영역 최적화) */}
      <dialog
        ref={drawerRef}
        aria-label="모바일 전체 메뉴"
        {...({ closedby: "any" } as Record<string, string>)}
        onPointerDown={handleDrawerPointerDown}
        onPointerUp={handleDrawerPointerUp}
        onCancel={(e) => {
          e.preventDefault();
          setMenuOpen(false);
        }}
        onClose={() => {
          if (menuOpen) setMenuOpen(false);
        }}
        className="hb-drawer lg:hidden w-full max-w-full max-h-[86dvh] rounded-t-[28px] bg-white p-0 border-0 shadow-floating overscroll-contain flex-col open:flex"
      >
        {/* Drag Handle + Viewing Header */}
        <div className="pt-2.5 pb-3 px-5 border-b border-hb-border bg-white rounded-t-[28px]">
          <div
            aria-hidden="true"
            className="mx-auto mb-3 h-1 w-10 rounded-full bg-hb-border-strong"
          />
          <div className="flex items-center justify-between gap-3">
            <Link
              href="/"
              onClick={() => setMenuOpen(false)}
              className="inline-flex items-center rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink"
            >
              <HanbatBrandLogo size="compact" />
            </Link>
            <button
              type="button"
              onClick={() => setMenuOpen(false)}
              className="grid h-10 w-10 place-items-center rounded-full bg-hb-surface-muted text-hb-ink hover:bg-hb-muted active:scale-[0.95] transition-[background-color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation]"
              aria-label="메뉴 닫기"
            >
              <Icon d={ICON.close} className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Interaction Area: ListRow + 2-Column Quick Category Tiles */}
        <nav
          className="flex-1 overflow-y-auto px-5 py-4 space-y-5"
          aria-label="모바일 메뉴 목록"
        >
          <div>
            <p className="text-hb-xs font-bold text-hb-text-muted mb-1.5 px-1">
              주요 메뉴
            </p>
            <ul className="divide-y divide-hb-border/70">
              {HEADER_NAV.map((item) => {
                const isActive =
                  item.matchPrefix && pathname?.startsWith(item.matchPrefix);
                return (
                  <li key={item.label}>
                    <Link
                      href={item.href}
                      onClick={() => setMenuOpen(false)}
                      className={`flex min-h-[48px] items-center justify-between px-1 py-3 text-hb-base font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-hb-navy ${
                        isActive
                          ? "text-hb-brand-text"
                          : "text-hb-ink hover:text-hb-brand-text"
                      }`}
                    >
                      <span>{item.label}</span>
                      <Icon
                        d={ICON.right}
                        className="w-4 h-4 text-hb-border-strong"
                      />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>

          <div>
            <p className="text-hb-xs font-bold text-hb-text-muted mb-2 px-1">
              품목별 바로가기
            </p>
            <div className="grid grid-cols-2 gap-2">
              {DRAWER_QUICK_CATEGORIES.map((cat) => (
                <Link
                  key={cat.label}
                  href={cat.href}
                  onClick={() => setMenuOpen(false)}
                  className="flex min-h-[48px] items-center justify-between rounded-2xl bg-hb-surface-muted px-3.5 py-2.5 text-hb-sm font-semibold text-hb-ink hover:bg-hb-muted active:scale-[0.97] transition-[background-color,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-navy [touch-action:manipulation]"
                >
                  <span className="truncate">{cat.label}</span>
                  <Icon
                    d={ICON.right}
                    className="w-3.5 h-3.5 text-hb-brand-text shrink-0"
                  />
                </Link>
              ))}
            </div>
          </div>

          <div className="rounded-2xl bg-hb-surface-muted p-4 text-hb-xs text-hb-text-secondary space-y-1">
            <p className="text-hb-sm font-bold text-hb-ink">
              {STORE.name} 직영 매장 · {STORE.since}년 개업
            </p>
            <p>
              {STORE.address} ({STORE.addressNote})
            </p>
            <p className="tabular-nums">
              {STORE.hours} ({STORE.closed}) · {STORE.tel}
            </p>
          </div>
        </nav>

        {/* Bottom Thumb-Zone CTA */}
        <div className="grid grid-cols-2 gap-2.5 border-t border-hb-border bg-white px-5 pt-3 pb-[max(16px,env(safe-area-inset-bottom))]">
          <a
            href={telHref(STORE.tel)}
            onClick={() =>
              trackEvent("click_tel_consult", { location: "mobile_drawer" })
            }
            className="hb-btn-primary h-12 rounded-2xl text-hb-sm [touch-action:manipulation]"
          >
            <Icon d={ICON.phone} className="w-4 h-4 text-hb-orange-light" />
            <span>전화 상담</span>
          </a>
          <a
            href={STORE.kakaoChat}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() =>
              trackEvent("click_kakao_consult", { location: "mobile_drawer" })
            }
            className="hb-btn-kakao h-12 rounded-2xl text-hb-sm [touch-action:manipulation]"
          >
            <Icon d={ICON.chat} className="w-4 h-4" />
            <span>카톡 상담</span>
          </a>
        </div>
      </dialog>
    </>
  );
}
