// 파일 경로: components/products/v2-spatial-fit-planner.tsx
"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  buildProductInquiryHref,
  extractWidthMmFromText,
  normalizeProductCategory,
  smsHref,
  STORE,
} from "../../lib/site";
import { Icon, ICON } from "../../lib/ui";

interface QuickCheckOption {
  id: string;
  label: string;
  hint: string;
  envNote: string;
  result: string;
  tone?: "default" | "warn";
}

function resolveEstimatedWidthMm(
  title?: string | null,
  description?: string | null,
  overrideWidthMm?: number | null
): number | null {
  if (typeof overrideWidthMm === "number" && overrideWidthMm > 0) {
    return overrideWidthMm;
  }
  const text = `${title || ""}\n${description || ""}`;
  const triple = text.match(
    /\b(\d{3,4})\s*[x×*]\s*(\d{3,4})\s*[x×*]\s*(\d{3,4})\b/i
  );
  if (triple) {
    const w = Number(triple[1]);
    if (w >= 350 && w <= 3000) return w;
  }
  const widthCm = text.match(/(?:가로|폭)\s*[:：]?\s*(\d{2,3})\s*cm/i);
  if (widthCm) return Number(widthCm[1]) * 10;
  return extractWidthMmFromText(text);
}

/**
 * 설치·반입 5초 확인 (2×2 간결 선택형).
 * 복잡한 슬라이더·중복 안내 대신 4개 상황 버튼 중 하나를 누르면 핵심 기준 1줄과 문의 연결만 깔끔하게 제공합니다.
 */
export function V2SpatialFitPlanner({
  productId,
  title,
  description,
  category,
  overrideWidthMm,
  isThreePhaseOverride,
  className = "",
}: {
  productId?: string;
  title?: string | null;
  description?: string | null;
  category?: string | null;
  overrideWidthMm?: number | null;
  isThreePhaseOverride?: boolean;
  className?: string;
}) {
  const catLabel = normalizeProductCategory(category);
  const isAircon = catLabel === "에어컨/냉난방기";
  const combinedText = `${title || ""}\n${description || ""}`;
  const isThreePhase =
    typeof isThreePhaseOverride === "boolean"
      ? isThreePhaseOverride
      : /삼상|3\s*상|380\s*V/i.test(combinedText);
  const widthMm = useMemo(
    () => resolveEstimatedWidthMm(title, description, overrideWidthMm),
    [title, description, overrideWidthMm]
  );

  const options: readonly QuickCheckOption[] = useMemo(() => {
    if (isAircon) {
      return [
        {
          id: "home",
          label: "가정 · 원룸",
          hint: "단상 220V · 기본 배관",
          envNote: "설치장소:가정·원룸(단상220V)",
          result: isThreePhase
            ? "이 모델은 삼상 380V 전용입니다. 일반 가정(220V)에는 단상 모델을 권장합니다."
            : "단상 220V 기준 기본 배관(5~8m)으로 설치 가능합니다. 벽 타공 유무만 확인해 주세요.",
          tone: isThreePhase ? "warn" : "default",
        },
        {
          id: "commercial",
          label: "상가 · 사무실",
          hint: isThreePhase ? "삼상 380V 전원 확인" : "220V · 380V 분전함 확인",
          envNote: "설치장소:상가·사무실",
          result: isThreePhase
            ? "삼상 380V(4선식) 차단기와 계약전력 여유가 필요합니다. 분전함 사진으로 바로 확인해 드립니다."
            : "상가 단상 220V 기준으로 설치 가능하며, 배관 길이가 8m를 넘으면 연장비가 추가됩니다.",
          tone: "default",
        },
        {
          id: "high",
          label: "외벽 앵글 · 고층",
          hint: "앵글·사다리차 현장 확인",
          envNote: "설치장소:외벽앵글·고층",
          result:
            "실외기 외벽 앵글 자재나 고층 작업(사다리차·위험수당)은 현장 사진 확인 후 안내해 드립니다.",
          tone: "default",
        },
        {
          id: "unsure",
          label: "잘 모름 · 사진 상담",
          hint: "현장 사진 1장으로 바로 확인",
          envNote: "설치장소:현장사진확인요청",
          result:
            "설치할 벽면과 분전함 사진만 보내주시면 전원 호환과 예상 설치비를 바로 안내해 드립니다.",
          tone: "default",
        },
      ];
    }

    const minDoorCm = widthMm ? Math.ceil((widthMm + 40) / 10) : null;
    const widthNote = widthMm
      ? `제품 가로 약 ${widthMm}mm (출입문 ${minDoorCm}cm 이상 권장)`
      : "출입문 가로폭 기준";

    return [
      {
        id: "ground",
        label: "1층 · 주차장 앞",
        hint: "문폭만 맞으면 바로 반입",
        envNote: "반입환경:1층·주차장앞",
        result: `${widthNote}. 계단이나 턱이 없으면 기본 배송으로 바로 반입 가능합니다.`,
        tone: "default",
      },
      {
        id: "elevator",
        label: "엘리베이터 있음",
        hint: "현관문·승강기 폭 확인",
        envNote: "반입환경:엘리베이터있음",
        result: `${widthNote}. 엘리베이터 문폭과 현관문 폭을 미리 재어 두시면 안전하게 반입됩니다.`,
        tone: "default",
      },
      {
        id: "stairs",
        label: "계단 · 2층 이상",
        hint: "인력 반입·사다리차 협의",
        envNote: "반입환경:계단·2층이상",
        result: `${widthNote}. 대형 가전은 계단 회전 반경에 따라 사다리차나 추가 인력이 필요할 수 있습니다.`,
        tone: "warn",
      },
      {
        id: "pickup",
        label: "매장 직접 수령",
        hint: "중촌동 직영 매장 바로 상차",
        envNote: "반입환경:매장직접수령",
        result:
          "대전 중촌동 144 매장에서 작동 상태 확인 후 차량 상차까지 도와드립니다.",
        tone: "default",
      },
    ];
  }, [isAircon, isThreePhase, widthMm]);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = options.find((opt) => opt.id === selectedId) ?? null;

  const inquiryHref = useMemo(() => {
    const cleanTitle = (title || catLabel).trim();
    return buildProductInquiryHref({
      productId,
      title: `[설치·반입 문의] [${catLabel}] ${cleanTitle}`,
      category: catLabel,
      envNote: selected?.envNote,
    });
  }, [productId, title, catLabel, selected?.envNote]);

  const smsBody = useMemo(() => {
    const cleanTitle = (title || catLabel).trim();
    const cond = selected ? ` / 조건: ${selected.label}` : "";
    return `[${STORE.name} 설치·반입 확인]\n상품: ${cleanTitle}${cond}\n설치·배송 가능 여부와 예상 비용 문의드립니다.`;
  }, [title, catLabel, selected]);

  return (
    <section
      id="spatial-check-section"
      aria-label="설치 및 반입 환경 간단 확인"
      className={`rounded-2xl border border-hb-border-warm bg-white p-5 sm:p-6 shadow-2xs scroll-mt-24 ${className}`.trim()}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2 pb-4 border-b border-hb-border-warm">
        <div>
          <h2 className="text-hb-base sm:text-hb-lg font-extrabold tracking-[-0.02em] text-hb-ink">
            {isAircon ? "어디에 설치하시나요?" : "어떻게 반입하시나요?"}
          </h2>
          <p className="mt-1 text-hb-xs sm:text-hb-sm text-hb-text-muted break-keep">
            해당하는 곳을 누르면 필요한 확인 사항만 바로 알려드립니다.
          </p>
        </div>
        {isAircon && (
          <span className="font-mono text-hb-xs font-semibold text-hb-text-muted">
            {isThreePhase ? "삼상 380V" : "단상 220V"}
          </span>
        )}
        {!isAircon && widthMm && (
          <span className="font-mono text-hb-xs font-semibold text-hb-text-muted tabular-nums">
            가로 약 {widthMm}mm
          </span>
        )}
      </div>

      {/* 2×2 간결 선택 타일 */}
      <div className="mt-4 grid grid-cols-2 gap-2.5 sm:gap-3">
        {options.map((opt) => {
          const active = selectedId === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              aria-pressed={active}
              onClick={() => setSelectedId(opt.id)}
              className={`group flex min-h-[84px] sm:min-h-[92px] flex-col justify-between rounded-xl border p-3.5 sm:p-4 text-left transition-[background-color,border-color,transform] duration-150 active:scale-[0.985] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink focus-visible:ring-offset-1 [touch-action:manipulation] ${
                active
                  ? "border-hb-ink bg-hb-ink text-white"
                  : "border-hb-border bg-white text-hb-ink hover:border-hb-ink hover:bg-hb-canvas"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <span className="text-hb-sm sm:text-hb-base font-bold leading-snug break-keep">
                  {opt.label}
                </span>
                <span
                  aria-hidden="true"
                  className={`mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full border transition-colors ${
                    active
                      ? "border-hb-orange bg-hb-orange text-white"
                      : "border-hb-border-strong bg-white text-transparent"
                  }`}
                >
                  <Icon d={ICON.check} className="w-2.5 h-2.5" />
                </span>
              </div>
              <span
                className={`mt-1.5 block text-hb-xs leading-snug break-keep ${
                  active ? "text-white/75" : "text-hb-text-muted"
                }`}
              >
                {opt.hint}
              </span>
            </button>
          );
        })}
      </div>

      {/* 선택 시 1줄 결과 + 간결 액션 */}
      {selected && (
        <div
          className={`mt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border px-4 py-3.5 ${
            selected.tone === "warn"
              ? "border-hb-orange/40 bg-hb-orange/5"
              : "border-hb-border-warm bg-hb-canvas"
          }`}
        >
          <p className="text-hb-xs sm:text-hb-sm font-medium text-hb-ink leading-relaxed break-keep">
            {selected.result}
          </p>
          <div className="flex items-center gap-2 shrink-0">
            <a
              href={smsHref(STORE.mobile, smsBody)}
              className="inline-flex h-9 items-center justify-center rounded-lg border border-hb-border-strong bg-white px-3 text-hb-xs font-bold text-hb-ink hover:border-hb-ink transition-colors whitespace-nowrap"
            >
              문자 확인
            </a>
            <Link
              href={inquiryHref}
              className="inline-flex h-9 items-center justify-center rounded-lg bg-hb-ink px-3.5 text-hb-xs font-bold text-white hover:bg-hb-orange transition-colors whitespace-nowrap"
            >
              이 조건으로 문의
            </Link>
          </div>
        </div>
      )}
    </section>
  );
}
