// 파일 경로: components/products/product-structured-description.tsx
import React from "react";
import Link from "next/link";
import {
  buildProductSpecMatrix,
  type SpecMatrixItem,
} from "../../lib/product-spec-matrix";
import { buildProductSpecBrochure } from "../../lib/product-spec-visual";
import { ProductSpecBrochure } from "./product-spec-brochure";

interface ProductStructuredDescriptionProps {
  description: string | null | undefined;
  title?: string | null;
  category?: string | null;
  className?: string;
  variant?: "full" | "compact" | "bosch";
  sectionId?: string;
}

const BOILERPLATE_SLOP_RE =
  /(?:최대\s*8개월|최대\s*4개월|무상\s*보증|무상\s*A\/S|출고\s*확인\s*기준|1:1\s*정품\s*세트|실외기\s*세트\s*구성\s*여부)/i;

function formatCompactFeatureItem(item: SpecMatrixItem): string {
  const val = item.value.trim();
  if (!val || val === "O" || val === "○" || val === "예") {
    return item.label;
  }
  const parenMatch = val.match(/^O\s*\(([^)]+)\)$/);
  if (parenMatch?.[1]) {
    return `${item.label} (${parenMatch[1].trim()})`;
  }
  return `${item.label} ${val}`;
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

  if (variant === "bosch") {
    const dedupedRows: SpecMatrixItem[] = [];
    const seenKeys = new Set<string>();
    const pushRow = (item: SpecMatrixItem) => {
      const key = item.label.replace(/\s+/g, "").toLowerCase();
      if (!key || seenKeys.has(key)) return;
      seenKeys.add(key);
      dedupedRows.push(item);
    };

    for (const sec of sections) {
      if (sec.id === "features") continue;
      for (const item of sec.items) {
        pushRow(item);
      }
    }

    if (dedupedRows.length === 0 && !fallbackMemo) {
      return (
        <div
          id={sectionId}
          className={`text-hb-sm leading-relaxed text-hb-text-muted break-keep ${className}`.trim()}
        >
          상세 규격은 전화 또는 카카오톡으로 문의해 주시면 매장 실물을 확인해 안내해 드립니다.
        </div>
      );
    }

    if (dedupedRows.length === 0 && fallbackMemo) {
      return (
        <div id={sectionId} className={className.trim()}>
          <p className="text-hb-sm leading-[1.75] text-hb-text-secondary whitespace-pre-line break-keep">
            {fallbackMemo}
          </p>
        </div>
      );
    }

    return (
      <section
        id={sectionId}
        aria-label="제품 주요 제원"
        className={className.trim()}
      >
        <dl className="divide-y divide-hb-border/50">
          {dedupedRows.map((item, idx) => {
            const specGuideHref =
              item.label === "소비전력"
                ? "/guide/appliance-watt-amp-kwh-spec-guide"
                : item.label === "전원 규격"
                ? "/guide/voltage-220v-vs-380v"
                : null;
            return (
              <div
                key={`bosch-${item.label}-${idx}`}
                className="grid grid-cols-[minmax(112px,42%)_1fr] gap-4 px-3 py-3 odd:bg-white even:bg-hb-canvas/85 text-hb-xs sm:text-hb-sm"
              >
                <dt className="font-medium text-hb-text-secondary break-keep">
                  {item.label}
                </dt>
                <dd className="min-w-0 font-semibold text-hb-ink tabular-nums break-keep">
                  <span>{item.value}</span>
                  {item.note && (
                    <span className="ml-1 text-hb-xs font-normal text-hb-text-muted">
                      ({item.note})
                    </span>
                  )}
                  {specGuideHref && (
                    <Link
                      href={specGuideHref}
                      prefetch={false}
                      className="ml-2 inline-flex items-center text-hb-xs font-medium text-hb-text-muted underline decoration-hb-border-strong underline-offset-4 hover:text-hb-brand-text hover:decoration-hb-brand-text transition-colors"
                    >
                      읽는 법
                    </Link>
                  )}
                </dd>
              </div>
            );
          })}
        </dl>
      </section>
    );
  }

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
            <div key={section.id} className="py-4 space-y-2.5">
              <h3 className="text-hb-xs font-semibold text-hb-text-muted">
                {section.title}
              </h3>
              {section.id === "features" ? (
                <p className="text-hb-xs sm:text-hb-sm leading-relaxed text-hb-ink break-keep">
                  {section.items.map((item, idx) => (
                    <React.Fragment key={`${section.id}-${item.label}-${idx}`}>
                      {idx > 0 && (
                        <span
                          aria-hidden="true"
                          className="mx-1.5 text-hb-border-strong"
                        >
                          ·
                        </span>
                      )}
                      <span className="font-medium">
                        {formatCompactFeatureItem(item)}
                      </span>
                    </React.Fragment>
                  ))}
                </p>
              ) : (
                <dl className="divide-y divide-hb-border border-t border-hb-border">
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

  const brochureData = buildProductSpecBrochure(description, {
    title,
    category,
  });

  return (
    <ProductSpecBrochure
      data={brochureData}
      sectionId={sectionId}
      className={className}
    />
  );
}
