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
} from "../../lib/motion-math";
import { ScrollReveal } from "../motion/showroom-motion";

const AIRCON_WARRANTY = getCategoryWarrantyInfo("에어컨/냉난방기");
const MAJOR_WARRANTY = getCategoryWarrantyInfo("냉장고");
const AIRCON_WARRANTY_TERM = AIRCON_WARRANTY.compactLabel.replace(" 무상보증", "");
const MAJOR_WARRANTY_TERM = MAJOR_WARRANTY.compactLabel.replace(" 무상보증", "");

const STICKY_TOP_PX = 76;

const CONCISE_STEP_COPY: Record<
  RefurbishStepId,
  { highlight: string }
> = {
  intake: {
    highlight: "고장·이상 제품 입고 제외",
  },
  wash: {
    highlight: "설치 후 바로 사용하는 위생 상태",
  },
  precheck: {
    highlight: "배송 전 실작동 이중 확인",
  },
  delivery: {
    highlight: `에어컨 ${AIRCON_WARRANTY_TERM} · 가전 ${MAJOR_WARRANTY_TERM} 보증`,
  },
};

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

  // Drive discrete vertical slide transitions inside one unified pinned showcase frame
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
      // 모바일(<md) hidden 상태에서는 불필요한 스크롤 연산 건너뜀
      if (runwayRect.height <= 0) return;
      const stickyHeight = stickyEl.offsetHeight || 680;
      const progress = computePinnedRunwayProgress(
        runwayRect.top,
        runwayRect.height,
        stickyHeight,
        STICKY_TOP_PX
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

    const runwayTopDoc = runwayEl.getBoundingClientRect().top + window.scrollY;
    const travel = Math.max(1, runwayEl.offsetHeight - stickyEl.offsetHeight);
    const targetProgress =
      clampedIndex === 0
        ? 0.02
        : clampedIndex === totalSteps - 1
          ? 0.94
          : (clampedIndex + 0.5) / totalSteps;
    const targetScrollY = runwayTopDoc - STICKY_TOP_PX + targetProgress * travel;

    const reducedMotion = window.matchMedia?.(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    window.scrollTo({
      top: Math.max(0, Math.round(targetScrollY)),
      behavior: reducedMotion ? "auto" : "smooth",
    });
  };

  const bottomTrustBar = (
    <ScrollReveal delayMs={60}>
      <div className="flex flex-col gap-3 rounded-xl border border-hb-border bg-white px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-hb-xs sm:text-hb-sm text-hb-text-secondary">
          <span className="inline-flex items-center gap-1.5 font-bold text-hb-ink">
            <Icon
              d={ICON.shieldCheck}
              className="w-4 h-4 shrink-0 text-hb-trust"
            />
            <span>직영 기사 방문 A/S 보증</span>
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
            직영 문의 {STORE.tel}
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
            className="hb-btn-primary hb-btn-pill min-h-[40px] h-10 px-5 text-hb-xs sm:text-hb-sm font-bold whitespace-nowrap"
          >
            <span>실매물 보기</span>
            <Icon d={ICON.arrow} className="w-3.5 h-3.5 text-hb-orange-light" />
          </Link>
        </div>
      </div>
    </ScrollReveal>
  );

  // 모바일(<md) 및 embedded 페이지용 4단계 카드 그리드
  const responsiveCardGrid = (
    <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
      {REFURBISH_STEPS.map((step, index) => {
        const copy = CONCISE_STEP_COPY[step.id];
        return (
          <li key={step.id} className="flex">
            <ScrollReveal
              delayMs={index * 75}
              variant="up"
              className="flex w-full"
            >
              <div className="group hb-process-card flex w-full flex-col overflow-hidden rounded-xl border border-hb-border bg-white hover:border-hb-ink/35 hover:-translate-y-0.5 transition-[border-color,transform] duration-200">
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
                    <span className="inline-block font-mono text-hb-sm font-extrabold tracking-tight text-hb-brand-text tabular-nums">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <h3 className="mt-1.5 text-hb-lg sm:text-hb-xl font-extrabold text-hb-ink tracking-[-0.022em] leading-[1.3] break-keep">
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
      aria-label="매입부터 배송·A/S까지, 4단계로 준비합니다"
      className="border-b border-hb-border bg-hb-canvas py-14 sm:py-16"
    >
      <div className="hb-container">
        {/* 모바일(<md): 헤더 + 4단계 순차 등장 카드 */}
        <div className="md:hidden">
          <ScrollReveal>
            <div className="max-w-2xl mb-7">
              <p className="hb-eyebrow inline-flex items-center gap-2.5 mb-2">
                <span className="h-px w-5 bg-hb-brand" aria-hidden="true" />
                <span>한밭중고전자 출고 품질 기준</span>
              </p>
              <h2 className="text-hb-2xl font-extrabold leading-[1.2] tracking-[-0.032em] text-hb-text-primary break-keep [text-wrap:balance]">
                매입부터 배송·A/S까지, 4단계로 준비합니다
              </h2>
              <p className="mt-2 text-hb-sm text-hb-text-secondary leading-[1.6] break-keep [text-wrap:pretty]">
                직접 확인한 정상 제품만 들여와 고압세척과 배송 전 작동 점검을 마친 뒤 직영 기사가 설치·보증합니다.
              </p>
            </div>
          </ScrollReveal>
          <div className="space-y-6">
            {responsiveCardGrid}
            {bottomTrustBar}
          </div>
        </div>

        {/* 태블릿·데스크톱(md+): 상단 타이틀 고정 + 단일 프레임 세로 슬라이드 쇼케이스 + 하단 4단계 선택 덱 */}
        <div className="hidden md:block space-y-6">
          <div
            ref={runwayRef}
            data-active-step={activeStep + 1}
            className="hb-slide-runway"
          >
            <div
              ref={stickyRef}
              className="hb-slide-sticky"
            >
              {/* 상단 고정 섹션 타이틀 */}
              <div className="shrink-0 flex items-end justify-between gap-6 pb-1">
                <div className="max-w-2xl">
                  <p className="hb-eyebrow inline-flex items-center gap-2.5 mb-1.5">
                    <span className="h-px w-5 bg-hb-brand" aria-hidden="true" />
                    <span>한밭중고전자 출고 품질 기준</span>
                  </p>
                  <h2
                    id="refurbish-process-heading"
                    className="text-hb-2xl lg:text-hb-3xl font-extrabold leading-[1.18] tracking-[-0.032em] text-hb-text-primary break-keep [text-wrap:balance]"
                  >
                    매입부터 배송·A/S까지, 4단계로 준비합니다
                  </h2>
                  <p className="mt-1.5 text-hb-sm text-hb-text-secondary leading-[1.55] break-keep [text-wrap:pretty]">
                    직접 확인한 정상 제품만 들여와 고압세척과 배송 전 작동 점검을 마친 뒤 직영 기사가 설치·보증합니다.
                  </p>
                </div>

                {/* 우측 상단 위/아래 슬라이드 이동 컨트롤 */}
                <div className="flex items-center gap-2 shrink-0 pb-0.5">
                  <span className="font-mono text-hb-sm font-extrabold text-hb-brand-text tabular-nums">
                    {String(activeStep + 1).padStart(2, "0")}
                    <span className="text-hb-text-muted font-bold"> / 04</span>
                  </span>
                  <div className="flex items-center gap-1.5 ml-1">
                    <button
                      type="button"
                      onClick={() => scrollToStep(activeStep - 1)}
                      disabled={activeStep === 0}
                      aria-label="이전 출고 공정 위로 이동"
                      className="grid h-9 w-9 place-items-center rounded-full bg-white text-hb-ink border border-hb-border shadow-2xs hover:bg-hb-ink hover:text-white hover:border-hb-ink active:scale-95 disabled:opacity-30 disabled:pointer-events-none transition-[background-color,border-color,color,transform,opacity] duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation]"
                    >
                      <Icon d={ICON.up} className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => scrollToStep(activeStep + 1)}
                      disabled={activeStep === totalSteps - 1}
                      aria-label="다음 출고 공정 아래로 이동"
                      className="grid h-9 w-9 place-items-center rounded-full bg-white text-hb-ink border border-hb-border shadow-2xs hover:bg-hb-ink hover:text-white hover:border-hb-ink active:scale-95 disabled:opacity-30 disabled:pointer-events-none transition-[background-color,border-color,color,transform,opacity] duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation]"
                    >
                      <Icon d={ICON.down} className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>

              {/* 중단: 1장 단일 통합 프레임 (좌측 7열 4:3 무잘림 사진 세로 슬라이드 + 우측 5열 핵심 점검 스튜디오 패널) */}
              <div className="hb-slide-viewport rounded-xl border border-hb-border bg-white">
                <div className="grid grid-cols-12 h-full w-full">
                  {/* 좌측 7열: 1장 프레임 안에서 위·아래로 매끄럽게 전환되는 4:3 실물 사진 */}
                  <div className="relative col-span-7 h-full overflow-hidden bg-hb-surface-muted">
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
                            sizes="(min-width: 1280px) 670px, 58vw"
                            quality={90}
                            referrerPolicy="no-referrer"
                            className="object-cover object-center"
                          />
                        </div>
                      );
                    })}
                  </div>

                  {/* 우측 5열: 단일 프레임 안에서 동기화되어 전환되는 단계별 핵심 점검 정보 */}
                  <div className="relative col-span-5 h-full overflow-hidden bg-white">
                    {REFURBISH_STEPS.map((step, index) => {
                      const copy = CONCISE_STEP_COPY[step.id];
                      const isActive = index === activeStep;
                      const isPassed = index < activeStep;
                      return (
                        <article
                          key={step.id}
                          aria-hidden={!isActive}
                          className={`hb-vslide-layer absolute inset-0 flex flex-col justify-between p-6 lg:p-8 ${
                            isActive
                              ? "z-10 translate-y-0 opacity-100"
                              : isPassed
                                ? "z-0 -translate-y-6 opacity-0 pointer-events-none"
                                : "z-0 translate-y-6 opacity-0 pointer-events-none"
                          }`}
                        >
                          <div>
                            <div className="flex items-baseline gap-2">
                              <span className="font-mono text-hb-xl font-extrabold tracking-tight text-hb-brand-text tabular-nums">
                                {String(index + 1).padStart(2, "0")}
                              </span>
                              <span className="font-mono text-hb-xs font-bold text-hb-text-muted tabular-nums">
                                / 04
                              </span>
                            </div>

                            <h3 className="mt-2 text-hb-2xl lg:text-hb-3xl font-extrabold text-hb-ink tracking-[-0.028em] leading-[1.22] break-keep">
                              {step.shortTitle}
                            </h3>

                            <dl className="mt-6 border-t border-hb-ink/15 divide-y divide-hb-border">
                              {step.metrics.map((metric) => (
                                <div
                                  key={metric.label}
                                  className="flex items-center justify-between gap-3 py-3"
                                >
                                  <dt className="text-hb-xs font-semibold text-hb-text-secondary shrink-0">
                                    {metric.label}
                                  </dt>
                                  <dd className="text-hb-sm font-extrabold text-hb-ink text-right break-keep">
                                    {metric.value}
                                  </dd>
                                </div>
                              ))}
                            </dl>
                          </div>

                          <div className="pt-4 border-t border-hb-border flex items-center gap-2 text-hb-sm font-bold text-hb-trust">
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

              {/* 하단: 4단계 설명창 덱 (실시간 스크롤 진행선 + 클릭 즉시 이동) */}
              <ol
                className="shrink-0 grid grid-cols-2 lg:grid-cols-4 gap-4 pt-1"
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
                        className={`group relative flex w-full flex-col justify-between overflow-hidden rounded-xl border px-4 py-3.5 text-left transition-[opacity,border-color,background-color,transform] duration-250 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink focus-visible:ring-offset-2 [touch-action:manipulation] ${
                          isActive
                            ? "border-hb-ink bg-white opacity-100 -translate-y-0.5"
                            : "border-hb-border bg-white/80 opacity-65 hover:opacity-100 hover:border-hb-border-strong hover:bg-white"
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
                            className="block h-full origin-left bg-hb-brand transition-transform duration-100 ease-out will-change-transform"
                            style={{ transform: "scaleX(0)" }}
                          />
                        </span>

                        <div className="pt-0.5">
                          <span
                            className={`inline-block font-mono text-hb-sm font-extrabold tracking-tight tabular-nums transition-colors ${
                              isActive
                                ? "text-hb-brand-text"
                                : "text-hb-text-muted group-hover:text-hb-brand-text"
                            }`}
                          >
                            {String(index + 1).padStart(2, "0")}
                          </span>
                          <h3 className="mt-1 text-hb-base lg:text-hb-lg font-extrabold text-hb-ink tracking-[-0.024em] leading-[1.28] break-keep">
                            {step.shortTitle}
                          </h3>
                        </div>

                        <div className="mt-2.5 pt-2 border-t border-hb-border flex items-center gap-1.5 text-hb-xs font-bold text-hb-trust">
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
