"use client";

import React, { useState } from "react";
import { STORE } from "../../lib/site";
import { Icon, ICON, Modal, SafeImg } from "../../lib/ui";

export function PurchaseGuideLightbox() {
  const [guideOpen, setGuideOpen] = useState(false);

  return (
    <>
      <div className="rounded-md border border-hb-border bg-white p-5">
        <div className="flex items-center justify-between gap-2 mb-3">
          <h3 className="text-hb-sm font-bold text-hb-ink">
            사진 촬영 · 매입 안내문
          </h3>
          <button
            type="button"
            onClick={() => setGuideOpen(true)}
            className="text-hb-xs font-semibold text-hb-brand-text hover:text-hb-ink transition-colors cursor-pointer whitespace-nowrap rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink"
          >
            크게 보기
          </button>
        </div>
        <button
          type="button"
          onClick={() => setGuideOpen(true)}
          aria-label={`${STORE.name} 매입 기준 안내문 크게 보기`}
          className="group relative block w-full overflow-hidden rounded border border-hb-border bg-hb-canvas p-2.5 text-left cursor-pointer hover:border-hb-ink transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink"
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

      {guideOpen && (
        <Modal
          label={`${STORE.name} 공식 매입 안내문`}
          onClose={() => setGuideOpen(false)}
          panelClassName="max-w-2xl"
        >
          <div className="overflow-hidden rounded-lg border border-hb-border bg-white shadow-floating">
            <div className="flex items-center justify-between border-b border-hb-border px-5 py-4 bg-white">
              <h3 className="text-hb-base font-bold text-hb-ink">
                {STORE.name} 공식 매입 안내문
              </h3>
              <button
                type="button"
                onClick={() => setGuideOpen(false)}
                aria-label="닫기"
                className="rounded p-1.5 text-hb-text-muted hover:bg-hb-canvas hover:text-hb-ink transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink"
              >
                <Icon d={ICON.close} className="h-5 w-5" />
              </button>
            </div>
            <div className="max-h-[82vh] overflow-y-auto bg-hb-canvas p-4 sm:p-6 flex justify-center">
              <SafeImg
                src="/매입-안내문.webp"
                alt={`${STORE.name} 공식 매입 안내문 원본`}
                className="max-h-[74vh] w-auto object-contain rounded-md border border-hb-border bg-white"
              />
            </div>
          </div>
        </Modal>
      )}
    </>
  );
}
