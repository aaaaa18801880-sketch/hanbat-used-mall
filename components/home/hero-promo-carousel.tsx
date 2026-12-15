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
  desktopScrimStyle: React.CSSProperties;
}

function getCtaBadgeClass(theme: HeroBannerSlide["theme"]): string {
  switch (theme) {
    case "charcoal-bronze":
    case "store-photo":
      return "bg-hb-ink/10 text-hb-ink";
    default:
      return "bg-white/15 text-white";
  }
}

function getSlideScrims(theme: HeroBannerSlide["theme"]): SlideScrims {
  switch (theme) {
    case "glacial-blue":
    case "champagne-gold":
    case "sage-mist":
      return {
        mobileBackdropStyle: {
          background:
            "linear-gradient(180deg, rgba(246,249,254,0.95) 0%, rgba(246,249,254,0.82) 54%, rgba(246,249,254,0.14) 100%)",
        },
        desktopScrimStyle: {
          background:
            "radial-gradient(ellipse 68% 92% at 14% 50%, rgba(248,250,255,0.94) 0%, rgba(244,247,252,0.78) 44%, rgba(244,247,252,0) 76%)",
        },
      };
    case "midnight-navy":
    case "charcoal-bronze":
      return {
        mobileBackdropStyle: {
          background:
            "linear-gradient(180deg, rgba(20,26,35,0.92) 0%, rgba(20,26,35,0.78) 56%, rgba(20,26,35,0.18) 100%)",
        },
        desktopScrimStyle: {
          background:
            "radial-gradient(ellipse 70% 94% at 16% 52%, rgba(20,26,35,0.92) 0%, rgba(20,26,35,0.74) 44%, rgba(20,26,35,0) 76%)",
        },
      };
    case "store-photo":
    default:
      return {
        mobileBackdropStyle: {
          background:
            "linear-gradient(180deg, rgba(20,26,35,0.92) 0%, rgba(20,26,35,0.78) 56%, rgba(20,26,35,0.28) 100%)",
        },
        desktopScrimStyle: {
          background:
            "linear-gradient(100deg, rgba(20,26,35,0.94) 0%, rgba(20,26,35,0.82) 42%, rgba(20,26,35,0.24) 68%, rgba(20,26,35,0) 100%)",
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
  const ctaBadgeClass = getCtaBadgeClass(activeSlide.theme);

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
          `${total}개 중 ${nextIndex + 1}번째 배너: ${target.headlineTop} ${target.headlineBottom}`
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

  const handleScrollDown = () => {
    if (typeof document === "undefined") return;
    const nextSection = document.getElementById("buyback-summary-section");
    if (nextSection) {
      nextSection.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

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
        48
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
      {/* 100vw 풀스크린 히어로 배너 캐러셀 (드래그 스와이프 + 투명 오버레이 상단 헤더 컬러 연동) */}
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
          {/* 배경 비주얼 레이어: 100vw 풀블리드 배경 위에 대형 16:9 스튜디오 비주얼을 우측 배치 */}
          <div className="pointer-events-none absolute inset-0 flex justify-center overflow-hidden">
            <div
              ref={parallaxLayerRef}
              className="relative h-full w-full max-w-[1800px] will-change-transform"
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
                    : "object-cover object-right";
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
                    className={`pointer-events-none absolute inset-0 flex justify-end ${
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
                          sizes="(max-width: 639px) 100vw, (max-width: 1023px) 1120px, (max-width: 1279px) 1320px, (max-width: 1535px) 1520px, 1680px"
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

          {/* 모바일 상단 텍스트 보호 그라데이션 */}
          <div
            className="pointer-events-none absolute inset-0 sm:hidden"
            style={scrims.mobileBackdropStyle}
            aria-hidden="true"
          />
          {/* 태블릿·데스크톱 좌측 공기감 있는 라디얼 보호 그라데이션 */}
          <div
            className="pointer-events-none hidden sm:block absolute inset-0"
            style={scrims.desktopScrimStyle}
            aria-hidden="true"
          />

          {/* 중앙 컨테이너 정렬 콘텐츠 레이어 (불필요한 장식 문구 없이 핵심 2줄 카피 + CTA 집중) */}
          <div className="hb-container relative z-10 pt-24 pb-28 sm:pt-28 sm:pb-32 lg:pt-32 lg:pb-32">
            <div
              style={{
                transform: isDragging
                  ? `translate3d(${dragOffsetX * 0.32}px, 0, 0)`
                  : undefined,
                opacity: Math.max(0.7, 1 - dragProgress * 0.3),
              }}
              className={`max-w-full sm:max-w-[60%] lg:max-w-[54%] ${
                isDragging
                  ? "transition-none"
                  : "transition-[opacity,transform] duration-300 ease-out"
              }`}
            >
              {/* 1. 강약 대비 2줄 메인 헤드라인 (접근성·SEO H1 유지, 슬라이드 전환 시 부드러운 리프트 모션) */}
              <h1
                key={`headline-${activeSlide.id}`}
                id="hero-title"
                className="hb-banner-h1 hb-hero-enter"
              >
                <span className="hb-banner-h1-top block font-bold opacity-90 md:whitespace-nowrap">
                  {activeSlide.headlineTop}
                </span>
                <span className="hb-banner-h1-bottom block mt-2 sm:mt-2.5 font-extrabold md:whitespace-nowrap">
                  {activeSlide.headlineBottom}
                </span>
              </h1>

              {/* 2. 직선형 아키텍처 CTA */}
              <div
                key={`cta-${activeSlide.id}`}
                className="mt-7 sm:mt-9 flex items-center gap-3 hb-hero-enter-delay"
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
                    className="hb-banner-cta group/cta inline-flex min-h-[48px] sm:min-h-[52px] items-center gap-3.5 rounded-full pl-6 pr-2.5 py-2 text-hb-sm sm:text-hb-base font-bold shadow-sm transition-[background-color,transform,box-shadow] duration-200 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-hb-ink [touch-action:manipulation]"
                  >
                    <span>{activeSlide.ctaLabel}</span>
                    <span
                      className={`grid h-8 w-8 sm:h-9 sm:w-9 place-items-center rounded-full transition-transform duration-200 group-hover/cta:translate-x-0.5 ${ctaBadgeClass}`}
                    >
                      <Icon d={ICON.arrow} className="w-4 h-4 shrink-0" />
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
                    className="hb-banner-cta group/cta inline-flex min-h-[48px] sm:min-h-[52px] items-center gap-3.5 rounded-full pl-6 pr-2.5 py-2 text-hb-sm sm:text-hb-base font-bold shadow-sm transition-[background-color,transform,box-shadow] duration-200 active:scale-[0.97] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-hb-ink [touch-action:manipulation]"
                  >
                    <span>{activeSlide.ctaLabel}</span>
                    <span
                      className={`grid h-8 w-8 sm:h-9 sm:w-9 place-items-center rounded-full transition-transform duration-200 group-hover/cta:translate-x-0.5 ${ctaBadgeClass}`}
                    >
                      <Icon d={ICON.arrow} className="w-4 h-4 shrink-0" />
                    </span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* 좌우 이전/다음 슬라이드 버튼 (데스크톱 호버·포커스 및 터치 태블릿 노출) */}
          <button
            type="button"
            onClick={() => goStep(-1)}
            aria-label="이전 기획전 배너 보기"
            className="hidden sm:grid absolute left-5 lg:left-8 top-1/2 -translate-y-1/2 z-20 h-11 w-11 place-items-center rounded-full bg-white/90 text-hb-ink shadow-sm backdrop-blur-sm border border-hb-ink/15 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-90 hover:bg-hb-ink hover:text-white active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink transition-all duration-150 cursor-pointer [touch-action:manipulation]"
          >
            <Icon d={ICON.left} className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => goStep(1)}
            aria-label="다음 기획전 배너 보기"
            className="hidden sm:grid absolute right-5 lg:right-8 top-1/2 -translate-y-1/2 z-20 h-11 w-11 place-items-center rounded-full bg-white/90 text-hb-ink shadow-sm backdrop-blur-sm border border-hb-ink/15 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-90 hover:bg-hb-ink hover:text-white active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink transition-all duration-150 cursor-pointer [touch-action:manipulation]"
          >
            <Icon d={ICON.right} className="w-5 h-5" />
          </button>

          {/* 하단 컨트롤 바 (간결한 세그먼트 인디케이터 + 미니멀 재생·스크롤 컨트롤) */}
          <div className="pointer-events-none absolute inset-x-0 bottom-5 sm:bottom-7 z-20">
            <div className="hb-container flex items-center justify-between gap-3 sm:gap-5">
              {/* 간결한 6분할 세그먼트 라인 인디케이터 */}
              <div
                className="pointer-events-auto flex flex-1 max-w-[220px] sm:max-w-[280px] items-center gap-1.5"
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
                      className="flex-1 inline-flex min-h-[28px] items-center justify-center py-2 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white rounded-full [touch-action:manipulation]"
                    >
                      <span
                        className={`hb-banner-dot block w-full rounded-full transition-[height,background-color] duration-200 ${
                          isCurrent ? "h-[3px]" : "h-[2px]"
                        }`}
                        aria-selected={isCurrent}
                      />
                    </button>
                  );
                })}
              </div>

              {/* 우측 하단 필형 컨트롤 바 (카운터 + 일시정지 + 이전/다음 + 하단 이동) */}
              <div className="pointer-events-auto inline-flex items-center gap-1.5 shrink-0">
                <div className="inline-flex h-9 items-center gap-2 rounded-full border border-white/15 bg-hb-ink/85 px-3.5 text-hb-xs font-mono font-bold text-white backdrop-blur-md tabular-nums">
                  <span>
                    {String(activeIndex + 1).padStart(2, "0")} / {String(total).padStart(2, "0")}
                  </span>
                  <span className="h-2.5 w-px bg-white/25" aria-hidden="true" />
                  <button
                    type="button"
                    onClick={() => setIsPaused((prev) => !prev)}
                    aria-label={isPaused ? "배너 자동 재생" : "배너 자동 재생 일시정지"}
                    className="px-1 font-sans text-white/90 hover:text-white cursor-pointer [touch-action:manipulation]"
                  >
                    {isPaused ? "재생" : "정지"}
                  </button>
                </div>

                <div className="inline-flex h-9 items-center overflow-hidden rounded-full border border-white/15 bg-hb-ink/85 text-white backdrop-blur-md">
                  <button
                    type="button"
                    onClick={() => goStep(-1)}
                    aria-label="이전 배너"
                    className="grid h-9 w-9 place-items-center hover:bg-white/15 cursor-pointer [touch-action:manipulation]"
                  >
                    <Icon d={ICON.left} className="w-3.5 h-3.5" />
                  </button>
                  <span className="h-3 w-px bg-white/25" aria-hidden="true" />
                  <button
                    type="button"
                    onClick={() => goStep(1)}
                    aria-label="다음 배너"
                    className="grid h-9 w-9 place-items-center hover:bg-white/15 cursor-pointer [touch-action:manipulation]"
                  >
                    <Icon d={ICON.right} className="w-3.5 h-3.5" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleScrollDown}
                  aria-label="아래 주요 서비스 섹션으로 이동"
                  title="아래 섹션으로 이동"
                  className="hidden lg:grid h-9 w-9 place-items-center rounded-full border border-white/15 bg-hb-ink/85 text-white/90 hover:text-white hover:bg-hb-ink active:scale-[0.96] backdrop-blur-md transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white [touch-action:manipulation]"
                >
                  <Icon d={ICON.down} className="w-3.5 h-3.5" />
                </button>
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
