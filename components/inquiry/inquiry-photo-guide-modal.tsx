// 파일 경로: components/inquiry/inquiry-photo-guide-modal.tsx
"use client";

import React from "react";
import { Icon, ICON, Modal, SafeImg } from "../../lib/ui";

export function InquiryPhotoGuideModal({
  open,
  onClose,
  imageSrc,
  tip,
  title = "권장 촬영 참고 사진 가이드",
}: {
  open: boolean;
  onClose: () => void;
  imageSrc: string;
  tip: string;
  title?: string;
}) {
  if (!open) return null;

  return (
    <Modal label={title} onClose={onClose} panelClassName="max-w-3xl w-full">
      <div className="overflow-hidden rounded-3xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-hb-border px-6 py-4 bg-white">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-hb-orange-subtle text-hb-orange">
              <Icon d={ICON.camera} className="w-4 h-4" />
            </span>
            <h3 className="text-hb-base font-bold text-hb-ink tracking-tight">
              {title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-hb-canvas text-hb-text-muted hover:bg-hb-border hover:text-hb-ink transition-colors cursor-pointer"
          >
            <Icon d={ICON.close} className="h-4 w-4" />
          </button>
        </div>
        <div className="max-h-[82vh] overflow-y-auto bg-hb-canvas p-4 sm:p-5 flex flex-col items-center gap-3.5">
          <SafeImg
            src={imageSrc}
            alt={`${title} 원본`}
            className="max-h-[68vh] w-full object-contain rounded-2xl bg-white shadow-sm"
          />
          <p className="text-hb-xs text-hb-text-muted text-center max-w-lg leading-relaxed break-keep">
            {tip}
          </p>
        </div>
      </div>
    </Modal>
  );
}
