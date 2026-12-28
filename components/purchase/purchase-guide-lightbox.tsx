"use client";

import React, { useState } from "react";
import { STORE } from "../../lib/site";
import { Icon, ICON, Modal, SafeImg } from "../../lib/ui";

export function PurchaseGuideLightbox({
  variant = "card",
}: {
  variant?: "card" | "link";
} = {}) {
  const [guideOpen, setGuideOpen] = useState(false);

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
              크게 보기
            </button>
          </div>
          <button
            type="button"
            onClick={() => setGuideOpen(true)}
            aria-label={`${STORE.name} 매입 기준 안내문 크게 보기`}
            className="group relative block w-full overflow-hidden rounded-xl bg-hb-canvas p-3 text-left cursor-pointer transition-colors hover:bg-hb-warm/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink"
          >
            <div className="aspect-[4/3] w-full overflow-hidden flex items-center justify-center">
              <SafeImg
                src="/매입-안내문.webp"
                alt={`${STORE.name} 공식 매입 안내문`}
                className="max-h-full max-w-full object-contain transition-transform duration-300 group-hover:scale-[1.02]"
              />
            </div>
          </button>
        </div>
      )}

      {guideOpen && (
        <Modal
          label={`${STORE.name} 공식 매입 안내문`}
          onClose={() => setGuideOpen(false)}
          panelClassName="max-w-2xl"
        >
          <div className="overflow-hidden rounded-2xl border border-hb-border bg-white shadow-floating">
            <div className="flex items-center justify-between border-b border-hb-border px-5 py-4 bg-white">
              <h3 className="text-hb-base font-semibold text-hb-ink">
                {STORE.name} 공식 매입 안내문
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
            <div className="max-h-[82vh] overflow-y-auto bg-hb-canvas p-4 sm:p-6 flex justify-center">
              <SafeImg
                src="/매입-안내문.webp"
                alt={`${STORE.name} 공식 매입 안내문 원본`}
                className="max-h-[74vh] w-auto object-contain rounded-xl bg-white"
              />
            </div>
          </div>
        </Modal>
      )}
    </>
  );
}
