// 파일 경로: components/home/hero-promo-carousel.tsx
"use client";

import React, {
  useState,
  useEffect,
  useCallback,
  useRef,
  useSyncExternalStore,
} from "react";
import Link from "next/link";
import {
  HERO_BANNER_SLIDES,
  clampBannerDragOffset,
  getWrappedBannerIndex,
  resolveBannerSwipeDelta,
  splitHeroHighlight,
  type HeroBannerSlide,
} from "../../lib/hero-banners";
import { Icon, ICON } from "../../lib/icons";
import { computeScrollParallaxOffset } from "../../lib/motion-math";
import { trackEvent } from "../../lib/site";

const AUTOPLAY_INTERVAL_MS = 5500;
const DRAG_ACTIVATION_PX = 8;

function subscribeDocumentVisibility(onChange: () => void): () => void {
  if (typeof document === "undefined") return () => {};
  document.addEventListener("visibilitychange", onChange);
  return () => document.removeEventListener("visibilitychange", onChange);
}

function getDocumentHiddenSnapshot(): boolean {
  return typeof document !== "undefined" ? document.hidden : false;
}

function getDocumentHiddenServerSnapshot(): boolean {
  return false;
}

interface SlideScrims {
  mobileBackdropStyle: React.CSSProperties;
  desktopScrimStyle?: React.CSSProperties;
  topEdgeStyle: React.CSSProperties;
  bottomEdgeStyle: React.CSSProperties;
}

function getSlideScrims(theme: HeroBannerSlide["theme"]): SlideScrims {
  switch (theme) {
    case "glacial-blue":
      return {
        mobileBackdropStyle: {
          background:
            "linear-gradient(180deg, rgba(20,24,28,0.68) 0%, rgba(20,24,28,0.42) 48%, rgba(20,24,28,0.06) 76%, rgba(244,243,240,0.78) 100%)",
        },
        desktopScrimStyle: {
          background:
            "linear-gradient(96deg, rgba(20,24,28,0.34) 0%, rgba(20,24,28,0.2) 34%, rgba(20,24,28,0) 60%)",
        },
        topEdgeStyle: {
          background:
            "linear-gradient(180deg, rgba(245,245,243,0.44) 0%, rgba(245,245,243,0) 100%)",
        },
        bottomEdgeStyle: {
          background:
            "linear-gradient(0deg, rgba(244,243,240,0.78) 0%, rgba(244,243,240,0.34) 55%, rgba(244,243,240,0) 100%)",
        },
      };
    case "champagne-gold":
      return {
        mobileBackdropStyle: {
          background:
            "linear-gradient(180deg, rgba(244,241,234,0.88) 0%, rgba(244,241,234,0.52) 44%, rgba(244,241,234,0.04) 76%, rgba(244,241,234,0.72) 100%)",
        },
        topEdgeStyle: {
          background:
            "linear-gradient(180deg, rgba(248,246,241,0.42) 0%, rgba(248,246,241,0) 100%)",
        },
        bottomEdgeStyle: {
          background:
            "linear-gradient(0deg, rgba(244,241,235,0.78) 0%, rgba(244,241,235,0.34) 55%, rgba(244,241,235,0) 100%)",
        },
      };
    case "sage-mist":
      return {
        mobileBackdropStyle: {
          background:
            "linear-gradient(180deg, rgba(235,242,239,0.88) 0%, rgba(235,242,239,0.52) 44%, rgba(235,242,239,0.04) 76%, rgba(235,242,239,0.72) 100%)",
        },
        topEdgeStyle: {
          background:
            "linear-gradient(180deg, rgba(240,246,243,0.42) 0%, rgba(240,246,243,0) 100%)",
        },
        bottomEdgeStyle: {
          background:
            "linear-gradient(0deg, rgba(236,242,239,0.78) 0%, rgba(236,242,239,0.34) 55%, rgba(236,242,239,0) 100%)",
        },
      };
    case "midnight-navy":
    case "charcoal-bronze":
      return {
        mobileBackdropStyle: {
          background:
            "linear-gradient(180deg, rgba(16,24,35,0.84) 0%, rgba(16,24,35,0.46) 46%, rgba(16,24,35,0.08) 76%, rgba(16,24,35,0.78) 100%)",
        },
        topEdgeStyle: {
          background:
            "linear-gradient(180deg, rgba(14,20,30,0.48) 0%, rgba(14,20,30,0) 100%)",
        },
        bottomEdgeStyle: {
          background:
            "linear-gradient(0deg, rgba(14,20,30,0.76) 0%, rgba(14,20,30,0.32) 55%, rgba(14,20,30,0) 100%)",
        },
      };
    case "store-photo":
    default:
      return {
        mobileBackdropStyle: {
          background:
            "linear-gradient(180deg, rgba(12,18,26,0.92) 0%, rgba(12,18,26,0.72) 48%, rgba(12,18,26,0.34) 76%, rgba(12,18,26,0.9) 100%)",
        },
        desktopScrimStyle: {
          background:
            "linear-gradient(92deg, rgba(13,19,27,0.97) 0%, rgba(13,19,27,0.93) 22%, rgba(13,19,27,0.76) 40%, rgba(13,19,27,0.34) 58%, rgba(13,19,27,0.06) 76%, rgba(13,19,27,0.14) 90%, rgba(13,19,27,0.78) 100%)",
        },
        topEdgeStyle: {
          background:
            "linear-gradient(180deg, rgba(12,18,26,0.76) 0%, rgba(12,18,26,0.28) 55%, rgba(12,18,26,0) 100%)",
        },
        bottomEdgeStyle: {
          background:
            "linear-gradient(0deg, rgba(12,18,26,0.9) 0%, rgba(12,18,26,0.46) 56%, rgba(12,18,26,0) 100%)",
        },
      };
  }
}

function isInteractiveDragTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  return Boolean(
    target.closest('a, button, input, textarea, select, [role="tab"]')
  );
}

export function HeroPromoCarousel({
  onOpenVisitModal,
  activeIndex: controlledIndex,
  onActiveIndexChange,
}: {
  sellingCount?: number;
  onOpenVisitModal: () => void;
  activeIndex?: number;
  onActiveIndexChange?: (nextIndex: number) => void;
}) {
  const [uncontrolledIndex, setUncontrolledIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [dragOffsetX, setDragOffsetX] = useState(0);
  const [liveStatus, setLiveStatus] = useState("");
  const [readyForNeighbors, setReadyForNeighbors] = useState(false);

  const dragStateRef = useRef<{
    pointerId: number | null;
    startX: number;
    startY: number;
    startTime: number;
    hasCaptured: boolean;
    lockedAxis: "x" | "y" | null;
  }>({
    pointerId: null,
    startX: 0,
    startY: 0,
    startTime: 0,
    hasCaptured: false,
    lockedAxis: null,
  });
  const suppressClickRef = useRef(false);
  const heroSectionRef = useRef<HTMLElement | null>(null);
  const parallaxLayerRef = useRef<HTMLDivElement | null>(null);

  const total = HERO_BANNER_SLIDES.length;
  const activeIndex = controlledIndex ?? uncontrolledIndex;
  const activeSlide = HERO_BANNER_SLIDES[activeIndex] ?? HERO_BANNER_SLIDES[0];
  const scrims = getSlideScrims(activeSlide.theme);

  const isDocumentHidden = useSyncExternalStore(
    subscribeDocumentVisibility,
    getDocumentHiddenSnapshot,
    getDocumentHiddenServerSnapshot
  );

  const commitIndex = useCallback(
    (nextIndex: number) => {
      setReadyForNeighbors(true);
      if (onActiveIndexChange) {
        onActiveIndexChange(nextIndex);
      } else {
        setUncontrolledIndex(nextIndex);
      }
    },
    [onActiveIndexChange]
  );

  const selectSlide = useCallback(
    (nextIndex: number, announce = true) => {
      commitIndex(nextIndex);
      if (announce) {
        const target = HERO_BANNER_SLIDES[nextIndex];
        setLiveStatus(
          `${total}개 중 ${nextIndex + 1}번째 배너: ${target.headlineBottom} — ${target.subtitle}`
        );
      }
    },
    [commitIndex, total]
  );

  const goStep = useCallback(
    (delta: number) => {
      const next = getWrappedBannerIndex(activeIndex, delta, total);
      selectSlide(next, true);
    },
    [activeIndex, selectSlide, total]
  );

  // GPU 스크롤 패럴랙스 (React 리렌더 없이 rAF로 transform 직접 갱신)
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let rafId = 0;

    const updateParallax = () => {
      rafId = 0;
      const section = heroSectionRef.current;
      const layer = parallaxLayerRef.current;
      if (!section || !layer) return;
      const offset = computeScrollParallaxOffset(
        window.scrollY,
        section.offsetHeight || 680,
        42
      );
      layer.style.transform = `translate3d(0, ${offset}px, 0)`;
    };

    const onScroll = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(updateParallax);
    };

    updateParallax();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  useEffect(() => {
    if (isPaused || isHovered || isDragging || isDocumentHidden) return;
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }
    const timer = window.setInterval(() => {
      commitIndex(getWrappedBannerIndex(activeIndex, 1, total));
    }, AUTOPLAY_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [
    activeIndex,
    commitIndex,
    isPaused,
    isHovered,
    isDragging,
    isDocumentHidden,
    total,
  ]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLElement>) => {
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === "A" || tag === "BUTTON" || tag === "INPUT") return;
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      goStep(-1);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      goStep(1);
    }
  };

  const resetDrag = (el: HTMLDivElement | null, pointerId: number | null) => {
    if (
      el &&
      pointerId !== null &&
      dragStateRef.current.hasCaptured &&
      el.hasPointerCapture(pointerId)
    ) {
      el.releasePointerCapture(pointerId);
    }
    dragStateRef.current = {
      pointerId: null,
      startX: 0,
      startY: 0,
      startTime: 0,
      hasCaptured: false,
      lockedAxis: null,
    };
    setIsDragging(false);
    setDragOffsetX(0);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    if (isInteractiveDragTarget(e.target)) return;

    if (!readyForNeighbors) setReadyForNeighbors(true);
    suppressClickRef.current = false;
    dragStateRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      startTime: performance.now(),
      hasCaptured: false,
      lockedAxis: null,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const state = dragStateRef.current;
    if (state.pointerId !== e.pointerId) return;

    const dx = e.clientX - state.startX;
    const dy = e.clientY - state.startY;

    if (state.lockedAxis === null) {
      if (Math.abs(dx) < DRAG_ACTIVATION_PX && Math.abs(dy) < DRAG_ACTIVATION_PX) {
        return;
      }
      if (Math.abs(dy) > Math.abs(dx)) {
        state.lockedAxis = "y";
        return;
      }
      state.lockedAxis = "x";
      suppressClickRef.current = true;
      setIsDragging(true);
      if (!state.hasCaptured) {
        e.currentTarget.setPointerCapture(e.pointerId);
        state.hasCaptured = true;
      }
    }

    if (state.lockedAxis === "x") {
      setDragOffsetX(clampBannerDragOffset(dx));
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const state = dragStateRef.current;
    if (state.pointerId !== e.pointerId) return;

    const rawDx = e.clientX - state.startX;
    const elapsedMs = Math.max(1, performance.now() - state.startTime);
    const shouldResolve = state.lockedAxis === "x";

    resetDrag(e.currentTarget, e.pointerId);

    if (shouldResolve) {
      const delta = resolveBannerSwipeDelta(rawDx, elapsedMs);
      if (delta !== 0) {
        goStep(delta);
      }
    }
  };

  const handlePointerCancel = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStateRef.current.pointerId !== e.pointerId) return;
    resetDrag(e.currentTarget, e.pointerId);
  };

  const handleClickCapture = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!suppressClickRef.current) return;
    suppressClickRef.current = false;
    e.preventDefault();
    e.stopPropagation();
  };

  const dragProgress = Math.min(1, Math.abs(dragOffsetX) / 180);
  const peekNeighborIndex =
    isDragging && Math.abs(dragOffsetX) > 10
      ? getWrappedBannerIndex(activeIndex, dragOffsetX < 0 ? 1 : -1, total)
      : null;

  return (
    <section
      ref={heroSectionRef}
      id="hero-section"
      aria-labelledby="hero-title"
      className="w-full"
    >
      {/* 100vw 풀블리드 건축 쇼룸 히어로 (BALMUDA · V-ZUG · RETIGO 레퍼런스 기반) */}
      <div
        role="region"
        aria-roledescription="carousel"
        aria-label="한밭중고전자 주요 기획전 배너"
        tabIndex={0}
        data-theme={activeSlide.theme}
        onKeyDown={handleKeyDown}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
        onClickCapture={handleClickCapture}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        onFocus={() => setIsHovered(true)}
        onBlur={() => setIsHovered(false)}
        className={`hb-banner-theme group relative w-full overflow-hidden select-none [touch-action:pan-y] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-hb-ink transition-colors duration-500 ${
          isDragging ? "cursor-grabbing" : "cursor-grab"
        }`}
      >
        <div className="hb-hero-stage relative w-full flex flex-col justify-center">
          {/* 배경 비주얼 레이어: 좌우 인위적 안개 마스크 없이 원본 공간 사진 100% 풀블리드 */}
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            <div
              ref={parallaxLayerRef}
              className="relative h-full w-full will-change-transform"
            >
              {HERO_BANNER_SLIDES.map((slide, idx) => {
                const isCurrent = idx === activeIndex;
                const isPeeking = idx === peekNeighborIndex;
                const prevIdx = getWrappedBannerIndex(activeIndex, -1, total);
                const nextIdx = getWrappedBannerIndex(activeIndex, 1, total);
                const isNeighbor = idx === prevIdx || idx === nextIdx;
                const shouldMountImage =
                  isCurrent || isPeeking || (readyForNeighbors && isNeighbor);
                const imgObjectClass =
                  slide.theme === "store-photo"
                    ? "object-cover object-center"
                    : "object-cover object-[76%_center] sm:object-right";
                const slideTransform =
                  isDragging && isCurrent
                    ? `translate3d(${dragOffsetX * 0.55}px, 0, 0)`
                    : isPeeking
                      ? `translate3d(${(dragOffsetX < 0 ? 72 : -72) + dragOffsetX * 0.4}px, 0, 0)`
                      : undefined;
                const slideOpacity = isCurrent
                  ? Math.max(0.65, 1 - dragProgress * 0.35)
                  : isPeeking
                    ? Math.min(0.45, dragProgress * 0.5)
                    : 0;

                return (
                  <div
                    key={slide.id}
                    role="group"
                    aria-roledescription="slide"
                    aria-label={`${total}개 중 ${idx + 1}번째: ${slide.headlineBottom}`}
                    aria-hidden={!isCurrent}
                    style={{
                      transform: slideTransform,
                      opacity: slideOpacity,
                    }}
                    className={`pointer-events-none absolute inset-0 ${
                      isDragging
                        ? "transition-none"
                        : "transition-[opacity,transform] duration-500 ease-out"
                    }`}
                  >
                    <div className="hb-hero-media-frame">
                      {shouldMountImage ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={slide.imageSrc}
                          srcSet={slide.imageSrcSet}
                          sizes="100vw"
                          alt={slide.imageAlt}
                          loading={idx === 0 ? "eager" : "lazy"}
                          decoding="async"
                          fetchPriority={idx === 0 ? "high" : "low"}
                          draggable={false}
                          referrerPolicy="no-referrer"
                          onLoad={
                            idx === 0
                              ? () => setReadyForNeighbors(true)
                              : undefined
                          }
                          className={`absolute inset-0 h-full w-full ${imgObjectClass}`}
                        />
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 모바일 상단 텍스트 가독성 보호 그라데이션 */}
          <div
            className="pointer-events-none absolute inset-0 sm:hidden"
            style={scrims.mobileBackdropStyle}
            aria-hidden="true"
          />
          {/* 야외 전시장(store-photo) 전용 소프트 스크림 */}
          {scrims.desktopScrimStyle ? (
            <div
              className="pointer-events-none hidden sm:block absolute inset-0"
              style={scrims.desktopScrimStyle}
              aria-hidden="true"
            />
          ) : null}
          {/* 투명 오버레이 헤더 보호용 상단 얇은 틴트 */}
          <div
            className="pointer-events-none absolute inset-x-0 top-0 h-24"
            style={scrims.topEdgeStyle}
            aria-hidden="true"
          />
          {/* 하단 V-ZUG 헤어라인 탭 가독성 보호용 하단 소프트 틴트 */}
          <div
            className="pointer-events-none absolute inset-x-0 bottom-0 h-28"
            style={scrims.bottomEdgeStyle}
            aria-hidden="true"
          />

          {/* 중앙 컨테이너 정렬 에디토리얼 레이어 (SiteHeader 1280px 좌측 축과 정밀 정렬) */}
          <div className="mx-auto w-full max-w-[1280px] px-4 sm:px-6 lg:px-8 relative z-10 pt-24 pb-24 sm:pt-28 sm:pb-28">
            <div
              style={{
                transform: isDragging
                  ? `translate3d(${dragOffsetX * 0.32}px, 0, 0)`
                  : undefined,
                opacity: Math.max(0.7, 1 - dragProgress * 0.3),
              }}
              className={`max-w-[36rem] sm:max-w-[50%] lg:max-w-[52%] ${
                isDragging
                  ? "transition-none"
                  : "transition-[opacity,transform] duration-300 ease-out"
              }`}
            >
              <div
                key={`headline-${activeSlide.id}`}
                className="hb-hero-enter"
              >
                <h1 id="hero-title" className="hb-banner-h1">
                  <span className="block whitespace-nowrap">
                    {activeSlide.headlineTop}
                  </span>
                  <span className="hb-banner-h1-accent block mt-1 whitespace-nowrap">
                    {activeSlide.headlineBottom.replace(/ · /g, "\u00A0· ")}
                  </span>
                </h1>
                <p className="hb-banner-subtitle mt-3.5 sm:mt-4 max-w-[44ch]">
                  {(() => {
                    const parts = splitHeroHighlight(
                      activeSlide.subtitle,
                      activeSlide.subtitleHighlight
                    );
                    if (!parts) return activeSlide.subtitle;
                    return (
                      <>
                        {parts.before}
                        <strong className="hb-banner-subtitle-accent">
                          {parts.match}
                        </strong>
                        {parts.after}
                      </>
                    );
                  })()}
                </p>
              </div>

              <div
                key={`cta-${activeSlide.id}`}
                className="mt-6 sm:mt-8 flex items-center hb-hero-enter-delay"
              >
                {activeSlide.action.kind === "link" ? (
                  <Link
                    href={activeSlide.action.href}
                    draggable={false}
                    onClick={() =>
                      trackEvent(
                        activeSlide.id === "commercial-buyback"
                          ? "begin_buyback_inquiry"
                          : "click_situation_preset",
                        {
                          banner_id: activeSlide.id,
                          location: "home_hero_carousel",
                        }
                      )
                    }
                    className="hb-banner-cta group/cta inline-flex h-12 sm:h-14 items-center gap-3 rounded-full pl-6 pr-2.5 sm:pl-7 sm:pr-3 text-hb-sm sm:text-hb-base font-semibold tracking-[-0.015em] transition-[background-color,color,border-color,transform] duration-200 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink focus-visible:ring-offset-2 [touch-action:manipulation]"
                  >
                    <span>{activeSlide.ctaLabel}</span>
                    <span
                      aria-hidden="true"
                      className="hb-banner-cta-arrow grid h-7 w-7 sm:h-8 sm:w-8 shrink-0 place-items-center rounded-full transition-transform duration-200 group-hover/cta:translate-x-0.5"
                    >
                      <Icon
                        d={ICON.arrow}
                        strokeWidth={1.8}
                        className="w-3.5 h-3.5 sm:w-4 sm:h-4"
                      />
                    </span>
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      trackEvent("open_showroom_modal", {
                        location: "hero_banner_carousel",
                      });
                      onOpenVisitModal();
                    }}
                    className="hb-banner-cta group/cta inline-flex h-12 sm:h-14 items-center gap-3 rounded-full pl-6 pr-2.5 sm:pl-7 sm:pr-3 text-hb-sm sm:text-hb-base font-semibold tracking-[-0.015em] transition-[background-color,color,border-color,transform] duration-200 active:scale-[0.98] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink focus-visible:ring-offset-2 [touch-action:manipulation]"
                  >
                    <span>{activeSlide.ctaLabel}</span>
                    <span
                      aria-hidden="true"
                      className="hb-banner-cta-arrow grid h-7 w-7 sm:h-8 sm:w-8 shrink-0 place-items-center rounded-full transition-transform duration-200 group-hover/cta:translate-x-0.5"
                    >
                      <Icon
                        d={ICON.arrow}
                        strokeWidth={1.8}
                        className="w-3.5 h-3.5 sm:w-4 sm:h-4"
                      />
                    </span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* 하단 V-ZUG 스타일 헤어라인 탭 내비게이션 (SiteHeader 1280px 축 정렬) */}
          <div className="pointer-events-none absolute inset-x-0 bottom-5 sm:bottom-7 z-20">
            <div className="mx-auto w-full max-w-[1280px] px-4 sm:px-6 lg:px-8">
              <div className="flex items-center justify-between gap-4 border-t hb-banner-divider pt-3.5">
                {/* 데스크톱·태블릿: 6개 기획전 라벨 탭 (상단 1.5px 활성 바) */}
                <div
                  className="pointer-events-auto hidden md:flex items-center gap-5 lg:gap-7"
                  role="tablist"
                  aria-label="배너 슬라이드 선택"
                >
                  {HERO_BANNER_SLIDES.map((slide, idx) => {
                    const isCurrent = idx === activeIndex;
                    return (
                      <button
                        key={slide.id}
                        type="button"
                        role="tab"
                        aria-selected={isCurrent}
                        aria-label={`${idx + 1}번 배너: ${slide.stepLabel} - ${slide.headlineBottom}`}
                        onClick={() => selectSlide(idx, true)}
                        className="hb-banner-tab relative -mt-[15px] pt-[14px] pb-1 text-hb-xs font-normal tracking-[-0.012em] whitespace-nowrap transition-colors duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink rounded [touch-action:manipulation]"
                      >
                        <span
                          aria-hidden="true"
                          className="hb-banner-tab-bar absolute inset-x-0 top-0 h-[2px] transition-colors duration-200"
                        />
                        <span>{slide.stepLabel}</span>
                      </button>
                    );
                  })}
                </div>

                {/* 모바일: 간결한 6분할 세그먼트 라인 */}
                <div
                  className="pointer-events-auto flex md:hidden flex-1 max-w-[168px] items-center gap-1.5"
                  role="tablist"
                  aria-label="배너 슬라이드 선택"
                >
                  {HERO_BANNER_SLIDES.map((slide, idx) => {
                    const isCurrent = idx === activeIndex;
                    return (
                      <button
                        key={slide.id}
                        type="button"
                        role="tab"
                        aria-selected={isCurrent}
                        aria-label={`${idx + 1}번 배너: ${slide.stepLabel} - ${slide.headlineBottom}`}
                        onClick={() => selectSlide(idx, true)}
                        className="flex-1 inline-flex min-h-[28px] items-center justify-center py-2 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink rounded-full [touch-action:manipulation]"
                      >
                        <span
                          className={`hb-banner-dot block w-full rounded-full transition-[height,background-color] duration-200 ${
                            isCurrent ? "h-[2.5px]" : "h-[1.5px]"
                          }`}
                          aria-selected={isCurrent}
                        />
                      </button>
                    );
                  })}
                </div>

                {/* 우측 절제된 고스트 컨트롤 (그림자 원형 버튼 제거) */}
                <div className="pointer-events-auto inline-flex items-center gap-1.5 sm:gap-2 shrink-0">
                  <span className="hb-banner-nav-counter text-hb-xs font-medium tracking-[-0.01em] tabular-nums select-none mr-1">
                    {String(activeIndex + 1).padStart(2, "0")}
                    <span className="hb-banner-nav-counter-muted">
                      {" "}
                      / {String(total).padStart(2, "0")}
                    </span>
                  </span>

                  <button
                    type="button"
                    onClick={() => setIsPaused((prev) => !prev)}
                    aria-label={
                      isPaused ? "배너 자동 재생" : "배너 자동 재생 일시정지"
                    }
                    className="hb-banner-nav-ghost h-8 px-2 rounded text-hb-xs font-medium transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation]"
                  >
                    {isPaused ? "재생" : "정지"}
                  </button>

                  <button
                    type="button"
                    onClick={() => goStep(-1)}
                    aria-label="이전 기획전 배너 보기"
                    className="hb-banner-nav-ghost grid h-8 w-8 place-items-center rounded transition-colors cursor-pointer active:scale-[0.95] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation]"
                  >
                    <Icon
                      d={ICON.arrow}
                      strokeWidth={1.6}
                      className="w-4 h-4 rotate-180"
                    />
                  </button>
                  <button
                    type="button"
                    onClick={() => goStep(1)}
                    aria-label="다음 기획전 배너 보기"
                    className="hb-banner-nav-ghost grid h-8 w-8 place-items-center rounded transition-colors cursor-pointer active:scale-[0.95] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation]"
                  >
                    <Icon
                      d={ICON.arrow}
                      strokeWidth={1.6}
                      className="w-4 h-4"
                    />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 스크린리더용 슬라이드 변경 라이브 안내 */}
        <p role="status" aria-live="polite" className="sr-only">
          {liveStatus}
        </p>
      </div>
    </section>
  );
}
