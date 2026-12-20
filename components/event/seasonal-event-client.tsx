// 파일 경로: components/event/seasonal-event-client.tsx
"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Icon, ICON } from "../../lib/icons";
import {
  STORE,
  telHref,
  trackEvent,
  triggerQuickInquiry,
} from "../../lib/site";
import {
  CONSULTATION_STEPS,
  buildScenarioInquiryPayload,
  extractCampaignAttribution,
  getSeasonalScenario,
  type SeasonalEventConfig,
  type SeasonalScenario,
} from "../../lib/seasonal-events";
import { SiteHeader } from "../layout/site-header";
import { SiteFooter } from "../layout/site-footer";

export function SeasonalEventClient({
  config,
  requestedSlug,
}: {
  config: SeasonalEventConfig;
  requestedSlug?: string;
}) {
  const [selectedScenarioId, setSelectedScenarioId] = useState<string>(
    config.scenarios[0]?.id ?? ""
  );

  // 비수기 URL로 진입한 경우 UTM 파라미터를 보존한 채 현재 활성 시즌 URL로 정규화
  useEffect(() => {
    if (
      typeof window === "undefined" ||
      !requestedSlug ||
      requestedSlug === config.slug
    ) {
      return;
    }
    const nextUrl = `/event/${config.slug}${window.location.search}${window.location.hash}`;
    window.history.replaceState(null, "", nextUrl);
  }, [requestedSlug, config.slug]);

  const activeScenario = getSeasonalScenario(config, selectedScenarioId);

  const trackAdAction = (action: string, extra?: Record<string, string>) => {
    const search =
      typeof window !== "undefined" ? window.location.search : "";
    const attribution = extractCampaignAttribution(config.slug, search);
    const eventName = action.includes("tel")
      ? "click_tel_consult"
      : action.includes("kakao")
      ? "click_kakao_consult"
      : "begin_buy_inquiry";
    trackEvent(eventName, {
      action,
      ...attribution,
      ...extra,
    });
  };

  const handleOpenGeneralInquiry = (source: string) => {
    trackAdAction("open_quick_inquiry", { location: source });
    triggerQuickInquiry({
      productTitle: config.inquiryPresetLabel,
      category: config.primaryCategory,
      envNote: `${config.seasonKo} 시즌 맞춤 상담`,
    });
  };

  const handleOpenScenarioInquiry = (scenario: SeasonalScenario) => {
    trackAdAction("open_scenario_inquiry", { scenario: scenario.id });
    triggerQuickInquiry(buildScenarioInquiryPayload(config, scenario));
  };

  const { theme } = config;

  return (
    <div
      className={`min-h-screen flex flex-col text-hb-ink ${theme.pageBgClass}`}
    >
      <SiteHeader />

      <main id="main-content" className="flex-1 pb-24 md:pb-16">
        {/* 1. 현재 계절 전용 히어로 (제목 · 짧은 1줄 · 상담 버튼 2개) */}
        <section
          aria-labelledby="seasonal-hero-title"
          className={`relative overflow-hidden ${theme.heroBgClass} text-white`}
        >
          <div className="absolute inset-0">
            <Image
              src={config.heroImageSrc}
              alt={config.heroImageAlt}
              fill
              sizes="100vw"
              quality={90}
              loading="eager"
              fetchPriority="high"
              referrerPolicy="no-referrer"
              className="object-cover object-right opacity-90"
            />
            <div className={`absolute inset-0 ${theme.heroOverlayClass}`} />
          </div>

          <div className="relative hb-container py-12 sm:py-16 lg:py-20">
            <div className="max-w-2xl">
              <h1
                id="seasonal-hero-title"
                className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight leading-tight break-keep"
              >
                <span className="block">{config.headlineTop}</span>
                <span className={`mt-1 block ${theme.heroAccentTextClass}`}>
                  {config.headlineHighlight}
                </span>
              </h1>

              <p className="mt-4 max-w-xl text-hb-sm sm:text-hb-base leading-relaxed text-white/90 break-keep">
                {config.subcopy}
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => handleOpenGeneralInquiry("hero_primary_cta")}
                  className={`inline-flex min-h-[48px] items-center justify-center gap-2 rounded px-6 py-3 text-hb-sm sm:text-hb-base font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 ${theme.primaryBtnClass}`}
                >
                  <Icon d={ICON.pen} className="w-4 h-4" />
                  <span>맞춤 상담 남기기</span>
                </button>

                <a
                  href={STORE.kakaoChat}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackAdAction("hero_kakao_cta")}
                  className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded bg-hb-kakao px-5 py-3 text-hb-sm sm:text-hb-base font-bold text-hb-kakao-text whitespace-nowrap shrink-0 hover:bg-hb-kakao-hover transition-colors"
                >
                  <Icon d={ICON.chat} className="w-4 h-4" />
                  <span>카카오톡 상담</span>
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* 2. 공간·상황별 맞춤 추천 선택기 (2단 비대칭 레이아웃, 상품 카드 중복 제거) */}
        <section
          id="seasonal-guide"
          aria-labelledby="seasonal-guide-heading"
          className="hb-container pt-10 sm:pt-14"
        >
          <div className="border-b border-hb-border pb-4">
            <h2
              id="seasonal-guide-heading"
              className="text-hb-2xl sm:text-hb-3xl font-bold text-hb-ink break-keep"
            >
              {config.sectionHeading}
            </h2>
            <p className="mt-1.5 text-hb-sm text-hb-text-secondary break-keep">
              {config.sectionSubcopy}
            </p>
          </div>

          <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {/* 좌측: 공간·상황 선택 버튼 목록 */}
            <div
              role="group"
              aria-label="공간별 맞춤 선택"
              className="lg:col-span-4 flex flex-col gap-3"
            >
              {config.scenarios.map((scenario, idx) => {
                const isSelected = scenario.id === activeScenario.id;
                const indexLabel = String(idx + 1).padStart(2, "0");
                return (
                  <button
                    key={scenario.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => {
                      setSelectedScenarioId(scenario.id);
                      trackAdAction("select_scenario", {
                        scenario: scenario.id,
                      });
                    }}
                    className={`w-full lg:flex-1 flex flex-col justify-center text-left rounded-md border px-5 py-4 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 ${
                      isSelected
                        ? theme.activeScenarioClass
                        : "border-hb-border bg-white text-hb-ink hover:border-hb-ink/40"
                    }`}
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-hb-base font-bold break-keep">
                        {scenario.label}
                      </span>
                      <span
                        className={`text-hb-xs font-mono font-bold tabular-nums shrink-0 ${
                          isSelected
                            ? "text-white/75"
                            : "text-hb-text-secondary"
                        }`}
                      >
                        {indexLabel}
                      </span>
                    </div>
                    <p
                      className={`mt-1 text-hb-xs break-keep ${
                        isSelected ? "text-white/80" : "text-hb-text-secondary"
                      }`}
                    >
                      {scenario.spaceHint}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* 우측: 선택된 공간의 추천 스펙 · 설치 전 확인사항 · 바로 상담 */}
            <div
              aria-live="polite"
              className="lg:col-span-8 rounded-md border border-hb-border bg-white p-6 sm:p-8 flex flex-col justify-between"
            >
              <div>
                <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-hb-border pb-4">
                  <h3 className="text-hb-xl sm:text-hb-2xl font-bold text-hb-ink break-keep">
                    {activeScenario.recommendedItem}
                  </h3>
                  <span
                    className={`text-hb-sm font-bold tabular-nums ${theme.accentTextClass}`}
                  >
                    {activeScenario.capacityGuide}
                  </span>
                </div>

                <p className="mt-4 text-hb-sm sm:text-hb-base leading-relaxed text-hb-text-secondary break-keep">
                  {activeScenario.summary}
                </p>

                <div className="mt-6">
                  <p className="text-hb-xs font-bold text-hb-ink">
                    상담 전 확인하시면 더 정확합니다
                  </p>
                  <ul className="mt-3 space-y-2.5">
                    {activeScenario.checklist.map((item, i) => (
                      <li
                        key={item}
                        className="flex items-baseline gap-3 text-hb-sm text-hb-ink leading-relaxed break-keep"
                      >
                        <span
                          className={`text-hb-xs font-bold tabular-nums shrink-0 ${theme.accentTextClass}`}
                        >
                          0{i + 1}.
                        </span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="mt-8 pt-5 border-t border-hb-border flex flex-wrap items-center justify-between gap-4">
                <button
                  type="button"
                  onClick={() => handleOpenScenarioInquiry(activeScenario)}
                  className={`inline-flex min-h-[46px] items-center justify-center gap-2 rounded px-6 py-2.5 text-hb-sm font-bold whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 ${theme.primaryBtnClass}`}
                >
                  <Icon d={ICON.pen} className="w-4 h-4" />
                  <span>이 조건으로 상담하기</span>
                </button>

                <Link
                  href={activeScenario.galleryHref}
                  onClick={() =>
                    trackAdAction("scenario_gallery_link", {
                      scenario: activeScenario.id,
                    })
                  }
                  className={`inline-flex items-center gap-1.5 text-hb-sm font-bold whitespace-nowrap hover:underline underline-offset-4 ${theme.accentTextClass}`}
                >
                  <span>{activeScenario.galleryLabel}</span>
                  <Icon d={ICON.arrow} className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* 3. 상담 및 출고 진행 순서 (사실 기반 3단계) */}
        <section
          aria-labelledby="consultation-steps-heading"
          className="hb-container pt-10 sm:pt-14"
        >
          <h2
            id="consultation-steps-heading"
            className="text-hb-xl sm:text-hb-2xl font-bold text-hb-ink"
          >
            상담 후 진행 안내
          </h2>

          <ol className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-6 border-t border-hb-border pt-6">
            {CONSULTATION_STEPS.map((step) => (
              <li key={step.stepNumber} className="space-y-1.5">
                <p className="text-hb-base font-bold text-hb-ink">
                  <span
                    className={`mr-1.5 font-mono tabular-nums ${theme.accentTextClass}`}
                  >
                    {step.stepNumber}.
                  </span>
                  {step.title}
                </p>
                <p className="text-hb-sm leading-relaxed text-hb-text-secondary break-keep">
                  {step.description}
                </p>
              </li>
            ))}
          </ol>
        </section>

        {/* 4. 하단 간단 문의 밴드 */}
        <section
          aria-labelledby="seasonal-bottom-cta"
          className="hb-container pt-12 sm:pt-14"
        >
          <div
            className={`rounded-md ${theme.ctaBandBgClass} px-6 py-8 sm:px-9 sm:py-10 text-white`}
          >
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div className="max-w-2xl">
                <h2
                  id="seasonal-bottom-cta"
                  className="text-hb-xl sm:text-hb-2xl font-bold break-keep"
                >
                  공간과 예산만 알려주시면 매장 실매물로 맞춰 드립니다.
                </h2>
                <p className="mt-2 text-hb-sm text-white/80 break-keep">
                  {STORE.roadAddress} ({STORE.addressNote}) · {STORE.hours}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => handleOpenGeneralInquiry("bottom_cta")}
                  className={`inline-flex min-h-[48px] items-center justify-center gap-2 rounded px-6 py-3 text-hb-sm sm:text-hb-base font-bold whitespace-nowrap transition-colors cursor-pointer ${theme.primaryBtnClass}`}
                >
                  <Icon d={ICON.pen} className="w-4 h-4" />
                  <span>간편 견적 남기기</span>
                </button>
                <a
                  href={telHref(STORE.tel)}
                  onClick={() => trackAdAction("bottom_tel_cta")}
                  className={`inline-flex min-h-[48px] items-center justify-center gap-2 rounded px-5 py-3 text-hb-sm sm:text-hb-base font-bold tabular-nums whitespace-nowrap transition-colors ${theme.secondaryBtnClass}`}
                >
                  <Icon d={ICON.phone} className="w-4 h-4" />
                  <span>전화 상담 {STORE.tel}</span>
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* 모바일 하단 고정 문의 바 */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-hb-border bg-white/95 px-3 py-2 backdrop-blur md:hidden">
        <div className="grid grid-cols-3 gap-2">
          <a
            href={telHref(STORE.tel)}
            onClick={() => trackAdAction("mobile_sticky_tel")}
            className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded border border-hb-border-strong bg-white text-hb-xs font-bold text-hb-ink"
          >
            <Icon d={ICON.phone} className="w-4 h-4" />
            <span>전화상담</span>
          </a>
          <a
            href={STORE.kakaoChat}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => trackAdAction("mobile_sticky_kakao")}
            className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded bg-hb-kakao text-hb-xs font-bold text-hb-kakao-text"
          >
            <Icon d={ICON.chat} className="w-4 h-4" />
            <span>카톡상담</span>
          </a>
          <button
            type="button"
            onClick={() => handleOpenGeneralInquiry("mobile_sticky")}
            className={`inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded text-hb-xs font-bold cursor-pointer ${theme.primaryBtnClass}`}
          >
            <Icon d={ICON.pen} className="w-4 h-4" />
            <span>간편견적</span>
          </button>
        </div>
      </div>

      <SiteFooter />
    </div>
  );
}
