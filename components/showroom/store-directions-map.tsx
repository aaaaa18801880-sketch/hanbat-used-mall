// 파일 경로: components/showroom/store-directions-map.tsx
"use client";

import React, { useRef, useState } from "react";
import NextImage from "next/image";
import toast from "react-hot-toast";
import { Icon, ICON, Modal } from "../../lib/ui";
import {
  STORE,
  STORE_NAVIGATION,
  isMobileNavigationDevice,
} from "../../lib/site";
import {
  STORE_DIRECTION_ROUTES,
  STORE_DIRECTION_PHOTO_STEPS,
  getStoreDirectionRoute,
  buildStoreDirectionsShareText,
  type DirectionRouteId,
} from "../../lib/store-directions";
import { DirectionsVectorSvg } from "./directions-vector-svg";
import { downloadBrandedDirectionsPng } from "./directions-png-export";

async function handleTmapLinkClick(e: React.MouseEvent<HTMLAnchorElement>) {
  if (isMobileNavigationDevice()) return;
  e.preventDefault();
  try {
    await navigator.clipboard.writeText(STORE.roadAddress);
    toast(
      "티맵 길안내는 스마트폰 앱 전용입니다. 도로명 주소를 복사했으니 모바일에서 실행하거나 네이버·카카오맵을 이용해 주세요.",
      { duration: 4000 }
    );
  } catch {
    toast(
      "티맵 길안내는 스마트폰 앱에서 바로 실행됩니다. PC에서는 네이버 지도·카카오맵을 이용해 주세요.",
      { duration: 4000 }
    );
  }
}

const MOBILE_STEP_SHORT_LABELS = ["01. 진입", "02. 직진", "03. 도착"] as const;

const STEP_BADGE_LABELS = ["01 진입", "02 직진", "03 도착"] as const;

function MapQuickAddressBar({
  darkBgClass = "bg-hb-ink",
  copiedAddress,
  onCopyAddress,
  showNavLinks = false,
}: {
  darkBgClass?: string;
  copiedAddress: boolean;
  onCopyAddress: () => void;
  showNavLinks?: boolean;
}) {
  return (
    <div
      className={`flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 ${darkBgClass} px-3.5 sm:px-4 py-2 sm:py-2.5 text-white`}
    >
      <div className="min-w-0">
        <p className="text-hb-xs sm:text-hb-sm font-extrabold tracking-tight leading-snug break-keep">
          {STORE.roadAddress}
        </p>
        <p className="text-hb-xs font-medium text-white/75 leading-snug truncate">
          {STORE.addressNote}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={onCopyAddress}
          className={`inline-flex h-7 items-center gap-1 rounded-lg border px-2.5 text-hb-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
            copiedAddress
              ? "border-emerald-400/50 bg-emerald-600/25 text-emerald-200"
              : "border-white/25 bg-white/15 text-white hover:bg-white/25"
          }`}
        >
          <Icon
            d={copiedAddress ? ICON.check : ICON.copy}
            className="w-3 h-3 shrink-0"
          />
          <span>{copiedAddress ? "복사됨" : "주소 복사"}</span>
        </button>
        {showNavLinks && (
          <>
            <a
              href={STORE_NAVIGATION.naverMap}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-7 items-center gap-1 rounded-lg border border-emerald-400/50 bg-emerald-500/20 px-2.5 text-hb-xs font-bold text-emerald-200 hover:bg-emerald-500/30 transition-colors whitespace-nowrap"
            >
              <span>네이버지도</span>
              <Icon d={ICON.external} className="w-3 h-3 shrink-0" />
            </a>
            <a
              href={STORE_NAVIGATION.kakaoTo}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-7 items-center gap-1 rounded-lg border border-hb-kakao/50 bg-hb-kakao/20 px-2.5 text-hb-xs font-bold text-yellow-200 hover:bg-hb-kakao/30 transition-colors whitespace-nowrap"
            >
              <span>카카오맵</span>
              <Icon d={ICON.external} className="w-3 h-3 shrink-0" />
            </a>
            <a
              href={STORE_NAVIGATION.tmapUrl}
              onClick={handleTmapLinkClick}
              className="inline-flex h-7 items-center gap-1 rounded-lg border border-white/20 bg-white/10 px-2.5 text-hb-xs font-bold text-white/85 hover:bg-white/20 transition-colors whitespace-nowrap"
            >
              <span>티맵</span>
              <Icon d={ICON.external} className="w-3 h-3 shrink-0" />
            </a>
          </>
        )}
      </div>
    </div>
  );
}

function AlleyPhotoGuideStrip({
  highlightedStep,
  onHoverStep,
  onSelectPhoto,
  compact = false,
}: {
  highlightedStep: number | null;
  onHoverStep: (index: number | null) => void;
  onSelectPhoto: (index: number) => void;
  compact?: boolean;
}) {
  return (
    <div className={compact ? "shrink-0" : "pt-2"}>
      <div className={`${compact ? "mb-1" : "mb-1.5"} flex items-center justify-between gap-2`}>
        <span className="text-hb-xs sm:text-hb-sm font-extrabold text-hb-ink">
          실제 골목 진입 사진
        </span>
        <span className="text-hb-xs text-hb-text-muted">클릭 시 확대</span>
      </div>

      <div className={`grid grid-cols-1 gap-2 sm:grid-cols-3 ${compact ? "sm:gap-2" : "sm:gap-2.5"}`}>
        {STORE_DIRECTION_PHOTO_STEPS.map((step, index) => {
          const isArrival = index === STORE_DIRECTION_PHOTO_STEPS.length - 1;
          const isHighlighted = highlightedStep === index;
          return (
            <button
              key={step.stepNumber}
              type="button"
              onMouseEnter={() => onHoverStep(index)}
              onMouseLeave={() => onHoverStep(null)}
              onFocus={() => onHoverStep(index)}
              onBlur={() => onHoverStep(null)}
              onClick={() => onSelectPhoto(index)}
              aria-label={`STEP ${step.stepNumber} 실제 사진 크게 보기: ${step.title}`}
              className={`group flex flex-row sm:flex-col overflow-hidden rounded-xl border bg-white text-left transition-[border-color,box-shadow] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink cursor-pointer ${
                isHighlighted
                  ? isArrival
                    ? "border-hb-brand-text ring-2 ring-hb-brand-text/20"
                    : "border-blue-600 ring-2 ring-blue-600/20"
                  : "border-hb-border hover:border-hb-border-strong"
              }`}
            >
              <div
                className={`relative w-[112px] shrink-0 overflow-hidden bg-hb-surface-muted sm:w-full ${
                  compact
                    ? "aspect-[16/9] sm:aspect-auto sm:h-[64px]"
                    : "aspect-[16/9] sm:aspect-[2/1]"
                }`}
              >
                <NextImage
                  src={`/images/directions/step-${index + 1}-thumb.webp`}
                  alt={step.imageAlt}
                  fill
                  sizes="(max-width: 640px) 112px, 280px"
                  referrerPolicy="no-referrer"
                  className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
                <span
                  className={`absolute left-1.5 top-1.5 rounded-md px-1.5 py-0.5 text-hb-xs font-extrabold text-white shadow-sm tabular-nums ${
                    isArrival ? "bg-hb-brand-text" : "bg-blue-600"
                  }`}
                >
                  {STEP_BADGE_LABELS[index] ?? step.stepNumber}
                </span>
              </div>
              <div
                className={`flex flex-1 min-w-0 items-center sm:items-start ${
                  compact ? "px-2.5 py-1.5" : "px-3 py-2"
                }`}
              >
                <span
                  className={`${
                    compact ? "text-hb-xs" : "text-hb-xs sm:text-hb-sm"
                  } font-bold text-hb-ink group-hover:text-hb-brand-text transition-colors truncate`}
                >
                  {step.title}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function AlleyPhotoLightboxModal({
  selectedIndex,
  onSelectIndex,
  onClose,
}: {
  selectedIndex: number | null;
  onSelectIndex: (index: number) => void;
  onClose: () => void;
}) {
  if (selectedIndex === null) return null;
  const total = STORE_DIRECTION_PHOTO_STEPS.length;
  const step =
    STORE_DIRECTION_PHOTO_STEPS[selectedIndex] ?? STORE_DIRECTION_PHOTO_STEPS[0];
  const isArrival = selectedIndex === total - 1;
  const handlePrev = () => onSelectIndex((selectedIndex - 1 + total) % total);
  const handleNext = () => onSelectIndex((selectedIndex + 1) % total);

  return (
    <Modal
      open
      onClose={onClose}
      label={`실제 골목 진입 사진 ${step.stepNumber}단계: ${step.title}`}
      panelClassName="max-w-2xl"
    >
      <div
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft") {
            e.preventDefault();
            handlePrev();
          } else if (e.key === "ArrowRight") {
            e.preventDefault();
            handleNext();
          }
        }}
        className="flex max-h-[88vh] w-full flex-col overflow-hidden rounded-2xl border border-hb-border bg-white shadow-2xl"
      >
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-hb-navy-hover bg-hb-ink px-4 py-3 text-white sm:px-5">
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className={`rounded-md px-2 py-0.5 font-mono text-hb-xs font-extrabold tabular-nums shrink-0 ${
                isArrival ? "bg-hb-brand-text" : "bg-blue-600"
              }`}
            >
              {step.stepNumber} / 0{total}
            </span>
            <h3 className="text-hb-sm sm:text-hb-base font-bold truncate">
              {step.title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="사진 닫기"
            className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-white/10 text-white hover:bg-white/20 transition-colors cursor-pointer"
          >
            <Icon d={ICON.close} className="w-5 h-5" />
          </button>
        </div>

        <div className="relative aspect-[16/10] w-full sm:aspect-auto sm:h-[min(54vh,440px)] shrink-0 bg-hb-ink">
          <NextImage
            src={step.imageSrc}
            alt={step.imageAlt}
            fill
            sizes="(max-width: 768px) 100vw, 672px"
            referrerPolicy="no-referrer"
            className="object-contain"
            loading="eager"
          />
          <button
            type="button"
            onClick={handlePrev}
            aria-label="이전 진입 사진 보기"
            className="absolute left-2.5 sm:left-3 top-1/2 -translate-y-1/2 grid h-10 w-10 place-items-center rounded-full bg-hb-ink/80 text-white hover:bg-hb-ink transition-colors cursor-pointer"
          >
            <Icon d={ICON.left} className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={handleNext}
            aria-label="다음 진입 사진 보기"
            className="absolute right-2.5 sm:right-3 top-1/2 -translate-y-1/2 grid h-10 w-10 place-items-center rounded-full bg-hb-ink/80 text-white hover:bg-hb-ink transition-colors cursor-pointer"
          >
            <Icon d={ICON.right} className="w-5 h-5" />
          </button>
        </div>

        <div className="shrink-0 space-y-3 overflow-y-auto bg-white p-4 sm:p-5">
          <p className="text-hb-xs sm:text-hb-sm text-hb-text-secondary leading-relaxed break-keep">
            {step.detailCaption}
          </p>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-2.5 border-t border-hb-border">
            <div className="grid grid-cols-3 gap-1.5 sm:flex sm:flex-wrap sm:items-center">
              {STORE_DIRECTION_PHOTO_STEPS.map((item, idx) => (
                <button
                  key={item.stepNumber}
                  type="button"
                  onClick={() => onSelectIndex(idx)}
                  className={`min-h-[38px] sm:min-h-0 rounded-lg px-2.5 py-1.5 text-hb-xs font-bold transition-colors cursor-pointer whitespace-nowrap text-center ${
                    idx === selectedIndex
                      ? "bg-hb-ink text-white"
                      : "bg-hb-surface-muted text-hb-text-secondary hover:text-hb-ink"
                  }`}
                >
                  <span className="sm:hidden">
                    {MOBILE_STEP_SHORT_LABELS[idx] ?? item.stepNumber}
                  </span>
                  <span className="hidden sm:inline">
                    {item.stepNumber}. {item.title}
                  </span>
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={onClose}
              className="hb-btn-outline h-9 sm:h-8 px-3.5 text-hb-xs font-bold cursor-pointer w-full sm:w-auto"
            >
              닫기
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
}

export function StoreDirectionsMap({
  compact = false,
  variant,
  hideAddressBar = false,
  fitHeight = false,
  hidePhotos = false,
  minimal = false,
  onOpenGoogleMap,
}: {
  compact?: boolean;
  variant?: "default" | "compact" | "modal";
  hideAddressBar?: boolean;
  fitHeight?: boolean;
  hidePhotos?: boolean;
  minimal?: boolean;
  onOpenGoogleMap?: () => void;
}) {
  const resolvedVariant = variant ?? (compact ? "compact" : "default");
  const isCompact = resolvedVariant === "compact";
  const isModal = resolvedVariant === "modal";

  const [activeRoute, setActiveRoute] = useState<DirectionRouteId>("all");
  const [highlightedStep, setHighlightedStep] = useState<number | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedPhotoIdx, setSelectedPhotoIdx] = useState<number | null>(null);
  const [copiedDirections, setCopiedDirections] = useState(false);
  const [copiedAddress, setCopiedAddress] = useState(false);
  const svgRef = useRef<SVGSVGElement | null>(null);

  const currentRoute = getStoreDirectionRoute(activeRoute);

  const handleCopyAddress = async () => {
    try {
      await navigator.clipboard.writeText(STORE.roadAddress);
      setCopiedAddress(true);
      window.setTimeout(() => setCopiedAddress(false), 2000);
      toast.success("매장 도로명 주소가 복사되었습니다.");
    } catch {
      toast.error("주소 복사에 실패했습니다.");
    }
  };

  const handleCopyDirections = async () => {
    try {
      await navigator.clipboard.writeText(buildStoreDirectionsShareText());
      setCopiedDirections(true);
      window.setTimeout(() => setCopiedDirections(false), 2000);
      toast.success(
        "오시는 길 안내 문구(주소·진입 팁·지도 링크)가 복사되었습니다."
      );
    } catch {
      toast.error("안내 문구 복사에 실패했습니다.");
    }
  };

  return (
    <>
      <div className={`flex flex-col bg-white ${fitHeight ? "sm:h-full" : ""}`}>
        {/* 상단 방면 선택 세그먼트 + 유틸리티 툴바 (홈 임베드 minimal 모드에서는 중복 툴바 제거) */}
        {!minimal && (
          <div
            className={`flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-2 border-b border-hb-border bg-hb-canvas ${
              fitHeight ? "px-3 py-1.5 sm:px-3.5 shrink-0" : "px-3 py-2 sm:px-4"
            }`}
          >
            <div
              role="tablist"
              aria-label="방면별 진입 동선 선택"
              className="grid w-full grid-cols-3 sm:inline-flex sm:w-auto items-center gap-0.5 rounded-xl border border-hb-border bg-hb-surface-muted p-0.5"
            >
              {STORE_DIRECTION_ROUTES.map((route) => {
                const selected = activeRoute === route.id;
                return (
                  <button
                    key={route.id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => setActiveRoute(route.id)}
                    className={`min-h-[36px] sm:min-h-0 rounded-lg px-2 sm:px-2.5 py-1.5 text-hb-xs font-bold whitespace-nowrap transition-colors duration-150 cursor-pointer text-center ${
                      selected
                        ? "bg-hb-ink text-white"
                        : "text-hb-text-secondary hover:text-hb-ink"
                    }`}
                  >
                    {route.shortLabel}
                  </button>
                );
              })}
            </div>

            <div className="flex w-full sm:w-auto items-center justify-between sm:justify-end gap-2 shrink-0">
              {onOpenGoogleMap ? (
                <button
                  type="button"
                  onClick={onOpenGoogleMap}
                  className="min-h-[36px] sm:min-h-0 px-1 text-hb-xs font-semibold text-hb-text-secondary hover:text-hb-ink underline underline-offset-4 whitespace-nowrap cursor-pointer"
                >
                  위성·구글지도
                </button>
              ) : (
                <span />
              )}
              <div className="flex items-center gap-1.5 sm:gap-2">
                <button
                  type="button"
                  onClick={() =>
                    downloadBrandedDirectionsPng(svgRef.current, activeRoute)
                  }
                  className="inline-flex min-h-[36px] sm:min-h-0 items-center gap-1 rounded-lg border border-hb-border-strong bg-white px-2.5 py-1.5 text-hb-xs font-bold text-hb-ink hover:border-hb-ink transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Icon d={ICON.download} className="w-3.5 h-3.5 text-hb-ink" />
                  <span>약도 저장</span>
                </button>
                <button
                  type="button"
                  onClick={() => setModalOpen(true)}
                  className="inline-flex min-h-[36px] sm:min-h-0 items-center gap-1 rounded-lg border border-hb-orange-border bg-hb-orange-subtle px-2.5 py-1.5 text-hb-xs font-bold text-hb-brand-text hover:border-hb-brand hover:bg-hb-brand hover:text-white transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Icon d={ICON.search} className="w-3.5 h-3.5 shrink-0" />
                  <span>크게 보기</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 일체형 정밀 약도 */}
        <div
          className={
            minimal
              ? "flex flex-1 min-h-0 flex-col bg-hb-surface-muted"
              : fitHeight
              ? "flex flex-1 min-h-0 flex-col gap-2 p-2.5 sm:p-3"
              : isCompact
              ? "p-3"
              : "p-3 sm:p-3.5"
          }
        >
          <div
            className={
              minimal
                ? "relative flex flex-1 min-h-0 flex-col overflow-hidden bg-hb-surface-muted"
                : `overflow-hidden rounded-xl border border-hb-border-strong bg-hb-surface-muted ${
                    fitHeight ? "flex flex-1 min-h-0 flex-col" : ""
                  }`
            }
          >
            <div
              className={`relative cursor-pointer ${
                fitHeight ? "flex flex-1 min-h-0 items-center justify-center" : ""
              }`}
              onClick={() => setModalOpen(true)}
            >
              <DirectionsVectorSvg
                activeRoute={activeRoute}
                highlightedStep={highlightedStep}
                onSelectStep={(idx) => setSelectedPhotoIdx(idx)}
                svgRef={svgRef}
                className={`block ${
                  fitHeight
                    ? "w-full h-auto sm:h-full"
                    : isCompact
                    ? "w-full max-h-[250px] object-contain"
                    : "w-full h-auto"
                }`}
              />

              {minimal && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setModalOpen(true);
                  }}
                  className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full border border-hb-border bg-white/95 px-3 py-1.5 text-hb-xs font-bold text-hb-ink shadow-sm backdrop-blur-sm transition-colors hover:bg-hb-ink hover:text-white cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation]"
                >
                  <Icon d={ICON.search} className="w-3.5 h-3.5 shrink-0" />
                  <span>약도 크게 보기</span>
                </button>
              )}
            </div>

            {!hideAddressBar && (
              <MapQuickAddressBar
                darkBgClass="bg-hb-ink"
                copiedAddress={copiedAddress}
                onCopyAddress={handleCopyAddress}
                showNavLinks={isModal}
              />
            )}

            {!minimal && hidePhotos && fitHeight && (
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-hb-orange-border bg-hb-orange-subtle px-3 py-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setModalOpen(true)}
                  className="inline-flex items-center gap-1.5 text-hb-xs font-extrabold text-hb-brand-text hover:underline cursor-pointer"
                >
                  <Icon d={ICON.image} className="w-3.5 h-3.5 shrink-0" />
                  <span>약도 · 핀 클릭 시 실제 골목 진입 사진 보기</span>
                </button>
                <div className="flex items-center gap-1">
                  {STORE_DIRECTION_PHOTO_STEPS.map((step, idx) => {
                    const isArrival =
                      idx === STORE_DIRECTION_PHOTO_STEPS.length - 1;
                    const isHot = highlightedStep === idx;
                    return (
                      <button
                        key={step.stepNumber}
                        type="button"
                        onMouseEnter={() => setHighlightedStep(idx)}
                        onMouseLeave={() => setHighlightedStep(null)}
                        onFocus={() => setHighlightedStep(idx)}
                        onBlur={() => setHighlightedStep(null)}
                        onClick={() => setSelectedPhotoIdx(idx)}
                        className={`rounded-md px-2 py-0.5 text-hb-xs font-bold transition-colors cursor-pointer tabular-nums ${
                          isHot
                            ? isArrival
                              ? "bg-hb-brand-text text-white"
                              : "bg-hb-brand text-white"
                            : "bg-white border border-hb-orange-border text-hb-ink hover:border-hb-brand hover:text-hb-brand-text"
                        }`}
                      >
                        {STEP_BADGE_LABELS[idx] ?? step.stepNumber}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {!minimal && !isCompact && !hidePhotos && (
            <AlleyPhotoGuideStrip
              highlightedStep={highlightedStep}
              onHoverStep={setHighlightedStep}
              onSelectPhoto={(index) => setSelectedPhotoIdx(index)}
              compact={fitHeight}
            />
          )}
        </div>

        {/* 모달/컴팩트 진입 안내 */}
        {isModal ? (
          <div className="mt-4 border-t border-hb-border bg-hb-canvas px-4 py-4 sm:px-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                <span className="text-hb-sm font-extrabold text-hb-ink">
                  방면별 진입 순서
                </span>
                <span className="text-hb-xs font-semibold text-hb-brand-text">
                  · {currentRoute.originLabel}
                </span>
              </div>
              <button
                type="button"
                onClick={handleCopyDirections}
                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-hb-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                  copiedDirections
                    ? "border-hb-trust/30 bg-hb-trust-soft text-hb-trust"
                    : "border-hb-border bg-white text-hb-text-secondary hover:border-hb-ink hover:text-hb-ink"
                }`}
              >
                <Icon
                  d={copiedDirections ? ICON.check : ICON.copy}
                  className="w-3.5 h-3.5"
                />
                <span>{copiedDirections ? "안내 복사됨" : "길안내 복사"}</span>
              </button>
            </div>

            <ol className="space-y-2">
              {currentRoute.steps.map((step, idx) => (
                <li
                  key={step}
                  className="flex items-start gap-2.5 rounded-xl border border-hb-border bg-white px-3 py-2 text-hb-xs sm:text-hb-sm text-hb-text-secondary leading-relaxed break-keep"
                >
                  <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-md bg-hb-orange-subtle font-mono text-hb-xs font-extrabold text-hb-brand-text tabular-nums">
                    {idx + 1}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </div>
        ) : isCompact ? (
          <div className="px-3.5 pb-3 text-hb-xs text-hb-text-secondary leading-relaxed break-keep">
            <strong className="font-bold text-hb-ink">
              {currentRoute.shortLabel} 진입 안내
            </strong>{" "}
            · {currentRoute.summary}
          </div>
        ) : null}
      </div>

      {modalOpen && (
        <StoreDirectionsModal
          open
          initialRoute={activeRoute}
          onClose={() => setModalOpen(false)}
        />
      )}

      <AlleyPhotoLightboxModal
        selectedIndex={selectedPhotoIdx}
        onSelectIndex={setSelectedPhotoIdx}
        onClose={() => setSelectedPhotoIdx(null)}
      />
    </>
  );
}

export function StoreDirectionsModal({
  open,
  initialRoute = "all",
  onClose,
}: {
  open: boolean;
  initialRoute?: DirectionRouteId;
  onClose: () => void;
}) {
  const [activeRoute, setActiveRoute] =
    useState<DirectionRouteId>(initialRoute);
  const [highlightedStep, setHighlightedStep] = useState<number | null>(null);
  const [selectedPhotoIdx, setSelectedPhotoIdx] = useState<number | null>(null);
  const [mobileZoomed, setMobileZoomed] = useState(false);
  const [copiedAddress, setCopiedAddress] = useState(false);
  const modalSvgRef = useRef<SVGSVGElement | null>(null);

  if (!open) return null;

  const handleCopyAddress = async () => {
    try {
      await navigator.clipboard.writeText(STORE.roadAddress);
      setCopiedAddress(true);
      window.setTimeout(() => setCopiedAddress(false), 2000);
      toast.success("매장 도로명 주소가 복사되었습니다.");
    } catch {
      toast.error("주소 복사에 실패했습니다.");
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      label={`${STORE.name} 오시는 길 약도 크게 보기`}
      panelClassName="max-w-4xl"
    >
      <div className="flex max-h-[90vh] w-full flex-col overflow-hidden rounded-2xl border border-hb-border bg-white shadow-2xl">
        {/* 모달 헤더 */}
        <div className="flex items-center justify-between gap-3 border-b border-hb-border bg-hb-canvas px-4 py-3 sm:px-5">
          <h2 className="text-hb-base sm:text-hb-lg font-extrabold text-hb-ink truncate">
            {STORE.name} 오시는 길
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="약도 크게 보기 닫기"
            className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-hb-border bg-white text-hb-text-secondary hover:border-hb-ink hover:text-hb-ink transition-colors cursor-pointer"
          >
            <Icon d={ICON.close} className="w-5 h-5" />
          </button>
        </div>

        {/* 모달 본문 */}
        <div className="flex-1 overflow-y-auto px-4 py-3 sm:px-5 sm:py-3.5 space-y-2.5">
          {/* 방면 선택 + 약도 저장 */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div
              role="tablist"
              aria-label="방면별 진입 동선 선택"
              className="grid w-full grid-cols-3 sm:inline-flex sm:w-auto items-center gap-0.5 rounded-xl border border-hb-border bg-hb-surface-muted p-1"
            >
              {STORE_DIRECTION_ROUTES.map((route) => {
                const selected = activeRoute === route.id;
                return (
                  <button
                    key={route.id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => setActiveRoute(route.id)}
                    className={`min-h-[34px] sm:min-h-0 rounded-lg px-2 sm:px-3 py-1.5 text-hb-xs font-bold whitespace-nowrap transition-colors cursor-pointer text-center ${
                      selected
                        ? "bg-hb-ink text-white"
                        : "text-hb-text-secondary hover:text-hb-ink"
                    }`}
                  >
                    {route.shortLabel}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() =>
                downloadBrandedDirectionsPng(modalSvgRef.current, activeRoute)
              }
              className="hb-btn-outline h-9 px-3.5 text-hb-xs font-bold whitespace-nowrap cursor-pointer self-end sm:self-auto"
            >
              <Icon d={ICON.download} className="w-3.5 h-3.5" />
              <span>약도 저장</span>
            </button>
          </div>

          {/* 대형 일체형 약도 (모바일 좌우 확대·스크롤 지원) */}
          <div className="mx-auto w-full max-w-[820px] overflow-hidden rounded-xl border border-hb-border-strong bg-hb-surface-muted">
            <div className="flex sm:hidden items-center justify-between gap-2 border-b border-hb-border bg-hb-canvas px-3 py-1.5">
              <span className="text-hb-xs text-hb-text-muted">
                {mobileZoomed
                  ? "좌우로 밀어서 도로명을 확인하세요"
                  : "01·02·03 핀을 누르면 현장 사진이 열립니다"}
              </span>
              <button
                type="button"
                onClick={() => setMobileZoomed((v) => !v)}
                className="rounded-md border border-hb-border-strong bg-white px-2.5 py-1 text-hb-xs font-bold text-hb-ink whitespace-nowrap cursor-pointer"
              >
                {mobileZoomed ? "전체 맞춤" : "지도 확대"}
              </button>
            </div>
            <div className={mobileZoomed ? "overflow-x-auto" : "overflow-hidden"}>
              <div className={mobileZoomed ? "min-w-[680px]" : "w-full"}>
                <DirectionsVectorSvg
                  activeRoute={activeRoute}
                  highlightedStep={highlightedStep}
                  onSelectStep={(idx) => setSelectedPhotoIdx(idx)}
                  svgRef={modalSvgRef}
                  className="w-full h-auto block"
                />
              </div>
            </div>
            <MapQuickAddressBar
              darkBgClass="bg-hb-ink"
              copiedAddress={copiedAddress}
              onCopyAddress={handleCopyAddress}
              showNavLinks={false}
            />
          </div>

          {/* 실제 골목 진입 3단계 실사 사진 안내 */}
          <div className="mx-auto w-full max-w-[820px] space-y-2.5">
            <AlleyPhotoGuideStrip
              highlightedStep={highlightedStep}
              onHoverStep={setHighlightedStep}
              onSelectPhoto={(index) => setSelectedPhotoIdx(index)}
            />

            {/* 실제 골목 진입 사진 3칸과 동일한 너비의 내비게이션 3사 버튼 */}
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 sm:gap-2.5 pt-1">
              <a
                href={STORE_NAVIGATION.naverMap}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl border border-hb-trust/25 bg-hb-trust-soft px-3 text-hb-xs sm:text-hb-sm font-bold text-hb-trust whitespace-nowrap transition-colors hover:border-hb-trust hover:bg-hb-trust hover:text-white active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-trust [touch-action:manipulation]"
              >
                <span>네이버 지도</span>
                <Icon d={ICON.external} className="w-3.5 h-3.5 shrink-0" />
              </a>
              <a
                href={STORE_NAVIGATION.kakaoTo}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl border border-hb-kakao bg-hb-kakao/30 px-3 text-hb-xs sm:text-hb-sm font-bold text-hb-kakao-text whitespace-nowrap transition-colors hover:bg-hb-kakao active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-navy [touch-action:manipulation]"
              >
                <span>카카오맵</span>
                <Icon d={ICON.external} className="w-3.5 h-3.5 shrink-0" />
              </a>
              <a
                href={STORE_NAVIGATION.tmapUrl}
                onClick={handleTmapLinkClick}
                className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl border border-hb-orange-border bg-hb-orange-subtle px-3 text-hb-xs sm:text-hb-sm font-bold text-hb-brand-text whitespace-nowrap transition-colors hover:border-hb-brand hover:bg-hb-brand hover:text-white active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-brand [touch-action:manipulation]"
              >
                <span>티맵 길안내</span>
                <Icon d={ICON.external} className="w-3.5 h-3.5 shrink-0" />
              </a>
            </div>
          </div>
        </div>

        {/* 모달 푸터 */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-t border-hb-border bg-hb-canvas px-4 py-2.5 sm:px-5">
          <p className="text-hb-xs text-hb-text-secondary break-keep">
            영업시간 {STORE.hours} ({STORE.closed}) ·{" "}
            <span className="font-mono font-bold text-hb-ink tabular-nums">
              {STORE.tel}
            </span>
          </p>
          <button
            type="button"
            onClick={onClose}
            className="hb-btn-outline h-9 px-4 text-hb-xs font-bold cursor-pointer w-full sm:w-auto"
          >
            닫기
          </button>
        </div>
      </div>

      <AlleyPhotoLightboxModal
        selectedIndex={selectedPhotoIdx}
        onSelectIndex={setSelectedPhotoIdx}
        onClose={() => setSelectedPhotoIdx(null)}
      />
    </Modal>
  );
}
