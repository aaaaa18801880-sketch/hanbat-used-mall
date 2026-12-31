"use client";

import React, { useState } from "react";
import { STORE, telHref } from "../../lib/site";
import { Icon, ICON, Modal, SafeImg } from "../../lib/ui";

const BUYBACK_STEPS = [
  {
    num: "01",
    title: "사진·지역 접수",
    desc: "정면·스티커 사진과 지역 첨부",
  },
  {
    num: "02",
    title: "예상 매입가 안내",
    desc: "연식·상태 확인 후 시세 회신",
  },
  {
    num: "03",
    title: "방문 확인·안전 반출",
    desc: "일정 조율 후 기사 직접 방문",
  },
  {
    num: "04",
    title: "현장 즉시 지급",
    desc: "계좌이체 또는 현금 바로 정산",
  },
] as const;

const BUYBACK_CHECKPOINTS = [
  {
    num: "01",
    title: "모델명·제조년월 스티커",
    desc: "옆면·뒷면·문 안쪽 명판 글씨가 선명히 보이게 가까이 촬영해 주세요.",
  },
  {
    num: "02",
    title: "작동·외관 상태",
    desc: "정상 작동 여부와 찍힘·스크래치·잔고장 유무를 함께 알려주세요.",
  },
  {
    num: "03",
    title: "설치 위치·이동 동선",
    desc: "방문 지역(대전·세종·충청)과 엘리베이터 유무·층수를 적어주세요.",
  },
  {
    num: "04",
    title: "에어컨 철거 여부",
    desc: "벽걸이·스탠드 철거 전/후 여부를 알려주세요. (현장 철거 동시 가능)",
  },
] as const;

const GUIDE_IMAGE_SRC = "/매입-안내문.webp";

export function BuybackGuideContent({
  variant = "full",
  onZoomImage,
}: {
  variant?: "full" | "notice";
  onZoomImage?: (src: string) => void;
}) {
  const [internalZoomOpen, setInternalZoomOpen] = useState(false);

  const handleZoom = () => {
    if (onZoomImage) {
      onZoomImage(GUIDE_IMAGE_SRC);
      return;
    }
    setInternalZoomOpen(true);
  };

  return (
    <div className={variant === "notice" ? "space-y-5" : "space-y-6"}>
      <ol
        aria-label="방문 매입 진행 절차"
        className="grid grid-cols-2 sm:grid-cols-4 gap-x-4 gap-y-4 border-y border-hb-border py-4"
      >
        {BUYBACK_STEPS.map((step) => (
          <li key={step.num} className="min-w-0">
            <span className="font-mono text-hb-xs font-semibold text-hb-brand-text tabular-nums">
              {step.num}
            </span>
            <p className="mt-1 text-hb-sm font-semibold text-hb-ink break-keep leading-snug">
              {step.title}
            </p>
            <p className="mt-0.5 text-hb-xs text-hb-text-muted break-keep leading-snug">
              {step.desc}
            </p>
          </li>
        ))}
      </ol>

      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-hb-sm font-semibold text-hb-ink">
            촬영 사진 예시 2장
          </h3>
          <span className="text-hb-xs text-hb-text-muted whitespace-nowrap">
            눌러서 크게 보기
          </span>
        </div>

        <button
          type="button"
          onClick={handleZoom}
          aria-label="매입 사진 촬영 예시 크게 보기"
          className="group relative block w-full overflow-hidden rounded-xl border border-hb-border bg-hb-canvas/60 p-2 sm:p-3 transition-colors hover:border-hb-border-strong cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink"
        >
          <SafeImg
            src={GUIDE_IMAGE_SRC}
            alt={`${STORE.name} 매입 사진 촬영 예시 - 제품 전체 정면 사진과 모델명·제조년월 스티커`}
            className={`mx-auto w-full h-auto object-contain rounded-lg transition-transform duration-200 group-hover:scale-[1.01] ${
              variant === "notice" ? "max-h-[340px]" : "max-h-[420px]"
            }`}
          />
        </button>

        <p className="text-hb-xs text-hb-text-muted break-keep">
          정면 전체 1장 · 모델명/제조년월 스티커 1장 (옆면·뒷면·문 안쪽)
        </p>
      </div>

      <div className="space-y-2">
        <h3 className="text-hb-sm font-semibold text-hb-ink">
          함께 알려주시면 견적이 빨라집니다
        </h3>
        <ul className="divide-y divide-hb-border border-y border-hb-border">
          {BUYBACK_CHECKPOINTS.map((item) => (
            <li
              key={item.num}
              className="grid grid-cols-[24px_1fr] gap-x-2.5 py-2.5 items-baseline"
            >
              <span className="font-mono text-hb-xs font-semibold text-hb-text-muted tabular-nums">
                {item.num}
              </span>
              <div className="min-w-0 text-hb-xs sm:text-hb-sm leading-relaxed break-keep">
                <strong className="font-semibold text-hb-ink mr-1.5">
                  {item.title}
                </strong>
                <span className="text-hb-text-secondary">{item.desc}</span>
              </div>
            </li>
          ))}
        </ul>
      </div>

      <div className="rounded-xl bg-hb-canvas/80 px-4 py-3 text-hb-xs sm:text-hb-sm text-hb-text-secondary leading-relaxed break-keep space-y-1.5">
        <p className="font-medium text-hb-ink">
          사진이 없어도 접수 가능 · 품목이 많거나 폐업 정리라면 카카오톡으로 사진만 보내주셔도 됩니다.
        </p>
        {variant === "full" && (
          <p className="text-hb-xs text-hb-text-muted tabular-nums">
            매입 직통{" "}
            <a
              href={telHref(STORE.mobile)}
              className="font-semibold text-hb-ink underline underline-offset-2"
            >
              {STORE.mobile}
            </a>
            <span aria-hidden="true" className="mx-1.5 text-hb-border-strong">
              ·
            </span>
            대표{" "}
            <a
              href={telHref(STORE.tel)}
              className="font-semibold text-hb-ink underline underline-offset-2"
            >
              {STORE.tel}
            </a>
            <span aria-hidden="true" className="mx-1.5 text-hb-border-strong">
              ·
            </span>
            <span>{STORE.hours}</span>
          </p>
        )}
      </div>

      {!onZoomImage && (
        <Modal
          open={internalZoomOpen}
          onClose={() => setInternalZoomOpen(false)}
          variant="lightbox"
          label="매입 안내 사진 확대 보기"
          panelClassName="max-w-5xl w-full rounded-none overflow-visible"
        >
          <div
            onClick={() => setInternalZoomOpen(false)}
            className="relative flex flex-col items-center justify-center p-2 sm:p-4 select-none"
          >
            <div className="mb-3 flex w-full justify-end">
              <button
                type="button"
                onClick={() => setInternalZoomOpen(false)}
                aria-label="확대 이미지 닫기"
                autoFocus
                className="flex h-10 w-10 items-center justify-center rounded-lg bg-white/15 text-white hover:bg-white/30 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <Icon d={ICON.close} className="w-6 h-6" />
              </button>
            </div>
            <div
              onClick={(e) => e.stopPropagation()}
              className="flex items-center justify-center"
            >
              <SafeImg
                src={GUIDE_IMAGE_SRC}
                alt={`${STORE.name} 매입 사진 촬영 예시 원본`}
                eager
                className="max-w-full max-h-[82vh] object-contain rounded-xl"
              />
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
