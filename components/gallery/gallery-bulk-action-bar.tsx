"use client";

// 파일 경로: components/gallery/gallery-bulk-action-bar.tsx
// 관리자 일괄 선택 플로팅 작업 바 (관리자 선택 모드일 때만 지연 로딩)

import React from "react";
import { Icon, ICON } from "../../lib/icons";

export function GalleryBulkActionBar({
  selectedCount,
  totalFilteredCount,
  isBulkLoading,
  onToggleSelectAll,
  onBulkStatusChange,
  onBulkDelete,
  onClose,
}: {
  selectedCount: number;
  totalFilteredCount: number;
  isBulkLoading: boolean;
  onToggleSelectAll: () => void;
  onBulkStatusChange: (status: "판매중" | "예약중" | "판매완료") => void;
  onBulkDelete: () => void;
  onClose: () => void;
}) {
  return (
    <div className="fixed bottom-16 lg:bottom-6 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 sm:gap-3 bg-hb-ink/95 backdrop-blur-md text-white px-4 sm:px-6 py-3.5 rounded-2xl shadow-floating border border-white/15 max-w-[95vw] overflow-x-auto">
      <span className="text-hb-sm font-semibold whitespace-nowrap tabular-nums">
        <strong className="font-semibold text-hb-kakao">{selectedCount}</strong>개 선택됨
      </span>

      <button
        type="button"
        onClick={onToggleSelectAll}
        className="text-hb-xs font-semibold text-white/90 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
      >
        {selectedCount === totalFilteredCount ? "선택 해제" : "전체 선택"}
      </button>

      <button
        type="button"
        disabled={selectedCount === 0 || isBulkLoading}
        onClick={() => onBulkStatusChange("판매중")}
        className="text-hb-xs font-semibold text-white px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-600 disabled:opacity-40 transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
      >
        판매중 변경
      </button>

      <button
        type="button"
        disabled={selectedCount === 0 || isBulkLoading}
        onClick={() => onBulkStatusChange("예약중")}
        className="text-hb-xs font-semibold text-white px-3 py-1.5 rounded-lg bg-amber-700 hover:bg-amber-600 disabled:opacity-40 transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
      >
        예약중 변경
      </button>

      <button
        type="button"
        disabled={selectedCount === 0 || isBulkLoading}
        onClick={() => onBulkStatusChange("판매완료")}
        className="text-hb-xs font-semibold text-white px-3 py-1.5 rounded-lg bg-hb-ink-soft hover:bg-hb-navy-hover disabled:opacity-40 transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
      >
        판매완료 처리
      </button>

      <button
        type="button"
        disabled={selectedCount === 0 || isBulkLoading}
        onClick={onBulkDelete}
        className="text-hb-xs font-semibold text-white px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 disabled:opacity-40 transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
      >
        선택 삭제
      </button>

      <button
        type="button"
        onClick={onClose}
        className="text-white/70 hover:text-white rounded-lg p-1.5 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
        aria-label="선택 모드 닫기"
      >
        <Icon d={ICON.close} className="w-4 h-4" />
      </button>
    </div>
  );
}
