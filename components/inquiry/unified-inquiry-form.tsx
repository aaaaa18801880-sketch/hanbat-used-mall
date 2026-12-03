// 파일 경로: components/inquiry/unified-inquiry-form.tsx
"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import {
  clearQuoteBasket,
  compressImage,
  formatPhone,
  formatProductPrice,
  formatQuoteBasketSummary,
  formatStructuredInquiryDescription,
  getQuoteBasket,
  INQUIRY_TYPES,
  type InquiryTypeValue,
  type AnalyzeInquiryResponse,
  isSellInquiry,
  isBulkBizInquiry,
  isValidPhone,
  MAX_PHOTOS,
  PRODUCT_CATEGORIES,
  type QuoteBasketItem,
  removeQuoteBasketItem,
  updateQuoteBasketItemQuantity,
  isProductSold,
  smsHref,
  STORAGE_BUCKETS,
  STORE,
  trackEvent,
} from "../../lib/site";
import { Icon, ICON, SafeImg, useQuoteBasket } from "../../lib/ui";
import {
  analyzeInquiryPhotos,
  dispatchTelegramFallback,
  INQUIRY_PHOTO_GUIDES,
  postInquirySubmission,
  uploadInquiryAttachmentsViaSignedUrl,
} from "../../lib/inquiry-client";
import { CategoryNoticeGuideBanner } from "../products/notice-guide-banner";
import { useInquiryAttachments } from "./use-inquiry-attachments";

export type SubmissionPhase =
  | "idle"
  | "validating"
  | "submitting"
  | "success"
  | "error"
  | "retrying";

export interface LinkedProductContext {
  productId?: string;
  productTitle?: string;
  modelName?: string;
  category?: string;
  useBundle?: boolean;
  envNote?: string;
}

const QUICK_BULK_EQUIPMENT_PRESETS = [
  "업소용 45박스 냉장/냉동고",
  "테이블 냉장고",
  "음료/주류 쇼케이스",
  "업소용 제빙기",
  "업소용 식기세척기",
  "중대형 냉난방기",
  "스텐 작업대/세정대",
] as const;


export function UnifiedInquiryForm({
  defaultType = "구매 문의",
  fixedType,
  hideTypeSelector = false,
  linkedProduct,
  isAdmin = false,
  allowNoticeToggle = false,
  onSuccess,
  onCancel,
}: {
  defaultType?: InquiryTypeValue;
  fixedType?: InquiryTypeValue;
  hideTypeSelector?: boolean;
  linkedProduct?: LinkedProductContext | null;
  isAdmin?: boolean;
  allowNoticeToggle?: boolean;
  onSuccess?: (inquiryId?: string | null) => void;
  onCancel?: () => void;
}) {
  const initialType = fixedType || defaultType;
  const [inquiryType, setInquiryType] = useState<InquiryTypeValue>(initialType);
  const [prevInitialType, setPrevInitialType] =
    useState<InquiryTypeValue>(initialType);
  if (prevInitialType !== initialType) {
    setPrevInitialType(initialType);
    setInquiryType(initialType);
  }
  const [isNotice, setIsNotice] = useState(false);

  const [name, setName] = useState(isAdmin && isNotice ? STORE.name : "");
  const [phone, setPhone] = useState(isAdmin && isNotice ? STORE.tel : "");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [applianceCategory, setApplianceCategory] = useState<string>(
    linkedProduct?.category || PRODUCT_CATEGORIES[0]
  );
  const [title, setTitle] = useState(linkedProduct?.productTitle || "");
  const [model, setModel] = useState(linkedProduct?.modelName || "");
  const [region, setRegion] = useState("");
  const [schedule, setSchedule] = useState("");
  const [description, setDescription] = useState("");

  /* 매입(내 물건 팔기) 전용 상태 */
  const [manufacturingDate, setManufacturingDate] = useState("");
  const [operatingStatus, setOperatingStatus] = useState<string>(
    "작동 상태 미확인 (상담 시 안내)"
  );
  const [conditionGrade, setConditionGrade] = useState<string>("");

  /* 대량·업소용 전용 구조화 상태 */
  const [businessType, setBusinessType] = useState("");
  const [bulkItems, setBulkItems] = useState<
    Array<{
      id: string;
      category: string;
      requestedQuantity: string;
      modelNumber: string;
      specs: string;
    }>
  >([
    {
      id: "init-1",
      category: "",
      requestedQuantity: "미확인",
      modelNumber: "",
      specs: "",
    },
  ]);
  const [electricalPhase, setElectricalPhase] = useState<string>("모름/미확인");
  const [voltageUpgrade, setVoltageUpgrade] = useState<string>(
    "모름·현장 확인 필요"
  );
  const [spaceAndUtilities, setSpaceAndUtilities] = useState("");
  const [accessAndRemoval, setAccessAndRemoval] = useState("");

  /* 견적함 연동 상태 */
  const basketItems = useQuoteBasket();
  const [bundleApplied, setBundleApplied] = useState(false);

  /* 사진 첨부 및 Gemini 일괄 분석 상태 */
  const {
    selectedFiles,
    filePreviews,
    cachedUploadedUrls,
    setCachedUploadedUrls,
    handleFileChange,
    handleRemoveFile,
    clearAttachments,
  } = useInquiryAttachments();
  const [isAnalyzingPhotos, setIsAnalyzingPhotos] = useState(false);
  const [aiResult, setAiResult] = useState<AnalyzeInquiryResponse | null>(null);
  const [pendingConflicts, setPendingConflicts] = useState<{
    title?: string;
    model?: string;
    description?: string;
  } | null>(null);
  const [showPhotoGuide, setShowPhotoGuide] = useState(false);

  const [agreed, setAgreed] = useState(false);
  const [phase, setPhase] = useState<SubmissionPhase>("idle");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitErrorMsg, setSubmitErrorMsg] = useState<string | null>(null);
  const [createdInquiryId, setCreatedInquiryId] = useState<string | null>(null);

  const applyBasketToForm = useCallback((items: QuoteBasketItem[]) => {
    if (items.length === 0) return;
    const summary = formatQuoteBasketSummary(items);
    const nextType =
      summary.hasCommercialItem || items.length >= 2 || summary.totalUnitCount >= 2
        ? "대량·업소용 상담"
        : "구매 문의";
    setInquiryType(nextType);
    setTitle(summary.autoTitle);
    setDescription(summary.autoDescription);
    if (nextType === "대량·업소용 상담") {
      setBulkItems(
        items.map((it, idx) => ({
          id: `basket-${idx}`,
          category: `${it.title} (#${String(it.id).slice(0, 6)})`,
          requestedQuantity: `${it.quantity || 1}대`,
          modelNumber: it.modelName || "",
          specs: isProductSold(it.status)
            ? "판매완료(유사재고 요청)"
            : formatProductPrice(it.price, it.category),
        }))
      );
    }
    setBundleApplied(true);
  }, []);

  
  useEffect(() => {
    queueMicrotask(() => {
      if (!linkedProduct) {
        setTitle((prev) =>
          prev.startsWith("[상품문의]") ||
          prev.startsWith("[유사매물") ||
          prev.startsWith("[설치사례") ||
          prev.startsWith("[묶음견적")
            ? ""
            : prev
        );
        return;
      }
      if (linkedProduct?.useBundle) {
        const items = getQuoteBasket();
        if (items.length > 0) {
          applyBasketToForm(items);
          return;
        }
      }
      if (linkedProduct?.productTitle) {
        setTitle(linkedProduct.productTitle);
      }
      if (linkedProduct?.modelName) {
        setModel(linkedProduct.modelName);
      }
      if (linkedProduct?.category) {
        setApplianceCategory(linkedProduct.category);
      }
      if (linkedProduct?.envNote) {
        setDescription((prev) =>
          prev.trim()
            ? prev
            : `[고객 선택 현장·설치 조건]\n• ${linkedProduct.envNote}\n\n[추가 문의 사항]\n• 희망 배송/설치 지역(동 단위): \n• 희망 일정 및 문의 내용: `
        );
      }
    });
  }, [linkedProduct, applyBasketToForm]);

  const isSell = !isNotice && isSellInquiry(inquiryType);
  const isBulk = !isNotice && isBulkBizInquiry(inquiryType);
  const isOther = !isNotice && inquiryType === "기타 문의";
  const isBusy =
    phase === "validating" ||
    phase === "submitting" ||
    phase === "retrying" ||
    isAnalyzingPhotos;

  const photoGuide =
    INQUIRY_PHOTO_GUIDES[inquiryType] || INQUIRY_PHOTO_GUIDES["구매 문의"];

  /* 현재 선택된 상담 유형 및 입력 제목에 맞춘 직통 문자(SMS) 본문 프리필 */
  const smsBodyDraft = `[${STORE.name} ${inquiryType}] ${
    title.trim() ? `${title.trim()} / ` : ""
  }지역·품목·사진을 함께 보내주시면 빠르게 견적을 안내해 드립니다.`;

  /* 첨부된 사진(1~3장)을 확인 버튼 클릭 시 상담 유형별로 제미나이 일괄 분석 */
  const handleRunGeminiAnalysis = async () => {
    if (selectedFiles.length === 0 || isAnalyzingPhotos) {
      toast.error("먼저 분석할 사진을 1장 이상 첨부해 주세요.");
      return;
    }

    setIsAnalyzingPhotos(true);
    setPendingConflicts(null);
    const toastId = toast.loading(
      `첨부하신 사진 ${selectedFiles.length}장을 [${inquiryType}] 기준에 맞춰 AI가 분석하고 있습니다...`
    );

    try {
      const data = await analyzeInquiryPhotos({
        files: selectedFiles,
        inquiryType,
        userTitle: title,
        userModel: model,
        userRegion: region,
        userDescription: description,
        userBusinessType: businessType,
        userElectrical: electricalPhase,
        userVoltageUpgrade: voltageUpgrade,
        fallbackError: "사진 자동 분석에 실패했습니다. 직접 입력해 주세요.",
      });
      if (!data.success) {
        throw new Error("사진 자동 분석에 실패했습니다. 직접 입력해 주세요.");
      }

      setAiResult(data);

      if (
        !isOther &&
        data.applianceCategory &&
        (PRODUCT_CATEGORIES as readonly string[]).includes(
          data.applianceCategory
        )
      ) {
        setApplianceCategory(data.applianceCategory);
      }

      const conflicts: {
        title?: string;
        model?: string;
        description?: string;
      } = {};

      if (data.title) {
        if (!title.trim()) {
          setTitle(data.title);
          setFieldErrors((p) => ({ ...p, title: "" }));
        } else if (title.trim() !== data.title.trim()) {
          conflicts.title = data.title;
        }
      }

      if (!isOther && data.modelNumber) {
        if (!model.trim()) {
          setModel(data.modelNumber);
        } else if (model.trim() !== data.modelNumber.trim()) {
          conflicts.model = data.modelNumber;
        }
      }

      if (data.descriptionDraft && !bundleApplied) {
        if (!description.trim()) {
          setDescription(data.descriptionDraft);
          setFieldErrors((p) => ({ ...p, description: "" }));
        } else if (description.trim() !== data.descriptionDraft.trim()) {
          conflicts.description = data.descriptionDraft;
        }
      }

      if (isSell && data.sellAnalysis) {
        if (
          !manufacturingDate.trim() &&
          data.sellAnalysis.manufacturingDate &&
          !data.sellAnalysis.manufacturingDate.includes("미확인")
        ) {
          setManufacturingDate(data.sellAnalysis.manufacturingDate);
        }
      }

      if (isBulk && data.bulkAnalysis) {
        if (
          !businessType.trim() &&
          data.bulkAnalysis.businessType &&
          !data.bulkAnalysis.businessType.includes("미확인")
        ) {
          setBusinessType(data.bulkAnalysis.businessType);
        }

        const hasUserBulkItems = bulkItems.some((it) => it.category.trim());
        if (
          !hasUserBulkItems &&
          data.bulkAnalysis.requestedItems &&
          data.bulkAnalysis.requestedItems.length > 0
        ) {
          setBulkItems(
            data.bulkAnalysis.requestedItems.map((it, idx) => ({
              id: `ai-bulk-${idx}`,
              category: it.category,
              requestedQuantity: it.requestedQuantity || "미확인",
              modelNumber:
                it.modelNumber && it.modelNumber !== "미확인"
                  ? it.modelNumber
                  : "",
              specs: it.specs || "",
            }))
          );
        }

        if (
          electricalPhase === "모름/미확인" &&
          data.bulkAnalysis.electricalInfo.phaseType !== "모름/미확인"
        ) {
          setElectricalPhase(data.bulkAnalysis.electricalInfo.phaseType);
        }

        if (!spaceAndUtilities.trim()) {
          const spaceParts = [
            data.bulkAnalysis.installationInfo.spaceLayout,
            data.bulkAnalysis.installationInfo.utilities,
          ].filter((x) => x && !x.includes("확인 필요"));
          if (spaceParts.length > 0) {
            setSpaceAndUtilities(spaceParts.join(" / "));
          }
        }
      }

      if (Object.keys(conflicts).length > 0) {
        setPendingConflicts(conflicts);
        toast.success(
          "기존에 입력하신 내용을 유지했습니다. 아래 검토 창에서 AI 제안값 반영 여부를 선택해 주세요.",
          { id: toastId, duration: 4500 }
        );
      } else if (data.fallbackDraft) {
        toast(
          "사진 글자 판독이 불분명하여 기본 양식 초안을 채웠습니다. 모델명·상태를 직접 확인해 주세요.",
          { id: toastId, duration: 4500 }
        );
      } else {
        toast.success(
          "AI 분석 초안이 반영되었습니다! 미확인 항목을 확인·수정해 주세요.",
          { id: toastId }
        );
      }
    } catch (err: unknown) {
      toast.error(
        err instanceof Error
          ? err.message
          : "사진 분석 중 오류가 발생했습니다.",
        { id: toastId }
      );
    } finally {
      setIsAnalyzingPhotos(false);
    }
  };

  const addBulkEquipmentRow = (presetCategory = "") => {
    setBulkItems((prev) => [
      ...prev,
      {
        id: `row-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        category: presetCategory,
        requestedQuantity: "미확인",
        modelNumber: "",
        specs: "",
      },
    ]);
  };

  const updateBulkItem = (
    id: string,
    field: "category" | "requestedQuantity" | "modelNumber" | "specs",
    value: string
  ) => {
    setBulkItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, [field]: value } : item))
    );
  };

  const removeBulkItem = (id: string) => {
    setBulkItems((prev) =>
      prev.length > 1 ? prev.filter((it) => it.id !== id) : prev
    );
  };

  const appendFollowUpQuestionLine = (question: string) => {
    setDescription((prev) =>
      prev.trim()
        ? `${prev.trim()}\n• [추가 확인] ${question}: `
        : `• [추가 확인] ${question}: `
    );
    setFieldErrors((p) => ({ ...p, description: "" }));
    toast.success("상세 문의란 하단에 답변 입력 줄이 추가되었습니다.");
  };

  const validateFields = (): boolean => {
    setPhase("validating");
    const errors: Record<string, string> = {};

    if (!isNotice) {
      if (!name.trim()) {
        errors.name = "성함 또는 상호명을 입력해 주세요.";
      }
      if (!phone.trim() || !isValidPhone(phone)) {
        errors.phone = "연락 가능한 전화번호를 정확히 입력해 주세요.";
      }
      if (password.trim().length < 4) {
        errors.password = "답변 확인용 비밀번호를 4자리 이상 입력해 주세요.";
      }
      if (isSell && !region.trim()) {
        errors.region = "방문 수거 지역(구/동까지)을 입력해 주세요.";
      }
      if (!agreed) {
        errors.agreed = "개인정보 수집·이용에 동의해 주세요.";
      }
    }

    if (!title.trim()) {
      errors.title = isNotice
        ? "공지 제목을 입력해 주세요."
        : isSell
        ? "처분하실 가전 품목 또는 모델명을 입력해 주세요."
        : "문의하실 품목 또는 제목을 입력해 주세요.";
    }

    if (!isSell && !description.trim()) {
      errors.description = isNotice
        ? "공지 본문 내용을 입력해 주세요."
        : "문의하실 내용을 입력해 주세요.";
    }

    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      setPhase("idle");
      toast.error(Object.values(errors)[0]);
      return false;
    }
    return true;
  };

  const executeSubmit = async (isRetryAttempt = false) => {
    if (isBusy) return;
    setSubmitErrorMsg(null);

    if (!validateFields()) return;

    setPhase(isRetryAttempt ? "retrying" : "submitting");

    try {
      let uploadedUrls = cachedUploadedUrls ?? [];
      if (!cachedUploadedUrls && selectedFiles.length > 0) {
        let freshUrls: string[] = [];
        if (isNotice) {
          const { supabase } = await import("../../lib/supabase");
          for (const file of selectedFiles) {
            const blob = await compressImage(file, 1400, 0.8);
            const fileName = `inq_${Date.now()}_${Math.random()
              .toString(36)
              .slice(2, 8)}.jpg`;
            const { error: uploadErr } = await supabase.storage
              .from(STORAGE_BUCKETS.inquiries)
              .upload(fileName, blob, { contentType: "image/jpeg" });
            if (uploadErr) {
              throw new Error(
                "사진 업로드 중 네트워크 오류가 발생했습니다. 다시 시도해 주세요."
              );
            }
            const { data: pubData } = supabase.storage
              .from(STORAGE_BUCKETS.inquiries)
              .getPublicUrl(fileName);
            if (pubData?.publicUrl) freshUrls.push(pubData.publicUrl);
          }
        } else {
          // [SEC-002] 서버 서명 업로드 URL(/api/inquiries/upload-url)이 `inquiries/${baseFileName}` 표준 경로로 발급합니다.
          freshUrls = await uploadInquiryAttachmentsViaSignedUrl(selectedFiles);
        }
        uploadedUrls = freshUrls;
        setCachedUploadedUrls(freshUrls);
      }

      const finalCustomerContent = description.trim()
        ? description.trim()
        : isSell
        ? `[방문 매입 견적 요청] ${applianceCategory} ${title.trim()} 방문 매입 견적 및 수거 일정 안내를 요청합니다.`
        : "";

      const structuredDescription = isNotice
        ? description.trim()
        : formatStructuredInquiryDescription({
            inquiryType,
            customerContent: finalCustomerContent,
            linkedProductUrl: linkedProduct?.productId
              ? `${STORE.url}/${linkedProduct.productId}`
              : undefined,
            applianceCategory: !isOther ? applianceCategory : undefined,
            modelNumber: !isOther ? model.trim() : undefined,
            region: region.trim() || undefined,
            schedule: schedule.trim() || undefined,
            manufacturingDate: isSell ? manufacturingDate.trim() : undefined,
            operatingStatus: isSell ? operatingStatus : undefined,
            conditionGrade:
              isSell && conditionGrade.trim()
                ? conditionGrade.trim()
                : undefined,
            businessType: isBulk ? businessType.trim() : undefined,
            bulkItems: isBulk ? bulkItems : undefined,
            electricalPhase: isBulk ? electricalPhase : undefined,
            voltageUpgrade: isBulk ? voltageUpgrade : undefined,
            spaceAndUtilities: isBulk ? spaceAndUtilities.trim() : undefined,
            accessAndRemoval: isBulk ? accessAndRemoval.trim() : undefined,
            aiReference: aiResult
              ? {
                  summaryNote: aiResult.summaryNote,
                  extractedFacts: aiResult.extractedFacts,
                  missingInfo: aiResult.missingInfo,
                  followUpQuestions: aiResult.followUpQuestions,
                }
              : null,
          });

      const finalTitle =
        isSell && !title.includes("[")
          ? `[${applianceCategory}] ${title.trim()}`
          : title.trim();

      let authHeaders: Record<string, string> = {};
      if (isNotice) {
        const { getAdminAuthHeaders } = await import("../../lib/supabase");
        authHeaders = await getAdminAuthHeaders();
      }
      const resJson = await postInquirySubmission({
        headers: authHeaders,
        payload: {
          name: isNotice ? name.trim() || STORE.name : name.trim(),
          phone: isNotice ? phone.trim() || STORE.tel : phone,
          password: isNotice ? "0000" : password.trim(),
          inquiry_type: isNotice ? "공지사항" : inquiryType,
          category: finalTitle,
          model: !isOther && model.trim() ? model.trim() : null,
          condition_grade:
            isSell && conditionGrade.trim() ? conditionGrade.trim() : null,
          region: region.trim() || "대전/기타",
          description: structuredDescription,
          images: uploadedUrls,
          is_notice: isNotice,
        },
      });

      const newId = resJson.inquiryId || null;
      setCreatedInquiryId(newId);
      setPhase("success");
      if (bundleApplied) {
        clearQuoteBasket();
      }
      trackEvent("submit_inquiry_success", {
        inquiry_type: isNotice ? "공지사항" : inquiryType,
        has_photos: uploadedUrls.length > 0,
      });

      toast.success(
        isNotice
          ? "공지사항이 등록되었습니다."
          : "접수가 정상적으로 완료되었습니다!"
      );

      // 서버에서 텔레그램 즉시 발송이 실패한 경우에만 클라이언트 폴백 호출
      if (!isNotice && !resJson.telegramNotified && newId) {
        dispatchTelegramFallback({
          inquiryId: newId,
          name: name.trim(),
          phone,
          type: inquiryType,
          title: finalTitle,
        });
      }

      if (onSuccess) {
        onSuccess(newId);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "";
      setPhase("error");
      setSubmitErrorMsg(
        msg ||
          "네트워크 연결 문제로 접수되지 않았습니다. 아래 [그대로 재시도] 버튼을 눌러주세요."
      );
      toast.error(msg || "접수 중 오류가 발생했습니다.");
    }
  };

  const resetToInitial = () => {
    clearAttachments();
    setAiResult(null);
    setPendingConflicts(null);
        setTitle("");
    setModel("");
    setRegion("");
    setSchedule("");
    setManufacturingDate("");
    setOperatingStatus("작동 상태 미확인 (상담 시 안내)");
    setConditionGrade("");
    setBusinessType("");
    setSpaceAndUtilities("");
    setAccessAndRemoval("");
    setDescription("");
    setPassword("");
    setBundleApplied(false);
    setFieldErrors({});
    setSubmitErrorMsg(null);
    setCreatedInquiryId(null);
    setPhase("idle");
  };

  if (phase === "success") {
    return (
      <div
        role="status"
        aria-live="polite"
        className="rounded-2xl border border-hb-border bg-hb-canvas p-6 sm:p-8 text-center"
      >
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-hb-ink text-white">
          <Icon d={ICON.check} className="h-6 w-6 text-hb-orange-light" />
        </div>
        <h3 className="text-hb-xl font-bold text-hb-ink">
          {isSell
            ? "매입 견적 신청이 정상 접수되었습니다."
            : "상담 문의가 정상 접수되었습니다."}
        </h3>
        <p className="mt-2 text-hb-sm leading-relaxed text-hb-text-secondary">
          남겨주신 내용은 담당자가 확인 후 연락드립니다. 설정하신 비밀번호로{" "}
          <strong className="text-hb-ink">문의게시판</strong>에서 진행 상태와 답변을 언제든 조회하실 수 있습니다.
        </p>

        <div className="mt-5 rounded-xl border border-hb-border bg-white p-4 text-left text-hb-sm text-hb-text-secondary shadow-2xs max-w-md mx-auto space-y-1">
          <p>
            • 접수 구분:{" "}
            <strong className="text-hb-ink">{inquiryType}</strong>
          </p>
          <p>
            • 접수 품목/제목:{" "}
            <strong className="text-hb-ink">{title}</strong>
          </p>
          {createdInquiryId && (
            <p className="text-hb-xs text-hb-text-muted font-mono tabular-nums">
              • 접수 번호: #{String(createdInquiryId).slice(0, 8)}
            </p>
          )}
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
          <Link
            href="/inquiry"
            className="hb-btn-primary h-11 px-5 text-hb-sm [touch-action:manipulation]"
          >
            문의게시판에서 확인하기
          </Link>
          <button
            type="button"
            onClick={resetToInitial}
            className="hb-btn-outline h-11 px-5 text-hb-sm [touch-action:manipulation]"
          >
            추가 문의 작성하기
          </button>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        executeSubmit(false);
      }}
      noValidate
      className="space-y-6"
    >
      {isAdmin && allowNoticeToggle && (
        <label className="flex cursor-pointer items-center justify-between rounded-xl border border-hb-orange/25 bg-hb-orange/5 px-4 py-3.5">
          <div>
            <span className="block text-hb-base font-bold text-hb-brand-text">
              최상단 고정 공지사항으로 등록
            </span>
            <span className="mt-0.5 block text-hb-xs text-hb-brand-text">
              체크 시 모든 방문자가 비밀번호 없이 열람할 수 있는 공지로 게시됩니다.
            </span>
          </div>
          <input
            type="checkbox"
            checked={isNotice}
            onChange={(e) => setIsNotice(e.target.checked)}
            className="h-5 w-5 accent-hb-orange"
          />
        </label>
      )}

      {/* 1. 최상단 4대 상담 유형 대형 탭 (hideTypeSelector 또는 fixedType인 경우 4개 탭을 숨기고 간결한 안심 배너 표시) */}
      {!isNotice && !hideTypeSelector && !fixedType ? (
        <div>
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <span className="text-hb-sm sm:text-hb-base font-bold text-hb-ink">
              1. 원하시는 상담 유형을 선택해 주세요
            </span>
            <a
              href={smsHref(STORE.mobile, smsBodyDraft)}
              onClick={() =>
                trackEvent("click_sms_consult", {
                  location: "inquiry_form_top",
                  inquiry_type: inquiryType,
                })
              }
              className="inline-flex items-center gap-1.5 rounded-xl border border-hb-orange/35 bg-hb-orange/5 px-3 py-1.5 text-hb-xs sm:text-hb-sm font-bold text-hb-brand-text hover:bg-hb-orange hover:text-white hover:border-hb-orange transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation]"
              title={`직통 휴대폰(${STORE.mobile}) 문자로 사진 바로 보내기`}
            >
              <Icon d={ICON.chat} className="h-3.5 w-3.5" />
              <span>문자({STORE.mobile}) 바로 전송</span>
            </a>
          </div>

          <div
            role="tablist"
            aria-label="상담 유형 선택"
            className="grid grid-cols-2 sm:grid-cols-4 gap-2"
          >
            {INQUIRY_TYPES.map((t) => {
              const active = inquiryType === t;
              const tabLabel =
                t === "내 물건 팔기"
                  ? "내 물건 팔기(매입)"
                  : t === "대량·업소용 상담"
                  ? "업소용·창업 상담"
                  : t;
              return (
                <button
                  key={t}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setInquiryType(t);
                    setPendingConflicts(null);
                    if (t === "내 물건 팔기") {
                      setTitle((prev) =>
                        prev.startsWith("[상품문의]") ||
                        prev.startsWith("[유사매물") ||
                        prev.startsWith("[설치사례") ||
                        prev.startsWith("[묶음견적")
                          ? ""
                          : prev
                      );
                    }
                  }}
                  className={`h-11 sm:h-12 rounded-xl px-3 text-hb-xs sm:text-hb-sm font-bold tracking-[-0.01em] transition-[color,background-color,border-color,box-shadow] duration-150 flex items-center justify-center text-center leading-tight cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink focus-visible:ring-offset-1 [touch-action:manipulation] ${
                    active
                      ? t === "내 물건 팔기"
                        ? "bg-hb-orange text-white shadow-xs"
                        : "bg-hb-ink text-white shadow-xs"
                      : "bg-hb-warm text-hb-text-secondary hover:bg-hb-border hover:text-hb-ink"
                  }`}
                >
                  {tabLabel}
                </button>
              );
            })}
          </div>
        </div>
      ) : !isNotice && (isSell || fixedType === "내 물건 팔기") ? (
        <div className="rounded-2xl border border-hb-orange/25 bg-hb-orange/5 p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-hb-orange text-white">
              <Icon d={ICON.camera} className="w-4 h-4" />
            </span>
            <div className="text-hb-sm leading-snug">
              <strong className="text-hb-ink font-bold">
                사진과 수거 지역만 남겨주시면
              </strong>{" "}
              <span className="text-hb-text-secondary">
                확인 후 방문 매입 견적과 수거 일정을 빠르게 안내해 드립니다.
              </span>
            </div>
          </div>
          <a
            href={smsHref(STORE.mobile, smsBodyDraft)}
            onClick={() =>
              trackEvent("click_sms_consult", {
                location: "inquiry_form_top",
                inquiry_type: inquiryType,
              })
            }
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-hb-orange/35 bg-white px-3 py-1.5 text-hb-xs font-bold text-hb-brand-text hover:bg-hb-orange hover:text-white hover:border-hb-orange transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation]"
            title={`직통 휴대폰(${STORE.mobile}) 문자로 사진 바로 보내기`}
          >
            <Icon d={ICON.chat} className="h-3.5 w-3.5" />
            <span>문자({STORE.mobile}) 바로 전송</span>
          </a>
        </div>
      ) : null}

      {/* 관심 매물 견적함(묶음 문의) 자동 불러오기 배너 */}
      {!isNotice && basketItems.length > 0 && (
        <div className="rounded-xl border border-hb-border-strong bg-hb-canvas p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-hb-orange text-hb-xs font-bold text-white tabular-nums">
                {basketItems.length}
              </span>
              <strong className="text-hb-base font-bold text-hb-ink">
                견적함에 담아둔 관심 상품 {basketItems.length}건
              </strong>
            </div>
            <button
              type="button"
              onClick={() => {
                applyBasketToForm(basketItems);
                toast.success(
                  `견적함 상품 ${basketItems.length}건이 문의 내용에 자동 입력되었습니다.`
                );
              }}
              className="hb-btn-primary h-9 px-3.5 text-hb-sm [touch-action:manipulation]"
            >
              {bundleApplied ? "목록 다시 반영" : "묶음 견적으로 자동 입력"}
            </button>
          </div>

          <ul className="mt-2.5 flex flex-wrap gap-2">
            {basketItems.map((item) => {
              const qty = item.quantity || 1;
              return (
                <li
                  key={item.id}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-hb-border bg-white px-2.5 py-1 text-hb-sm"
                >
                  <span className="font-bold text-hb-ink">
                    {item.title}
                  </span>
                  <span className="text-hb-brand-text font-bold">
                    ({formatProductPrice(item.price, item.category)})
                  </span>
                  {/* 수량 조절 버튼 */}
                  <div className="inline-flex items-center rounded-md border border-hb-border-warm bg-hb-canvas text-hb-xs font-bold">
                    <button
                      type="button"
                      onClick={() => {
                        const next = updateQuoteBasketItemQuantity(item.id, qty - 1);
                        if (bundleApplied && next.length > 0) applyBasketToForm(next);
                      }}
                      className="px-1.5 py-0.5 hover:bg-white rounded-l focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation]"
                      aria-label={`${item.title} 수량 감소`}
                    >
                      -
                    </button>
                    <span className="px-1 tabular-nums">{qty}대</span>
                    <button
                      type="button"
                      onClick={() => {
                        const next = updateQuoteBasketItemQuantity(item.id, qty + 1);
                        if (bundleApplied && next.length > 0) applyBasketToForm(next);
                      }}
                      className="px-1.5 py-0.5 hover:bg-white rounded-r focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation]"
                      aria-label={`${item.title} 수량 증가`}
                    >
                      +
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const next = removeQuoteBasketItem(item.id);
                      if (bundleApplied && next.length > 0) {
                        applyBasketToForm(next);
                      }
                    }}
                    aria-label={`${item.title} 제외`}
                    className="text-hb-text-muted hover:text-red-600 font-bold px-1 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation]"
                  >
                    ×
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {/* 3. 성함 / 연락처 / 비밀번호 입력 (필수 입력) */}
      {!isNotice ? (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 sm:gap-4">
          <div>
            <label htmlFor="uf-name" className="hb-label">
              성함 / 상호명 <span className="text-hb-brand-text">*</span>
            </label>
            <input
              id="uf-name"
              type="text"
              autoComplete="name"
              value={name}
              aria-invalid={Boolean(fieldErrors.name) || undefined}
              aria-describedby={fieldErrors.name ? "uf-name-error" : undefined}
              onChange={(e) => {
                setName(e.target.value);
                if (fieldErrors.name)
                  setFieldErrors((p) => ({ ...p, name: "" }));
              }}
              placeholder="홍길동 / 한밭식당"
              className={`hb-input mt-1.5 h-12 text-hb-base font-medium rounded-xl ${
                fieldErrors.name ? "border-red-500 ring-1 ring-red-500" : ""
              }`}
            />
            {fieldErrors.name && (
              <p
                id="uf-name-error"
                role="alert"
                className="mt-1 text-hb-xs font-semibold text-red-600"
              >
                {fieldErrors.name}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="uf-phone" className="hb-label">
              연락처 <span className="text-hb-brand-text">*</span>
            </label>
            <input
              id="uf-phone"
              type="tel"
              inputMode="numeric"
              autoComplete="tel"
              value={phone}
              aria-invalid={Boolean(fieldErrors.phone) || undefined}
              aria-describedby={fieldErrors.phone ? "uf-phone-error" : undefined}
              onChange={(e) => {
                setPhone(formatPhone(e.target.value));
                if (fieldErrors.phone)
                  setFieldErrors((p) => ({ ...p, phone: "" }));
              }}
              placeholder="010-0000-0000"
              className={`hb-input mt-1.5 h-12 text-hb-base font-semibold tabular-nums rounded-xl ${
                fieldErrors.phone ? "border-red-500 ring-1 ring-red-500" : ""
              }`}
            />
            {fieldErrors.phone && (
              <p
                id="uf-phone-error"
                role="alert"
                className="mt-1 text-hb-xs font-semibold text-red-600"
              >
                {fieldErrors.phone}
              </p>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label htmlFor="uf-pw" className="hb-label">
                비밀번호 <span className="text-hb-brand-text">*</span>
              </label>
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="text-hb-xs font-bold text-hb-text-muted hover:text-hb-ink rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation]"
              >
                {showPassword ? "숨기기" : "표시"}
              </button>
            </div>
            <input
              id="uf-pw"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              value={password}
              aria-invalid={Boolean(fieldErrors.password) || undefined}
              aria-describedby={
                fieldErrors.password ? "uf-pw-error" : undefined
              }
              onChange={(e) => {
                setPassword(e.target.value);
                if (fieldErrors.password)
                  setFieldErrors((p) => ({ ...p, password: "" }));
              }}
              placeholder="숫자 4자리 (휴대폰 뒷자리 추천)"
              className={`hb-input mt-1.5 h-12 text-hb-base rounded-xl ${
                fieldErrors.password
                  ? "border-red-500 ring-1 ring-red-500"
                  : ""
              }`}
            />
            {fieldErrors.password && (
              <p
                id="uf-pw-error"
                role="alert"
                className="mt-1 text-hb-xs font-semibold text-red-600"
              >
                {fieldErrors.password}
              </p>
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="uf-name" className="hb-label">
              작성자명
            </label>
            <input
              id="uf-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={STORE.name}
              className="hb-input mt-1.5 h-12 text-hb-base rounded-xl"
            />
          </div>
          <div>
            <label htmlFor="uf-phone" className="hb-label">
              연락처 표시
            </label>
            <input
              id="uf-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(formatPhone(e.target.value))}
              placeholder={STORE.tel}
              className="hb-input mt-1.5 h-12 text-hb-base rounded-xl"
            />
          </div>
        </div>
      )}

      {/* 4. 사진 첨부(최대 3장, 선택) 및 사진 판독 자동입력 */}
      <div className="rounded-2xl border border-hb-border bg-hb-canvas p-4 sm:p-5 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-hb-ink px-2.5 py-1 text-hb-xs font-bold text-white tabular-nums">
              사진 첨부 ({selectedFiles.length}/{MAX_PHOTOS}장 · 선택)
            </span>
            {!isNotice && !isOther && (
              <button
                type="button"
                onClick={() => setShowPhotoGuide((v) => !v)}
                className="text-hb-xs font-bold text-hb-brand-text hover:underline underline-offset-2 inline-flex items-center gap-1 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation]"
              >
                <span>{showPhotoGuide ? "촬영 가이드 접기" : "권장 촬영 가이드 보기"}</span>
                <span className="rounded-md bg-hb-orange/10 border border-hb-orange/25 px-1.5 py-0.5 text-hb-xs font-bold text-hb-brand-text">
                  AI 가이드
                </span>
              </button>
            )}
          </div>

          {!isNotice && (
            <button
              type="button"
              onClick={handleRunGeminiAnalysis}
              disabled={selectedFiles.length === 0 || isAnalyzingPhotos}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-hb-xs sm:text-hb-sm font-bold transition-[background-color,color,transform] active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation] ${
                selectedFiles.length > 0
                  ? "bg-hb-orange text-white hover:bg-hb-orange-hover"
                  : "bg-hb-warm text-hb-text-muted cursor-not-allowed"
              }`}
            >
              <span>
                {isAnalyzingPhotos
                  ? "사진 판독 중..."
                  : selectedFiles.length > 0
                  ? `사진 ${selectedFiles.length}장 AI 자동입력`
                  : "사진 첨부 시 AI 자동입력"}
              </span>
            </button>
          )}
        </div>

        {/* 사진 썸네일 + 추가 버튼 */}
        <div className="flex flex-wrap items-center gap-3">
          {filePreviews.map((preview, idx) => (
            <div
              key={preview}
              className="relative h-16 w-16 overflow-hidden rounded-xl border border-hb-border bg-white shrink-0"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={preview}
                alt={`첨부 사진 ${idx + 1}`}
                className="h-full w-full object-cover"
              />
              <span className="absolute left-1 bottom-1 rounded bg-black/70 px-1.5 text-hb-xs font-bold text-white tabular-nums">
                #{idx + 1}
              </span>
              <button
                type="button"
                onClick={() => handleRemoveFile(idx)}
                aria-label="첨부 사진 삭제"
                className="absolute right-1 top-1 grid h-5 w-5 place-items-center rounded-full bg-black/75 text-white hover:bg-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white [touch-action:manipulation]"
              >
                <Icon d={ICON.close} className="h-3 w-3" />
              </button>
            </div>
          ))}

          {selectedFiles.length < MAX_PHOTOS && (
            <label className="flex h-16 w-28 cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-hb-border-strong bg-white text-hb-xs font-bold text-hb-ink hover:border-hb-ink hover:bg-hb-warm transition-colors shrink-0 focus-within:ring-2 focus-within:ring-hb-ink [touch-action:manipulation]">
              <Icon d={ICON.camera} className="h-4 w-4 text-hb-brand-text" />
              <span>+ 사진 추가</span>
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={handleFileChange}
                className="sr-only"
              />
            </label>
          )}

          <p className="text-hb-xs sm:text-hb-sm text-hb-text-secondary leading-snug flex-1 min-w-[200px]">
            {selectedFiles.length === 0
              ? "제품 전면 또는 모델명 스티커 사진을 첨부하시면 더 정확한 견적을 안내해 드립니다. (생략 가능)"
              : "우측 [AI 자동입력] 버튼을 누르면 사진에서 품목과 모델명을 읽어옵니다."}
          </p>
        </div>

        {/* 접이식 권장 촬영 가이드 */}
        {!isNotice && !isOther && showPhotoGuide && (
          <div className="overflow-hidden rounded-xl border border-hb-border bg-white shadow-2xs">
            <div className="relative w-full overflow-hidden bg-hb-canvas border-b border-hb-border">
              <SafeImg
                src={photoGuide.image}
                alt={`${inquiryType} 권장 촬영 가이드`}
                className="w-full max-h-[220px] object-contain block mx-auto"
              />
            </div>
            <ol className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-hb-border bg-white text-hb-xs">
              {photoGuide.steps.map((g) => (
                <li key={g.step} className="flex items-start gap-2 p-3.5">
                  <span className="shrink-0 rounded-md bg-hb-ink px-1.5 py-0.5 text-hb-xs font-bold text-white tabular-nums">
                    {g.step}
                  </span>
                  <div>
                    <strong className="font-bold text-hb-ink block">
                      {g.title}
                    </strong>
                    <span className="text-hb-text-secondary">{g.desc}</span>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        )}

        {/* 사진 판독 결과 요약, 기존 입력값 충돌 시 선택 반영 패널, 후속 질문 칩 */}
        {aiResult && (
          <div className="rounded-xl border border-hb-ink/20 bg-white p-3.5 space-y-3 text-hb-sm shadow-2xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-hb-ink">
                판독 요약: {aiResult.summaryNote}
              </span>
              <span className="text-hb-xs text-hb-text-muted">
                아래 입력칸에서 수정 가능합니다
              </span>
            </div>

            {pendingConflicts && (
              <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 space-y-2 text-amber-950">
                <div className="flex items-center justify-between">
                  <strong className="text-hb-xs">
                    기존 입력 내용을 유지했습니다. 필요한 항목만 선택해 반영하세요.
                  </strong>
                  <button
                    type="button"
                    onClick={() => setPendingConflicts(null)}
                    className="text-hb-xs font-bold underline rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation]"
                  >
                    닫기
                  </button>
                </div>

                {pendingConflicts.title && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded bg-white px-3 py-2 border border-amber-200">
                    <span className="truncate">
                      판독된 제목: <strong>{pendingConflicts.title}</strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setTitle(pendingConflicts.title!);
                        setPendingConflicts((prev) =>
                          prev ? { ...prev, title: undefined } : null
                        );
                      }}
                      className="rounded bg-hb-ink px-2.5 py-1 text-hb-xs font-bold text-white [touch-action:manipulation]"
                    >
                      이 제목 적용
                    </button>
                  </div>
                )}

                {pendingConflicts.model && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded bg-white px-3 py-2 border border-amber-200">
                    <span>
                      판독된 모델명:{" "}
                      <strong className="font-mono">
                        {pendingConflicts.model}
                      </strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setModel(pendingConflicts.model!);
                        setPendingConflicts((prev) =>
                          prev ? { ...prev, model: undefined } : null
                        );
                      }}
                      className="rounded bg-hb-ink px-2.5 py-1 text-hb-xs font-bold text-white [touch-action:manipulation]"
                    >
                      이 모델명 적용
                    </button>
                  </div>
                )}

                {pendingConflicts.description && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded bg-white px-3 py-2 border border-amber-200">
                    <span>사진에서 확인된 품목 요약 내용이 있습니다.</span>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setDescription(
                            (prev) =>
                              `${prev.trim()}\n\n${pendingConflicts.description}`
                          );
                          setPendingConflicts((prev) =>
                            prev ? { ...prev, description: undefined } : null
                          );
                        }}
                        className="rounded border border-hb-ink bg-white px-2.5 py-1 text-hb-xs font-bold text-hb-ink [touch-action:manipulation]"
                      >
                        내 글 아래에 추가
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setDescription(pendingConflicts.description!);
                          setPendingConflicts((prev) =>
                            prev ? { ...prev, description: undefined } : null
                          );
                        }}
                        className="rounded bg-hb-ink px-2.5 py-1 text-hb-xs font-bold text-white [touch-action:manipulation]"
                      >
                        이 내용으로 교체
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {aiResult.extractedFacts.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {aiResult.extractedFacts.map((fact, idx) => (
                  <span
                    key={fact.label + idx}
                    className="inline-flex items-center gap-1 rounded-lg border border-hb-border bg-hb-canvas px-2.5 py-1 text-hb-xs"
                  >
                    <strong className="text-hb-ink">{fact.label}:</strong>
                    <span className="text-hb-text-secondary">{fact.value}</span>
                  </span>
                ))}
              </div>
            )}

            {aiResult.followUpQuestions.length > 0 && (
              <div className="space-y-1.5 pt-1">
                <span className="block text-hb-xs font-bold text-hb-brand-text">
                  추가 확인 항목 (클릭 시 본문에 입력 줄 추가):
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {aiResult.followUpQuestions.map((q, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => appendFollowUpQuestionLine(q)}
                      className="rounded-lg border border-hb-orange/25 bg-hb-orange/5 px-2.5 py-1 text-left text-hb-xs font-bold text-hb-brand-text hover:bg-hb-orange/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation]"
                    >
                      + {q}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* 5. 상담 유형별 맞춤 입력란 */}
      <div className="space-y-4">
        {/* [대량·업소용 상담] 전용 구조화 입력 블록 (중첩 테두리 박스 해체) */}
        {!isNotice && isBulk && (
          <div className="rounded-2xl bg-hb-canvas border border-hb-border p-4 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-1">
              <strong className="text-hb-base font-bold text-hb-ink">
                업소용 · 창업 설비 체크 사항 (선택 입력)
              </strong>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div>
                <label className="hb-label">
                  업종 / 용도 (선택)
                </label>
                <input
                  type="text"
                  value={businessType}
                  onChange={(e) => setBusinessType(e.target.value)}
                  placeholder="예: 식당 오픈, 카페, 폐업정리"
                  className="hb-input mt-1.5 h-11 sm:h-12 text-hb-base"
                />
              </div>
              <div>
                <label className="hb-label">
                  매장 전기 규격 (선택)
                </label>
                <select
                  value={electricalPhase}
                  onChange={(e) => setElectricalPhase(e.target.value)}
                  className="hb-input mt-1.5 h-11 sm:h-12 text-hb-base font-semibold"
                >
                  <option value="모름/미확인">모름 (상담/현장 확인)</option>
                  <option value="단상 220V">단상 220V (일반 상가)</option>
                  <option value="삼상 380V">삼상 380V (대형 주방/동력)</option>
                </select>
              </div>
              <div>
                <label className="hb-label">
                  승압 필요 여부 (선택)
                </label>
                <select
                  value={voltageUpgrade}
                  onChange={(e) => setVoltageUpgrade(e.target.value)}
                  className="hb-input mt-1.5 h-11 sm:h-12 text-hb-base font-semibold"
                >
                  <option value="모름·현장 확인 필요">
                    모름 (현장 확인 필요)
                  </option>
                  <option value="불필요">불필요 (기존 전력 충분)</option>
                  <option value="필요">필요 (승압 예정/상담 희망)</option>
                </select>
              </div>
            </div>

            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="hb-label">
                  필요 장비 종류 및 희망 수량
                </span>
                <button
                  type="button"
                  onClick={() => addBulkEquipmentRow("")}
                  className="text-hb-sm font-bold text-hb-brand-text underline rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation]"
                >
                  + 장비 줄 추가
                </button>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {QUICK_BULK_EQUIPMENT_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => {
                      const emptyIdx = bulkItems.findIndex(
                        (it) => !it.category.trim()
                      );
                      if (emptyIdx >= 0) {
                        updateBulkItem(
                          bulkItems[emptyIdx].id,
                          "category",
                          preset
                        );
                      } else {
                        addBulkEquipmentRow(preset);
                      }
                    }}
                    className="rounded-lg border border-hb-border bg-white px-3 py-1.5 text-hb-sm font-bold text-hb-ink hover:border-hb-ink transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation]"
                  >
                    + {preset}
                  </button>
                ))}
              </div>

              <div className="space-y-2">
                {bulkItems.map((item, idx) => (
                  <div
                    key={item.id}
                    className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center bg-white p-2.5 rounded-xl border border-hb-border shadow-2xs"
                  >
                    <div className="sm:col-span-5">
                      <input
                        type="text"
                        value={item.category}
                        onChange={(e) =>
                          updateBulkItem(item.id, "category", e.target.value)
                        }
                        placeholder={`품목 ${idx + 1} (예: 45박스 냉장고, 제빙기)`}
                        className="hb-input h-[46px] text-hb-base"
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <input
                        type="text"
                        value={item.requestedQuantity}
                        onChange={(e) =>
                          updateBulkItem(
                            item.id,
                            "requestedQuantity",
                            e.target.value
                          )
                        }
                        placeholder="희망 수량 (예: 1대)"
                        className="hb-input h-[46px] text-hb-base"
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <input
                        type="text"
                        value={item.modelNumber}
                        onChange={(e) =>
                          updateBulkItem(item.id, "modelNumber", e.target.value)
                        }
                        placeholder="모델·규격 (선택)"
                        className="hb-input h-11 text-hb-base sm:text-hb-sm font-mono"
                      />
                    </div>
                    <div className="sm:col-span-1 text-right">
                      <button
                        type="button"
                        onClick={() => removeBulkItem(item.id)}
                        className="text-hb-sm font-bold text-red-600 px-2 py-1 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation]"
                      >
                        삭제
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="hb-label">
                  설치 공간 · 급배수 · 가스 메모 (선택)
                </label>
                <input
                  type="text"
                  value={spaceAndUtilities}
                  onChange={(e) => setSpaceAndUtilities(e.target.value)}
                  placeholder="예: 1층 주방 급배수 완비 / 환기 후드 있음"
                  className="hb-input mt-1.5 h-11 sm:h-12 text-hb-base"
                />
              </div>
              <div>
                <label className="hb-label">
                  반입 동선(층수) 및 기존 기기 철거 여부 (선택)
                </label>
                <input
                  type="text"
                  value={accessAndRemoval}
                  onChange={(e) => setAccessAndRemoval(e.target.value)}
                  placeholder="예: 1층 진입 가능, 기존 냉장고 1대 철거 희망"
                  className="hb-input mt-1.5 h-11 sm:h-12 text-hb-base"
                />
              </div>
            </div>
          </div>
        )}

        {/* [내 물건 팔기(매입)] 간소화 전용 레이아웃 (복잡한 중복 입력·세트 강제 제거) */}
        {!isNotice && isSell ? (
          <div className="space-y-3.5 sm:space-y-4">
            {/* 1. 제품 종류 및 처분 품목명 (한눈에 이해되는 단일 행) */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5">
              <div className="sm:col-span-4">
                <label htmlFor="uf-cat" className="hb-label">
                  제품 종류 <span className="text-hb-brand-text">*</span>
                </label>
                <select
                  id="uf-cat"
                  value={applianceCategory}
                  onChange={(e) => setApplianceCategory(e.target.value)}
                  className="hb-input mt-1.5 h-11 sm:h-12 text-hb-base font-semibold"
                >
                  {PRODUCT_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-8">
                <label htmlFor="uf-title" className="hb-label">
                  처분 품목 / 대략적인 모델명 <span className="text-hb-brand-text">*</span>
                </label>
                <input
                  id="uf-title"
                  type="text"
                  value={title}
                  aria-invalid={Boolean(fieldErrors.title) || undefined}
                  aria-describedby={
                    fieldErrors.title ? "uf-title-error" : undefined
                  }
                  onChange={(e) => {
                    setTitle(e.target.value);
                    if (fieldErrors.title)
                      setFieldErrors((p) => ({ ...p, title: "" }));
                  }}
                  placeholder="예: 삼성 지펠 4도어 냉장고 / LG 트롬 드럼세탁기"
                  className={`hb-input mt-1.5 h-11 sm:h-12 text-hb-base font-semibold ${
                    fieldErrors.title ? "border-red-500 ring-1 ring-red-500" : ""
                  }`}
                />
                {fieldErrors.title && (
                  <p
                    id="uf-title-error"
                    role="alert"
                    className="mt-1 text-hb-xs font-semibold text-red-600"
                  >
                    {fieldErrors.title}
                  </p>
                )}
              </div>
            </div>

            {/* 품목별 필독 안내 바 */}
            <CategoryNoticeGuideBanner
              category={applianceCategory}
              variant="inline"
              className="mt-1"
            />

            {/* 2. 방문 수거 지역 & 희망 일정/층수 */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label htmlFor="uf-region" className="hb-label">
                  방문 수거 지역 (구/동 단위) <span className="text-hb-brand-text">*</span>
                </label>
                <input
                  id="uf-region"
                  type="text"
                  value={region}
                  aria-invalid={Boolean(fieldErrors.region) || undefined}
                  aria-describedby={
                    fieldErrors.region ? "uf-region-error" : undefined
                  }
                  onChange={(e) => {
                    setRegion(e.target.value);
                    if (fieldErrors.region)
                      setFieldErrors((p) => ({ ...p, region: "" }));
                  }}
                  placeholder="예: 대전 중구 중촌동 / 유성구 봉명동"
                  className={`hb-input mt-1.5 h-11 sm:h-12 text-hb-base ${
                    fieldErrors.region ? "border-red-500 ring-1 ring-red-500" : ""
                  }`}
                />
                {fieldErrors.region && (
                  <p
                    id="uf-region-error"
                    role="alert"
                    className="mt-1 text-hb-xs font-semibold text-red-600"
                  >
                    {fieldErrors.region}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="uf-schedule" className="hb-label">
                  희망 수거 일정 · 층수 <span className="font-normal text-hb-text-muted">(선택)</span>
                </label>
                <input
                  id="uf-schedule"
                  type="text"
                  value={schedule}
                  onChange={(e) => setSchedule(e.target.value)}
                  placeholder="예: 이번 주 금요일 오후 / 1층 또는 엘리베이터 있음"
                  className="hb-input mt-1.5 h-11 sm:h-12 text-hb-base"
                />
              </div>
            </div>

            {/* 3. 상태 및 연식 (중첩 보더 제거 + 모바일 iOS 16px 자동 줌 방지) */}
            <div className="rounded-2xl bg-hb-canvas border border-hb-border p-4">
              <span className="text-hb-sm font-bold text-hb-ink block mb-2.5">
                제품 상태 및 연식 <span className="font-normal text-hb-text-muted">(선택 사항 · 잘 모르시면 비워두셔도 됩니다)</span>
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label htmlFor="uf-op" className="text-hb-xs font-bold text-hb-text-muted block mb-1">
                    작동 상태
                  </label>
                  <select
                    id="uf-op"
                    value={operatingStatus}
                    onChange={(e) => setOperatingStatus(e.target.value)}
                    className="hb-input h-11 text-hb-base sm:text-hb-sm font-medium bg-white"
                  >
                    <option value="정상 작동 확인됨">정상 작동 (냉기/세탁 이상 없음)</option>
                    <option value="작동 상태 미확인 (상담 시 안내)">미확인 (기사님 방문 시 점검)</option>
                    <option value="일부 점검 필요">일부 점검 필요 (소음/약함 등)</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="uf-mfg" className="text-hb-xs font-bold text-hb-text-muted block mb-1">
                    제조년월 / 연식
                  </label>
                  <input
                    id="uf-mfg"
                    type="text"
                    value={manufacturingDate}
                    onChange={(e) => setManufacturingDate(e.target.value)}
                    placeholder="예: 2021년식 / 미확인"
                    className="hb-input h-11 text-hb-base sm:text-hb-sm bg-white"
                  />
                </div>

                <div>
                  <label htmlFor="uf-model" className="text-hb-xs font-bold text-hb-text-muted block mb-1">
                    상세 모델 코드
                  </label>
                  <input
                    id="uf-model"
                    type="text"
                    value={model}
                    onChange={(e) => setModel(e.target.value)}
                    placeholder="명판 스티커 코드 (선택)"
                    className="hb-input h-11 font-mono text-hb-base sm:text-hb-sm bg-white"
                  />
                </div>
              </div>
            </div>

            {/* 4. 추가 메모 (선택 입력) */}
            <div>
              <label htmlFor="uf-desc" className="hb-label">
                추가 메모 및 요청사항 <span className="font-normal text-hb-text-muted">(선택)</span>
              </label>
              <textarea
                id="uf-desc"
                rows={3}
                value={description}
                onChange={(e) => {
                  setDescription(e.target.value);
                  if (fieldErrors.description)
                    setFieldErrors((p) => ({ ...p, description: "" }));
                }}
                placeholder="흠집 여부, 이전 설치 여부, 사다리차 필요 여부 등 전하고 싶으신 말씀을 편하게 남겨주세요. (비워두셔도 정상 접수됩니다)"
                className="hb-input mt-1.5 py-3 text-hb-base resize-y leading-relaxed"
              />
            </div>
          </div>
        ) : (
          /* 구매 문의, 대량·업소용, 기타 문의일 때의 기본 레이아웃 */
          <div className="space-y-4">
            {!isNotice && !isOther && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 sm:gap-4">
                <div>
                  <label htmlFor="uf-cat" className="hb-label">
                    제품 종류
                  </label>
                  <select
                    id="uf-cat"
                    value={applianceCategory}
                    onChange={(e) => setApplianceCategory(e.target.value)}
                    className="hb-input mt-1.5 h-11 sm:h-12 text-hb-base font-semibold"
                  >
                    {PRODUCT_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="uf-region" className="hb-label">
                    설치/현장 지역 (선택)
                  </label>
                  <input
                    id="uf-region"
                    type="text"
                    value={region}
                    onChange={(e) => {
                      setRegion(e.target.value);
                      if (fieldErrors.region)
                        setFieldErrors((p) => ({ ...p, region: "" }));
                    }}
                    placeholder="예: 대전 서구 둔산동"
                    className="hb-input mt-1.5 h-11 sm:h-12 text-hb-base"
                  />
                </div>

                <div>
                  <label htmlFor="uf-schedule" className="hb-label">
                    희망 일정 · 층수(엘리베이터)
                  </label>
                  <input
                    id="uf-schedule"
                    type="text"
                    value={schedule}
                    onChange={(e) => setSchedule(e.target.value)}
                    placeholder="예: 금요일 오후 / 1층 상가"
                    className="hb-input mt-1.5 h-11 sm:h-12 text-hb-base"
                  />
                </div>
              </div>
            )}

            {!isNotice && !isOther && (
              <CategoryNoticeGuideBanner
                category={applianceCategory}
                variant="inline"
                className="mt-2"
              />
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 sm:gap-4">
              <div
                className={
                  isNotice || isOther ? "sm:col-span-3" : "sm:col-span-2"
                }
              >
                <label htmlFor="uf-title" className="hb-label">
                  {isNotice
                    ? "공지 제목 *"
                    : isBulk
                    ? "업소용·창업 상담 제목 *"
                    : "문의 품목 / 제목 *"}
                </label>
                <input
                  id="uf-title"
                  type="text"
                  value={title}
                  aria-invalid={Boolean(fieldErrors.title) || undefined}
                  aria-describedby={
                    fieldErrors.title ? "uf-title-error" : undefined
                  }
                  onChange={(e) => {
                    setTitle(e.target.value);
                    if (fieldErrors.title)
                      setFieldErrors((p) => ({ ...p, title: "" }));
                  }}
                  placeholder={
                    isBulk
                      ? "예: 식당 오픈용 45박스 냉장고·제빙기·세척기 견적 문의"
                      : isOther
                      ? "문의하실 제목을 입력해 주세요"
                      : "예: 캐리어 벽걸이 냉난방기 9평형 재고·설치 문의"
                  }
                  className={`hb-input mt-1.5 h-11 sm:h-12 text-hb-base font-semibold ${
                    fieldErrors.title ? "border-red-500 ring-1 ring-red-500" : ""
                  }`}
                />
                {fieldErrors.title && (
                  <p
                    id="uf-title-error"
                    role="alert"
                    className="mt-1 text-hb-xs font-semibold text-red-600"
                  >
                    {fieldErrors.title}
                  </p>
                )}
              </div>

              {!isNotice && !isOther && (
                <div>
                  <label htmlFor="uf-model" className="hb-label">
                    모델명{" "}
                    <span className="font-normal text-hb-text-muted">(선택)</span>
                  </label>
                  <input
                    id="uf-model"
                    type="text"
                    value={model}
                    onChange={(e) => setModel(e.target.value)}
                    placeholder="스티커 모델명 확인 시 입력"
                    className="hb-input mt-1.5 h-11 sm:h-12 font-mono text-hb-base"
                  />
                </div>
              )}
            </div>

            <div>
              <label htmlFor="uf-desc" className="hb-label">
                {isNotice ? "공지 본문 내용 *" : "상세 문의 내용 *"}
              </label>
              <textarea
                id="uf-desc"
                rows={bundleApplied || isBulk ? 5 : 4}
                value={description}
                aria-invalid={Boolean(fieldErrors.description) || undefined}
                aria-describedby={
                  fieldErrors.description ? "uf-desc-error" : undefined
                }
                onChange={(e) => {
                  setDescription(e.target.value);
                  if (fieldErrors.description)
                    setFieldErrors((p) => ({ ...p, description: "" }));
                }}
                placeholder={
                  isBulk
                    ? "예: 대전 서구 둔산동 1층 식당 오픈 준비 중입니다. 중고 업소용 냉장고와 제빙기 세트 견적 부탁드립니다."
                    : "예: 대전 서구 둔산동 1층 상가입니다. 배송 및 기본 설치 포함 견적이 궁금합니다."
                }
                className={`hb-input mt-1.5 py-3.5 text-hb-base resize-y leading-relaxed ${
                  fieldErrors.description
                    ? "border-red-500 ring-1 ring-red-500"
                    : ""
                }`}
              />
              {fieldErrors.description && (
                <p
                  id="uf-desc-error"
                  role="alert"
                  className="mt-1 text-hb-xs font-semibold text-red-600"
                >
                  {fieldErrors.description}
                </p>
              )}
            </div>
          </div>
        )}
      </div>

      {/* 6. 하단 개인정보 동의 및 대형 제출 버튼 (높이 56px~60px, 글자 17px~18px) */}
      <div className="pt-4 border-t border-hb-border space-y-4">
        {!isNotice && (
          <div>
            <label className="flex cursor-pointer items-center gap-2.5 text-hb-base text-hb-text-secondary">
              <input
                type="checkbox"
                checked={agreed}
                aria-invalid={Boolean(fieldErrors.agreed) || undefined}
                aria-describedby={
                  fieldErrors.agreed ? "uf-agreed-error" : undefined
                }
                onChange={(e) => {
                  setAgreed(e.target.checked);
                  if (fieldErrors.agreed)
                    setFieldErrors((p) => ({ ...p, agreed: "" }));
                }}
                className="h-5 w-5 shrink-0 accent-hb-ink"
              />
              <span>
                상담·견적 안내를 위한{" "}
                <Link
                  href="/privacy"
                  target="_blank"
                  className="font-bold text-hb-ink underline underline-offset-2 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink"
                >
                  개인정보 수집·이용
                </Link>
                에 동의합니다. <span className="text-hb-brand-text">*</span>
              </span>
            </label>
            {fieldErrors.agreed && (
              <p
                id="uf-agreed-error"
                role="alert"
                className="mt-1 text-hb-xs font-semibold text-red-600"
              >
                {fieldErrors.agreed}
              </p>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          {!isNotice && (
            <a
              href={smsHref(STORE.mobile, smsBodyDraft)}
              onClick={() =>
                trackEvent("click_sms_consult", {
                  location: "inquiry_form_bottom",
                  inquiry_type: inquiryType,
                })
              }
              className="hb-btn-outline h-12 sm:h-[52px] px-5 text-hb-base font-bold sm:col-span-5 whitespace-nowrap [touch-action:manipulation]"
            >
              <Icon d={ICON.chat} className="h-4 w-4 text-hb-brand-text" />
              <span>문자로 사진 보내기</span>
            </a>
          )}
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              disabled={isBusy}
              className="hb-btn-outline h-12 sm:h-[52px] px-6 text-hb-base font-bold sm:col-span-3 [touch-action:manipulation]"
            >
              취소
            </button>
          )}
          <button
            type="submit"
            disabled={isBusy}
            className={`${
              isSell || isNotice ? "hb-btn-accent" : "hb-btn-primary"
            } h-12 sm:h-[52px] px-7 text-hb-base font-bold shadow-card whitespace-nowrap cursor-pointer [touch-action:manipulation] ${
              isNotice
                ? onCancel
                  ? "sm:col-span-9"
                  : "sm:col-span-12"
                : onCancel
                ? "sm:col-span-4"
                : "sm:col-span-7"
            }`}
          >
            {phase === "validating"
              ? "입력 확인 중..."
              : phase === "submitting"
              ? "접수 중..."
              : phase === "retrying"
              ? "재시도 중..."
              : isNotice
              ? "공지사항 등록하기"
              : isSell
              ? "무료 매입 견적 신청하기"
              : isBulk
              ? "업소용·창업 상담 신청하기"
              : bundleApplied
              ? "묶음 견적 신청하기"
              : "구매 상담 신청하기"}
          </button>
        </div>
      </div>

      {phase === "error" && submitErrorMsg && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-4 text-hb-sm text-red-800 flex flex-wrap items-center justify-between gap-2"
        >
          <span className="font-bold">{submitErrorMsg}</span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => executeSubmit(true)}
              className="rounded-lg bg-red-600 px-3.5 py-2 text-hb-sm font-bold text-white hover:bg-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-700 [touch-action:manipulation]"
            >
              그대로 재시도
            </button>
            <a
              href={smsHref(STORE.mobile, smsBodyDraft)}
              className="rounded-lg border border-red-300 bg-white px-3.5 py-2 text-hb-sm font-bold text-red-700 hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-700 [touch-action:manipulation]"
            >
              문자({STORE.mobile}) 문의
            </a>
          </div>
        </div>
      )}
    </form>
  );
}