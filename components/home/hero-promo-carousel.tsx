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

          {/* 중앙 컨테이너 정렬 콘텐츠 레이어 (대형 Light/ExtraBold 대비 타이포 + 직선형 아웃라인 필 CTA) */}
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
              {/* 1. 2줄 Light(300) 리드 + ExtraBold(800) 브랜드 포컬 헤드라인 */}
              <div
                key={`headline-${activeSlide.id}`}
                className="hb-hero-enter"
              >
                <h1 id="hero-title" className="hb-banner-h1">
                  <span className="hb-banner-h1-lead block md:whitespace-nowrap">
                    {activeSlide.headlineLeadLines[0]}
                  </span>
                  <span className="hb-banner-h1-lead block md:whitespace-nowrap">
                    {activeSlide.headlineLeadLines[1]}
                  </span>
                  <span className="hb-banner-h1-focal block mt-2 sm:mt-2.5 md:whitespace-nowrap">
                    {activeSlide.headlineBottom}
                  </span>
                </h1>
              </div>

              {/* 2. 투명 1.5px 라인 아웃라인 필 CTA */}
              <div
                key={`cta-${activeSlide.id}`}
                className="mt-9 sm:mt-12 flex items-center gap-3 hb-hero-enter-delay"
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
                    className="hb-banner-cta group/cta inline-flex min-w-[180px] sm:min-w-[204px] h-[48px] sm:h-[54px] items-center justify-between gap-7 rounded-full px-6 sm:px-7 text-hb-sm sm:text-hb-base font-semibold tracking-[-0.016em] transition-[background-color,color,border-color,transform] duration-200 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-brand focus-visible:ring-offset-2 [touch-action:manipulation]"
                  >
                    <span>{activeSlide.ctaLabel}</span>
                    <Icon
                      d={ICON.arrow}
                      strokeWidth={1.75}
                      className="w-4 h-4 shrink-0 transition-transform duration-200 group-hover/cta:translate-x-1"
                    />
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
                    className="hb-banner-cta group/cta inline-flex min-w-[180px] sm:min-w-[204px] h-[48px] sm:h-[54px] items-center justify-between gap-7 rounded-full px-6 sm:px-7 text-hb-sm sm:text-hb-base font-semibold tracking-[-0.016em] transition-[background-color,color,border-color,transform] duration-200 active:scale-[0.97] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-brand focus-visible:ring-offset-2 [touch-action:manipulation]"
                  >
                    <span>{activeSlide.ctaLabel}</span>
                    <Icon
                      d={ICON.arrow}
                      strokeWidth={1.75}
                      className="w-4 h-4 shrink-0 transition-transform duration-200 group-hover/cta:translate-x-1"
                    />
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* 하단 컨트롤 바 (좌측 세그먼트 라인 + 우측 미니멀 카운터 & 화이트 원형 화살표) */}
          <div className="pointer-events-none absolute inset-x-0 bottom-6 sm:bottom-8 z-20">
            <div className="hb-container flex items-center justify-between gap-4">
              {/* 간결한 6분할 세그먼트 라인 인디케이터 */}
              <div
                className="pointer-events-auto flex flex-1 max-w-[180px] sm:max-w-[240px] items-center gap-1.5"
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
                      className="flex-1 inline-flex min-h-[28px] items-center justify-center py-2 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-brand rounded-full [touch-action:manipulation]"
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

              {/* 우측 하단 미니멀 컨트롤 (언박스드 01/06 카운터 + 원형 화이트 ← → 버튼) */}
              <div className="pointer-events-auto inline-flex items-center gap-3 sm:gap-4 shrink-0">
                <div className="hb-banner-nav-counter inline-flex items-baseline gap-0.5 text-hb-sm sm:text-hb-base tracking-[-0.02em] tabular-nums select-none">
                  <strong className="font-bold">
                    {String(activeIndex + 1).padStart(2, "0")}
                  </strong>
                  <span className="hb-banner-nav-counter-muted font-medium">
                    /{String(total).padStart(2, "0")}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => setIsPaused((prev) => !prev)}
                  aria-label={
                    isPaused ? "배너 자동 재생" : "배너 자동 재생 일시정지"
                  }
                  className="hb-banner-nav-counter text-hb-xs font-semibold opacity-75 hover:opacity-100 transition-opacity cursor-pointer px-1 py-1 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-brand [touch-action:manipulation]"
                >
                  {isPaused ? "재생" : "정지"}
                </button>

                <div className="inline-flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => goStep(-1)}
                    aria-label="이전 기획전 배너 보기"
                    className="hb-banner-nav-btn grid h-9 w-9 sm:h-10 sm:w-10 place-items-center rounded-full transition-[background-color,color,transform,box-shadow] duration-150 active:scale-[0.94] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-brand [touch-action:manipulation]"
                  >
                    <Icon
                      d={ICON.arrow}
                      strokeWidth={1.85}
                      className="w-4 h-4 rotate-180"
                    />
                  </button>
                  <button
                    type="button"
                    onClick={() => goStep(1)}
                    aria-label="다음 기획전 배너 보기"
                    className="hb-banner-nav-btn grid h-9 w-9 sm:h-10 sm:w-10 place-items-center rounded-full transition-[background-color,color,transform,box-shadow] duration-150 active:scale-[0.94] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-brand [touch-action:manipulation]"
                  >
                    <Icon
                      d={ICON.arrow}
                      strokeWidth={1.85}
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
