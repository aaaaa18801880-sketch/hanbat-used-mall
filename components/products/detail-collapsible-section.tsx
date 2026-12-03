// 파일 경로: components/products/detail-collapsible-section.tsx
import React from "react";
import { Icon, ICON } from "../../lib/icons";

export function DetailCollapsibleSection({
  id,
  ariaLabel,
  badge,
  title,
  subtitle,
  defaultOpen = false,
  className = "",
  children,
}: {
  id?: string;
  ariaLabel?: string;
  badge?: string;
  title: string;
  subtitle?: string;
  defaultOpen?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  const headingId = id ? `${id}-heading` : undefined;
  return (
    <section
      id={id}
      aria-labelledby={headingId}
      aria-label={headingId ? undefined : ariaLabel || title}
      className={className}
    >
      {headingId && (
        <h2 id={headingId} className="sr-only">
          {title}
        </h2>
      )}
      <details
        open={defaultOpen}
        className="group overflow-hidden rounded-2xl border border-hb-border bg-white shadow-2xs"
      >
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3.5 sm:px-6 sm:py-4 transition-colors hover:bg-hb-canvas [touch-action:manipulation] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-hb-ink [&::-webkit-details-marker]:hidden">
          <div className="min-w-0">
            {badge && (
              <span className="hb-eyebrow text-hb-brand-text block mb-0.5">
                {badge}
              </span>
            )}
            <span className="text-hb-base sm:text-hb-lg font-bold text-hb-ink break-keep block">
              {title}
            </span>
            {subtitle && (
              <p className="mt-1 text-hb-xs text-hb-text-muted break-keep">
                {subtitle}
              </p>
            )}
          </div>

          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-hb-border bg-hb-canvas px-3 py-1.5 text-hb-xs font-bold text-hb-ink group-hover:border-hb-ink/40">
            <span className="group-open:hidden">펼쳐보기</span>
            <span className="hidden group-open:inline">접기</span>
            <Icon
              d={ICON.down}
              className="h-3.5 w-3.5 text-hb-brand-text transition-transform duration-200 group-open:rotate-180"
            />
          </span>
        </summary>

        <div className="border-t border-hb-border bg-hb-canvas/60 p-4 sm:p-6">
          {children}
        </div>
      </details>
    </section>
  );
}
