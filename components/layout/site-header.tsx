"use client";

import React, { useState, useEffect, useRef, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ICON, Icon } from "../../lib/icons";
import { STORE, telHref, trackEvent, triggerQuickInquiry } from "../../lib/site";
import { type HeroHeaderTone } from "../../lib/hero-banners";
import { SHOWROOM_CATEGORIES } from "../../lib/showroom-categories";
import {
  HanbatBrandLogo,
  SantaHatSvg,
  useQuoteBasket,
  closeTopLayerElement,
  isOutsideDialogBounds,
} from "./ui-primitives";
import { DesktopAwarePhoneLink } from "./desktop-consult-dock";
import { useHolidaySeasonTheme } from "../../lib/holiday-season";
import {
  ChristmasGarlandLights,
  ChristmasHeaderOrnaments,
  ChristmasSnowfall,
  ChristmasSparkleIcon,
  ChristmasSubnavCharms,
} from "../home/christmas-holiday-decor";
import {
  SeollalGarlandRail,
  SeollalHeaderMotes,
  SeollalHeaderOrnaments,
} from "../home/seollal-holiday-decor";

const HEADER_NAV = [
  { label: "판매 제품", href: "/gallery", matchPrefix: "/gallery" },
  { label: "셀프견적", href: "/quote", matchPrefix: "/quote" },
  { label: "내 물건 팔기", href: "/purchase", matchPrefix: "/purchase" },
  { label: "문의 게시판", href: "/inquiry", matchPrefix: "/inquiry" },
  { label: "정보 게시판", href: "/guide", matchPrefix: "/guide" },
] as const;

const DRAWER_QUICK_CATEGORIES = [
  { label: "에어컨·냉난방기", href: "/gallery?category=에어컨/냉난방기" },
  { label: "냉장고·김치냉장고", href: "/gallery?category=냉장고" },
  { label: "세탁기·건조기", href: "/gallery?category=세탁기/건조기" },
  { label: "업소용 냉장·주방", href: "/gallery?category=업소용기기" },
  { label: "TV·소형가전·기타", href: "/gallery?category=기타" },
  { label: "내 물건 팔기 · 폐업정리", href: "/purchase#purchase-form" },
] as const;

const HOME_MENU_CATEGORIES = SHOWROOM_CATEGORIES.filter(
  (c) => c.group === "home"
);
const BIZ_MENU_CATEGORIES = SHOWROOM_CATEGORIES.filter(
  (c) => c.group === "biz"
);

const SCROLL_SWITCH_Y = 44;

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
  showMobileSearchBar = false,
  searchQuery,
  onSearchQueryChange,
  onSearchSubmit,
  onOpenVisitModal,
}: {
  children?: React.ReactNode;
  overlayHero?: boolean;
  heroTone?: HeroHeaderTone;
  showMobileSearchBar?: boolean;
  searchQuery?: string;
  onSearchQueryChange?: (value: string) => void;
  onSearchSubmit?: (value: string) => void;
  onOpenVisitModal?: () => void;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [allCategoryOpen, setAllCategoryOpen] = useState(false);
  const [localSearch, setLocalSearch] = useState("");
  const basketCount = useQuoteBasket().length;
  const drawerRef = useRef<HTMLDialogElement>(null);
  const pressedOutsideRef = useRef(false);
  const categoryPanelRef = useRef<HTMLDivElement>(null);

  const isControlledSearch = typeof searchQuery === "string";
  const currentSearch = isControlledSearch ? searchQuery : localSearch;

  const isScrolled = useSyncExternalStore(
    subscribeScrollState,
    getScrollSnapshot,
    getServerScrollSnapshot
  );

  const holidayTheme = useHolidaySeasonTheme();
  const isNewYearTheme = holidayTheme === "new-year";
  const isSeollalTheme = holidayTheme === "seollal";
  const isTransparentHero = overlayHero && !isScrolled && !allCategoryOpen;
  const isDarkHeroOverlay = isTransparentHero && heroTone === "dark";
  const isHolidayHeader = holidayTheme !== "none" && !isTransparentHero;
  const isDarkRow2Holiday = isHolidayHeader && !isSeollalTheme;
  const isDarkHeader = isHolidayHeader || isDarkHeroOverlay;
  const isSeasonalHomeCta = holidayTheme !== "none" && pathname === "/";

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

  useEffect(() => {
    if (!allCategoryOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setAllCategoryOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [allCategoryOpen]);

  const handleSearchInputChange = (nextValue: string) => {
    if (onSearchQueryChange) {
      onSearchQueryChange(nextValue);
    } else {
      setLocalSearch(nextValue);
    }
  };

  const handleSearchFormSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmed = currentSearch.trim();
    if (onSearchSubmit) {
      onSearchSubmit(trimmed);
      return;
    }
    if (trimmed) {
      router.push(`/gallery?q=${encodeURIComponent(trimmed)}`);
    } else {
      router.push("/gallery");
    }
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && (e.nativeEvent.isComposing || e.keyCode === 229)) {
      e.preventDefault();
    }
  };

  const handleDrawerPointerDown = (e: React.PointerEvent<HTMLDialogElement>) => {
    if (!menuOpen) return;
    if (
      typeof HTMLDialogElement !== "undefined" &&
      "closedBy" in HTMLDialogElement.prototype
    ) {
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
    if (
      typeof HTMLDialogElement !== "undefined" &&
      "closedBy" in HTMLDialogElement.prototype
    ) {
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

  const headerPositionClass = "fixed top-0 inset-x-0 z-50";

  const headerSurfaceClass = isTransparentHero
    ? "bg-transparent border-b border-transparent"
    : isHolidayHeader
    ? isSeollalTheme
      ? isScrolled
        ? "hb-seollal-header-row1-scrolled"
        : "hb-seollal-header-row1"
      : isNewYearTheme
      ? isScrolled
        ? "hb-newyear-header-row1-scrolled"
        : "hb-newyear-header-row1"
      : isScrolled
      ? "hb-christmas-header-row1-scrolled"
      : "hb-christmas-header-row1"
    : isScrolled
    ? "hb-glass bg-white/95 shadow-2xs"
    : "bg-white/95 border-b border-hb-border";

  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded focus:bg-hb-ink focus:px-4 focus:py-2.5 focus:text-hb-sm focus:font-semibold focus:text-white focus:shadow-floating"
      >
        본문 바로가기
      </a>

      {/* Row 1: 64px 단일 고정 헤더 (스크롤 시 이 바만 얇게 고정) */}
      <header
        data-overlay-hero={overlayHero ? "true" : "false"}
        data-scrolled={isScrolled ? "true" : "false"}
        className={`hb-header w-full transition-[background-color,border-color,box-shadow] duration-200 ${headerPositionClass} ${headerSurfaceClass}`}
      >
        {isHolidayHeader &&
          (isSeollalTheme ? (
            <SeollalHeaderMotes variant="header" />
          ) : (
            <ChristmasSnowfall variant="header" />
          ))}
        <div className="hb-container relative z-10 flex h-14 sm:h-16 items-center justify-between gap-3 sm:gap-5 lg:gap-6 xl:gap-8">
          {/* Zone 1: 스크롤 시 빠른 품목 버튼 + 브랜드 워드마크 */}
          <div className="flex items-center gap-3.5 lg:gap-4 shrink-0">
            {!overlayHero && isScrolled && (
              <button
                type="button"
                onClick={() => setAllCategoryOpen((prev) => !prev)}
                aria-expanded={allCategoryOpen}
                aria-controls="header-all-category-panel"
                aria-label="전체 품목 메뉴"
                className={`hidden lg:grid h-9 w-9 place-items-center rounded-lg border transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 [touch-action:manipulation] ${
                  isDarkHeader
                    ? "border-white/20 bg-white/10 text-white hover:border-white/40 hover:bg-white/15 focus-visible:ring-white"
                    : "border-hb-border bg-hb-canvas text-hb-ink hover:border-hb-border-strong hover:bg-white focus-visible:ring-hb-ink"
                }`}
              >
                <Icon
                  d={allCategoryOpen ? ICON.close : ICON.menu}
                  className="w-4 h-4"
                />
              </button>
            )}
            <Link
              href="/"
              className={`inline-flex items-center py-1 rounded-lg focus-visible:outline-none focus-visible:ring-2 ${
                isDarkHeader
                  ? "focus-visible:ring-white"
                  : "focus-visible:ring-hb-ink"
              }`}
              aria-label={`${STORE.name} 홈으로 이동`}
            >
              <HanbatBrandLogo dark={isDarkHeader} size="compact" />
            </Link>
          </div>

          {isHolidayHeader &&
            (isSeollalTheme ? (
              <SeollalHeaderOrnaments side="left" />
            ) : (
              <ChristmasHeaderOrnaments side="left" />
            ))}

          {/* Zone 2: 데스크톱/태블릿 통합 실매물 검색바 */}
          <form
            role="search"
            onSubmit={handleSearchFormSubmit}
            className={`hidden md:flex flex-1 max-w-[440px] xl:max-w-[480px] items-center gap-2 h-10 rounded-full border pl-4 pr-2 transition-[background-color,border-color,box-shadow] duration-150 ${
              isDarkHeader
                ? "border-white/20 bg-white/10 focus-within:border-white/50 focus-within:bg-white/15 focus-within:ring-2 focus-within:ring-white/20"
                : "border-hb-border bg-hb-canvas hover:border-hb-border-strong focus-within:border-hb-border-strong focus-within:bg-white focus-within:ring-2 focus-within:ring-hb-ink/10"
            }`}
          >
            <label htmlFor="site-header-search" className="sr-only">
              매장 실매물 검색
            </label>
            <input
              id="site-header-search"
              type="search"
              value={currentSearch}
              onChange={(e) => handleSearchInputChange(e.target.value)}
              onKeyDown={handleSearchKeyDown}
              placeholder="품목, 브랜드, 평형, 모델명 검색 (예: 45박스, 18평)"
              className={`hb-search-input w-full min-w-0 bg-transparent text-hb-sm focus:outline-none ${
                isDarkHeader
                  ? "text-white placeholder:text-white/60"
                  : "text-hb-ink placeholder:text-hb-text-muted"
              }`}
            />
            {currentSearch.trim().length > 0 && (
              <button
                type="button"
                onClick={() => handleSearchInputChange("")}
                aria-label="검색어 지우기"
                className={`grid h-6 w-6 shrink-0 place-items-center rounded-full transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 ${
                  isDarkHeader
                    ? "text-white/70 hover:bg-white/15 hover:text-white focus-visible:ring-white"
                    : "text-hb-text-muted hover:bg-hb-warm hover:text-hb-ink focus-visible:ring-hb-ink"
                }`}
              >
                <Icon d={ICON.close} className="w-3.5 h-3.5" />
              </button>
            )}
            <button
              type="submit"
              aria-label="실매물 검색"
              className={`grid h-7 w-7 shrink-0 place-items-center rounded-full transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 [touch-action:manipulation] ${
                isDarkHeader
                  ? "text-white/85 hover:bg-white/15 hover:text-white focus-visible:ring-white"
                  : "text-hb-text-secondary hover:bg-hb-warm hover:text-hb-ink focus-visible:ring-hb-ink"
              }`}
            >
              <Icon d={ICON.search} className="w-4 h-4" strokeWidth={2} />
            </button>
          </form>

          {isHolidayHeader &&
            (isSeollalTheme ? (
              <SeollalHeaderOrnaments side="right" />
            ) : (
              <ChristmasHeaderOrnaments side="right" />
            ))}

          {/* Zone 3: 견적함 · 대표전화 · 간편 견적 · 모바일 유틸 */}
          <div className="flex items-center justify-end gap-2 sm:gap-2.5 shrink-0">
            {basketCount > 0 && (
              <Link
                href="/quote"
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 h-9 text-hb-xs sm:text-hb-sm font-medium active:scale-[0.98] transition-[background-color,color,border-color,transform] duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 [touch-action:manipulation] ${
                  isDarkHeader
                    ? "border-white/20 bg-white/10 text-white hover:border-white/40 hover:bg-white/15 focus-visible:ring-white"
                    : "border-hb-border bg-hb-canvas text-hb-ink hover:border-hb-border-strong hover:bg-white focus-visible:ring-hb-navy"
                }`}
                title="담아둔 관심 매물 셀프견적서 확인하기"
              >
                <Icon d={ICON.bag} className="w-4 h-4 shrink-0" />
                <span className="hidden sm:inline">견적함</span>
                <span className="inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-hb-orange px-1.5 text-hb-xs font-semibold text-white tabular-nums leading-none">
                  {basketCount}
                </span>
              </Link>
            )}

            <DesktopAwarePhoneLink
              phone={STORE.tel}
              location="site_header"
              className={`hidden lg:inline-flex items-center gap-1.5 rounded-lg px-2.5 h-9 text-hb-sm font-medium active:scale-[0.98] transition-colors whitespace-nowrap shrink-0 tabular-nums focus-visible:outline-none focus-visible:ring-2 [touch-action:manipulation] ${
                isDarkHeader
                  ? "text-white/90 hover:text-white focus-visible:ring-white"
                  : "text-hb-text-secondary hover:text-hb-ink focus-visible:ring-hb-navy"
              }`}
              ariaLabel={`전화 상담 ${STORE.tel} (PC 클릭 시 번호 복사)`}
            >
              <Icon
                d={ICON.phone}
                className={`w-4 h-4 shrink-0 ${
                  isDarkHeader ? "text-white/75" : "text-hb-text-muted"
                }`}
              />
              <span>{STORE.tel}</span>
            </DesktopAwarePhoneLink>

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
              className={
                isSeasonalHomeCta
                  ? `hidden lg:inline-flex ${
                      isSeollalTheme
                        ? "hb-seollal-cta"
                        : isNewYearTheme
                        ? "hb-newyear-cta"
                        : "hb-christmas-cta"
                    } h-9 rounded-lg px-4 text-hb-sm font-semibold tracking-[-0.012em] whitespace-nowrap shrink-0 cursor-pointer active:scale-[0.98] [touch-action:manipulation]`
                  : "hidden lg:inline-flex hb-btn-primary h-9 rounded-lg px-4 text-hb-sm font-semibold tracking-[-0.012em] whitespace-nowrap shrink-0 cursor-pointer active:scale-[0.98] [touch-action:manipulation]"
              }
            >
              {isSeasonalHomeCta && !isNewYearTheme && !isSeollalTheme && (
                <SantaHatSvg
                  width={24}
                  height={20}
                  className="hb-christmas-cta-hat"
                />
              )}
              {isSeasonalHomeCta && (isNewYearTheme || isSeollalTheme) && (
                <ChristmasSparkleIcon className="h-3.5 w-3.5 shrink-0" />
              )}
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
              className={`inline-flex lg:hidden items-center gap-1 h-9 px-3 rounded-lg border text-hb-xs font-medium active:scale-[0.98] transition-[background-color,color,border-color,transform] duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 [touch-action:manipulation] ${
                isDarkHeader
                  ? "border-white/20 bg-white/10 text-white hover:border-white/40 hover:bg-white/15 focus-visible:ring-white"
                  : "border-hb-border bg-white text-hb-ink hover:border-hb-border-strong focus-visible:ring-hb-navy"
              }`}
            >
              <Icon
                d={ICON.phone}
                className={`w-3.5 h-3.5 shrink-0 ${
                  isDarkHeader ? "text-white/90" : "text-hb-brand-text"
                }`}
              />
              <span>전화</span>
            </a>

            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              className={`grid h-9 w-9 place-items-center rounded-lg border lg:hidden focus-visible:outline-none focus-visible:ring-2 active:scale-[0.96] transition-[background-color,color,border-color,transform] duration-150 shrink-0 [touch-action:manipulation] ${
                isDarkHeader
                  ? "border-white/20 bg-white/10 text-white hover:border-white/40 hover:bg-white/15 focus-visible:ring-white"
                  : "border-hb-border bg-white text-hb-ink hover:border-hb-border-strong focus-visible:ring-hb-navy"
              }`}
              aria-label="전체 메뉴 열기"
              aria-expanded={menuOpen}
            >
              <Icon d={ICON.menu} className="w-5 h-5" strokeWidth={2} />
            </button>
          </div>
        </div>
      </header>

      {/* fixed Row 1 높이 보존 스페이서 (sticky 헤더 내 input 입력 시 Chromium scroll-padding-top 점프 방지) */}
      {!overlayHero && (
        <div className="h-14 sm:h-16 shrink-0" aria-hidden="true" />
      )}

      {/* Row 2 (데스크톱 전용, 비고정): ≡ 전체 품목 + 5개 주 메뉴 + 빠른 연락 */}
      {!overlayHero && (
        <div
          className={`hidden lg:block relative z-50 ${
            isHolidayHeader
              ? isSeollalTheme
                ? "hb-seollal-header-row2"
                : isNewYearTheme
                ? "hb-newyear-header-row2"
                : "hb-christmas-header-row2"
              : "border-b border-hb-border bg-white"
          }`}
        >
          {isDarkRow2Holiday && <ChristmasSnowfall variant="header" />}
          <div className="hb-container relative z-10 flex h-11 items-center justify-between gap-4 xl:gap-6">
            <div className="flex items-center gap-5 min-w-0">
              <button
                type="button"
                onClick={() => setAllCategoryOpen((prev) => !prev)}
                aria-expanded={allCategoryOpen}
                aria-controls="header-all-category-panel"
                className={`inline-flex h-11 items-center gap-2 pr-5 border-r text-hb-sm tracking-[-0.014em] transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset [touch-action:manipulation] ${
                  isDarkRow2Holiday
                    ? allCategoryOpen
                      ? "border-white/15 font-semibold text-white focus-visible:ring-white"
                      : "border-white/15 font-medium text-white/90 hover:text-white focus-visible:ring-white"
                    : isSeollalTheme && isHolidayHeader
                    ? allCategoryOpen
                      ? "hb-seollal-row2-cat-btn font-semibold focus-visible:ring-hb-navy"
                      : "hb-seollal-row2-cat-btn font-medium focus-visible:ring-hb-navy"
                    : allCategoryOpen
                    ? "border-hb-border font-semibold text-hb-brand-text focus-visible:ring-hb-ink"
                    : "border-hb-border font-medium text-hb-ink hover:text-hb-brand-text focus-visible:ring-hb-ink"
                }`}
              >
                <Icon
                  d={allCategoryOpen ? ICON.close : ICON.menu}
                  className="w-4 h-4"
                />
                <span>전체 품목</span>
              </button>

              <nav
                className="flex items-center gap-1 xl:gap-2"
                aria-label="주요 메뉴"
              >
                {HEADER_NAV.map((item) => {
                  const isActive =
                    item.matchPrefix && pathname?.startsWith(item.matchPrefix);
                  return (
                    <Link
                      key={item.label}
                      href={item.href}
                      aria-current={isActive ? "page" : undefined}
                      className={`hb-tab-indicator relative px-3 py-2 text-hb-sm tracking-[-0.014em] rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 ${
                        isDarkRow2Holiday
                          ? isActive
                            ? "text-white font-semibold focus-visible:ring-white"
                            : "text-white/85 font-medium hover:text-white focus-visible:ring-white"
                          : isSeollalTheme && isHolidayHeader
                          ? isActive
                            ? "hb-seollal-row2-link font-semibold focus-visible:ring-hb-navy"
                            : "hb-seollal-row2-link font-medium focus-visible:ring-hb-navy"
                          : isActive
                          ? "text-hb-brand-text font-semibold focus-visible:ring-hb-navy"
                          : "text-hb-text-secondary font-medium hover:text-hb-ink focus-visible:ring-hb-navy"
                      }`}
                    >
                      {item.label}
                    </Link>
                  );
                })}
              </nav>
            </div>

            {isDarkRow2Holiday && <ChristmasSubnavCharms />}

            <div
              className={`flex items-center gap-3 text-hb-xs font-medium shrink-0 ${
                isDarkRow2Holiday
                  ? "text-white/80"
                  : isSeollalTheme && isHolidayHeader
                  ? "hb-seollal-row2-muted"
                  : "text-hb-text-secondary"
              }`}
            >
              {onOpenVisitModal ? (
                <button
                  type="button"
                  onClick={onOpenVisitModal}
                  className={`rounded-lg py-1 transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 [touch-action:manipulation] ${
                    isDarkRow2Holiday
                      ? "hover:text-white focus-visible:ring-white"
                      : isSeollalTheme && isHolidayHeader
                      ? "hb-seollal-row2-link focus-visible:ring-hb-navy"
                      : "hover:text-hb-ink focus-visible:ring-hb-ink"
                  }`}
                >
                  전시장 오시는 길
                </button>
              ) : (
                <Link
                  href="/#location-section"
                  className={`rounded-lg py-1 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 ${
                    isDarkRow2Holiday
                      ? "hover:text-white focus-visible:ring-white"
                      : isSeollalTheme && isHolidayHeader
                      ? "hb-seollal-row2-link focus-visible:ring-hb-navy"
                      : "hover:text-hb-ink focus-visible:ring-hb-ink"
                  }`}
                >
                  전시장 오시는 길
                </Link>
              )}
              <span
                className={
                  isDarkRow2Holiday
                    ? "text-white/25"
                    : isSeollalTheme && isHolidayHeader
                    ? "hb-seollal-row2-divider"
                    : "text-hb-border"
                }
                aria-hidden="true"
              >
                ·
              </span>
              <a
                href={telHref(STORE.mobile)}
                onClick={() =>
                  trackEvent("click_tel_consult", {
                    location: "site_header_subnav",
                  })
                }
                className={`rounded-lg py-1 transition-colors whitespace-nowrap tabular-nums focus-visible:outline-none focus-visible:ring-2 ${
                  isDarkRow2Holiday
                    ? "text-white hover:text-white/80 focus-visible:ring-white"
                    : isSeollalTheme && isHolidayHeader
                    ? "hb-seollal-row2-link font-semibold focus-visible:ring-hb-navy"
                    : "text-hb-ink hover:text-hb-brand-text focus-visible:ring-hb-ink"
                }`}
              >
                매입 직통 {STORE.mobile}
              </a>
              <span
                className={
                  isDarkRow2Holiday
                    ? "text-white/25"
                    : isSeollalTheme && isHolidayHeader
                    ? "hb-seollal-row2-divider"
                    : "text-hb-border"
                }
                aria-hidden="true"
              >
                ·
              </span>
              <a
                href={STORE.kakaoChat}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() =>
                  trackEvent("click_kakao_consult", {
                    location: "site_header_subnav",
                  })
                }
                className={`rounded-lg py-1 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 ${
                  isDarkRow2Holiday
                    ? "hover:text-white focus-visible:ring-white"
                    : isSeollalTheme && isHolidayHeader
                    ? "hb-seollal-row2-link focus-visible:ring-hb-navy"
                    : "hover:text-hb-ink focus-visible:ring-hb-ink"
                }`}
              >
                카카오톡 상담
              </a>
            </div>
          </div>
          {isHolidayHeader && isSeollalTheme ? (
            <SeollalGarlandRail />
          ) : (
            <ChristmasGarlandLights />
          )}
        </div>
      )}

      {/* 모바일 홈 전용 콤팩트 검색 줄 (md 미만) */}
      {showMobileSearchBar && (
        <div
          className={`relative md:hidden ${
            isHolidayHeader
              ? isSeollalTheme
                ? "hb-seollal-header-mobile-search"
                : isNewYearTheme
                ? "hb-newyear-header-mobile-search"
                : "hb-christmas-header-mobile-search"
              : "border-b border-hb-border bg-white"
          }`}
        >
          {isHolidayHeader &&
            (isSeollalTheme ? (
              <SeollalHeaderMotes variant="header" />
            ) : (
              <ChristmasSnowfall variant="header" />
            ))}
          <div className="hb-container relative z-10 py-2">
            <form
              role="search"
              onSubmit={handleSearchFormSubmit}
              className={`flex items-center gap-2 rounded-full border pl-4 pr-2 h-10 transition-[background-color,border-color,box-shadow] duration-150 ${
                isHolidayHeader
                  ? "border-white/20 bg-white/10 focus-within:border-white/50 focus-within:bg-white/15 focus-within:ring-2 focus-within:ring-white/20"
                  : "border-hb-border bg-hb-canvas focus-within:border-hb-border-strong focus-within:bg-white focus-within:ring-2 focus-within:ring-hb-ink/10"
              }`}
            >
              <label htmlFor="mobile-header-search" className="sr-only">
                매장 실매물 검색
              </label>
              <input
                id="mobile-header-search"
                type="search"
                value={currentSearch}
                onChange={(e) => handleSearchInputChange(e.target.value)}
                onKeyDown={handleSearchKeyDown}
                placeholder="품목, 브랜드, 모델명 검색 (예: 45박스, 에어컨)"
                className={`hb-search-input w-full min-w-0 bg-transparent text-hb-sm focus:outline-none ${
                  isHolidayHeader
                    ? "text-white placeholder:text-white/60"
                    : "text-hb-ink placeholder:text-hb-text-muted"
                }`}
              />
              {currentSearch.trim().length > 0 && (
                <button
                  type="button"
                  onClick={() => handleSearchInputChange("")}
                  aria-label="검색어 지우기"
                  className={`grid h-6 w-6 shrink-0 place-items-center rounded-full transition-colors ${
                    isHolidayHeader
                      ? "text-white/70 hover:bg-white/15 hover:text-white"
                      : "text-hb-text-muted hover:bg-hb-warm hover:text-hb-ink"
                  }`}
                >
                  <Icon d={ICON.close} className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                type="submit"
                aria-label="실매물 검색"
                className={`grid h-7 w-7 shrink-0 place-items-center rounded-full transition-colors [touch-action:manipulation] ${
                  isHolidayHeader
                    ? "text-white/85 hover:bg-white/15 hover:text-white"
                    : "text-hb-text-secondary hover:bg-hb-warm hover:text-hb-ink"
                }`}
              >
                <Icon d={ICON.search} className="w-4 h-4" strokeWidth={2} />
              </button>
            </form>
          </div>
          {isHolidayHeader && isSeollalTheme ? (
            <SeollalGarlandRail />
          ) : (
            <ChristmasGarlandLights />
          )}
        </div>
      )}

      {/* 데스크톱 전체 품목 드롭다운 패널 */}
      {allCategoryOpen && (
        <>
          <div
            aria-hidden="true"
            onClick={() => setAllCategoryOpen(false)}
            className={`hidden lg:block fixed inset-x-0 bottom-0 z-40 bg-hb-ink/15 ${
              isScrolled ? "top-16" : "top-[var(--hb-header-desktop-h,109px)]"
            }`}
          />
          <div
            id="header-all-category-panel"
            ref={categoryPanelRef}
            role="region"
            aria-label="전체 품목 바로가기"
            className={`hidden lg:block fixed inset-x-0 z-50 border-b border-hb-border bg-white shadow-floating ${
              isScrolled ? "top-16" : "top-[var(--hb-header-desktop-h,109px)]"
            }`}
          >
            <div className="hb-container py-6">
              <div className="grid grid-cols-12 gap-8">
                <div className="col-span-3">
                  <p className="text-hb-xs font-semibold text-hb-text-muted pb-2.5 border-b border-hb-border">
                    가정용 가전
                  </p>
                  <ul className="mt-3 space-y-2">
                    {HOME_MENU_CATEGORIES.map((cat) => (
                      <li key={cat.key}>
                        <Link
                          href={cat.href}
                          onClick={() => setAllCategoryOpen(false)}
                          className="group flex items-baseline justify-between gap-2 rounded-lg py-1 text-hb-sm font-medium text-hb-ink hover:text-hb-brand-text transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink"
                        >
                          <span>{cat.label}</span>
                          <span className="text-hb-xs font-normal text-hb-text-muted group-hover:text-hb-text-secondary">
                            {cat.subLabel}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="col-span-3">
                  <p className="text-hb-xs font-semibold text-hb-text-muted pb-2.5 border-b border-hb-border">
                    업소용 · 주방설비
                  </p>
                  <ul className="mt-3 space-y-2">
                    {BIZ_MENU_CATEGORIES.map((cat) => (
                      <li key={cat.key}>
                        <Link
                          href={cat.href}
                          onClick={() => setAllCategoryOpen(false)}
                          className="group flex items-baseline justify-between gap-2 rounded-lg py-1 text-hb-sm font-medium text-hb-ink hover:text-hb-brand-text transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink"
                        >
                          <span>{cat.label}</span>
                          <span className="text-hb-xs font-normal text-hb-text-muted group-hover:text-hb-text-secondary">
                            {cat.subLabel}
                          </span>
                        </Link>
                      </li>
                    ))}
                    <li className="pt-1">
                      <Link
                        href="/gallery"
                        onClick={() => setAllCategoryOpen(false)}
                        className="inline-flex items-center gap-1 rounded-lg py-1 text-hb-sm font-semibold text-hb-brand-text hover:underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink"
                      >
                        <span>전체 실매물 보기</span>
                        <Icon d={ICON.right} className="w-3.5 h-3.5" />
                      </Link>
                    </li>
                  </ul>
                </div>

                <div className="col-span-3">
                  <p className="text-hb-xs font-semibold text-hb-text-muted pb-2.5 border-b border-hb-border">
                    매입 · 견적 · 안내
                  </p>
                  <ul className="mt-3 space-y-2">
                    <li>
                      <Link
                        href="/purchase#purchase-form"
                        onClick={() => setAllCategoryOpen(false)}
                        className="block rounded-lg py-1 text-hb-sm font-medium text-hb-ink hover:text-hb-brand-text transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink"
                      >
                        내 물건 팔기 (가정 · 업소)
                      </Link>
                    </li>
                    <li>
                      <Link
                        href="/quote"
                        onClick={() => setAllCategoryOpen(false)}
                        className="block rounded-lg py-1 text-hb-sm font-medium text-hb-ink hover:text-hb-brand-text transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink"
                      >
                        온라인 셀프견적서 작성
                      </Link>
                    </li>
                    <li>
                      <Link
                        href="/inquiry"
                        onClick={() => setAllCategoryOpen(false)}
                        className="block rounded-lg py-1 text-hb-sm font-medium text-hb-ink hover:text-hb-brand-text transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink"
                      >
                        1:1 문의 게시판
                      </Link>
                    </li>
                    <li>
                      <Link
                        href="/guide"
                        onClick={() => setAllCategoryOpen(false)}
                        className="block rounded-lg py-1 text-hb-sm font-medium text-hb-ink hover:text-hb-brand-text transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink"
                      >
                        가전 · 설치 정보 게시판
                      </Link>
                    </li>
                  </ul>
                </div>

                <div className="col-span-3 border-l border-hb-border pl-6 flex flex-col justify-between gap-4">
                  <div className="space-y-1.5">
                    <p className="text-hb-xs font-semibold text-hb-text-muted">
                      {STORE.name} 직영 전시장
                    </p>
                    <a
                      href={telHref(STORE.tel)}
                      className="block text-hb-xl font-semibold tracking-[-0.02em] text-hb-ink hover:text-hb-brand-text tabular-nums"
                    >
                      {STORE.tel}
                    </a>
                    <a
                      href={telHref(STORE.mobile)}
                      className="block text-hb-sm font-medium text-hb-brand-text hover:underline tabular-nums"
                    >
                      매입 직통 {STORE.mobile}
                    </a>
                    <p className="pt-1 text-hb-xs text-hb-text-secondary break-keep">
                      {STORE.roadAddress}
                    </p>
                    <p className="text-hb-xs text-hb-text-muted tabular-nums">
                      {STORE.hours} ({STORE.closed})
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setAllCategoryOpen(false)}
                    className="self-start rounded-lg border border-hb-border bg-hb-canvas px-3 py-1.5 text-hb-xs font-medium text-hb-ink hover:border-hb-border-strong hover:bg-white transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink"
                  >
                    메뉴 닫기
                  </button>
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {/* 모바일 하단 바텀시트 메뉴 */}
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
        className="hb-drawer lg:hidden w-full max-w-full max-h-[86dvh] rounded-t-2xl bg-white p-0 border-0 shadow-floating overscroll-contain flex-col open:flex"
      >
        <div className="pt-2.5 pb-3 px-5 border-b border-hb-border bg-white rounded-t-2xl">
          <div
            aria-hidden="true"
            className="mx-auto mb-3 h-1 w-10 rounded-full bg-hb-border-strong"
          />
          <div className="flex items-center justify-between gap-3">
            <Link
              href="/"
              onClick={() => setMenuOpen(false)}
              className="inline-flex items-center rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink"
            >
              <HanbatBrandLogo size="compact" />
            </Link>
            <button
              type="button"
              onClick={() => setMenuOpen(false)}
              className="grid h-9 w-9 place-items-center rounded-full border border-hb-border bg-hb-canvas text-hb-ink hover:border-hb-border-strong hover:bg-hb-warm active:scale-[0.96] transition-[background-color,border-color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation]"
              aria-label="메뉴 닫기"
            >
              <Icon d={ICON.close} className="w-5 h-5" />
            </button>
          </div>
        </div>

        <nav
          className="flex-1 overflow-y-auto px-5 py-4 space-y-5"
          aria-label="모바일 메뉴 목록"
        >
          <div>
            <p className="text-hb-xs font-medium text-hb-text-muted mb-1.5 px-1">
              주요 메뉴
            </p>
            <ul className="divide-y divide-hb-border">
              {HEADER_NAV.map((item) => {
                const isActive =
                  item.matchPrefix && pathname?.startsWith(item.matchPrefix);
                return (
                  <li key={item.label}>
                    <Link
                      href={item.href}
                      onClick={() => setMenuOpen(false)}
                      className={`flex min-h-[48px] items-center justify-between px-1 py-3 text-hb-base transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-hb-navy ${
                        isActive
                          ? "font-semibold text-hb-brand-text"
                          : "font-medium text-hb-ink hover:text-hb-brand-text"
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
            <p className="text-hb-xs font-medium text-hb-text-muted mb-2 px-1">
              품목별 바로가기
            </p>
            <div className="grid grid-cols-2 gap-2">
              {DRAWER_QUICK_CATEGORIES.map((cat) => (
                <Link
                  key={cat.label}
                  href={cat.href}
                  onClick={() => setMenuOpen(false)}
                  className="flex min-h-[46px] items-center justify-between rounded-lg border border-hb-border bg-hb-canvas px-3.5 py-2.5 text-hb-sm font-medium text-hb-ink hover:border-hb-border-strong hover:bg-white active:scale-[0.98] transition-[background-color,border-color,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-navy [touch-action:manipulation]"
                >
                  <span className="truncate">{cat.label}</span>
                  <Icon
                    d={ICON.right}
                    className="w-3.5 h-3.5 text-hb-text-muted shrink-0"
                  />
                </Link>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-hb-border bg-hb-canvas p-4 text-hb-xs text-hb-text-secondary space-y-1">
            <p className="text-hb-sm font-semibold text-hb-ink">
              {STORE.name} · {STORE.since}년 개업
            </p>
            <p>
              {STORE.address} ({STORE.addressNote})
            </p>
            <p className="tabular-nums">
              {STORE.hours} ({STORE.closed}) · {STORE.tel}
            </p>
          </div>
        </nav>

        <div className="grid grid-cols-2 gap-2.5 border-t border-hb-border bg-white px-5 pt-3 pb-[max(16px,env(safe-area-inset-bottom))]">
          <a
            href={telHref(STORE.tel)}
            onClick={() =>
              trackEvent("click_tel_consult", { location: "mobile_drawer" })
            }
            className="hb-btn-primary h-12 rounded-lg text-hb-sm [touch-action:manipulation]"
          >
            <Icon d={ICON.phone} className="w-4 h-4 text-white/80" />
            <span>전화 상담</span>
          </a>
          <a
            href={STORE.kakaoChat}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() =>
              trackEvent("click_kakao_consult", { location: "mobile_drawer" })
            }
            className="hb-btn-kakao h-12 rounded-lg text-hb-sm [touch-action:manipulation]"
          >
            <Icon d={ICON.chat} className="w-4 h-4" />
            <span>카톡 상담</span>
          </a>
        </div>
      </dialog>
    </>
  );
}
