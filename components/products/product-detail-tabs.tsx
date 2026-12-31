"use client";

import React, { useState, useRef } from "react";
import { Icon, ICON } from "../../lib/icons";

type TabId = "spec" | "refurbish" | "policy";

const TABS: ReadonlyArray<{ id: TabId; label: string }> = [
  { id: "spec", label: "주요 제원" },
  { id: "refurbish", label: "출고 점검" },
  { id: "policy", label: "배송 · 보증" },
];

export function ProductDetailInfoTabs({
  specContent,
  refurbishContent,
  policyContent,
  officialSearchUrl,
  officialSearchLabel,
}: {
  specContent: React.ReactNode;
  refurbishContent: React.ReactNode;
  policyContent: React.ReactNode;
  officialSearchUrl?: string | null;
  officialSearchLabel?: string | null;
}) {
  const [activeTab, setActiveTab] = useState<TabId>("spec");
  const tabRefs = useRef<Partial<Record<TabId, HTMLButtonElement | null>>>({});

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, currentIdx: number) => {
    let nextIdx: number | null = null;
    if (e.key === "ArrowRight") nextIdx = (currentIdx + 1) % TABS.length;
    else if (e.key === "ArrowLeft") nextIdx = (currentIdx - 1 + TABS.length) % TABS.length;
    else if (e.key === "Home") nextIdx = 0;
    else if (e.key === "End") nextIdx = TABS.length - 1;

    if (nextIdx !== null) {
      e.preventDefault();
      const targetTab = TABS[nextIdx];
      setActiveTab(targetTab.id);
      tabRefs.current[targetTab.id]?.focus();
    }
  };

  return (
    <div className="pt-2">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-hb-border">
        <div
          role="tablist"
          aria-label="제품 상세 정보 탭"
          className="flex items-center gap-5 sm:gap-6"
        >
          {TABS.map((tab, idx) => {
            const selected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                id={`pdp-tab-${tab.id}`}
                type="button"
                role="tab"
                aria-selected={selected}
                aria-controls={`pdp-panel-${tab.id}`}
                tabIndex={selected ? 0 : -1}
                ref={(el) => {
                  tabRefs.current[tab.id] = el;
                }}
                onClick={() => setActiveTab(tab.id)}
                onKeyDown={(e) => handleKeyDown(e, idx)}
                className={`-mb-px border-b-2 pb-2.5 text-hb-xs sm:text-hb-sm whitespace-nowrap transition-colors cursor-pointer [touch-action:manipulation] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink focus-visible:rounded-t ${
                  selected
                    ? "border-hb-ink font-semibold text-hb-ink"
                    : "border-transparent font-medium text-hb-text-muted hover:text-hb-ink"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {officialSearchUrl && officialSearchLabel && (
          <a
            href={officialSearchUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 pb-2.5 text-hb-xs font-medium text-hb-text-muted hover:text-hb-brand-text transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink rounded"
          >
            <span>{officialSearchLabel}</span>
            <Icon d={ICON.external} className="h-3.5 w-3.5 shrink-0" />
          </a>
        )}
      </div>

      <div
        id="pdp-panel-spec"
        role="tabpanel"
        aria-labelledby="pdp-tab-spec"
        hidden={activeTab !== "spec"}
        className="pt-4"
      >
        {specContent}
      </div>

      <div
        id="pdp-panel-refurbish"
        role="tabpanel"
        aria-labelledby="pdp-tab-refurbish"
        hidden={activeTab !== "refurbish"}
        className="pt-4"
      >
        {refurbishContent}
      </div>

      <div
        id="pdp-panel-policy"
        role="tabpanel"
        aria-labelledby="pdp-tab-policy"
        hidden={activeTab !== "policy"}
        className="pt-4"
      >
        {policyContent}
      </div>
    </div>
  );
}
