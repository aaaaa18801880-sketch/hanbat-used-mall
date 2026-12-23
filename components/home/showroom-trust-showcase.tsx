// 파일 경로: components/home/showroom-trust-showcase.tsx
"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  REFURBISH_STEPS,
  type RefurbishStepId,
} from "../../lib/refurbish-process";
import {
  STORE,
  getCategoryWarrantyInfo,
  telHref,
  trackEvent,
} from "../../lib/site";
import { Icon, ICON } from "../../lib/icons";
import {
  computePinnedRunwayProgress,
  computePinnedRunwayStep,
  computePinnedRunwayTargetScrollY,
} from "../../lib/motion-math";
import { ScrollReveal } from "../motion/showroom-motion";

const AIRCON_WARRANTY = getCategoryWarrantyInfo("에어컨/냉난방기");
const MAJOR_WARRANTY = getCategoryWarrantyInfo("냉장고");
const AIRCON_WARRANTY_TERM = AIRCON_WARRANTY.compactLabel.replace(" 무상보증", "");
const MAJOR_WARRANTY_TERM = MAJOR_WARRANTY.compactLabel.replace(" 무상보증", "");

const STICKY_TOP_PX = 76;

const CONCISE_STEP_COPY: Record<
  RefurbishStepId,
  { highlight: string; mobileTabLabel: string }
> = {
  intake: {
    highlight: "고장·이상 제품 입고 제외",
    mobileTabLabel: "현장 확인",
  },
  wash: {
    highlight: "설치 후 바로 사용하는 위생 상태",
    mobileTabLabel: "고압세척",
  },
  precheck: {
    highlight: "배송 전 실작동 이중 확인",
    mobileTabLabel: "작동 점검",
  },
  delivery: {
    highlight: `에어컨 ${AIRCON_WARRANTY_TERM} · 가전 ${MAJOR_WARRANTY_TERM} 보증`,
    mobileTabLabel: "직배송·A/S",
  },
};

function readStickyTopPx(stickyEl: HTMLElement): number {
  const parsed = Number.parseFloat(window.getComputedStyle(stickyEl).top);
  return Number.isFinite(parsed) ? parsed : STICKY_TOP_PX;
}

export function ShowroomTrustShowcase({
  embedded = false,
}: {
  embedded?: boolean;
}) {
  const [activeStep, setActiveStep] = useState(0);

  const runwayRef = useRef<HTMLDivElement | null>(null);
  const stickyRef = useRef<HTMLDivElement | null>(null);
  const stepFillRefs = useRef<(HTMLSpanElement | null)[]>([]);

  const totalSteps = REFURBISH_STEPS.length;

  // Drive discrete vertical slide transitions inside one unified pinned showcase frame (mobile + desktop)
  // - 진행선(scaleX)은 DOM Ref에 직접 반영해 스크롤 프레임당 React 리렌더를 제거합니다.
  useEffect(() => {
    if (embedded) return;
    const runwayEl = runwayRef.current;
    const stickyEl = stickyRef.current;
    if (!runwayEl || !stickyEl) return;

    let rafId = 0;

    const syncFromScroll = () => {
      rafId = 0;
      const runwayRect = runwayEl.getBoundingClientRect();
      if (runwayRect.height <= 0) return;
      const stickyHeight = stickyEl.offsetHeight || 560;
      const stickyTopPx = readStickyTopPx(stickyEl);
      const progress = computePinnedRunwayProgress(
        runwayRect.top,
        runwayRect.height,
        stickyHeight,
        stickyTopPx
      );
      const nextStep = computePinnedRunwayStep(progress, totalSteps);
      setActiveStep((prev) => (prev === nextStep ? prev : nextStep));

      const segmentSpan = 1 / totalSteps;
      for (let i = 0; i < totalSteps; i += 1) {
        const bar = stepFillRefs.current[i];
        if (!bar) continue;
        const fill = Math.max(
          0,
          Math.min(1, (progress - i / totalSteps) / segmentSpan)
        );
        bar.style.transform = `scaleX(${fill})`;
      }
    };

    const scheduleUpdate = () => {
      if (rafId !== 0) return;
      rafId = window.requestAnimationFrame(syncFromScroll);
    };

    syncFromScroll();
    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", scheduleUpdate, { passive: true });

    return () => {
      if (rafId !== 0) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", scheduleUpdate);
      window.removeEventListener("resize", scheduleUpdate);
    };
  }, [embedded, totalSteps]);

  const scrollToStep = (index: number) => {
    const clampedIndex = Math.max(0, Math.min(totalSteps - 1, index));
    const runwayEl = runwayRef.current;
    const stickyEl = stickyRef.current;
    if (!runwayEl || !stickyEl) {
      setActiveStep(clampedIndex);
      return;
    }

    const targetScrollY = computePinnedRunwayTargetScrollY({
      runwayTopDoc: runwayEl.getBoundingClientRect().top + window.scrollY,
      runwayHeight: runwayEl.offsetHeight,
      stickyHeight: stickyEl.offsetHeight,
      stickyTopPx: readStickyTopPx(stickyEl),
      stepIndex: clampedIndex,
      stepCount: totalSteps,
    });

    const reducedMotion = window.matchMedia?.(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    window.scrollTo({
      top: targetScrollY,
      behavior: reducedMotion ? "auto" : "smooth",
    });
  };

  const bottomTrustBar = (
    <ScrollReveal delayMs={60}>
      <div className="flex flex-col gap-3 rounded-md border border-hb-border bg-hb-canvas px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-hb-xs sm:text-hb-sm text-hb-text-secondary">
          <span className="inline-flex items-center gap-1.5 font-bold text-hb-ink">
            <Icon
              d={ICON.shieldCheck}
              className="w-4 h-4 shrink-0 text-hb-trust"
            />
            <span>매장 기사 방문 A/S 보증</span>
          </span>
          <span className="text-hb-border-strong" aria-hidden="true">
            ·
          </span>
          <span>카드·현금영수증·전자세금계산서 발행</span>
          <span className="hidden md:inline text-hb-border-strong" aria-hidden="true">
            ·
          </span>
          <a
            href={telHref(STORE.tel)}
            className="rounded font-mono font-bold text-hb-ink hover:text-hb-brand-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink focus-visible:ring-offset-2 transition-colors tabular-nums [touch-action:manipulation]"
          >
            전화 문의 {STORE.tel}
          </a>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Link
            href="/gallery"
            onClick={() =>
              trackEvent("click_guide_tool_action", {
                step: "gallery_cta",
                location: "home_showroom_trust_showcase",
              })
            }
            className="hb-btn-primary min-h-[40px] h-10 px-5 text-hb-xs sm:text-hb-sm font-semibold whitespace-nowrap"
          >
            <span>실매물 보기</span>
            <Icon d={ICON.arrow} className="w-3.5 h-3.5 text-white/80" />
          </Link>
        </div>
      </div>
    </ScrollReveal>
  );

  // embedded 페이지용 4단계 카드 그리드
  const responsiveCardGrid = (
    <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
      {REFURBISH_STEPS.map((step, index) => {
        const copy = CONCISE_STEP_COPY[step.id];
        return (
          <li key={step.id} className="flex">
            <ScrollReveal
              delayMs={index * 60}
              variant="up"
              className="flex w-full"
            >
              <div className="group hb-process-card flex w-full flex-col overflow-hidden rounded-md border border-hb-border bg-white hover:border-hb-border-strong hover:-translate-y-0.5 transition-[border-color,transform] duration-200">
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-hb-surface-muted">
                  <Image
                    src={step.imageSrc}
                    alt={step.imageAlt}
                    fill
                    loading="lazy"
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                    quality={85}
                    referrerPolicy="no-referrer"
                    className="object-cover object-center transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                  />
                </div>

                <div className="flex flex-1 flex-col justify-between p-5 sm:p-6">
                  <div>
                    <span className="inline-block font-mono text-hb-sm font-bold tracking-tight text-hb-brand-text tabular-nums">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <h3 className="mt-1.5 text-hb-lg sm:text-hb-xl font-bold text-hb-ink tracking-[-0.024em] leading-[1.3] break-keep">
                      {step.shortTitle}
                    </h3>
                  </div>

                  <div className="mt-5 pt-3.5 border-t border-hb-border flex items-center gap-2 text-hb-sm font-bold text-hb-trust">
                    <Icon
                      d={ICON.check}
                      className="w-4 h-4 shrink-0 text-hb-trust"
                    />
                    <span className="break-keep">{copy.highlight}</span>
                  </div>
                </div>
              </div>
            </ScrollReveal>
          </li>
        );
      })}
    </ol>
  );

  if (embedded) {
    return (
      <div className="space-y-5">
        {responsiveCardGrid}
        {bottomTrustBar}
      </div>
    );
  }

  return (
    <section
      id="refurbish-process-section"
      aria-labelledby="refurbish-process-heading"
      className="border-b border-hb-border bg-white py-10 sm:py-16 md:py-20"
    >
      <div className="hb-container">
        {/* 모바일·태블릿·데스크톱 공통: 상단 타이틀 고정 + 단일 프레임 세로 슬라이드 쇼케이스 + 하단 4단계 선택 덱 */}
        <div className="space-y-6">
          <div
            ref={runwayRef}
            data-active-step={activeStep + 1}
            className="hb-slide-runway"
          >
            <div ref={stickyRef} className="hb-slide-sticky">
              {/* 상단 고정 섹션 타이틀 + 우측 위/아래 슬라이드 이동 컨트롤 */}
              <div className="shrink-0 flex items-end justify-between gap-2 md:gap-6 pb-0.5 md:pb-1">
                <div className="max-w-2xl min-w-0">
                  <h2
                    id="refurbish-process-heading"
                    className="text-hb-lg sm:text-hb-2xl lg:text-hb-3xl font-bold leading-[1.24] md:leading-[1.2] tracking-[-0.03em] text-hb-text-primary break-keep"
                  >
                    <span className="whitespace-nowrap">매입부터 배송·A/S까지,</span>{" "}
                    <br className="md:hidden" />
                    <span className="hb-heading-accent whitespace-nowrap">
                      4단계로 준비합니다
                    </span>
                  </h2>
                </div>

                <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 pb-0.5">
                  <span className="font-mono text-hb-xs sm:text-hb-sm font-bold text-hb-brand-text tabular-nums whitespace-nowrap">
                    {String(activeStep + 1).padStart(2, "0")}
                    <span className="text-hb-text-muted font-medium"> / 04</span>
                  </span>
                  <div className="flex items-center gap-1 sm:gap-1.5 ml-0.5 sm:ml-1">
                    <button
                      type="button"
                      onClick={() => scrollToStep(activeStep - 1)}
                      disabled={activeStep === 0}
                      aria-label="이전 출고 공정 위로 이동"
                      className="grid h-8 w-8 sm:h-9 sm:w-9 place-items-center rounded bg-hb-canvas text-hb-ink border border-hb-border hover:bg-hb-ink hover:text-white hover:border-hb-ink active:scale-95 disabled:opacity-30 disabled:pointer-events-none transition-[background-color,border-color,color,transform,opacity] duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation]"
                    >
                      <Icon d={ICON.up} className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => scrollToStep(activeStep + 1)}
                      disabled={activeStep === totalSteps - 1}
                      aria-label="다음 출고 공정 아래로 이동"
                      className="grid h-8 w-8 sm:h-9 sm:w-9 place-items-center rounded bg-hb-canvas text-hb-ink border border-hb-border hover:bg-hb-ink hover:text-white hover:border-hb-ink active:scale-95 disabled:opacity-30 disabled:pointer-events-none transition-[background-color,border-color,color,transform,opacity] duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation]"
                    >
                      <Icon d={ICON.down} className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>

              {/* 중단: 1장 단일 통합 프레임 (모바일: 상단 사진 중심 + 하단 간결 캡션 / md+: 좌측 7열 사진 + 우측 5열 점검 패널) */}
              <div className="hb-slide-viewport rounded-md border border-hb-border bg-white">
                <div className="flex flex-col md:grid md:grid-cols-12 h-full w-full">
                  {/* 사진 세로 슬라이드 레이어 (모바일에서 flex-1로 가장 큰 비중 차지) */}
                  <div className="relative flex-1 min-h-[210px] w-full md:h-full md:min-h-0 md:col-span-7 overflow-hidden bg-hb-surface-muted border-b md:border-b-0 md:border-r border-hb-border">
                    {REFURBISH_STEPS.map((step, index) => {
                      const isActive = index === activeStep;
                      const isPassed = index < activeStep;
                      return (
                        <div
                          key={step.id}
                          aria-hidden={!isActive}
                          className={`hb-vslide-layer absolute inset-0 ${
                            isActive
                              ? "z-10 translate-y-0 opacity-100"
                              : isPassed
                                ? "z-0 -translate-y-full opacity-0"
                                : "z-0 translate-y-full opacity-0"
                          }`}
                        >
                          <Image
                            src={step.imageSrc}
                            alt={step.imageAlt}
                            fill
                            loading={index <= 1 ? "eager" : "lazy"}
                            sizes="(max-width: 767px) 100vw, (min-width: 1280px) 670px, 58vw"
                            quality={90}
                            referrerPolicy="no-referrer"
                            className="object-cover object-center"
                          />
                        </div>
                      );
                    })}
                  </div>

                  {/* 단계별 핵심 점검 정보 패널 (모바일: 간결 고정 높이 캡션 / md+: 3개 핵심 지표 포함) */}
                  <div className="relative h-[116px] sm:h-[124px] shrink-0 md:h-full md:col-span-5 overflow-hidden bg-white">
                    {REFURBISH_STEPS.map((step, index) => {
                      const copy = CONCISE_STEP_COPY[step.id];
                      const isActive = index === activeStep;
                      const isPassed = index < activeStep;
                      return (
                        <article
                          key={step.id}
                          aria-hidden={!isActive}
                          className={`hb-vslide-layer absolute inset-0 flex flex-col justify-between px-4 py-3.5 sm:px-5 sm:py-4 md:p-6 lg:p-8 ${
                            isActive
                              ? "z-10 translate-y-0 opacity-100"
                              : isPassed
                                ? "z-0 -translate-y-6 opacity-0 pointer-events-none"
                                : "z-0 translate-y-6 opacity-0 pointer-events-none"
                          }`}
                        >
                          <div>
                            <div className="flex items-baseline gap-2">
                              <span className="font-mono text-hb-sm md:text-hb-xl font-bold tracking-tight text-hb-brand-text tabular-nums">
                                {String(index + 1).padStart(2, "0")}
                              </span>
                              <span className="hidden md:inline font-mono text-hb-xs font-medium text-hb-text-muted tabular-nums">
                                / 04
                              </span>
                              <h3 className="md:hidden text-hb-base sm:text-hb-lg font-bold text-hb-ink tracking-[-0.025em] leading-[1.25] break-keep">
                                {step.shortTitle}
                              </h3>
                            </div>

                            <h3 className="hidden md:block mt-2 text-hb-2xl font-bold text-hb-ink tracking-[-0.03em] leading-[1.24] break-keep">
                              {step.shortTitle}
                            </h3>

                            <dl className="hidden md:block mt-6 border-t border-hb-ink/15 divide-y divide-hb-border">
                              {step.metrics.map((metric) => (
                                <div
                                  key={metric.label}
                                  className="flex items-center justify-between gap-3 py-3"
                                >
                                  <dt className="text-hb-xs font-medium text-hb-text-secondary shrink-0">
                                    {metric.label}
                                  </dt>
                                  <dd className="text-hb-sm font-semibold text-hb-ink text-right break-keep">
                                    {metric.value}
                                  </dd>
                                </div>
                              ))}
                            </dl>
                          </div>

                          <div className="pt-2.5 md:pt-4 border-t border-hb-border flex items-center gap-2 text-hb-xs sm:text-hb-sm font-bold text-hb-trust">
                            <Icon
                              d={ICON.check}
                              className="w-4 h-4 shrink-0 text-hb-trust"
                            />
                            <span className="break-keep">{copy.highlight}</span>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* 하단: 4단계 선택 덱 (실시간 스크롤 진행선 + 탭 즉시 이동) */}
              <ol
                className="shrink-0 grid grid-cols-4 gap-1.5 sm:gap-2 md:grid-cols-2 lg:grid-cols-4 md:gap-4 pt-0.5 md:pt-1"
                aria-label="4단계 출고 공정 선택"
              >
                {REFURBISH_STEPS.map((step, index) => {
                  const copy = CONCISE_STEP_COPY[step.id];
                  const isActive = index === activeStep;
                  return (
                    <li key={step.id} className="flex">
                      <button
                        type="button"
                        onClick={() => scrollToStep(index)}
                        aria-current={isActive ? "step" : undefined}
                        className={`group relative flex w-full flex-col justify-between overflow-hidden rounded md:rounded-md border px-2 py-2 sm:px-3 sm:py-2.5 md:px-4 md:py-3.5 text-left transition-[opacity,border-color,background-color,transform] duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink focus-visible:ring-offset-2 [touch-action:manipulation] ${
                          isActive
                            ? "border-hb-ink bg-white opacity-100 md:-translate-y-0.5"
                            : "border-hb-border bg-hb-canvas/70 opacity-75 hover:opacity-100 hover:border-hb-border-strong hover:bg-white"
                        }`}
                      >
                        {/* 상단 스크롤 연동 진행선 */}
                        <span
                          aria-hidden="true"
                          className="absolute inset-x-0 top-0 h-[3px] bg-hb-canvas"
                        >
                          <span
                            ref={(el) => {
                              stepFillRefs.current[index] = el;
                            }}
                            className="block h-full origin-left bg-hb-orange transition-transform duration-100 ease-out will-change-transform"
                            style={{ transform: "scaleX(0)" }}
                          />
                        </span>

                        <div className="pt-0.5">
                          <span
                            className={`inline-block font-mono text-hb-xs md:text-hb-sm font-bold tracking-tight tabular-nums transition-colors ${
                              isActive
                                ? "text-hb-brand-text"
                                : "text-hb-text-muted group-hover:text-hb-brand-text"
                            }`}
                          >
                            {String(index + 1).padStart(2, "0")}
                          </span>
                          <span className="mt-0.5 block md:hidden text-hb-xs font-bold text-hb-ink tracking-[-0.02em] leading-[1.2] whitespace-nowrap truncate">
                            {copy.mobileTabLabel}
                          </span>
                          <h3 className="hidden md:block mt-1 text-hb-base lg:text-hb-lg font-bold text-hb-ink tracking-[-0.024em] leading-[1.28] break-keep">
                            {step.shortTitle}
                          </h3>
                        </div>

                        <div className="hidden md:flex mt-2.5 pt-2 border-t border-hb-border items-center gap-1.5 text-hb-xs font-bold text-hb-trust">
                          <Icon
                            d={ICON.check}
                            className="w-3.5 h-3.5 shrink-0 text-hb-trust"
                          />
                          <span className="break-keep">{copy.highlight}</span>
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ol>
            </div>
          </div>

          {bottomTrustBar}
        </div>
      </div>
    </section>
  );
}
