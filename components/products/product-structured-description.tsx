// 파일 경로: components/products/product-structured-description.tsx
import React from "react";
import Link from "next/link";
import {
  buildProductSpecMatrix,
  type SpecMatrixItem,
} from "../../lib/product-spec-matrix";
import { Icon, ICON } from "../../lib/icons";

interface ProductStructuredDescriptionProps {
  description: string | null | undefined;
  title?: string | null;
  category?: string | null;
  className?: string;
  variant?: "full" | "compact";
  sectionId?: string;
}

const BOILERPLATE_SLOP_RE =
  /(?:최대\s*8개월|최대\s*4개월|무상\s*보증|무상\s*A\/S|출고\s*확인\s*기준|1:1\s*정품\s*세트|실외기\s*세트\s*구성\s*여부)/i;

function formatCompactFeaturePill(item: SpecMatrixItem): string {
  const val = item.value.trim();
  if (!val || val === "O" || val === "○" || val === "예") {
    return item.label;
  }
  const parenMatch = val.match(/^O\s*\(([^)]+)\)$/);
  if (parenMatch?.[1]) {
    return `${item.label} · ${parenMatch[1].trim()}`;
  }
  return `${item.label} · ${val}`;
}

/**
 * 제품 주요 제원 섹션 (장황한 소개·특징 서술을 배제하고 실물 스펙만 간결하게 표시).
 * - compact 변형: 갤러리 빠른 보기 모달용 간결 스펙 블록
 * - full 변형: 좌측 섹션 제목(3컬럼) + 우측 단일 열 헤어라인 제원표(9컬럼)
 */
export function ProductStructuredDescription({
  description,
  title,
  category,
  className = "",
  variant = "full",
  sectionId = "detail-info",
}: ProductStructuredDescriptionProps) {
  const isCompact = variant === "compact";
  const { sections: rawSections, fallbackMemo } = buildProductSpecMatrix(
    description,
    { title, category }
  );

  const sections = rawSections
    .map((sec) => {
      if (sec.id !== "install") return sec;
      const filtered = sec.items.filter(
        (it) =>
          !BOILERPLATE_SLOP_RE.test(it.label) &&
          !BOILERPLATE_SLOP_RE.test(it.value)
      );
      return { ...sec, items: filtered };
    })
    .filter((sec) => sec.items.length > 0);

  if (isCompact) {
    if (sections.length === 0 && !fallbackMemo) {
      return (
        <div className={`pt-2 ${className}`.trim()}>
          <p className="text-hb-sm leading-relaxed text-hb-text-muted">
            상세 규격은 전화 또는 카카오톡으로 문의해 주시면 매장 실물을 확인해 안내해 드립니다.
          </p>
        </div>
      );
    }

    if (sections.length === 0 && fallbackMemo) {
      return (
        <div className={`pt-2 ${className}`.trim()}>
          <p className="text-hb-sm leading-relaxed text-hb-text-secondary whitespace-pre-line break-keep">
            {fallbackMemo}
          </p>
        </div>
      );
    }

    return (
      <section aria-label="제품 주요 제원" className={`pt-2 ${className}`.trim()}>
        <div className="divide-y divide-hb-border">
          {sections.map((section) => (
            <div key={section.id} className="py-4 space-y-3">
              <h3 className="text-hb-xs font-bold text-hb-text-muted">
                {section.title}
              </h3>
              {section.id === "features" ? (
                <div className="flex flex-wrap gap-1.5">
                  {section.items.map((item, idx) => (
                    <span
                      key={`${section.id}-${item.label}-${idx}`}
                      className="inline-flex items-center rounded-full border border-hb-border bg-hb-canvas px-3 py-1 text-hb-xs font-semibold text-hb-ink"
                    >
                      {formatCompactFeaturePill(item)}
                    </span>
                  ))}
                </div>
              ) : (
                <dl className="divide-y divide-hb-border border-y border-hb-border">
                  {section.items.map((item, idx) => (
                    <div
                      key={`${section.id}-${item.label}-${idx}`}
                      className="flex items-baseline justify-between gap-4 py-2.5 text-hb-xs sm:text-hb-sm"
                    >
                      <dt className="font-medium text-hb-text-muted shrink-0">
                        {item.label}
                      </dt>
                      <dd className="min-w-0 text-right font-semibold text-hb-ink tabular-nums break-keep">
                        {item.value}
                      </dd>
                    </div>
                  ))}
                </dl>
              )}
            </div>
          ))}
        </div>
      </section>
    );
  }

  const basicItems = sections.find((s) => s.id === "basic")?.items ?? [];
  const installItems = sections.find((s) => s.id === "install")?.items ?? [];
  const hasSpecs = basicItems.length > 0 || installItems.length > 0;

  if (!hasSpecs && !fallbackMemo) {
    return (
      <section
        id={sectionId}
        tabIndex={-1}
        aria-label="주요 제원"
        className={`scroll-mt-36 rounded-2xl border border-hb-border bg-white p-6 sm:p-8 shadow-2xs focus:outline-none ${className}`.trim()}
      >
        <h2 className="font-display text-hb-lg sm:text-hb-xl font-bold tracking-[-0.025em] text-hb-ink">
          주요 제원
        </h2>
        <p className="mt-3 text-hb-sm leading-relaxed text-hb-text-muted">
          상세 규격은 전화 또는 카카오톡으로 문의해 주시면 매장 실물을 확인해 안내해 드립니다.
        </p>
      </section>
    );
  }

  if (!hasSpecs && fallbackMemo) {
    return (
      <section
        id={sectionId}
        tabIndex={-1}
        aria-label="주요 제원"
        className={`scroll-mt-36 rounded-2xl border border-hb-border bg-white p-6 sm:p-8 lg:p-10 shadow-2xs focus:outline-none space-y-5 ${className}`.trim()}
      >
        <h2 className="font-display text-hb-lg sm:text-hb-xl font-bold tracking-[-0.025em] text-hb-ink">
          주요 제원
        </h2>
        <p className="text-hb-sm sm:text-hb-base leading-[1.75] text-hb-text-secondary whitespace-pre-line break-keep">
          {fallbackMemo}
        </p>
      </section>
    );
  }

  return (
    <section
      id={sectionId}
      tabIndex={-1}
      aria-label="주요 제원"
      className={`hb-guide-font scroll-mt-36 rounded-2xl border border-hb-border bg-white p-6 sm:p-8 lg:p-10 shadow-2xs focus:outline-none space-y-5 ${className}`.trim()}
    >
      <h2 className="font-display text-hb-lg sm:text-hb-xl font-bold tracking-[-0.025em] text-hb-ink">
        주요 제원
      </h2>

      {basicItems.length > 0 && (
        <dl className="divide-y divide-hb-border border-y border-hb-border">
          {basicItems.map((item, idx) => {
            const specGuideHref =
              item.label === "소비전력"
                ? "/guide/appliance-watt-amp-kwh-spec-guide"
                : item.label === "전원 규격"
                ? "/guide/voltage-220v-vs-380v"
                : null;
            return (
              <div
                key={`spec-${item.label}-${idx}`}
                className="grid grid-cols-[112px_minmax(0,1fr)] sm:grid-cols-[180px_minmax(0,1fr)] gap-4 py-3.5 items-baseline"
              >
                <dt className="text-hb-xs sm:text-hb-sm font-medium text-hb-text-muted break-keep">
                  {item.label}
                </dt>
                <dd className="min-w-0 text-hb-sm sm:text-hb-base font-semibold text-hb-ink tabular-nums break-keep">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                    <div>
                      <span>{item.value}</span>
                      {item.note && (
                        <span className="ml-1.5 text-hb-xs font-normal text-hb-text-muted">
                          ({item.note})
                        </span>
                      )}
                    </div>
                    {specGuideHref && (
                      <Link
                        href={specGuideHref}
                        prefetch={false}
                        className="inline-flex items-center gap-0.5 text-hb-xs font-medium text-hb-text-muted underline decoration-hb-border-strong underline-offset-4 hover:text-hb-brand-text hover:decoration-hb-brand-text transition-colors shrink-0"
                      >
                        <span>읽는 법</span>
                      </Link>
                    )}
                  </div>
                </dd>
              </div>
            );
          })}
        </dl>
      )}

      {installItems.length > 0 && (
        <div className="space-y-2 pt-1">
          <div className="flex items-center gap-1.5 text-hb-xs font-bold text-hb-text-secondary">
            <Icon
              d={ICON.wrench}
              className="h-3.5 w-3.5 text-hb-brand-text shrink-0"
            />
            <span>설치 확인</span>
          </div>
          <dl className="space-y-1.5 text-hb-xs sm:text-hb-sm">
            {installItems.map((item, idx) => (
              <div
                key={`inst-${item.label}-${idx}`}
                className="flex flex-col sm:flex-row sm:items-baseline gap-0.5 sm:gap-4"
              >
                <dt className="font-medium text-hb-text-muted shrink-0 sm:w-[180px]">
                  {item.label}
                </dt>
                <dd className="text-hb-text-secondary leading-relaxed break-keep">
                  {item.value}
                  {item.note ? ` (${item.note})` : ""}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      )}
    </section>
  );
}
