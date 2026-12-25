// 파일 경로: components/inquiry/quick-inquiry-modal.tsx
"use client";

import React, { useState, useEffect, useCallback } from "react";
import dynamic from "next/dynamic";
import { Modal } from "../../lib/ui";
import {
  type LinkedProductContext,
} from "./unified-inquiry-form";
import {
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
      label="간편 견적 문의"
      panelClassName="max-w-xl w-full"
      closeOnOverlayClick={false}
    >
      <div className="relative rounded-2xl bg-white border border-hb-border shadow-floating overflow-hidden flex flex-col max-h-[90vh]">
        {/* 폼 본문 (스크롤 영역) — 불필요한 상단 타이틀 바 제거, 닫기 버튼은 상단 진행 바에 통합 */}
        <div className="px-5 pt-4 pb-5 sm:px-6 sm:pt-5 sm:pb-6 overflow-y-auto flex-1 bg-white">
          {isOpen && (
            <V2InquirySectionWithWizard
              key={`${openSession}_${inquiryType}_${linkedProduct?.useBundle ? "bundle" : "single"}_${linkedProduct?.productTitle || ""}`}
              defaultType={inquiryType}
              linkedProduct={linkedProduct}
              variant="embedded"
              onClose={closeModal}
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
                className="inline-flex h-10 items-center justify-center rounded-full bg-hb-ink hover:bg-hb-navy-hover text-white px-5 text-hb-sm font-semibold cursor-pointer [touch-action:manipulation]"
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
