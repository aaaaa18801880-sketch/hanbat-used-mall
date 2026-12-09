// 파일 경로: components/inquiry/quick-inquiry-modal.tsx
"use client";

import React, { useState, useEffect, useCallback } from "react";
import dynamic from "next/dynamic";
import { Modal, Icon, ICON } from "../../lib/ui";
import {
  type LinkedProductContext,
} from "./unified-inquiry-form";
import {
  STORE,
  QUICK_INQUIRY_EVENT,
  type QuickInquiryDetail,
  type InquiryTypeValue,
} from "../../lib/site";

const V2InquirySectionWithWizard = dynamic(
  () =>
    import("./v2-wizard-quick-inquiry").then(
      (m) => m.V2InquirySectionWithWizard
    ),
  {
    ssr: false,
    loading: () => (
      <div className="py-12 text-center text-hb-sm text-hb-text-muted">
        문의 양식을 불러오는 중입니다...
      </div>
    ),
  }
);

export function QuickInquiryModal() {
  const [isOpen, setIsOpen] = useState(false);
  const [openSession, setOpenSession] = useState(0);
  const [inquiryType, setInquiryType] = useState<InquiryTypeValue>("구매 문의");
  const [linkedProduct, setLinkedProduct] = useState<LinkedProductContext | null>(null);
  const [submittedDone, setSubmittedDone] = useState(false);

  const closeModal = useCallback(() => {
    setSubmittedDone(false);
    setIsOpen(false);
  }, []);

  const handleOpen = useCallback((e: Event) => {
    setSubmittedDone(false);
    const customEvent = e as CustomEvent<QuickInquiryDetail | undefined>;
    const detail = customEvent.detail;
    if (detail?.type) {
      setInquiryType(detail.type);
    } else {
      setInquiryType("구매 문의");
    }
    if (detail) {
      setLinkedProduct({
        productId: detail.productId,
        productTitle: detail.productTitle,
        modelName: detail.modelName,
        category: detail.category,
        envNote: detail.envNote,
        useBundle: detail.useBundle,
      });
    } else {
      setLinkedProduct(null);
    }
    setOpenSession((prev) => prev + 1);
    setIsOpen(true);
  }, []);

  useEffect(() => {
    window.addEventListener(QUICK_INQUIRY_EVENT, handleOpen);
    return () => {
      window.removeEventListener(QUICK_INQUIRY_EVENT, handleOpen);
    };
  }, [handleOpen]);

  return (
    <Modal
      open={isOpen}
      onClose={closeModal}
      label="견적 문의"
      panelClassName="max-w-2xl w-full"
      closeOnOverlayClick={false}
    >
      <div className="relative rounded-3xl bg-white border border-hb-border/80 shadow-floating overflow-hidden flex flex-col max-h-[90vh]">
        {/* 토스/증권사 스타일 여백 중심 라이트 헤더 */}
        <div className="bg-white px-6 pt-5 pb-2 sm:px-7 sm:pt-6 flex items-center justify-between gap-3 shrink-0">
          <h2 className="text-hb-sm font-bold text-hb-text-secondary tracking-[-0.015em]">
            견적 문의
          </h2>
          <button
            type="button"
            onClick={closeModal}
            aria-label="닫기"
            className="grid h-10 w-10 place-items-center rounded-full bg-hb-canvas text-hb-text-secondary hover:bg-hb-warm hover:text-hb-ink active:scale-[0.95] transition-[background-color,color,transform] duration-150 shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation]"
          >
            <Icon d={ICON.close} className="w-5 h-5" />
          </button>
        </div>

        {/* 폼 본문 (스크롤 영역) — 모달이 열릴 때만 위저드 청크 지연 마운트 */}
        <div className="px-6 pt-2 pb-6 sm:px-7 sm:pb-7 overflow-y-auto flex-1 bg-white">
          {isOpen && (
            <V2InquirySectionWithWizard
              key={`${openSession}_${inquiryType}_${linkedProduct?.useBundle ? "bundle" : "single"}_${linkedProduct?.productTitle || ""}`}
              defaultType={inquiryType}
              linkedProduct={linkedProduct}
              variant="embedded"
              onSuccess={() => {
                setSubmittedDone(true);
              }}
            />
          )}
          {submittedDone && (
            <div className="mt-4 flex justify-end border-t border-hb-border pt-3">
              <button
                type="button"
                onClick={closeModal}
                className="hb-btn-primary h-10 px-4 text-hb-sm [touch-action:manipulation]"
              >
                확인 · 창 닫기
              </button>
            </div>
          )}
        </div>

        {/* 하단 조용한 직통 안내 바 */}
        <div className="border-t border-hb-border bg-hb-canvas/70 px-6 py-3 sm:px-7 flex flex-wrap items-center justify-between gap-2 text-hb-xs text-hb-text-muted shrink-0">
          <span className="font-medium">직영 매장 직통 · {STORE.hours}</span>
          <a
            href={`tel:${STORE.tel.replace(/[^0-9]/g, "")}`}
            className="font-bold text-hb-ink hover:text-hb-brand-text tabular-nums transition-colors"
          >
            {STORE.tel}
          </a>
        </div>
      </div>
    </Modal>
  );
}
