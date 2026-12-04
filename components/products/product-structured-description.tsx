// 파일 경로: components/products/product-structured-description.tsx
import React from "react";
import { buildProductSpecMatrix } from "../../lib/product-spec-matrix";

interface ProductStructuredDescriptionProps {
  description: string | null | undefined;
  title?: string | null;
  category?: string | null;
  className?: string;
  variant?: "full" | "compact";
}

/**
 * 제품 상세 사양표 (좌측 섹션명 + 우측 다열 항목/값 매트릭스).
 * 서술형 문단을 배제하고 모델명·용량·전원·기능·설치 조건을 한눈에 대조할 수 있도록 구성합니다.
 */
export function ProductStructuredDescription({
  description,
  title,
  category,
  className = "",
  variant = "full",
}: ProductStructuredDescriptionProps) {
  const isCompact = variant === "compact";
  const { sections, fallbackMemo } = buildProductSpecMatrix(description, {
    title,
    category,
  });

  if (sections.length === 0 && !fallbackMemo) {
    return (
      <div
        className={`rounded-2xl bg-hb-canvas border border-hb-border-warm p-5 ${className}`.trim()}
      >
        <h3 className="text-hb-base font-bold text-hb-ink mb-1.5">
          제품 상세 사양
        </h3>
        <p className="text-hb-sm leading-relaxed text-hb-text-muted">
          등록된 상세 사양이 없습니다. 매장 전화 또는 온라인 문의로 정확한 규격을 확인하실 수 있습니다.
        </p>
      </div>
    );
  }

  if (sections.length === 0 && fallbackMemo) {
    return (
      <div
        className={`rounded-2xl bg-hb-canvas border border-hb-border-warm p-5 sm:p-6 ${className}`.trim()}
      >
        <h3 className="text-hb-base font-bold text-hb-ink mb-2.5">
          제품 상세 사양
        </h3>
        <p className="text-hb-sm leading-relaxed text-hb-text-secondary whitespace-pre-line">
          {fallbackMemo}
        </p>
      </div>
    );
  }

  return (
    <section
      aria-label="제품 상세 사양"
      className={`bg-white ${
        isCompact
          ? "pt-2"
          : "p-5 sm:p-7 rounded-2xl border border-hb-border-warm shadow-2xs"
      } ${className}`.trim()}
    >
      {/* 상단 타이틀 (full 모드 전용) */}
      {!isCompact && (
        <div className="pb-4 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-hb-lg sm:text-hb-xl font-extrabold tracking-[-0.02em] text-hb-ink">
            제품 상세 사양
          </h2>
          <span className="text-hb-xs font-medium text-hb-text-muted">
            직영 매장 입고 실물 기준
          </span>
        </div>
      )}

      {/* 카테고리별 스펙 매트릭스 (상단 굵은 구분선 + 섹션별 수평 분할) */}
      <div className="border-t-2 border-hb-ink divide-y divide-hb-border-warm">
        {sections.map((section) => (
          <div
            key={section.id}
            className={
              isCompact
                ? "py-4 space-y-3"
                : "py-5 sm:py-6 md:grid md:grid-cols-[136px_minmax(0,1fr)] md:gap-6"
            }
          >
            <h3
              className={
                isCompact
                  ? "text-hb-sm font-extrabold tracking-[-0.02em] text-hb-ink"
                  : "text-hb-base sm:text-hb-lg font-extrabold tracking-[-0.02em] text-hb-ink mb-4 md:mb-0"
              }
            >
              {section.title}
            </h3>

            <dl
              className={
                isCompact
                  ? "grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-4"
                  : "grid grid-cols-2 sm:grid-cols-3 gap-x-5 gap-y-5"
              }
            >
              {section.items.map((item, idx) => (
                <div key={`${section.id}-${item.label}-${idx}`} className="min-w-0">
                  <dt className="text-hb-xs sm:text-hb-sm font-bold text-hb-ink leading-snug break-keep">
                    {item.label}
                  </dt>
                  <dd className="mt-1 text-hb-xs sm:text-hb-sm font-normal text-hb-text-muted leading-relaxed break-keep tabular-nums">
                    {item.value}
                    {item.note && (
                      <span className="mt-1 block text-hb-xs text-hb-text-muted/85 leading-snug">
                        * {item.note}
                      </span>
                    )}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        ))}
      </div>
    </section>
  );
}
