// 파일 경로: components/inquiry/reply-sms-actions.tsx
"use client";

import React from "react";
import toast from "react-hot-toast";
import { isMobileNavigationDevice } from "../../lib/site";
import {
  buildAdminReplySmsHref,
  buildAdminReplySmsText,
  formatCustomerSmsPhone,
  getSmsByteInfo,
  normalizeCustomerSmsPhone,
} from "../../lib/admin-reply-sms";
import { Icon, ICON } from "../../lib/ui";

async function copyTextToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback below
    }
  }

  if (typeof document === "undefined") return false;
  try {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.className = "fixed -left-[9999px] top-0 opacity-0";
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

function triggerProtocolHref(href: string): void {
  if (typeof document === "undefined") return;
  const anchor = document.createElement("a");
  anchor.href = href;
  anchor.rel = "noopener noreferrer";
  anchor.className = "hidden";
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
}

export async function copyAdminReplySmsText(options: {
  customerName?: string | null;
  replyText: string;
  includeStoreSignature?: boolean;
}): Promise<boolean> {
  const smsBody = buildAdminReplySmsText(options);
  if (!smsBody) {
    toast.error("복사할 답변 내용을 먼저 입력해 주세요.");
    return false;
  }

  const copied = await copyTextToClipboard(smsBody);
  if (copied) {
    toast.success(
      "문자 본문을 복사했습니다. 휴대폰과 연결(또는 문자 앱)에 붙여넣어 전송하세요."
    );
  } else {
    toast.error("클립보드 복사에 실패했습니다. 본문을 직접 선택해 복사해 주세요.");
  }
  return copied;
}

export async function launchAdminReplyPhoneSms(options: {
  phone?: string | null;
  customerName?: string | null;
  replyText: string;
  includeStoreSignature?: boolean;
}): Promise<boolean> {
  const smsBody = buildAdminReplySmsText(options);
  if (!smsBody) {
    toast.error("문자로 보낼 답변 내용을 먼저 입력해 주세요.");
    return false;
  }

  const normalizedPhone = normalizeCustomerSmsPhone(options.phone);
  const copied = await copyTextToClipboard(smsBody);

  if (!normalizedPhone) {
    if (copied) {
      toast.success(
        "유효한 고객 연락처가 없어 문자 본문만 복사했습니다. 번호 확인 후 붙여넣어 주세요."
      );
    } else {
      toast.error("유효한 고객 연락처가 없어 문자 앱을 열 수 없습니다.");
    }
    return false;
  }

  const userAgent =
    typeof navigator !== "undefined" ? navigator.userAgent : undefined;
  const href = buildAdminReplySmsHref(normalizedPhone, smsBody, userAgent);
  if (!href) {
    toast.error("문자 발송 링크 생성에 실패했습니다.");
    return false;
  }

  triggerProtocolHref(href);

  if (isMobileNavigationDevice()) {
    toast.success("문자 앱을 열었습니다. 내용을 확인하고 전송을 눌러주세요.");
  } else {
    toast.success(
      copied
        ? "본문을 복사하고 '휴대폰과 연결' 문자 창을 열었습니다. 본문이 비어 있으면 Ctrl+V 후 전송하세요."
        : "'휴대폰과 연결' 문자 창을 열었습니다. 내용을 확인하고 전송하세요."
    );
  }
  return true;
}

interface AdminReplySmsMetaBarProps {
  phone?: string | null;
  customerName?: string | null;
  replyText: string;
  includeStoreSignature: boolean;
  onToggleStoreSignature: (checked: boolean) => void;
}

/**
 * 답변 입력창 하단의 수신번호·SMS/LMS 바이트·매장 서명 자동 첨부 안내 바
 */
export function AdminReplySmsMetaBar({
  phone,
  customerName,
  replyText,
  includeStoreSignature,
  onToggleStoreSignature,
}: AdminReplySmsMetaBarProps) {
  const formattedPhone = formatCustomerSmsPhone(phone);
  const previewText = buildAdminReplySmsText({
    customerName,
    replyText,
    includeStoreSignature,
  });
  const byteInfo = getSmsByteInfo(previewText);

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded border border-hb-border bg-hb-canvas px-3 py-2 text-hb-xs text-hb-text-secondary">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span className="inline-flex items-center gap-1 font-semibold text-hb-ink">
          <Icon d={ICON.chat} className="w-3.5 h-3.5 text-hb-brand-text shrink-0" />
          {formattedPhone ? (
            <span className="tabular-nums">문자 수신: {formattedPhone}</span>
          ) : (
            <span className="text-hb-text-muted">등록된 고객 연락처 없음</span>
          )}
        </span>
        {previewText.length > 0 && (
          <span className="tabular-nums text-hb-text-muted">
            {byteInfo.kind} · {byteInfo.eucKrBytes}B ({byteInfo.length}자)
          </span>
        )}
      </div>

      <label className="inline-flex items-center gap-1.5 cursor-pointer select-none font-medium text-hb-ink-soft">
        <input
          type="checkbox"
          checked={includeStoreSignature}
          onChange={(e) => onToggleStoreSignature(e.target.checked)}
          className="h-3.5 w-3.5 accent-hb-navy"
        />
        <span>하단에 매장 주소·연락처 자동 첨부</span>
      </label>
    </div>
  );
}

interface AdminSavedReplySmsActionsProps {
  phone?: string | null;
  customerName?: string | null;
  replyText: string;
}

/**
 * 이미 저장된 관리자 답변 영역에 표시되는 원클릭 휴대폰 문자 재전송·복사 버튼 바
 */
export function AdminSavedReplySmsActions({
  phone,
  customerName,
  replyText,
}: AdminSavedReplySmsActionsProps) {
  const formattedPhone = formatCustomerSmsPhone(phone);

  return (
    <div className="mt-2.5 pt-2.5 border-t border-hb-orange-border flex flex-wrap items-center justify-between gap-2">
      <span className="text-hb-xs text-hb-text-muted">
        {formattedPhone
          ? `내 휴대폰으로 ${formattedPhone} 번호에 바로 문자 발송`
          : "연락처가 없어 문자 본문 복사만 가능합니다"}
      </span>
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => {
            void copyAdminReplySmsText({
              customerName,
              replyText,
              includeStoreSignature: false,
            });
          }}
          className="inline-flex items-center gap-1.5 h-8 rounded border border-hb-border-strong bg-white px-2.5 text-hb-xs font-semibold text-hb-ink hover:border-hb-navy transition-colors"
        >
          <Icon d={ICON.copy} className="w-3.5 h-3.5" />
          <span>문자 복사</span>
        </button>
        {formattedPhone && (
          <button
            type="button"
            onClick={() => {
              void launchAdminReplyPhoneSms({
                phone,
                customerName,
                replyText,
                includeStoreSignature: false,
              });
            }}
            className="inline-flex items-center gap-1.5 h-8 rounded bg-hb-navy px-3 text-hb-xs font-semibold text-white hover:bg-hb-navy-hover transition-colors"
          >
            <Icon d={ICON.chat} className="w-3.5 h-3.5" />
            <span>내 휴대폰 문자 보내기</span>
          </button>
        )}
      </div>
    </div>
  );
}
