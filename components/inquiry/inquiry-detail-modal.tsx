"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  STORE,
  telHref,
  maskName,
  formatKstBoardDate,
  getInquiryTypeLabel,
  INQUIRY_ADMIN_STATUS_OPTIONS,
} from "../../lib/site";
import {
  buildAdminReplySmsText,
  buildAdminReplyTemplateText,
  normalizeCustomerSmsPhone,
} from "../../lib/admin-reply-sms";
import {
  formatInquiryBoardTitle,
  type BoardInquiryItem,
} from "../../lib/inquiry-board";
import { Icon, ICON, Modal, SafeImg } from "../../lib/ui";
import { BuybackGuideContent } from "../purchase/buyback-guide-content";
import {
  INQUIRY_REPLY_TEMPLATES,
  StructuredInquiryCard,
} from "./structured-inquiry-card";
import {
  AdminReplySmsMetaBar,
  AdminSavedReplySmsActions,
  copyAdminReplySmsText,
  launchAdminReplyPhoneSms,
} from "./reply-sms-actions";

export function InquiryPasswordModal({
  open,
  inputPw,
  showPassword,
  isVerifying,
  onChangePw,
  onToggleShowPassword,
  onSubmit,
  onClose,
}: {
  open: boolean;
  inputPw: string;
  showPassword: boolean;
  isVerifying: boolean;
  onChangePw: (value: string) => void;
  onToggleShowPassword: (checked: boolean) => void;
  onSubmit: (e: React.FormEvent) => void;
  onClose: () => void;
}) {
  if (!open) return null;

  return (
    <Modal label="비밀글 확인" onClose={onClose} panelClassName="max-w-sm">
      <div className="bg-white rounded-2xl border border-hb-border p-6 sm:p-7 text-center w-full">
        <h3 className="font-semibold text-hb-ink text-hb-lg">비밀글 확인</h3>
        <p className="mt-1.5 text-hb-sm text-hb-text-muted mb-5 break-keep">
          작성 시 설정한 비밀번호를 입력해 주세요.
        </p>
        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <input
              type={showPassword ? "text" : "password"}
              value={inputPw}
              onChange={(e) => onChangePw(e.target.value)}
              placeholder="비밀번호 입력"
              aria-label="조회용 비밀번호"
              required
              autoFocus
              className="hb-input text-center tracking-widest"
            />
            <label className="mt-2.5 inline-flex items-center gap-1.5 text-hb-xs text-hb-text-muted cursor-pointer select-none">
              <input
                type="checkbox"
                checked={showPassword}
                onChange={(e) => onToggleShowPassword(e.target.checked)}
                className="h-3.5 w-3.5 accent-hb-ink"
              />
              <span>비밀번호 표시</span>
            </label>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="hb-btn-outline w-1/2 h-11 text-hb-sm"
            >
              취소
            </button>
            <button
              type="submit"
              disabled={isVerifying}
              className="hb-btn-primary w-1/2 h-11 text-hb-sm"
            >
              {isVerifying ? "확인 중..." : "확인"}
            </button>
          </div>
        </form>
      </div>
    </Modal>
  );
}

export function InquiryDetailModal({
  item,
  open,
  isAdmin,
  canManage,
  enlargedImage,
  replyContent,
  isReplying,
  onChangeReply,
  onReplySubmit,
  onStatusUpdate,
  onOpenEdit,
  onDelete,
  onEnlargeImage,
  onClose,
}: {
  item: BoardInquiryItem | null;
  open: boolean;
  isAdmin: boolean;
  canManage: boolean;
  enlargedImage: string | null;
  replyContent: string;
  isReplying: boolean;
  onChangeReply: (value: string) => void;
  onReplySubmit: (replyTextOverride?: string) => Promise<boolean> | void;
  onStatusUpdate: (id: string, nextStatus: string) => void;
  onOpenEdit: () => void;
  onDelete: () => void;
  onEnlargeImage: (url: string) => void;
  onClose: () => void;
}) {
  const [includeStoreSignature, setIncludeStoreSignature] = useState(true);

  if (!open || !item) return null;

  const canSendCustomerSms = Boolean(normalizeCustomerSmsPhone(item.phone));

  const authorLabel =
    isAdmin || item.is_notice ? item.name : item.masked_name || maskName(item.name);
  const isBuybackNotice = Boolean(
    item.is_notice && /매입/.test(item.category || "")
  );
  const showStructuredBuybackNotice =
    isBuybackNotice && (!item.images || item.images.length === 0);
  const displayImages =
    item.images && item.images.length > 0 ? item.images : [];

  return (
    <Modal
      label="문의 상세"
      onClose={onClose}
      panelClassName="max-w-2xl"
      closeOnEsc={!enlargedImage}
    >
      <div className="bg-white rounded-2xl border border-hb-border max-h-[90vh] flex flex-col w-full overflow-hidden">
        <div className="px-6 py-4 flex items-center justify-between gap-3 border-b border-hb-border bg-white">
          <div className="flex items-center gap-2 min-w-0 text-hb-xs font-semibold">
            <span className="text-hb-brand-text whitespace-nowrap">
              {item.is_notice ? "공지사항" : getInquiryTypeLabel(item.inquiry_type)}
            </span>
            {!item.is_notice && (
              <>
                <span className="text-hb-border-strong" aria-hidden="true">
                  ·
                </span>
                <span className="text-hb-text-secondary whitespace-nowrap">
                  {item.status || "접수"}
                </span>
              </>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="상세 닫기"
            className="grid h-9 w-9 -mr-1.5 place-items-center rounded-lg text-hb-text-muted hover:bg-hb-canvas hover:text-hb-ink transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink"
          >
            <Icon d={ICON.close} className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-5 text-hb-base">
          <div className="border-b border-hb-border pb-4">
            <h2 className="text-hb-lg sm:text-hb-xl font-semibold text-hb-ink break-keep leading-snug">
              {item.is_notice
                ? item.category || "문의드립니다."
                : formatInquiryBoardTitle(item.category, item.inquiry_type)}
            </h2>
            <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-hb-xs sm:text-hb-sm text-hb-text-muted">
              <span>
                작성자 <strong className="font-semibold text-hb-ink">{authorLabel}</strong>
              </span>
              <span className="text-hb-border-strong" aria-hidden="true">
                ·
              </span>
              <span className="tabular-nums">
                {formatKstBoardDate(item.created_at ?? undefined)}
              </span>
              {isAdmin && item.phone && (
                <>
                  <span className="text-hb-border-strong" aria-hidden="true">
                    ·
                  </span>
                  <a
                    href={telHref(item.phone)}
                    className="font-semibold text-hb-ink underline underline-offset-2 tabular-nums"
                  >
                    {item.phone}
                  </a>
                </>
              )}
            </div>
          </div>

          {showStructuredBuybackNotice ? (
            <BuybackGuideContent variant="notice" onZoomImage={onEnlargeImage} />
          ) : (
            <>
              <StructuredInquiryCard
                description={item.description}
                isAdmin={isAdmin}
                conditionHeading={`접수 내용 (${getInquiryTypeLabel(item.inquiry_type)})`}
                plainClassName="bg-hb-canvas p-4 rounded-xl text-hb-sm sm:text-hb-base text-hb-ink whitespace-pre-wrap leading-relaxed"
              />

              {displayImages.length > 0 && (
                item.is_notice && displayImages.length === 1 ? (
                  <div className="space-y-1.5">
                    <button
                      type="button"
                      onClick={() => onEnlargeImage(displayImages[0])}
                      aria-label="공지 안내 이미지 크게 보기"
                      className="group relative block w-full overflow-hidden rounded-xl border border-hb-border bg-hb-canvas hover:border-hb-border-strong transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink"
                    >
                      <SafeImg
                        src={displayImages[0]}
                        alt={`${item.category || "공지사항"} 안내 이미지`}
                        className="w-full h-auto max-h-[68vh] object-contain mx-auto transition-transform duration-200 group-hover:scale-[1.01]"
                      />
                    </button>
                    <p className="text-right text-hb-xs text-hb-text-muted">
                      이미지를 눌러서 크게 보기
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-3 gap-2.5">
                    {displayImages.map((imgUrl, idx) => (
                      <button
                        key={imgUrl + idx}
                        type="button"
                        onClick={() => onEnlargeImage(imgUrl)}
                        className="aspect-square rounded-xl overflow-hidden border border-hb-border bg-hb-canvas hover:border-hb-border-strong transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink"
                      >
                        <SafeImg
                          src={imgUrl}
                          alt={`첨부사진 ${idx + 1}`}
                          className="w-full h-full object-cover"
                        />
                      </button>
                    ))}
                  </div>
                )
              )}
            </>
          )}

          {item.admin_reply && (
            <div className="bg-hb-orange-subtle/80 rounded-xl p-5 border border-hb-orange-border">
              <h3 className="font-semibold text-hb-ink text-hb-sm mb-2">
                {STORE.name} 답변
              </h3>
              <p className="text-hb-sm text-hb-text-secondary whitespace-pre-wrap leading-relaxed">
                {item.admin_reply}
              </p>
              {isAdmin && !item.is_notice && (
                <AdminSavedReplySmsActions
                  phone={item.phone}
                  customerName={item.name}
                  replyText={item.admin_reply}
                />
              )}
            </div>
          )}

          {!item.is_notice && isAdmin && (
            <div className="border-t border-hb-border pt-5 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="admin-status-select"
                  className="text-hb-sm font-semibold text-hb-ink"
                >
                  진행 상태
                </label>
                <select
                  id="admin-status-select"
                  value={item.status || "접수"}
                  onChange={(e) => onStatusUpdate(item.id, e.target.value)}
                  className="rounded-lg border border-hb-border-strong bg-white px-3 py-1.5 text-hb-sm font-medium text-hb-ink focus:border-hb-ink focus:outline-none"
                >
                  {INQUIRY_ADMIN_STATUS_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label} — {opt.desc}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                <span className="text-hb-xs font-medium text-hb-text-muted mr-1">
                  빠른 답변:
                </span>
                {INQUIRY_REPLY_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.label}
                    type="button"
                    onClick={() =>
                      onChangeReply(
                        buildAdminReplyTemplateText(tpl.text, item.name)
                      )
                    }
                    className="rounded-lg border border-hb-border bg-white px-2.5 py-1 text-hb-xs font-medium text-hb-text-secondary hover:border-hb-ink hover:text-hb-ink transition-colors"
                  >
                    {tpl.label}
                  </button>
                ))}
              </div>

              <textarea
                value={replyContent}
                onChange={(e) => onChangeReply(e.target.value)}
                rows={5}
                placeholder="고객에게 남길 답변 내용을 입력해 주세요."
                aria-label="관리자 답변 입력"
                className="hb-input h-auto py-2.5 text-hb-sm leading-relaxed"
              />

              <AdminReplySmsMetaBar
                phone={item.phone}
                customerName={item.name}
                replyText={replyContent}
                includeStoreSignature={includeStoreSignature}
                onToggleStoreSignature={setIncludeStoreSignature}
              />

              <div className="flex flex-wrap items-center justify-end gap-2">
                <button
                  type="button"
                  disabled={!replyContent.trim()}
                  onClick={() => {
                    void copyAdminReplySmsText({
                      customerName: item.name,
                      replyText: replyContent,
                      includeStoreSignature,
                    });
                  }}
                  className="hb-btn-outline h-10 px-3.5 text-hb-xs sm:text-hb-sm"
                >
                  <Icon d={ICON.copy} className="w-4 h-4" />
                  <span>문자 복사</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    void onReplySubmit();
                  }}
                  disabled={isReplying || !replyContent.trim()}
                  className="hb-btn-primary h-10 px-4 text-hb-xs sm:text-hb-sm"
                >
                  {isReplying ? "저장 중..." : "답변만 저장"}
                </button>
                {canSendCustomerSms && (
                  <button
                    type="button"
                    disabled={isReplying || !replyContent.trim()}
                    onClick={async () => {
                      const formattedSms = buildAdminReplySmsText({
                        customerName: item.name,
                        replyText: replyContent,
                        includeStoreSignature,
                      });
                      const saved = await onReplySubmit(formattedSms);
                      if (saved !== false) {
                        await launchAdminReplyPhoneSms({
                          phone: item.phone,
                          customerName: item.name,
                          replyText: formattedSms,
                          includeStoreSignature: false,
                        });
                      }
                    }}
                    className="hb-btn-accent h-10 px-4 text-hb-xs sm:text-hb-sm"
                  >
                    <Icon d={ICON.chat} className="w-4 h-4" />
                    <span>
                      {isReplying ? "저장 중..." : "답변 저장 + 문자 보내기"}
                    </span>
                  </button>
                )}
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-4 border-t border-hb-border">
            <div className="flex gap-2">
              {canManage && (
                <>
                  <button
                    type="button"
                    onClick={onOpenEdit}
                    className="hb-btn-outline h-10 px-4 text-hb-sm"
                  >
                    수정
                  </button>
                  <button
                    type="button"
                    onClick={onDelete}
                    className="rounded-lg border border-hb-border-strong bg-white px-4 h-10 text-hb-sm font-medium text-hb-text-secondary hover:border-hb-brand-text hover:text-hb-brand-text hover:bg-hb-orange-subtle transition-colors cursor-pointer"
                  >
                    삭제
                  </button>
                </>
              )}
            </div>
            <div className="flex items-center gap-2">
              {isBuybackNotice && (
                <Link
                  href="/purchase#purchase-form"
                  onClick={onClose}
                  className="hb-btn-accent h-10 px-5 text-hb-sm whitespace-nowrap"
                >
                  <span>가전 매입 바로 신청</span>
                  <Icon d={ICON.right} className="w-4 h-4" />
                </Link>
              )}
              <button
                type="button"
                onClick={onClose}
                className="hb-btn-primary h-10 px-6 text-hb-sm"
              >
                닫기
              </button>
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
}

export function InquiryEditModal({
  open,
  title,
  content,
  updating,
  onChangeTitle,
  onChangeContent,
  onSubmit,
  onClose,
}: {
  open: boolean;
  title: string;
  content: string;
  updating: boolean;
  onChangeTitle: (value: string) => void;
  onChangeContent: (value: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  onClose: () => void;
}) {
  if (!open) return null;

  return (
    <Modal
      label="게시글 수정"
      onClose={onClose}
      panelClassName="max-w-lg"
      closeOnOverlayClick={false}
      closeOnEsc={false}
    >
      <form
        onSubmit={onSubmit}
        className="bg-white rounded-2xl p-6 border border-hb-border space-y-4 w-full"
      >
        <h3 className="text-hb-lg font-semibold text-hb-ink">게시글 수정</h3>
        <div>
          <label htmlFor="edit-inquiry-title" className="hb-label">
            제목
          </label>
          <input
            id="edit-inquiry-title"
            type="text"
            value={title}
            onChange={(e) => onChangeTitle(e.target.value)}
            required
            className="hb-input mt-1"
          />
        </div>
        <div>
          <label htmlFor="edit-inquiry-content" className="hb-label">
            내용
          </label>
          <textarea
            id="edit-inquiry-content"
            rows={5}
            value={content}
            onChange={(e) => onChangeContent(e.target.value)}
            required
            className="hb-input mt-1"
          />
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="hb-btn-outline h-10 px-5 text-hb-sm"
          >
            취소
          </button>
          <button
            type="submit"
            disabled={updating}
            className="hb-btn-primary h-10 px-6 text-hb-sm"
          >
            {updating ? "수정 중..." : "수정 완료"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function InquiryImageLightbox({
  imageUrl,
  onClose,
}: {
  imageUrl: string | null;
  onClose: () => void;
}) {
  return (
    <Modal
      open={Boolean(imageUrl)}
      onClose={onClose}
      variant="lightbox"
      label="첨부 이미지 확대 보기"
      panelClassName="max-w-5xl w-full rounded-none overflow-visible"
    >
      <div
        onClick={onClose}
        className="relative flex flex-col items-center justify-center p-2 sm:p-4 select-none"
      >
        <div className="mb-3 flex w-full justify-end">
          <button
            type="button"
            onClick={onClose}
            aria-label="확대 이미지 닫기"
            autoFocus
            className="flex h-10 w-10 items-center justify-center rounded-lg bg-white/15 text-white hover:bg-white/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <Icon d={ICON.close} className="w-6 h-6" />
          </button>
        </div>
        {imageUrl && (
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex items-center justify-center"
          >
            <SafeImg
              src={imageUrl}
              alt="확대 이미지"
              eager
              className="max-w-full max-h-[82vh] object-contain rounded-xl"
            />
          </div>
        )}
      </div>
    </Modal>
  );
}
