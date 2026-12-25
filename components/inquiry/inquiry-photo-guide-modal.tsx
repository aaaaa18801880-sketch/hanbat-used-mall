// 파일 경로: components/inquiry/inquiry-photo-guide-modal.tsx
"use client";

import React from "react";
import { Icon, ICON, Modal, SafeImg } from "../../lib/ui";

const NAMEPLATE_LOCATION_CARDS = [
  {
    category: "에어컨/냉난방기",
    label: "에어컨 · 냉난방기",
    where: "실내기 오른쪽 측면·뒷면(벽걸이는 측면·하단, 천장형은 그릴 안쪽)",
    imageSrc: "/images/guide/nameplate-loc-aircon.webp",
  },
  {
    category: "냉장고",
    label: "냉장고 · 김치냉장고",
    where: "냉장실 문 안쪽 좌·우 벽면(삼성 왼쪽·LG 좌/우) · 뚜껑형은 속뚜껑/옆면",
    imageSrc: "/images/guide/nameplate-loc-fridge.webp",
  },
  {
    category: "세탁기/건조기",
    label: "세탁기 · 건조기",
    where: "드럼 문 안쪽 테두리·전면 에너지 라벨 또는 제품 뒷면·상단 옆면(통돌이·구형)",
    imageSrc: "/images/guide/nameplate-loc-washer.webp",
  },
  {
    category: "업소용기기",
    label: "업소용 냉장고 · 기기",
    where: "상단 문 안쪽 좌·우 벽면(가장 흔함) 또는 바깥 옆면·뒷면 은색 명판",
    imageSrc: "/images/guide/nameplate-loc-commercial.webp",
  },
] as const;

export function InquiryPhotoGuideModal({
  open,
  onClose,
  imageSrc,
  tip,
  title = "제품별 모델명·연식 스티커 위치 안내",
  mode = "single",
  selectedCategories = [],
}: {
  open: boolean;
  onClose: () => void;
  imageSrc: string;
  tip: string;
  title?: string;
  mode?: "single" | "nameplate-locations";
  selectedCategories?: readonly string[];
}) {
  if (!open) return null;

  return (
    <Modal label={title} onClose={onClose} panelClassName="max-w-3xl w-full">
      <div className="overflow-hidden rounded-2xl border border-hb-border bg-white shadow-floating flex flex-col max-h-[88vh]">
        <div className="flex items-center justify-between gap-3 border-b border-hb-border px-5 py-3.5 sm:px-6 bg-white shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-hb-orange-subtle text-hb-orange">
              <Icon d={ICON.camera} className="w-4 h-4" />
            </span>
            <h3 className="text-hb-sm sm:text-hb-base font-bold text-hb-ink tracking-[-0.02em] truncate">
              {title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-hb-canvas text-hb-text-secondary hover:bg-hb-warm hover:text-hb-ink transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink"
          >
            <Icon d={ICON.close} className="h-4 w-4" />
          </button>
        </div>

        {mode === "nameplate-locations" ? (
          <div className="overflow-y-auto bg-hb-canvas p-4 sm:p-5 space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {NAMEPLATE_LOCATION_CARDS.map((item) => {
                const isHighlighted = selectedCategories.includes(item.category);
                return (
                  <div
                    key={item.category}
                    className={`overflow-hidden rounded-xl border bg-white shadow-2xs ${
                      isHighlighted
                        ? "border-hb-orange ring-2 ring-hb-orange/25"
                        : "border-hb-border"
                    }`}
                  >
                    <div className="relative aspect-[3/2] w-full overflow-hidden border-b border-hb-border bg-hb-surface-muted">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={item.imageSrc}
                        alt={`${item.label} 모델명·연식 스티커 위치 안내`}
                        width={720}
                        height={480}
                        loading="eager"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover object-center"
                      />
                      {isHighlighted && (
                        <span className="absolute left-2.5 top-2.5 rounded-full bg-hb-orange px-2.5 py-0.5 text-hb-xs font-bold text-white shadow-xs">
                          선택한 품목
                        </span>
                      )}
                    </div>
                    <div className="px-3.5 py-2.5">
                      <p className="text-hb-sm font-bold text-hb-ink leading-snug">
                        {item.label}
                      </p>
                      <p className="mt-0.5 text-hb-xs text-hb-text-secondary leading-snug break-keep">
                        {item.where}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl border border-hb-border bg-white px-4 py-3 text-hb-xs">
              <p className="text-hb-text-secondary leading-relaxed break-keep">
                <strong className="font-bold text-hb-ink">TV · 소형가전:</strong>{" "}
                제품 뒷면 또는 바닥면 스티커에 모델명과 제조년월이 적혀 있습니다.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="inline-flex h-8 shrink-0 items-center justify-center rounded-full bg-hb-ink hover:bg-hb-navy-hover text-white px-4 text-hb-xs font-semibold cursor-pointer [touch-action:manipulation]"
              >
                확인
              </button>
            </div>
          </div>
        ) : (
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
        )}
      </div>
    </Modal>
  );
}
