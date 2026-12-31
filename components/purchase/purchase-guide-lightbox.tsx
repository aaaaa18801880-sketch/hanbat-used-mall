"use client";

import React, { useState } from "react";
import { STORE } from "../../lib/site";
import { Icon, ICON, Modal, SafeImg } from "../../lib/ui";
import { BuybackGuideContent } from "./buyback-guide-content";

export function PurchaseGuideLightbox({
  variant = "card",
}: {
  variant?: "card" | "link";
} = {}) {
  const [guideOpen, setGuideOpen] = useState(false);
  const [zoomedImage, setZoomedImage] = useState<string | null>(null);

  return (
    <>
      {variant === "link" ? (
        <button
          type="button"
          onClick={() => setGuideOpen(true)}
          className="mt-3 pt-3 border-t border-hb-border w-full flex items-center justify-between gap-2 text-hb-xs font-medium text-hb-text-secondary hover:text-hb-ink transition-colors cursor-pointer rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation]"
        >
          <span>공식 매입 안내문 보기</span>
          <Icon d={ICON.right} className="w-3.5 h-3.5 shrink-0" />
        </button>
      ) : (
        <div className="hb-card-elevated rounded-2xl bg-white p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h3 className="text-hb-sm font-semibold text-hb-ink">
              사진 촬영 · 매입 안내문
            </h3>
            <button
              type="button"
              onClick={() => setGuideOpen(true)}
              className="text-hb-xs font-medium text-hb-brand-text hover:text-hb-ink transition-colors cursor-pointer whitespace-nowrap rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink"
            >
              자세히 보기
            </button>
          </div>
          <button
            type="button"
            onClick={() => setGuideOpen(true)}
            aria-label={`${STORE.name} 매입 기준 안내문 보기`}
            className="group relative block w-full overflow-hidden rounded-xl bg-hb-canvas p-3 text-left cursor-pointer transition-colors hover:bg-hb-warm/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink"
          >
            <div className="aspect-[4/3] w-full overflow-hidden flex items-center justify-center">
              <SafeImg
                src="/매입-안내문.webp"
                alt={`${STORE.name} 매입 사진 촬영 예시`}
                className="max-h-full max-w-full object-contain transition-transform duration-300 group-hover:scale-[1.02]"
              />
            </div>
          </button>
        </div>
      )}

      {guideOpen && (
        <Modal
          label={`${STORE.name} 방문 매입 안내`}
          onClose={() => setGuideOpen(false)}
          panelClassName="max-w-2xl"
          closeOnEsc={!zoomedImage}
        >
          <div className="overflow-hidden rounded-2xl border border-hb-border bg-white shadow-floating flex flex-col max-h-[90vh]">
            <div className="flex items-center justify-between border-b border-hb-border px-5 sm:px-6 py-4 bg-white shrink-0">
              <h3 className="text-hb-base sm:text-hb-lg font-semibold text-hb-ink">
                {STORE.name} 방문 매입 안내
              </h3>
              <button
                type="button"
                onClick={() => setGuideOpen(false)}
                aria-label="닫기"
                className="rounded-lg p-1.5 text-hb-text-muted hover:bg-hb-canvas hover:text-hb-ink transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink"
              >
                <Icon d={ICON.close} className="h-5 w-5" />
              </button>
            </div>
            <div className="overflow-y-auto bg-white px-5 py-5 sm:px-6 sm:py-6">
              <BuybackGuideContent
                variant="full"
                onZoomImage={(src) => setZoomedImage(src)}
              />
            </div>
            <div className="flex flex-wrap items-center justify-end gap-2 border-t border-hb-border bg-white px-5 sm:px-6 py-3.5 shrink-0">
              <a
                href={STORE.kakaoChat}
                target="_blank"
                rel="noopener noreferrer"
                className="hb-btn-kakao h-10 px-4 text-hb-sm whitespace-nowrap"
              >
                <Icon d={ICON.chat} className="w-4 h-4 shrink-0" />
                <span>카카오톡 1:1 상담</span>
              </a>
              <button
                type="button"
                onClick={() => setGuideOpen(false)}
                className="hb-btn-primary h-10 px-5 text-hb-sm"
              >
                닫기
              </button>
            </div>
          </div>
        </Modal>
      )}

      <Modal
        open={Boolean(zoomedImage)}
        onClose={() => setZoomedImage(null)}
        variant="lightbox"
        label="매입 안내 사진 확대 보기"
        panelClassName="max-w-5xl w-full rounded-none overflow-visible"
      >
        <div
          onClick={() => setZoomedImage(null)}
          className="relative flex flex-col items-center justify-center p-2 sm:p-4 select-none"
        >
          <div className="mb-3 flex w-full justify-end">
            <button
              type="button"
              onClick={() => setZoomedImage(null)}
              aria-label="확대 이미지 닫기"
              autoFocus
              className="flex h-10 w-10 items-center justify-center rounded-lg bg-white/15 text-white hover:bg-white/30 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <Icon d={ICON.close} className="w-6 h-6" />
            </button>
          </div>
          {zoomedImage && (
            <div
              onClick={(e) => e.stopPropagation()}
              className="flex items-center justify-center"
            >
              <SafeImg
                src={zoomedImage}
                alt={`${STORE.name} 매입 사진 촬영 예시 원본`}
                eager
                className="max-w-full max-h-[82vh] object-contain rounded-xl"
              />
            </div>
          )}
        </div>
      </Modal>
    </>
  );
}
