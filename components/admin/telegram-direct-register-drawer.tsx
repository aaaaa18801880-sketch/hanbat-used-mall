// 파일 경로: components/admin/telegram-direct-register-drawer.tsx
"use client";

import React from "react";
import { PRODUCT_CATEGORIES, PRODUCT_STATUS } from "../../lib/site";
import { ICON, Icon, Modal } from "../../lib/ui";
import type {
  QuarterTurnDegrees,
  TelegramCommitTargetStatus,
  TelegramInboxDraft,
  TelegramInboxGroup,
} from "../../lib/telegram-inbox";
import type { TelegramThumbStore } from "./telegram-inbox-media";

interface TelegramDirectRegisterDrawerProps {
  group: TelegramInboxGroup | null;
  groupLabel: string;
  draft: TelegramInboxDraft | null;
  analyzing: boolean;
  submitting: boolean;
  manualRotations: Record<string, QuarterTurnDegrees>;
  thumbStore: TelegramThumbStore;
  onClose: () => void;
  onChangeDraft: (patch: Partial<TelegramInboxDraft>) => void;
  onRunAnalyze: () => void;
  onRotatePhoto: (photoId: string, delta: 90 | -90) => void;
  onSwapFirstTwo: () => void;
  onSubmit: () => void;
}

function getRotationClass(deg: QuarterTurnDegrees): string {
  if (deg === 90) return "rotate-90";
  if (deg === 180) return "rotate-180";
  if (deg === 270) return "-rotate-90";
  return "";
}

/**
 * 텔레그램 수집함 내 원스톱 확인 · 바로 등록 드로어/모달
 * - AI 초안이 없거나 실패해도 제목·카테고리·가격·설명을 직접 입력해 즉시 '판매중'으로 공개 가능
 */
export function TelegramDirectRegisterDrawer({
  group,
  groupLabel,
  draft,
  analyzing,
  submitting,
  manualRotations,
  thumbStore,
  onClose,
  onChangeDraft,
  onRunAnalyze,
  onRotatePhoto,
  onSwapFirstTwo,
  onSubmit,
}: TelegramDirectRegisterDrawerProps) {
  if (!group || !draft) return null;

  const targetStatus: TelegramCommitTargetStatus = draft.targetStatus;
  const isSellingTarget = targetStatus === PRODUCT_STATUS.SELLING;
  const canSubmit = !submitting && Boolean(draft.title.trim());

  return (
    <Modal
      open={Boolean(group)}
      onClose={() => {
        if (!submitting) onClose();
      }}
      label={`${groupLabel} 원스톱 상품 등록`}
      panelClassName="max-w-2xl w-full max-h-[92vh] overflow-y-auto rounded-2xl bg-white p-5 sm:p-6 shadow-2xl border border-[#E2DDD3]"
      closeOnOverlayClick={!submitting}
      closeOnEsc={!submitting}
    >
      <div className="space-y-4">
        {/* 헤더 */}
        <div className="flex items-start justify-between gap-3 border-b border-[#EAE5DC] pb-3.5">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded bg-[#FFF4EE] border border-[#F5CEBE] px-2 py-0.5 text-hb-xs font-extrabold text-[#C84312]">
                원스톱 등록
              </span>
              <h2 className="text-hb-lg font-extrabold text-[#141A23]">
                {groupLabel} ({group.photos.length}장)
              </h2>
            </div>
            <p className="mt-1 text-hb-xs text-[#6B7280]">
              내용을 확인·수정한 뒤 등록하면 탭 이동 없이 바로 쇼핑몰에 반영됩니다.
            </p>
          </div>
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            aria-label="등록 창 닫기"
            className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-[#E2DDD3] bg-white text-[#4B5260] hover:border-[#141A23] hover:text-[#141A23] disabled:opacity-40 cursor-pointer"
          >
            <Icon d={ICON.close} className="h-4 w-4" />
          </button>
        </div>

        {/* 묶음 사진 미리보기 + 회전/순서 조정 */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-hb-xs font-bold text-[#141A23]">
              등록될 사진 ({group.photos.length}장 · 1번이 대표 썸네일)
            </span>
            <div className="flex items-center gap-1.5">
              {group.photos.length >= 2 && (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={onSwapFirstTwo}
                  className="rounded-md border border-[#D1D5DB] bg-white px-2.5 py-1 text-hb-xs font-semibold text-[#374151] hover:border-[#141A23] disabled:opacity-40 cursor-pointer"
                >
                  1↔2번 순서 교환
                </button>
              )}
              <button
                type="button"
                disabled={analyzing || submitting}
                onClick={onRunAnalyze}
                className="rounded-md border border-[#F5CEBE] bg-[#FFF4EE] px-2.5 py-1 text-hb-xs font-bold text-[#C84312] hover:bg-[#E8521A] hover:text-white disabled:opacity-40 transition-colors cursor-pointer"
              >
                {analyzing ? "AI 판독 중..." : draft.analyzedAt ? "AI 다시 판독" : "AI 초안 생성"}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            {group.photos.map((photo, idx) => {
              const thumbUrl = thumbStore.getUrl(photo.id);
              const deg = manualRotations[photo.id] ?? 0;
              return (
                <div
                  key={photo.id}
                  className="relative aspect-square overflow-hidden rounded-lg border border-[#E2DDD3] bg-[#F5F2EC]"
                >
                  {thumbUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={thumbUrl}
                      alt={`묶음 사진 ${idx + 1}`}
                      className={`h-full w-full object-cover transition-transform ${getRotationClass(deg)}`}
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-hb-xs text-[#6B7280]">
                      사진 #{idx + 1}
                    </div>
                  )}
                  <span
                    className={`absolute left-1.5 top-1.5 rounded px-1.5 py-0.5 text-hb-xs font-bold text-white ${
                      idx === 0 ? "bg-[#E8521A]" : "bg-[#141A23]/80"
                    }`}
                  >
                    {idx === 0 ? "대표" : `#${idx + 1}`}
                  </span>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => onRotatePhoto(photo.id, 90)}
                    title="시계방향 90도 회전"
                    aria-label={`${idx + 1}번 사진 시계방향 90도 회전`}
                    className="absolute bottom-1.5 right-1.5 inline-flex items-center gap-0.5 rounded bg-[#141A23]/85 px-1.5 py-0.5 text-hb-xs font-bold text-white hover:bg-[#E8521A] disabled:opacity-40 cursor-pointer"
                  >
                    <Icon d={ICON.rotate} className="h-3 w-3" />
                    <span>{deg > 0 ? `${deg}°` : "90°"}</span>
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* AI 상태 안내 */}
        {analyzing && (
          <div
            role="status"
            aria-live="polite"
            className="rounded-lg border border-[#F5CEBE] bg-[#FFF4EE] px-3.5 py-2.5 text-hb-xs font-semibold text-[#C84312]"
          >
            AI가 사진의 외관·명판을 판독해 제목과 사양을 채우고 있습니다... (직접 먼저 입력해도 됩니다)
          </div>
        )}

        {draft.aiError && !analyzing && (
          <div
            role="alert"
            className="rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-hb-xs text-amber-950 space-y-1"
          >
            <p className="font-bold">AI 초안 생성 실패 — 직접 입력해 바로 등록할 수 있습니다.</p>
            <p className="text-amber-800 break-words">{draft.aiError}</p>
          </div>
        )}

        {(draft.photoObserved.length > 0 || draft.needsReview.length > 0) && (
          <div className="rounded-lg border border-[#EAE5DC] bg-[#FAF9F6] p-3 text-hb-xs space-y-1.5">
            {draft.photoObserved.length > 0 && (
              <p className="text-[#374151]">
                <strong className="text-[#141A23]">AI 판독 근거:</strong>{" "}
                {draft.photoObserved.join(" · ")}
              </p>
            )}
            {draft.needsReview.length > 0 && (
              <p className="text-amber-900 font-semibold">
                확인 필요: {draft.needsReview.join(" / ")}
              </p>
            )}
          </div>
        )}

        {/* 입력 폼 */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (canSubmit) onSubmit();
          }}
          className="space-y-3.5 text-hb-sm"
        >
          {/* 등록 상태 선택 (기본: 판매중 즉시 공개) */}
          <div className="rounded-lg border border-[#EAE5DC] bg-[#FAF9F6] p-3 space-y-2">
            <span className="block text-hb-xs font-bold text-[#141A23]">
              등록 후 공개 상태
            </span>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                aria-pressed={isSellingTarget}
                disabled={submitting}
                onClick={() =>
                  onChangeDraft({ targetStatus: PRODUCT_STATUS.SELLING })
                }
                className={`rounded-lg border px-3 py-2 text-left text-hb-xs font-bold transition-colors cursor-pointer ${
                  isSellingTarget
                    ? "border-[#E8521A] bg-[#FFF4EE] text-[#C84312]"
                    : "border-[#DDD7CE] bg-white text-[#4B5260] hover:border-[#141A23]"
                }`}
              >
                판매중 (즉시 공개)
                <span className="mt-0.5 block font-medium text-[#6B7280]">
                  등록과 동시에 갤러리에 바로 노출
                </span>
              </button>
              <button
                type="button"
                aria-pressed={!isSellingTarget}
                disabled={submitting}
                onClick={() =>
                  onChangeDraft({ targetStatus: PRODUCT_STATUS.PENDING_REVIEW })
                }
                className={`rounded-lg border px-3 py-2 text-left text-hb-xs font-bold transition-colors cursor-pointer ${
                  !isSellingTarget
                    ? "border-sky-600 bg-sky-50 text-sky-900"
                    : "border-[#DDD7CE] bg-white text-[#4B5260] hover:border-[#141A23]"
                }`}
              >
                검수대기 (비공개 임시저장)
                <span className="mt-0.5 block font-medium text-[#6B7280]">
                  나중에 가격·정보 보완 후 공개
                </span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="tg-drawer-category" className="hb-label">
                표준 카테고리
              </label>
              <select
                id="tg-drawer-category"
                value={draft.category}
                disabled={submitting}
                onChange={(e) => onChangeDraft({ category: e.target.value })}
                className="hb-input mt-1 py-2 text-hb-sm font-semibold"
              >
                {PRODUCT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="tg-drawer-price" className="hb-label">
                판매가 (원 · 비우면 가격 문의)
              </label>
              <input
                id="tg-drawer-price"
                type="text"
                inputMode="numeric"
                disabled={submitting}
                value={draft.price}
                onChange={(e) =>
                  onChangeDraft({
                    price: e.target.value.replace(/[^0-9]/g, ""),
                  })
                }
                placeholder="예: 450000"
                className="hb-input mt-1 py-2"
              />
            </div>
          </div>

          <div>
            <label htmlFor="tg-drawer-title" className="hb-label">
              상품명 *
            </label>
            <input
              id="tg-drawer-title"
              type="text"
              required
              disabled={submitting}
              value={draft.title}
              onChange={(e) => onChangeDraft({ title: e.target.value })}
              placeholder="예: LG 휘센 인버터 벽걸이 에어컨 7평형 (SQ07BDAWDS)"
              className="hb-input mt-1 py-2.5 font-semibold"
            />
          </div>

          <div>
            <label htmlFor="tg-drawer-model" className="hb-label">
              모델명 (확인 시)
            </label>
            <input
              id="tg-drawer-model"
              type="text"
              disabled={submitting}
              value={draft.modelNumber}
              onChange={(e) => onChangeDraft({ modelNumber: e.target.value })}
              placeholder="명판에서 확인된 모델명"
              className="hb-input mt-1 py-2 font-mono text-hb-sm"
            />
          </div>

          <div>
            <label htmlFor="tg-drawer-desc" className="hb-label">
              상품 설명 · 주요 사양
            </label>
            <textarea
              id="tg-drawer-desc"
              rows={5}
              disabled={submitting}
              value={draft.description}
              onChange={(e) => onChangeDraft({ description: e.target.value })}
              placeholder="외관 상태, 용량/평형, 주요 사양을 입력하거나 AI 초안을 수정하세요."
              className="hb-input mt-1 font-mono text-hb-xs"
            />
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[#EAE5DC] pt-3.5">
            <button
              type="button"
              disabled={submitting}
              onClick={onClose}
              className="h-10 rounded-lg border border-[#D1D5DB] bg-white px-4 text-hb-xs font-bold text-[#374151] hover:border-[#141A23] disabled:opacity-40 cursor-pointer"
            >
              취소
            </button>
            <button
              type="submit"
              disabled={!canSubmit}
              className={`h-10 rounded-lg px-5 text-hb-sm font-bold text-white disabled:opacity-40 transition-colors cursor-pointer ${
                isSellingTarget
                  ? "bg-[#E8521A] hover:bg-[#C84312]"
                  : "bg-[#141A23] hover:bg-[#2A3342]"
              }`}
            >
              {submitting
                ? "사진 변환 및 등록 중..."
                : isSellingTarget
                ? "판매중으로 바로 등록 (AI 추가호출 0회)"
                : "검수대기로 임시 저장"}
            </button>
          </div>
        </form>
      </div>
    </Modal>
  );
}
