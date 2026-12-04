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
      <div className="relative rounded-2xl bg-white border border-hb-border shadow-floating overflow-hidden flex flex-col max-h-[90vh]">
        {/* 모달 상단 헤더 */}
        <div className="bg-hb-ink text-white px-5 py-4 sm:px-6 sm:py-5 flex items-start justify-between gap-3 shrink-0">
          <div>
            <p className="text-hb-xs font-medium text-white/70 tabular-nums">
              직영 매장 직통 · 대표전화 {STORE.tel} · {STORE.hours}
            </p>
            <h2 className="mt-1 text-hb-lg font-bold text-white tracking-tight">
              견적 문의
            </h2>
          </div>
          <button
            type="button"
            onClick={closeModal}
            aria-label="닫기"
            className="rounded-lg p-1.5 text-white/70 hover:bg-white/10 hover:text-white active:scale-[0.96] transition-[background-color,color,transform] duration-150 shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white [touch-action:manipulation]"
          >
            <Icon d={ICON.close} className="w-5 h-5" />
          </button>
        </div>

        {/* 폼 본문 (스크롤 영역) */}
        <div className="p-5 sm:p-6 overflow-y-auto flex-1 bg-white">
          <V2InquirySectionWithWizard
            key={`${openSession}_${inquiryType}_${linkedProduct?.useBundle ? "bundle" : "single"}_${linkedProduct?.productTitle || ""}`}
            defaultType={inquiryType}
            linkedProduct={linkedProduct}
            variant="embedded"
            onSuccess={() => {
              setSubmittedDone(true);
            }}
          />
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
      </div>
    </Modal>
  );
}
