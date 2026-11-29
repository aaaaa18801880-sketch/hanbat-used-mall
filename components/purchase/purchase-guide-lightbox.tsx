"use client";

import React, { useState } from "react";
import { STORE } from "../../lib/site";
import { Icon, ICON, Modal, SafeImg } from "../../lib/ui";

export function PurchaseGuideLightbox() {
  const [guideOpen, setGuideOpen] = useState(false);

  return (
    <>
      <div className="rounded-2xl border border-[#E6E1D6] bg-white p-5">
        <div className="flex items-center justify-between gap-2 mb-3">
          <h3 className="text-hb-sm font-bold text-[#141A23]">
            사진 촬영 · 매입 안내문
          </h3>
          <button
            type="button"
            onClick={() => setGuideOpen(true)}
            className="text-hb-xs font-semibold text-[#C84312] hover:text-[#141A23] transition-colors cursor-pointer whitespace-nowrap"
          >
            크게 보기
          </button>
        </div>
        <button
          type="button"
          onClick={() => setGuideOpen(true)}
          aria-label={`${STORE.name} 매입 기준 안내문 크게 보기`}
          className="group relative block w-full overflow-hidden rounded-xl border border-[#ECE7DC] bg-[#FAF9F6] p-2.5 text-left cursor-pointer hover:border-[#CFC8B9] transition-colors"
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
          <div className="overflow-hidden rounded-2xl border border-[#E6E1D6] bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#ECE7DC] px-5 py-4 bg-white">
              <h3 className="text-hb-base font-bold text-[#141A23]">
                {STORE.name} 공식 매입 안내문
              </h3>
              <button
                type="button"
                onClick={() => setGuideOpen(false)}
                aria-label="닫기"
                className="rounded-lg p-1.5 text-[#64748B] hover:bg-[#F5F2EB] hover:text-[#141A23] transition-colors cursor-pointer"
              >
                <Icon d={ICON.close} className="h-5 w-5" />
              </button>
            </div>
            <div className="max-h-[82vh] overflow-y-auto bg-[#FAF9F6] p-4 sm:p-6 flex justify-center">
              <SafeImg
                src="/매입-안내문.webp"
                alt={`${STORE.name} 공식 매입 안내문 원본`}
                className="max-h-[74vh] w-auto object-contain rounded-xl border border-[#E6E1D6] bg-white"
              />
            </div>
          </div>
        </Modal>
      )}
    </>
  );
}
