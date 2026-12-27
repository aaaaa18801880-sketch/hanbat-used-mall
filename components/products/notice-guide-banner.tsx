// 파일 경로: components/products/notice-guide-banner.tsx
"use client";

import React, { useState } from "react";
import { SafeImg, Icon, ICON, Modal } from "../../lib/ui";
import { STORE, telHref } from "../../lib/site";
import {
  getCategoryNoticeGuide,
  type NoticeGuideItem,
} from "../../lib/notice-guides";

interface CategoryNoticeGuideBannerProps {
  category?: string | null;
  variant?: "card" | "banner" | "inline";
  className?: string;
}

export function CategoryNoticeGuideBanner({
  category,
  variant = "card",
  className = "",
}: CategoryNoticeGuideBannerProps) {
  const guide = getCategoryNoticeGuide(category);
  const [isModalOpen, setIsModalOpen] = useState(false);

  if (!guide) return null;

  // 1. 배너 형태 (갤러리 카테고리 탭 선택 시 상단 노출 — 차분한 1라인 헤어라인 스트립)
  if (variant === "banner") {
    return (
      <>
        <div
          className={`relative overflow-hidden rounded-xl bg-white ring-1 ring-hb-ink/5 px-4 py-3 ${className}`}
        >
          <div className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-2.5 sm:gap-4">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 min-w-0 text-hb-xs sm:text-hb-sm">
              <span className="font-semibold text-hb-brand-text shrink-0">
                {guide.kicker}
              </span>
              <span aria-hidden="true" className="text-hb-border-strong shrink-0">
                ·
              </span>
              <span className="font-medium text-hb-ink leading-snug break-keep">
                {guide.headline}
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setIsModalOpen(true)}
                className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-hb-border-strong bg-white text-hb-xs font-medium text-hb-ink hover:border-hb-ink transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink"
              >
                <Icon d={ICON.search} className="w-3.5 h-3.5 text-hb-text-muted" />
                <span>안내문 보기</span>
              </button>
              <a
                href={telHref(STORE.tel)}
                className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-hb-ink text-hb-xs font-medium text-white hover:bg-hb-navy-hover transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink"
              >
                <Icon d={ICON.phone} className="w-3.5 h-3.5 text-hb-orange-light" />
                <span>{guide.ctaLabel}</span>
              </a>
            </div>
          </div>
        </div>

        {isModalOpen && (
          <NoticeGuideModal
            open
            guide={guide}
            onClose={() => setIsModalOpen(false)}
          />
        )}
      </>
    );
  }

  // 2. 인라인 바 형태 (문의 폼 내 품목 선택 시 노출)
  if (variant === "inline") {
    return (
      <>
        <div
          className={`flex items-center justify-between gap-3 rounded-xl bg-hb-canvas/70 px-3.5 py-2.5 text-hb-xs ${className}`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-semibold text-hb-brand-text shrink-0">
              {guide.kicker}
            </span>
            <span aria-hidden="true" className="text-hb-border-strong shrink-0">
              ·
            </span>
            <span className="font-medium text-hb-ink truncate">
              {guide.inlineText}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setIsModalOpen(true)}
            className="text-hb-xs font-semibold text-hb-brand-text underline underline-offset-4 shrink-0 hover:text-hb-ink whitespace-nowrap cursor-pointer"
          >
            안내문 보기
          </button>
        </div>

        {isModalOpen && (
          <NoticeGuideModal
            open
            guide={guide}
            onClose={() => setIsModalOpen(false)}
          />
        )}
      </>
    );
  }

  // 3. 카드 형태 (상품 상세 페이지 및 상품 상세 모달 — 단일 소프트 웰)
  return (
    <>
      <div
        className={`rounded-xl bg-hb-canvas/70 p-4 space-y-3.5 ${className}`}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0 text-hb-xs">
            <span className="font-semibold text-hb-brand-text shrink-0">
              {guide.kicker}
            </span>
            <span aria-hidden="true" className="text-hb-border-strong shrink-0">
              ·
            </span>
            <span className="font-semibold text-hb-ink truncate">
              {guide.title}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setIsModalOpen(true)}
            className="inline-flex items-center gap-1 text-hb-xs font-medium text-hb-text-secondary hover:text-hb-ink hover:underline underline-offset-4 shrink-0 whitespace-nowrap cursor-pointer"
          >
            <Icon d={ICON.search} className="w-3.5 h-3.5 text-hb-text-muted" />
            <span>크게 보기</span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => setIsModalOpen(true)}
          className="group relative block w-full overflow-hidden rounded-lg bg-white cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink"
        >
          <div
            className={`relative ${guide.aspectClass} w-full overflow-hidden bg-hb-canvas`}
          >
            <SafeImg
              src={guide.imageSrc}
              alt={guide.imageAlt}
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.01]"
            />
          </div>
        </button>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 border-t border-hb-border/80 pt-3.5 text-hb-xs">
          {guide.highlights.map((item) => (
            <div key={item.title} className="space-y-0.5">
              <span
                className={`font-semibold block tabular-nums ${
                  item.tone === "brand" ? "text-hb-brand-text" : "text-hb-ink"
                }`}
              >
                {item.title}
              </span>
              <p className="text-hb-xs text-hb-text-secondary leading-snug break-keep">
                {item.desc}
              </p>
            </div>
          ))}
        </div>
      </div>

      {isModalOpen && (
        <NoticeGuideModal
          open
          guide={guide}
          onClose={() => setIsModalOpen(false)}
        />
      )}
    </>
  );
}

/**
 * 품목 안내문 원본 비율 확대 모달
 */
export function NoticeGuideModal({
  open,
  guide,
  onClose,
}: {
  open: boolean;
  guide: NoticeGuideItem;
  onClose: () => void;
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      label={guide.modalTitle}
      panelClassName="max-w-3xl"
      closeOnOverlayClick={false}
    >
      <div className="flex max-h-[92vh] w-full flex-col overflow-hidden rounded-2xl border border-hb-border bg-white shadow-floating">
        <div className="flex items-center justify-between border-b border-white/10 bg-hb-ink px-5 py-4 text-white">
          <div className="min-w-0">
            <h3 className="text-hb-base font-semibold truncate">
              {guide.modalTitle}
            </h3>
            <p className="text-hb-xs text-white/75 truncate">
              {guide.modalSubtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-white/10 text-white hover:bg-white/20 transition-colors cursor-pointer"
          >
            <Icon d={ICON.close} className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto bg-hb-canvas p-3 sm:p-5 flex items-center justify-center">
          <div className="rounded-xl bg-white p-2 overflow-hidden max-w-full shadow-card">
            <SafeImg
              src={guide.imageSrc}
              alt={guide.imageAlt}
              eager
              className="max-h-[calc(92vh-180px)] w-auto max-w-full h-auto object-contain mx-auto rounded-lg"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-hb-border bg-white px-5 py-3.5">
          <span className="text-hb-xs text-hb-text-secondary hidden sm:inline">
            {guide.modalFooterNote}
          </span>
          <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
            <a
              href={telHref(STORE.tel)}
              className="hb-btn-primary h-10 px-4 text-hb-sm font-semibold whitespace-nowrap"
            >
              <Icon d={ICON.phone} className="w-4 h-4 text-hb-orange-light" />
              <span>전화 상담 ({STORE.tel})</span>
            </a>
            <a
              href={STORE.kakaoChat}
              target="_blank"
              rel="noopener noreferrer"
              className="hb-btn-kakao h-10 px-4 text-hb-sm font-semibold whitespace-nowrap"
            >
              <Icon d={ICON.chat} className="w-4 h-4" />
              <span>카톡 상담</span>
            </a>
            <button
              type="button"
              onClick={onClose}
              className="hb-btn-outline h-10 px-4 text-hb-sm whitespace-nowrap cursor-pointer"
            >
              닫기
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
