// 파일 경로: components/products/product-summary-card.tsx
"use client";

import React, { useState } from "react";
import { Icon, ICON } from "../../lib/icons";

export interface ProductSummarySpecRow {
  label: string;
  value: string;
}

export function ProductSummaryCard({
  leadSummary,
  features,
  specRows,
  officialSearchUrl,
  officialSearchLabel,
  extraDetailContent,
  className = "",
}: {
  leadSummary: string;
  features: readonly string[];
  specRows: readonly ProductSummarySpecRow[];
  officialSearchUrl?: string | null;
  officialSearchLabel?: string | null;
  extraDetailContent?: React.ReactNode;
  className?: string;
}) {
  const [expanded, setExpanded] = useState(false);

  const hasContent =
    Boolean(leadSummary) || features.length > 0 || specRows.length > 0;
  if (!hasContent) {
    return null;
  }

  return (
    <section
      aria-label="제품 핵심 요약"
      data-summary-expanded={expanded ? "true" : "false"}
      className={`flex flex-col min-h-0 rounded-2xl border border-hb-border bg-hb-canvas px-4 pt-4 pb-3 sm:px-5 sm:pt-4 sm:pb-3 ${className}`.trim()}
    >
      {/* 헤더 */}
      <div className="flex items-center justify-between gap-2 pb-2.5 shrink-0">
        <div className="inline-flex items-center gap-1.5 text-hb-sm font-semibold text-hb-ink">
          <Icon
            d={ICON.sparkles}
            className="h-4 w-4 shrink-0 text-hb-brand-text"
          />
          <span>제품 요약</span>
        </div>

        {officialSearchUrl && officialSearchLabel ? (
          <a
            href={officialSearchUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-hb-xs font-medium text-hb-text-muted hover:text-hb-brand-text transition-colors whitespace-nowrap shrink-0 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink"
          >
            <span>{officialSearchLabel}</span>
            <Icon d={ICON.external} className="h-3.5 w-3.5 shrink-0" />
          </a>
        ) : (
          <span className="text-hb-xs text-hb-text-muted">실매물 제원 기준</span>
        )}
      </div>

      {/* 본문: 접힘 상태에서는 카드 잔여 높이를 빈공간 없이 채우고 하단만 부드럽게 페이드 */}
      <div
        className={`relative text-hb-xs sm:text-hb-sm leading-relaxed text-hb-text-secondary break-keep ${
          expanded
            ? "space-y-3"
            : "flex-1 min-h-0 max-h-[260px] lg:max-h-none overflow-hidden space-y-2.5"
        }`}
      >
        {leadSummary && (
          <p className="flex items-start gap-2 text-hb-ink/90">
            <span
              aria-hidden="true"
              className="mt-2 h-1 w-1 shrink-0 rounded-full bg-hb-text-muted"
            />
            <span>{leadSummary}</span>
          </p>
        )}

        {features.length > 0 && (
          <div className="space-y-1">
            <h2 className="text-hb-xs font-semibold text-hb-ink">특징</h2>
            <ul className="space-y-1">
              {features.map((item, idx) => (
                <li key={`${item}-${idx}`} className="flex items-start gap-2">
                  <span
                    aria-hidden="true"
                    className="mt-2 h-1 w-1 shrink-0 rounded-full bg-hb-text-muted"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {specRows.length > 0 && (
          <div className="space-y-1 pt-2 border-t border-hb-border/80">
            <h2 className="text-hb-xs font-semibold text-hb-ink">사양</h2>
            <ul className="space-y-1">
              {specRows.map((row) => (
                <li key={row.label} className="flex items-start gap-2">
                  <span
                    aria-hidden="true"
                    className="mt-2 h-1 w-1 shrink-0 rounded-full bg-hb-text-muted"
                  />
                  <span className="min-w-0 tabular-nums">
                    <strong className="font-semibold text-hb-ink mr-1">
                      {row.label}:
                    </strong>
                    <span>{row.value}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {expanded && extraDetailContent && (
          <details className="pt-2 border-t border-hb-border/80 group">
            <summary className="cursor-pointer select-none list-none inline-flex items-center gap-1.5 text-hb-xs font-semibold text-hb-text-secondary hover:text-hb-ink transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink rounded">
              <span>출고 점검 사진 · 배송·보증 자세히 보기</span>
              <Icon
                d={ICON.down}
                className="h-3.5 w-3.5 shrink-0 transition-transform group-open:rotate-180"
              />
            </summary>
            <div className="mt-2 rounded-xl border border-hb-border bg-white p-3.5">
              {extraDetailContent}
            </div>
          </details>
        )}

        {!expanded && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-hb-canvas via-hb-canvas/85 to-transparent"
          />
        )}
      </div>

      {/* 더보기 / 접기 토글 (카드 하단에 고정되어 좌측 사진 하단과 정확히 정렬) */}
      <div className="mt-2 pt-2 border-t border-hb-border/80 flex justify-center shrink-0">
        <button
          type="button"
          aria-expanded={expanded}
          onClick={() => setExpanded((prev) => !prev)}
          className="inline-flex h-8 items-center gap-1 rounded-lg px-3 text-hb-xs font-semibold text-hb-text-secondary hover:text-hb-ink transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation]"
        >
          <span>{expanded ? "접기" : "더보기"}</span>
          <Icon
            d={expanded ? ICON.up : ICON.down}
            className="h-3.5 w-3.5 shrink-0"
          />
        </button>
      </div>
    </section>
  );
}
