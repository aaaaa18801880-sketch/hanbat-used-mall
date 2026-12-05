// 파일 경로: components/admin/admin-metrics-grid.tsx
"use client";

import React from "react";
import type { AdminMetrics } from "../../lib/admin-metrics";
import type { AdminTab } from "./admin-types";

interface AdminMetricsGridProps {
  metrics: AdminMetrics;
  activeTab: AdminTab;
  telegramPendingCount: number;
  soldCleanupPhotoCount: number;
  onSelectTab: (tab: AdminTab) => void;
  onSelectInqStatusFilter: (status: string) => void;
}

/** 관리자 대시보드 상단 슬림 1줄 운영 지표 스트립 */
export function AdminMetricsGrid({
  metrics,
  activeTab,
  telegramPendingCount,
  soldCleanupPhotoCount,
  onSelectTab,
  onSelectInqStatusFilter,
}: AdminMetricsGridProps) {
  const hasTelegramWork =
    telegramPendingCount > 0 || metrics.pendingReviewProducts > 0;
  const hasPriorityInq = metrics.priorityCount > 0;

  return (
    <section
      aria-label="운영 지표 요약"
      className="grid grid-cols-2 lg:grid-cols-4 gap-2.5"
    >
      <button
        type="button"
        onClick={() => onSelectTab("telegram")}
        className={`text-left rounded-xl border px-3.5 py-2.5 transition-colors cursor-pointer ${
          hasTelegramWork
            ? "border-[#FADCD0] bg-[#FFF4EE] hover:border-[#E8521A]"
            : activeTab === "telegram"
            ? "border-[#141A23]/40 bg-white"
            : "border-[#E2E6EC] bg-white hover:border-[#141A23]/40"
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <span
            className={`text-hb-xs font-bold ${
              hasTelegramWork ? "text-[#C84312]" : "text-[#6B7280]"
            }`}
          >
            텔레그램 대기 · 검수
          </span>
          {hasTelegramWork && (
            <span className="h-2 w-2 rounded-full bg-[#E8521A]" />
          )}
        </div>
        <p className="mt-1 text-hb-lg font-extrabold text-[#141A23] tabular-nums">
          {telegramPendingCount}장{" "}
          <span className="text-hb-xs font-semibold text-[#6B7280]">
            (검수대기 {metrics.pendingReviewProducts})
          </span>
        </p>
      </button>

      <button
        type="button"
        onClick={() => onSelectTab("products")}
        className={`text-left rounded-xl border px-3.5 py-2.5 transition-colors cursor-pointer ${
          activeTab === "products"
            ? "border-[#141A23]/40 bg-white"
            : "border-[#E2E6EC] bg-white hover:border-[#141A23]/40"
        }`}
      >
        <span className="text-hb-xs font-bold text-[#6B7280] block">
          판매중 / 예약중 재고
        </span>
        <p className="mt-1 text-hb-lg font-extrabold text-[#141A23] tabular-nums">
          {metrics.sellingProducts}건{" "}
          <span className="text-hb-xs font-semibold text-amber-700">
            (예약 {metrics.reservedProducts})
          </span>
        </p>
      </button>

      <button
        type="button"
        onClick={() => {
          onSelectTab("inquiries");
          onSelectInqStatusFilter(hasPriorityInq ? "priority" : "전체");
        }}
        className={`text-left rounded-xl border px-3.5 py-2.5 transition-colors cursor-pointer ${
          hasPriorityInq
            ? "border-[#FADCD0] bg-[#FFF4EE] hover:border-[#E8521A]"
            : activeTab === "inquiries"
            ? "border-[#141A23]/40 bg-white"
            : "border-[#E2E6EC] bg-white hover:border-[#141A23]/40"
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <span
            className={`text-hb-xs font-bold ${
              hasPriorityInq ? "text-[#C84312]" : "text-[#6B7280]"
            }`}
          >
            미처리 문의 · 매입
          </span>
          {hasPriorityInq && (
            <span className="h-2 w-2 rounded-full bg-[#E8521A]" />
          )}
        </div>
        <p className="mt-1 text-hb-lg font-extrabold text-[#141A23] tabular-nums">
          {metrics.priorityCount}건{" "}
          <span className="text-hb-xs font-semibold text-[#6B7280]">
            (전체 {metrics.totalInquiries} · 매입 {metrics.buybackCount})
          </span>
        </p>
      </button>

      <button
        type="button"
        onClick={() => onSelectTab("operations")}
        className={`text-left rounded-xl border px-3.5 py-2.5 transition-colors cursor-pointer ${
          soldCleanupPhotoCount > 0
            ? "border-amber-300 bg-amber-50/70 hover:border-amber-500"
            : activeTab === "operations"
            ? "border-[#141A23]/40 bg-white"
            : "border-[#E2E6EC] bg-white hover:border-[#141A23]/40"
        }`}
      >
        <span className="text-hb-xs font-bold text-[#6B7280] block">
          배송사례 · 스토리지
        </span>
        <p className="mt-1 text-hb-lg font-extrabold text-[#141A23] tabular-nums">
          사례 {metrics.deliveryCount}건{" "}
          <span
            className={`text-hb-xs font-semibold ${
              soldCleanupPhotoCount > 0 ? "text-[#C84312]" : "text-[#6B7280]"
            }`}
          >
            {soldCleanupPhotoCount > 0
              ? `(정리 ${soldCleanupPhotoCount}장)`
              : `(판매완료 ${metrics.soldProducts})`}
          </span>
        </p>
      </button>
    </section>
  );
}
