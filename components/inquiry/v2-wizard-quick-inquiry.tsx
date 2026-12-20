// 파일 경로: components/inquiry/v2-wizard-quick-inquiry.tsx
"use client";

import React, { useCallback, useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import {
  formatPhone,
  clearQuoteBasket,
  formatQuoteBasketSummary,
  formatStructuredInquiryDescription,
  getQuoteBasket,
  type ExtractedFactItem,
  INQUIRY_TYPES,
  isValidPhone,
  PRODUCT_CATEGORIES,
  smsHref,
  STORE,
  telHref,
  trackEvent,
  type InquiryTypeValue,
} from "../../lib/site";
import { SafeImg, useQuoteBasket } from "../../lib/ui";
import { Icon, ICON } from "../../lib/icons";
import {
  analyzeInquiryPhotos,
  dispatchTelegramFallback,
  INQUIRY_PHOTO_GUIDES,
  MAX_INQUIRY_PHOTOS,
  postInquirySubmission,
  uploadInquiryAttachmentsViaSignedUrl,
} from "../../lib/inquiry-client";
import { InquiryPhotoGuideModal } from "./inquiry-photo-guide-modal";
import { type LinkedProductContext } from "./unified-inquiry-form";
import { useInquiryAttachments } from "./use-inquiry-attachments";
import {
  SELL_MANUFACTURE_YEAR_CHIPS,
  WIZARD_OTHER_CATEGORY,
  WIZARD_PRIMARY_CATEGORIES,
  WIZARD_QUICK_REGIONS,
  applyQuickRegion,
  buildSellModelYearSummaryLines,
  evaluateSellNameplateStatus,
  getCategoryMeta,
  getInquiryTypeMeta,
  getNameplateLocationGuide,
  getStep1PrimaryCta,
  getStep3Readiness,
  getWizardDisplayStep,
  getWizardPreviousStep,
  getWizardProgressPercent,
  getWizardStepCount,
  type WizardStep,
} from "../../lib/purchase-wizard";

const WIZARD_ENV_CHIPS: Record<InquiryTypeValue, readonly string[]> = {
  "구매 문의": [
    "1층 / 엘리베이터 있음",
    "2층 이상 계단",
    "기존 가전 동시수거(보상매입)",
    "이번 주 내 배송 희망",
  ],
  "내 물건 팔기": [
    "정상 작동 확인됨",
    "1층 / 엘리베이터 있음",
    "매장·원룸 일괄 정리",
    "빠른 방문수거 희망",
  ],
  "대량·업소용 상담": [
    "식당·카페 오픈 세팅",
    "단상 220V",
    "삼상 380V",
    "전자세금계산서 발행",
    "폐업 설비 일괄철거·매입",
  ],
  "기타 문의": ["A/S 보증 문의", "배송 일정 문의", "세금계산서·결제 문의"],
};

const INQUIRY_TYPE_JELLY_ICON: Record<InquiryTypeValue, string> = {
  "구매 문의": "/images/icons/inquiry-jelly-buy.webp",
  "내 물건 팔기": "/images/icons/inquiry-jelly-sell.webp",
  "대량·업소용 상담": "/images/icons/inquiry-jelly-bulk.webp",
  "기타 문의": "/images/icons/inquiry-jelly-etc.webp",
};

function InquiryTypeTileIcon({ type }: { type: InquiryTypeValue }) {
  return (
    <span
      aria-hidden="true"
      className="relative flex h-16 w-16 sm:h-[72px] sm:w-[72px] shrink-0 items-center justify-center transition-transform duration-200 ease-out group-hover:scale-110 group-hover:-translate-y-0.5"
    >
      <SafeImg
        src={INQUIRY_TYPE_JELLY_ICON[type]}
        alt=""
        width={72}
        height={72}
        decoding="async"
        className="h-full w-full object-contain drop-shadow-sm select-none pointer-events-none"
      />
    </span>
  );
}

const CATEGORY_JELLY_ICON: Record<string, string> = {
  "에어컨/냉난방기": "/images/icons/cat-jelly-aircon.webp",
  냉장고: "/images/icons/cat-jelly-fridge.webp",
  "세탁기/건조기": "/images/icons/cat-jelly-washer.webp",
  업소용기기: "/images/icons/cat-jelly-commercial.webp",
  기타: "/images/icons/cat-jelly-etc.webp",
};

function CategoryJellyIcon({
  category,
  size = "lg",
}: {
  category: string;
  size?: "sm" | "lg";
}) {
  const src = CATEGORY_JELLY_ICON[category] || CATEGORY_JELLY_ICON["기타"];
  const dim =
    size === "sm"
      ? "h-10 w-10 sm:h-11 sm:w-11"
      : "h-16 w-16 sm:h-[72px] sm:w-[72px]";
  const px = size === "sm" ? 44 : 72;
  return (
    <span
      aria-hidden="true"
      className={`relative flex ${dim} shrink-0 items-center justify-center transition-transform duration-200 ease-out group-hover:scale-110 group-hover:-translate-y-0.5`}
    >
      <SafeImg
        src={src}
        alt=""
        width={px}
        height={px}
        decoding="async"
        className="h-full w-full object-contain drop-shadow-sm select-none pointer-events-none"
      />
    </span>
  );
}

export function V2InquirySectionWithWizard({
  defaultType = "구매 문의",
  fixedType,
  hideTypeSelector = false,
  linkedProduct = null,
  variant = "card",
  onSuccess,
}: {
  defaultType?: InquiryTypeValue;
  fixedType?: InquiryTypeValue;
  hideTypeSelector?: boolean;
  linkedProduct?: LinkedProductContext | null;
  variant?: "card" | "embedded";
  onSuccess?: () => void;
}) {
  const uid = useId();
  const initialType = fixedType || defaultType;
  const hasTypeStep =
    !hideTypeSelector &&
    !fixedType &&
    !linkedProduct?.productTitle &&
    !linkedProduct?.useBundle;
  const initialStep: WizardStep = hasTypeStep ? 0 : 1;
  const [step, setStep] = useState<WizardStep>(initialStep);
  const [inquiryType, setInquiryType] = useState<InquiryTypeValue>(initialType);
  const [selectedCategories, setSelectedCategories] = useState<string[]>(
    linkedProduct?.category ? [linkedProduct.category] : []
  );
  const [selectedChips, setSelectedChips] = useState<string[]>([]);
  const [region, setRegion] = useState("");
  const initialMemo = linkedProduct?.productTitle
    ? linkedProduct.modelName
      ? `${linkedProduct.productTitle} (${linkedProduct.modelName})`
      : linkedProduct.productTitle
    : linkedProduct?.modelName
    ? `모델명: ${linkedProduct.modelName}`
    : "";
  const [memo, setMemo] = useState(
    linkedProduct?.envNote
      ? initialMemo
        ? `[선택한 설치조건: ${linkedProduct.envNote}]\n${initialMemo}`
        : `[선택한 설치조건: ${linkedProduct.envNote}]`
      : initialMemo
  );
  const [analyzingAi, setAnalyzingAi] = useState(false);
  const basketItems = useQuoteBasket();
  const [bundleApplied, setBundleApplied] = useState(false);
  const [aiResult, setAiResult] = useState<{
    applianceCategory?: string;
    title?: string;
    modelNumber?: string;
    manufacturingDate?: string;
    safetyLabelReadability?: string;
    conditionGrade?: string;
    summaryNote?: string;
    extractedFacts?: ExtractedFactItem[];
    missingInfo?: string[];
    followUpQuestions?: string[];
  } | null>(null);
  const [manualYear, setManualYear] = useState("");
  const [manualModel, setManualModel] = useState("");
  const [showManualYearFallback, setShowManualYearFallback] = useState(false);
  const lastAnalyzedFilesKeyRef = useRef("");
  const sellExtraPhotoInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!linkedProduct) return;

    queueMicrotask(() => {
      if (
        linkedProduct.category &&
        (PRODUCT_CATEGORIES as readonly string[]).includes(linkedProduct.category)
      ) {
        setSelectedCategories([linkedProduct.category]);
      }

      if (linkedProduct.useBundle) {
        const items = getQuoteBasket();
        if (items.length > 0) {
          const bundleLines = items
            .map(
              (it, idx) =>
                `${idx + 1}. [${it.category}] ${it.title} (수량: ${it.quantity || 1}대)`
            )
            .join("\n");
          setMemo(
            `[견적함 묶음 문의 - 총 ${items.length}개 품목]\n${bundleLines}`
          );
          const cats = Array.from(
            new Set(items.map((it) => it.category).filter(Boolean))
          );
          if (cats.length > 0) {
            setSelectedCategories(cats);
          }
          setBundleApplied(true);
        }
      } else if (linkedProduct.productTitle) {
        const text = linkedProduct.modelName
          ? `${linkedProduct.productTitle} (${linkedProduct.modelName})`
          : linkedProduct.productTitle;
        setMemo((prev) => {
          if (!prev) return text;
          if (!prev.includes(linkedProduct.productTitle!))
            return `${text}\n${prev}`;
          return prev;
        });
      }

      if (linkedProduct.envNote) {
        const envText = `[선택한 설치조건: ${linkedProduct.envNote}]`;
        setMemo((prev) => {
          if (!prev) return envText;
          if (!prev.includes(linkedProduct.envNote!))
            return `${envText}\n${prev}`;
          return prev;
        });
        setSelectedChips((prev) =>
          prev.includes(linkedProduct.envNote!)
            ? prev
            : [...prev, linkedProduct.envNote!]
        );
      }
    });
  }, [linkedProduct]);

  /* 사진 첨부 상태 (최대 10장) */
  const {
    selectedFiles,
    filePreviews,
    cachedUploadedUrls,
    setCachedUploadedUrls,
    handleFileChange,
    handleRemoveFile,
    clearAttachments,
  } = useInquiryAttachments({
    onFilesAdded: () => setStep1Hint(null),
    onEmptyAfterRemove: () => {
      setAiResult(null);
      lastAnalyzedFilesKeyRef.current = "";
    },
  });

  /* 3단계 연락처 상태 */
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showStep3Extras, setShowStep3Extras] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submittedSuccess, setSubmittedSuccess] = useState(false);
  const [createdInquiryId, setCreatedInquiryId] = useState<string | null>(null);
  const [submittedTitle, setSubmittedTitle] = useState<string>("");

  /* 촬영 참고 가이드 확대 보기 상태 */
  const [zoomGuide, setZoomGuide] = useState(false);
  const guideInfo =
    INQUIRY_PHOTO_GUIDES[inquiryType] || INQUIRY_PHOTO_GUIDES["내 물건 팔기"];

  const [step1Hint, setStep1Hint] = useState<string | null>(null);

  const toggleCategory = (cat: string) => {
    setStep1Hint(null);
    setSelectedCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  };

  const wizardFormRef = useRef<HTMLFormElement | null>(null);

  const navigateStep = (next: 0 | 1 | 2 | 3) => {
    setStep(next);
    const scroller = wizardFormRef.current?.closest(".overflow-y-auto");
    if (scroller instanceof HTMLElement) {
      scroller.scrollTop = 0;
    }
  };

  const goToPhotoStep = () => {
    const targetStep: 2 | 3 = inquiryType === "내 물건 팔기" ? 3 : 2;
    if (selectedCategories.length === 0) {
      if (inquiryType === "내 물건 팔기") {
        if (
          aiResult?.applianceCategory &&
          (PRODUCT_CATEGORIES as readonly string[]).includes(
            aiResult.applianceCategory
          )
        ) {
          setSelectedCategories([aiResult.applianceCategory]);
          setStep1Hint(null);
          navigateStep(targetStep);
          return;
        }
        if (selectedFiles.length > 0) {
          setStep1Hint(null);
          navigateStep(targetStep);
          return;
        }
      }
      const msg =
        inquiryType === "내 물건 팔기"
          ? "사진을 먼저 올리시거나 정리하실 품목을 하나 이상 골라주세요."
          : "상담하실 품목을 하나 이상 골라주세요.";
      setStep1Hint(msg);
      toast.error(msg);
      return;
    }
    setStep1Hint(null);
    navigateStep(targetStep);
  };

  const toggleChip = (chip: string) => {
    setSelectedChips((prev) =>
      prev.includes(chip) ? prev.filter((c) => c !== chip) : [...prev, chip]
    );
  };

  const runAiPhotoAnalyze = useCallback(
    async (options?: { silent?: boolean }) => {
      const silent = Boolean(options?.silent);
      if (selectedFiles.length === 0 || analyzingAi) return;
      setAnalyzingAi(true);
      const toastId = silent
        ? undefined
        : toast.loading(
            "첨부된 사진을 AI가 분석하여 품목과 모델명을 추출 중입니다..."
          );
      try {
        const data = await analyzeInquiryPhotos({
          files: selectedFiles,
          inquiryType,
          userTitle: memo,
          userModel: manualModel.trim() || undefined,
          userDescription: memo,
          userRegion: region,
          fallbackError: "AI 사진 분석에 실패했습니다.",
        });

        setAiResult({
          applianceCategory: data.applianceCategory,
          title: data.title,
          modelNumber: data.modelNumber,
          manufacturingDate: data.sellAnalysis?.manufacturingDate ?? undefined,
          safetyLabelReadability:
            data.sellAnalysis?.safetyLabelReadability ?? undefined,
          conditionGrade: data.conditionGrade ?? undefined,
          summaryNote: data.summaryNote ?? undefined,
          extractedFacts: Array.isArray(data.extractedFacts)
            ? data.extractedFacts
            : [],
          missingInfo: Array.isArray(data.missingInfo) ? data.missingInfo : [],
          followUpQuestions: Array.isArray(data.followUpQuestions)
            ? data.followUpQuestions
            : [],
        });

        if (
          data.applianceCategory &&
          (PRODUCT_CATEGORIES as readonly string[]).includes(
            data.applianceCategory
          )
        ) {
          setSelectedCategories((prev) =>
            prev.includes(data.applianceCategory)
              ? prev
              : [data.applianceCategory, ...prev]
          );
        }

        if (!silent) {
          const aiDetails: string[] = [];
          if (data.title) aiDetails.push(data.title);
          if (data.modelNumber) aiDetails.push(`모델명: ${data.modelNumber}`);
          if (data.summaryNote) aiDetails.push(data.summaryNote);
          if (aiDetails.length > 0) {
            const aiText = `[AI 사진 판독: ${aiDetails.join(" / ")}]`;
            setMemo((prev) => (prev ? `${aiText}\n${prev}` : aiText));
          }
          toast.success(
            "AI 사진 판독 완료! 품목과 상세 정보가 자동으로 채워졌습니다.",
            { id: toastId }
          );
        }
      } catch (err: unknown) {
        if (!silent) {
          toast.error(
            err instanceof Error ? err.message : "AI 사진 분석에 실패했습니다.",
            { id: toastId }
          );
        }
      } finally {
        setAnalyzingAi(false);
      }
    },
    [analyzingAi, inquiryType, manualModel, memo, region, selectedFiles]
  );

  const handleAiPhotoAnalyze = () => {
    void runAiPhotoAnalyze({ silent: false });
  };

  useEffect(() => {
    if (
      inquiryType !== "내 물건 팔기" ||
      selectedFiles.length === 0 ||
      analyzingAi
    ) {
      return;
    }
    const filesKey = selectedFiles
      .map((f) => `${f.name}:${f.size}:${f.lastModified}`)
      .join("|");
    if (filesKey === lastAnalyzedFilesKeyRef.current) return;
    lastAnalyzedFilesKeyRef.current = filesKey;
    void runAiPhotoAnalyze({ silent: true });
  }, [analyzingAi, inquiryType, selectedFiles, runAiPhotoAnalyze]);

  const handleWizardSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    if (inquiryType === "내 물건 팔기" && !region.trim()) {
      toast.error("방문 수거 지역(구·동)을 선택하거나 입력해 주세요.");
      return;
    }
    if (!name.trim()) {
      toast.error("성함 또는 상호명을 입력해 주세요.");
      return;
    }
    if (!isValidPhone(phone)) {
      toast.error("올바른 연락처를 입력해 주세요.");
      return;
    }
    const pwTrimmed = password.trim();
    if (pwTrimmed.length < 4 || pwTrimmed.length > 32) {
      toast.error("글 확인·수정용 비밀번호(4~32자)를 입력해 주세요.");
      return;
    }
    if (!agreed) {
      toast.error("개인정보 수집·이용에 동의해 주세요.");
      return;
    }

    setSubmitting(true);
    try {
      // 1. 사진 업로드 처리 (서버 서명 업로드 URL 발급 및 재시도 캐시 유지)
      let uploadedUrls = cachedUploadedUrls ?? [];
      if (!cachedUploadedUrls && selectedFiles.length > 0) {
        uploadedUrls = await uploadInquiryAttachmentsViaSignedUrl(selectedFiles);
        setCachedUploadedUrls(uploadedUrls);
      }

      // 2. 구조화 본문 생성
      const catSummary =
        selectedCategories.length > 0
          ? selectedCategories.join(" · ")
          : aiResult?.applianceCategory ||
            (inquiryType === "내 물건 팔기"
              ? selectedFiles.length > 0
                ? "사진 참고(미선택)"
                : "방문매입 가전"
              : "상담 품목");
      const autoTitle = `[${inquiryType}] ${catSummary} 견적 신청`;
      const effectivePassword = pwTrimmed;
      const chipLine =
        selectedChips.length > 0
          ? `• 선택 조건: ${selectedChips.join(", ")}`
          : "";
      const modelYearSummary =
        inquiryType === "내 물건 팔기"
          ? buildSellModelYearSummaryLines({
              modelNumber: aiResult?.modelNumber,
              manufacturingDate: aiResult?.manufacturingDate,
              manualModel,
              manualYear,
              safetyLabelReadability: aiResult?.safetyLabelReadability,
              hasPhotos: selectedFiles.length > 0,
            })
          : {
              effectiveModel:
                aiResult?.modelNumber || linkedProduct?.modelName || "",
              effectiveYear: "",
              lines: [] as string[],
            };

      const bodyContent = [
        `• 선택 품목: ${catSummary}`,
        ...modelYearSummary.lines,
        chipLine,
        memo.trim() ? `• 상세 메모: ${memo.trim()}` : "",
      ]
        .filter(Boolean)
        .join("\n");

      const effectiveModelForInquiry =
        modelYearSummary.effectiveModel ||
        aiResult?.modelNumber ||
        linkedProduct?.modelName ||
        undefined;

      const structuredDescription = formatStructuredInquiryDescription({
        inquiryType,
        customerContent: bodyContent,
        applianceCategory: selectedCategories[0],
        region: region.trim() || "대전/충청",
        linkedProductUrl: linkedProduct?.productId
          ? `${STORE.url}/${linkedProduct.productId}`
          : undefined,
        modelNumber: effectiveModelForInquiry,
        aiReference: aiResult
          ? {
              summaryNote:
                aiResult.summaryNote ||
                (aiResult.title ? `[사진 판독] ${aiResult.title}` : "사진 판독 정보"),
              extractedFacts: aiResult.extractedFacts || [],
              missingInfo: aiResult.missingInfo || [],
              followUpQuestions: aiResult.followUpQuestions || [],
            }
          : null,
      });

      const resJson = await postInquirySubmission({
        payload: {
          name: name.trim(),
          phone: phone.trim(),
          password: effectivePassword,
          inquiry_type: inquiryType,
          category: autoTitle,
          region: region.trim() || "대전/충청",
          description: structuredDescription,
          model: effectiveModelForInquiry || null,
          condition_grade: aiResult?.conditionGrade || null,
          images: uploadedUrls,
          is_notice: false,
        },
        fallbackError: "접수 중 오류가 발생했습니다.",
      });

      trackEvent("submit_inquiry_success", {
        inquiry_type: inquiryType,
        has_photos: uploadedUrls.length > 0,
      });

      // 견적함 묶음 불러오기가 실제로 적용된 접수에서만 견적함 비우기
      if (bundleApplied) {
        clearQuoteBasket();
        setBundleApplied(false);
      }

      // 텔레그램 알림 클라이언트 폴백 (서버 즉시 알림 미도달 시)
      const newId = resJson.inquiryId;
      if (!resJson.telegramNotified && newId) {
        dispatchTelegramFallback({
          inquiryId: newId,
          name: name.trim(),
          phone: phone.trim(),
          type: inquiryType,
          title: autoTitle,
        });
      }

      // 메모리 해제 및 완료 상태 전환 (모달 2초 닫힘 전 빈 폼 깜빡임 방지)
      clearAttachments();
      toast.success(
        inquiryType === "내 물건 팔기"
          ? "매입 견적 신청이 정상 접수되었습니다!"
          : "견적 상담 접수가 정상 완료되었습니다!"
      );
      setMemo("");
      setManualYear("");
      setManualModel("");
      setShowManualYearFallback(false);
      lastAnalyzedFilesKeyRef.current = "";
      setPassword("");
      setAgreed(false);
      setCreatedInquiryId(newId ? String(newId) : null);
      setSubmittedTitle(autoTitle);
      setSubmittedSuccess(true);
      onSuccess?.();
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : "접수에 실패했습니다."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const isSell = inquiryType === "내 물건 팔기";
  const totalSteps = getWizardStepCount(isSell, selectedFiles.length, hasTypeStep);
  const displayStep = getWizardDisplayStep(
    step,
    isSell,
    selectedFiles.length,
    hasTypeStep
  );
  const progressPercent = getWizardProgressPercent(
    step,
    isSell,
    selectedFiles.length,
    hasTypeStep
  );
  const previousStep = getWizardPreviousStep(step, isSell, hasTypeStep);
  const selectedTypeMeta = getInquiryTypeMeta(inquiryType);
  const otherCategoryMeta = getCategoryMeta(WIZARD_OTHER_CATEGORY);
  const otherCategoryActive = selectedCategories.includes(WIZARD_OTHER_CATEGORY);
  const step1Cta = getStep1PrimaryCta({
    isSell,
    selectedCategoriesCount: selectedCategories.length,
    selectedFilesCount: selectedFiles.length,
  });
  const step3Readiness = getStep3Readiness({
    name,
    phone,
    password,
    agreed,
    requireRegion: isSell,
    region,
  });
  const nameplateGuide = getNameplateLocationGuide(selectedCategories);
  const sellNameplateStatus = evaluateSellNameplateStatus({
    hasPhotos: selectedFiles.length > 0,
    analyzing: analyzingAi,
    safetyLabelReadability: aiResult?.safetyLabelReadability,
    modelNumber: aiResult?.modelNumber,
    manufacturingDate: aiResult?.manufacturingDate,
    manualYear,
    manualModel,
  });
  const sellModelYearPreview = buildSellModelYearSummaryLines({
    modelNumber: aiResult?.modelNumber,
    manufacturingDate: aiResult?.manufacturingDate,
    manualModel,
    manualYear,
    safetyLabelReadability: aiResult?.safetyLabelReadability,
    hasPhotos: selectedFiles.length > 0,
  });

  if (submittedSuccess) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="rounded-md border border-hb-border bg-white p-6 sm:p-8 space-y-6"
      >
        <div className="text-center space-y-3">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-md border border-hb-trust/25 bg-hb-trust-soft text-hb-trust">
            <Icon d={ICON.check} className="w-6 h-6" />
          </div>
          <div className="space-y-1.5">
            <h3 className="text-hb-xl sm:text-hb-2xl font-bold tracking-[-0.025em] text-hb-ink break-keep">
              {isSell
                ? "매입 견적 신청이 접수되었습니다"
                : "견적 상담이 정상 접수되었습니다"}
            </h3>
            <p className="mx-auto max-w-md text-hb-sm text-hb-text-muted leading-relaxed break-keep">
              {isSell
                ? "남겨주신 사진과 지역을 매장 담당자가 확인한 뒤 매입 견적과 방문 수거 일정을 안내해 드립니다."
                : "요청하신 품목의 작동 점검 상태와 배송 일정을 확인한 뒤 순차적으로 연락드립니다."}
            </p>
            <p className="mx-auto max-w-md text-hb-xs font-semibold text-hb-trust break-keep">
              영업시간(월~토 09:00~19:00) 기준 매장 담당자 확인 후 순차 연락드립니다
            </p>
          </div>
        </div>

        {(submittedTitle || createdInquiryId) && (
          <dl className="mx-auto max-w-md border-y border-hb-border divide-y divide-hb-border text-hb-xs sm:text-hb-sm">
            {submittedTitle && (
              <div className="flex items-start justify-between gap-4 py-2.5">
                <dt className="font-medium text-hb-text-muted shrink-0">접수 내용</dt>
                <dd className="font-bold text-hb-ink text-right break-keep">
                  {submittedTitle}
                </dd>
              </div>
            )}
            {createdInquiryId && (
              <div className="flex items-center justify-between gap-4 py-2.5">
                <dt className="font-medium text-hb-text-muted shrink-0">접수 번호</dt>
                <dd className="font-mono font-bold text-hb-ink tabular-nums">
                  #{createdInquiryId.slice(0, 8)}
                </dd>
              </div>
            )}
            <div className="flex items-center justify-between gap-4 py-2.5">
              <dt className="font-medium text-hb-text-muted shrink-0">보호 상태</dt>
              <dd className="font-semibold text-hb-trust">비밀글 자동 보호</dd>
            </div>
          </dl>
        )}

        <div className="mx-auto max-w-md space-y-2.5">
          <Link
            href="/inquiry"
            className="hb-btn-primary h-11 w-full px-5 text-hb-sm [touch-action:manipulation]"
          >
            문의 게시판에서 답변 확인하기
          </Link>
          <div className="grid grid-cols-2 gap-2">
            <a
              href={STORE.kakaoChat}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() =>
                trackEvent("click_kakao_consult", {
                  location: "v2_inquiry_success",
                })
              }
              className="hb-btn-kakao h-11 px-3 text-hb-xs sm:text-hb-sm [touch-action:manipulation]"
            >
              <Icon d={ICON.chat} className="w-4 h-4 shrink-0" />
              <span>카톡 사진 추가</span>
            </a>
            <a
              href={telHref(STORE.tel)}
              onClick={() =>
                trackEvent("click_tel_consult", {
                  location: "v2_inquiry_success",
                })
              }
              className="hb-btn-outline h-11 px-3 text-hb-xs sm:text-hb-sm tabular-nums [touch-action:manipulation]"
            >
              <Icon d={ICON.phone} className="w-4 h-4 text-hb-brand-text shrink-0" />
              <span>{STORE.tel}</span>
            </a>
          </div>
          {variant === "embedded" && (
            <button
              type="button"
              onClick={() => {
                setSubmittedSuccess(false);
                setCreatedInquiryId(null);
                setSubmittedTitle("");
                setStep(initialStep);
              }}
              className="w-full py-2.5 text-hb-xs font-semibold text-hb-text-muted hover:text-hb-ink transition-colors cursor-pointer rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation]"
            >
              다른 가전 추가로 신청하기
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className={variant === "embedded" ? "" : "space-y-4"}>
      <form
        ref={wizardFormRef}
        onSubmit={handleWizardSubmit}
        className={
          variant === "embedded"
            ? "space-y-5"
            : "rounded-md border border-hb-border bg-white p-5 sm:p-7 space-y-5"
        }
      >
        {/* 상단 슬림 프로그레스 바 + 이전 단계 */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2 min-h-[28px]">
            {previousStep !== null ? (
              <button
                type="button"
                onClick={() => navigateStep(previousStep)}
                className="inline-flex items-center gap-1.5 -ml-1.5 rounded px-2 py-1 text-hb-xs sm:text-hb-sm font-semibold text-hb-text-secondary hover:bg-hb-warm hover:text-hb-ink transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation]"
              >
                <Icon d={ICON.left} className="w-4 h-4" />
                <span>이전 단계</span>
              </button>
            ) : (
              <span className="text-hb-xs font-semibold text-hb-text-muted">
                {step === 0
                  ? "1단계 · 상담 유형 선택"
                  : isSell
                  ? "1단계 · 품목·사진 선택"
                  : "1단계 · 상담 품목 선택"}
              </span>
            )}

            <div className="flex items-center gap-2 text-hb-xs tabular-nums">
              {step > 0 && hasTypeStep && (
                <span className="font-medium text-hb-text-muted">
                  {selectedTypeMeta.label} ·
                </span>
              )}
              <span className="font-mono font-bold text-hb-ink">
                {displayStep} / {totalSteps}
              </span>
            </div>
          </div>

          <div
            role="progressbar"
            aria-label="견적 신청 진행률"
            aria-valuenow={progressPercent}
            aria-valuemin={0}
            aria-valuemax={100}
            className="h-1.5 w-full overflow-hidden rounded-sm bg-hb-warm"
          >
            <div
              className="h-full w-full origin-left bg-hb-orange transition-transform duration-300 ease-out"
              style={{ transform: `scaleX(${progressPercent / 100})` }}
            />
          </div>
        </div>

        {/* STEP 0: 토스·증권사 스타일 2×2 큰 타일 상담 유형 선택 (클릭 즉시 다음 단계로 이동) */}
        {step === 0 && (
          <div className="space-y-6 pt-1">
            <div className="space-y-1.5">
              <h3 className="text-hb-2xl sm:text-hb-3xl font-bold tracking-[-0.03em] leading-[1.28] text-hb-ink break-keep [text-wrap:balance]">
                어떤 상담이 필요하신가요?
              </h3>
              <p className="text-hb-sm text-hb-text-muted leading-relaxed break-keep">
                원하시는 항목을 누르면 바로 다음 단계로 이어집니다.
              </p>
            </div>

            {basketItems.length > 0 && (
              <div className="rounded-md border border-hb-orange-border bg-hb-orange-subtle px-4 py-3.5 text-hb-xs sm:text-hb-sm text-hb-ink flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex items-center gap-2">
                  <Icon d={ICON.bag} className="w-4 h-4 text-hb-brand-text shrink-0" />
                  <span className="font-bold">
                    견적함 관심 매물 {basketItems.length}건
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const summary = formatQuoteBasketSummary(basketItems);
                    setInquiryType(
                      summary.hasCommercialItem ? "대량·업소용 상담" : "구매 문의"
                    );
                    if (summary.autoDescription) {
                      setMemo(summary.autoDescription);
                    }
                    const cats = Array.from(
                      new Set(
                        basketItems.map((it) => it.category).filter(Boolean)
                      )
                    );
                    if (cats.length > 0) {
                      setSelectedCategories(cats);
                    }
                    setBundleApplied(true);
                    setStep(1);
                    toast.success("견적함 매물이 자동 반영되었습니다.");
                  }}
                  className="hb-btn-primary h-9 px-3.5 text-hb-xs shrink-0 [touch-action:manipulation]"
                >
                  한 번에 불러오기
                </button>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3.5">
              {INQUIRY_TYPES.map((t) => {
                const meta = getInquiryTypeMeta(t);
                return (
                  <button
                    key={t}
                    type="button"
                    onClick={() => {
                      setInquiryType(t);
                      setSelectedChips([]);
                      setStep1Hint(null);
                      setStep(1);
                    }}
                    className="group flex min-h-[144px] sm:min-h-[160px] flex-col justify-between rounded-md border border-hb-border bg-hb-canvas p-5 sm:p-6 text-left transition-[background-color,border-color,transform] duration-150 hover:border-hb-navy hover:bg-white active:scale-[0.985] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-navy focus-visible:ring-offset-1 [touch-action:manipulation]"
                  >
                    <div className="flex w-full items-start justify-between gap-2">
                      <InquiryTypeTileIcon type={t} />
                      <Icon
                        d={ICON.arrow}
                        className="mt-1.5 w-4 h-4 shrink-0 text-hb-text-muted/70 transition-[transform,color] duration-150 group-hover:translate-x-0.5 group-hover:text-hb-brand-text"
                      />
                    </div>
                    <span className="mt-3.5 block text-hb-xl sm:text-hb-2xl font-bold tracking-[-0.025em] leading-snug text-hb-ink break-keep">
                      {meta.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* STEP 1: 큰 2×2 십자형 주요 품목 선택 + 하단 기타 가전 보조 버튼 */}
        {step === 1 && (
          <div className="space-y-5">
            <div className="space-y-1">
              <h3 className="text-hb-lg sm:text-hb-xl font-bold tracking-[-0.025em] leading-[1.3] text-hb-ink break-keep [text-wrap:balance]">
                {isSell
                  ? "어떤 가전을 정리하시나요?"
                  : "어떤 품목이 필요하신가요?"}
              </h3>
              <p className="text-hb-sm text-hb-text-muted leading-relaxed break-keep">
                {isSell
                  ? "사진을 올리거나 해당 품목을 선택해 주세요. 여러 개 선택할 수 있습니다."
                  : "해당하는 품목을 선택해 주세요. 여러 개 선택할 수 있습니다."}
              </p>
            </div>

            {!isSell && fixedType !== "내 물건 팔기" && basketItems.length > 0 && (
              <div className="rounded-md border border-hb-border-strong bg-hb-canvas px-4 py-3 text-hb-xs sm:text-hb-sm text-hb-ink flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex items-center gap-2">
                  <Icon d={ICON.bag} className="w-4 h-4 text-hb-brand-text shrink-0" />
                  <span className="font-semibold">
                    견적함에 담아둔 관심 매물 {basketItems.length}건이 있어요
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const summary = formatQuoteBasketSummary(basketItems);
                    if (!fixedType && summary.hasCommercialItem) {
                      setInquiryType("대량·업소용 상담");
                    }
                    if (summary.autoDescription) {
                      setMemo(summary.autoDescription);
                    }
                    const cats = Array.from(
                      new Set(
                        basketItems.map((it) => it.category).filter(Boolean)
                      )
                    );
                    if (cats.length > 0) {
                      setSelectedCategories(cats);
                    }
                    setBundleApplied(true);
                    toast.success("견적함 매물이 문의 내용에 자동 반영되었습니다.");
                  }}
                  className="hb-btn-primary h-9 px-3.5 text-hb-xs shrink-0 [touch-action:manipulation]"
                >
                  한 번에 불러오기
                </button>
              </div>
            )}

            {/* 매입 모드 전용: 정면 + 모델명·제조년월 스티커 2슬롯 가이드 & 자동 확인 */}
            {isSell && (
              <div className="space-y-3">
                <input
                  ref={sellExtraPhotoInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={handleFileChange}
                />

                {selectedFiles.length === 0 ? (
                  <div className="space-y-2.5">
                    <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                      <label className="group flex cursor-pointer flex-col overflow-hidden rounded-md border border-dashed border-hb-border-strong bg-hb-canvas p-2.5 sm:p-3 hover:border-hb-ink hover:bg-hb-warm transition-all focus-within:ring-2 focus-within:ring-hb-ink [touch-action:manipulation]">
                        <div className="relative aspect-[16/10] w-full overflow-hidden rounded bg-white border border-hb-border">
                          <SafeImg
                            src="/images/guide-slot-front.webp"
                            alt="제품 정면 사진 촬영 예시"
                            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                          <span className="absolute left-2 top-2 inline-flex items-center rounded bg-white/95 px-2 py-0.5 font-mono text-hb-xs font-bold text-hb-ink border border-hb-border tabular-nums">
                            01
                          </span>
                          <span className="absolute bottom-2 right-2 inline-flex h-7 w-7 items-center justify-center rounded bg-white/95 text-hb-ink border border-hb-border">
                            <Icon d={ICON.camera} className="w-3.5 h-3.5" />
                          </span>
                        </div>
                        <div className="mt-2.5 px-0.5">
                          <p className="text-hb-xs sm:text-hb-sm font-bold text-hb-ink leading-snug break-keep">
                            제품 정면 사진
                          </p>
                          <p className="mt-0.5 text-hb-xs text-hb-text-muted leading-snug break-keep">
                            외관 전체 1장 · 눌러서 올리기
                          </p>
                        </div>
                        <input
                          type="file"
                          accept="image/*"
                          multiple
                          className="hidden"
                          onChange={handleFileChange}
                        />
                      </label>

                      <label className="group flex cursor-pointer flex-col overflow-hidden rounded-md border border-dashed border-hb-orange-border bg-hb-orange-subtle p-2.5 sm:p-3 hover:border-hb-orange transition-all focus-within:ring-2 focus-within:ring-hb-ink [touch-action:manipulation]">
                        <div className="relative aspect-[16/10] w-full overflow-hidden rounded bg-white border border-hb-orange-border">
                          <SafeImg
                            src="/images/guide-slot-sticker.webp"
                            alt="모델명·연식 스티커 촬영 예시"
                            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                          <span className="absolute left-2 top-2 inline-flex items-center rounded bg-hb-orange px-2 py-0.5 text-hb-xs font-bold text-white leading-none">
                            견적 핵심
                          </span>
                          <span className="absolute bottom-2 right-2 inline-flex h-7 w-7 items-center justify-center rounded bg-hb-orange text-white">
                            <Icon d={ICON.camera} className="w-3.5 h-3.5" />
                          </span>
                        </div>
                        <div className="mt-2.5 px-0.5">
                          <p className="text-hb-xs sm:text-hb-sm font-bold text-hb-ink leading-snug break-keep">
                            모델명·연식 스티커
                          </p>
                          <p className="mt-0.5 text-hb-xs text-hb-text-secondary leading-snug break-keep">
                            명판 가까이 1장 · 눌러서 올리기
                          </p>
                        </div>
                        <input
                          type="file"
                          accept="image/*"
                          multiple
                          className="hidden"
                          onChange={handleFileChange}
                        />
                      </label>
                    </div>

                    <div className="flex items-center justify-between gap-2 rounded-md border border-hb-border bg-white px-3.5 py-2.5 text-hb-xs">
                      <p className="min-w-0 text-hb-text-secondary leading-snug break-keep">
                        <strong className="font-bold text-hb-ink">
                          {nameplateGuide.title}:
                        </strong>{" "}
                        {nameplateGuide.where}
                      </p>
                      <button
                        type="button"
                        onClick={() => setZoomGuide(true)}
                        className="shrink-0 font-bold text-hb-brand-text hover:underline cursor-pointer whitespace-nowrap rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation]"
                      >
                        예시 사진
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-md border border-hb-border bg-hb-canvas p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-hb-sm font-bold text-hb-ink">
                        첨부 사진
                        <span className="ml-1.5 font-mono text-hb-xs font-bold text-hb-brand-text tabular-nums">
                          {selectedFiles.length} / {MAX_INQUIRY_PHOTOS}장
                        </span>
                      </p>
                      <button
                        type="button"
                        onClick={() => setZoomGuide(true)}
                        className="text-hb-xs font-semibold text-hb-brand-text hover:underline cursor-pointer whitespace-nowrap rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation]"
                      >
                        스티커 예시 보기
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                      {filePreviews.map((src, i) => (
                        <div
                          key={src}
                          className="relative aspect-square w-20 overflow-hidden rounded bg-white border border-hb-border shrink-0"
                        >
                          <SafeImg
                            src={src}
                            alt={`선택 사진 ${i + 1}`}
                            className="h-full w-full object-cover"
                          />
                          <button
                            type="button"
                            onClick={() => handleRemoveFile(i)}
                            aria-label={`사진 ${i + 1} 제거`}
                            className="group/del absolute right-0 top-0 grid h-9 w-9 place-items-center cursor-pointer focus-visible:outline-none [touch-action:manipulation]"
                          >
                            <span className="grid h-6 w-6 place-items-center rounded bg-hb-ink/85 text-white group-hover/del:bg-hb-orange group-focus-visible/del:ring-2 group-focus-visible/del:ring-white transition-colors">
                              <Icon d={ICON.close} className="w-3.5 h-3.5" />
                            </span>
                          </button>
                        </div>
                      ))}

                      {selectedFiles.length < MAX_INQUIRY_PHOTOS && (
                        <label className="flex aspect-square w-20 cursor-pointer flex-col items-center justify-center rounded bg-white text-hb-xs font-semibold text-hb-text-secondary border border-dashed border-hb-border-strong hover:text-hb-brand-text hover:border-hb-orange transition-colors shrink-0 focus-within:ring-2 focus-within:ring-hb-ink [touch-action:manipulation]">
                          <Icon d={ICON.plus} className="w-4 h-4" />
                          <span className="mt-1">사진 추가</span>
                          <input
                            type="file"
                            accept="image/*"
                            multiple
                            className="hidden"
                            onChange={handleFileChange}
                          />
                        </label>
                      )}
                    </div>

                    {/* 자동 스티커 판독 상태 배너 */}
                    {sellNameplateStatus === "checking" && (
                      <div
                        role="status"
                        className="rounded-md border border-hb-border bg-white px-3.5 py-2.5 text-hb-xs font-medium text-hb-text-secondary"
                      >
                        모델명·제조년월 스티커가 포함됐는지 확인하고 있어요...
                      </div>
                    )}

                    {(sellNameplateStatus === "missing_label" ||
                      sellNameplateStatus === "unreadable_label") && (
                      <div
                        role="status"
                        className="rounded-md border border-amber-300 bg-amber-50 p-3.5 space-y-2.5"
                      >
                        <div className="space-y-1">
                          <p className="text-hb-xs sm:text-hb-sm font-bold text-amber-900 leading-snug break-keep">
                            {sellNameplateStatus === "missing_label"
                              ? "전면 사진만 올라왔어요 · 모델명·연식 스티커를 추가해 주세요"
                              : "스티커 글자가 흐려요 · 가까이서 한 장 더 찍어주세요"}
                          </p>
                          <p className="text-hb-xs text-amber-800 leading-snug break-keep">
                            {nameplateGuide.title}: {nameplateGuide.where}
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          {selectedFiles.length < MAX_INQUIRY_PHOTOS && (
                            <button
                              type="button"
                              onClick={() => sellExtraPhotoInputRef.current?.click()}
                              className="hb-btn-primary h-9 px-3.5 text-hb-xs whitespace-nowrap [touch-action:manipulation]"
                            >
                              <Icon d={ICON.camera} className="w-3.5 h-3.5 shrink-0" />
                              <span>스티커 사진 추가하기</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              setShowManualYearFallback((prev) => !prev)
                            }
                            className="h-9 rounded border border-amber-300 bg-white px-3 text-hb-xs font-semibold text-amber-900 hover:bg-amber-100 transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation]"
                          >
                            {showManualYearFallback
                              ? "연식 선택 닫기"
                              : "못 찍겠어요 · 연식 직접 선택"}
                          </button>
                        </div>
                      </div>
                    )}

                    {sellNameplateStatus === "label_verified" && (
                      <div className="rounded-md border border-hb-trust/30 bg-hb-trust-soft px-3.5 py-2.5 text-hb-xs text-hb-trust leading-relaxed">
                        <strong className="font-bold text-hb-ink">
                          명판 확인 완료 ·
                        </strong>{" "}
                        {[
                          aiResult?.applianceCategory,
                          sellModelYearPreview.effectiveModel &&
                            `모델명 ${sellModelYearPreview.effectiveModel}`,
                          sellModelYearPreview.effectiveYear &&
                            `연식 ${sellModelYearPreview.effectiveYear}`,
                        ]
                          .filter(Boolean)
                          .join(" · ") || "스티커 사진이 정상 확인되었습니다"}
                      </div>
                    )}

                    {sellNameplateStatus === "manual_provided" && (
                      <div className="flex items-center justify-between gap-2 rounded-md border border-hb-trust/30 bg-hb-trust-soft px-3.5 py-2.5 text-hb-xs text-hb-trust">
                        <span className="break-keep">
                          <strong className="font-bold text-hb-ink">
                            연식·모델 정보 입력됨 ·
                          </strong>{" "}
                          {[manualYear, manualModel.trim()]
                            .filter(Boolean)
                            .join(" / ")}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setShowManualYearFallback((prev) => !prev)
                          }
                          className="shrink-0 font-bold text-hb-ink hover:underline cursor-pointer"
                        >
                          수정
                        </button>
                      </div>
                    )}

                    {sellNameplateStatus === "unchecked" && (
                      <div className="rounded-md border border-hb-border bg-white px-3.5 py-2.5 space-y-2 text-hb-xs">
                        <p className="text-hb-text-secondary leading-snug break-keep">
                          <strong className="font-bold text-hb-ink">
                            모델명·제조년월 스티커
                          </strong>{" "}
                          사진이 함께 있으면 매입가 안내가 훨씬 빨라집니다. ({nameplateGuide.where})
                        </p>
                        <div className="flex flex-wrap items-center gap-2">
                          {selectedFiles.length < MAX_INQUIRY_PHOTOS && (
                            <button
                              type="button"
                              onClick={() => sellExtraPhotoInputRef.current?.click()}
                              className="h-8 rounded border border-hb-border-strong bg-hb-canvas px-2.5 text-hb-xs font-semibold text-hb-ink hover:border-hb-ink cursor-pointer whitespace-nowrap"
                            >
                              스티커 사진 추가
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              setShowManualYearFallback((prev) => !prev)
                            }
                            className="h-8 rounded border border-hb-border bg-white px-2.5 text-hb-xs font-semibold text-hb-text-secondary hover:text-hb-ink cursor-pointer whitespace-nowrap"
                          >
                            연식·모델명 직접 선택
                          </button>
                        </div>
                      </div>
                    )}

                    {showManualYearFallback && (
                      <div className="rounded-md border border-hb-border bg-white p-3.5 space-y-2.5">
                        <span className="block text-hb-xs font-bold text-hb-ink">
                          대략적인 제조 연식 선택
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {SELL_MANUFACTURE_YEAR_CHIPS.map((chip) => {
                            const active = manualYear === chip;
                            return (
                              <button
                                key={chip}
                                type="button"
                                aria-pressed={active}
                                onClick={() =>
                                  setManualYear((prev) =>
                                    prev === chip ? "" : chip
                                  )
                                }
                                className={`h-8 rounded border px-2.5 text-hb-xs font-semibold transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation] ${
                                  active
                                    ? "border-hb-ink bg-hb-ink text-white"
                                    : "border-hb-border bg-hb-canvas text-hb-text-secondary hover:border-hb-ink"
                                }`}
                              >
                                {chip}
                              </button>
                            );
                          })}
                        </div>
                        <input
                          type="text"
                          value={manualModel}
                          onChange={(e) => setManualModel(e.target.value)}
                          placeholder="모델명 (아실 때만 입력 · 예: WF21T6000KP)"
                          aria-label="모델명 직접 입력"
                          className="w-full h-10 rounded border border-hb-border-strong bg-white px-3 text-hb-xs sm:text-hb-sm text-hb-ink placeholder:text-hb-text-muted focus:border-hb-ink focus:outline-none"
                        />
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* 품목 선택: 큰 2×2 십자형 주요 4개 + 하단 기타 가전 보조 버튼 */}
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-hb-xs font-semibold text-hb-text-muted">
                  품목 선택 · 복수 가능
                </span>
                {selectedCategories.length > 0 && (
                  <span className="font-mono text-hb-xs font-bold text-hb-brand-text tabular-nums">
                    {selectedCategories.length}개 선택됨
                  </span>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                {WIZARD_PRIMARY_CATEGORIES.map((cat) => {
                  const active = selectedCategories.includes(cat);
                  const meta = getCategoryMeta(cat);
                  return (
                    <button
                      key={cat}
                      type="button"
                      aria-pressed={active}
                      onClick={() => toggleCategory(cat)}
                      className={`group relative flex min-h-[156px] sm:min-h-[172px] flex-col items-center justify-center rounded-md border px-3.5 py-5 sm:px-4 sm:py-5 text-center transition-[background-color,border-color,transform] duration-150 active:scale-[0.985] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-navy focus-visible:ring-offset-1 [touch-action:manipulation] ${
                        active
                          ? "border-hb-orange bg-hb-orange-subtle/80 text-hb-ink ring-1 ring-hb-orange/20"
                          : "border-hb-border bg-hb-canvas text-hb-ink hover:border-hb-navy hover:bg-white"
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={`absolute right-3 top-3 grid h-5 w-5 shrink-0 place-items-center rounded border transition-colors ${
                          active
                            ? "border-hb-orange bg-hb-orange text-white"
                            : "border-hb-border-strong bg-white text-transparent group-hover:border-hb-navy/60"
                        }`}
                      >
                        <Icon d={ICON.check} className="w-3 h-3" />
                      </span>

                      <CategoryJellyIcon category={cat} size="lg" />

                      <span className="mt-3 text-hb-base sm:text-hb-lg font-bold tracking-[-0.025em] leading-snug text-hb-ink break-keep">
                        {meta.label}
                      </span>

                      {meta.hint && (
                        <span className="mt-1 block text-hb-xs leading-snug text-hb-text-muted break-keep">
                          {meta.hint}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* 기타 가전 보조 선택 버튼 */}
              <button
                type="button"
                aria-pressed={otherCategoryActive}
                onClick={() => toggleCategory(WIZARD_OTHER_CATEGORY)}
                className={`group flex min-h-[60px] w-full items-center justify-between gap-3 rounded-md border px-4 py-2.5 text-left transition-[background-color,border-color,transform] duration-150 active:scale-[0.985] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-navy focus-visible:ring-offset-1 [touch-action:manipulation] ${
                  otherCategoryActive
                    ? "border-hb-orange bg-hb-orange-subtle/80 text-hb-ink ring-1 ring-hb-orange/20"
                    : "border-hb-border bg-hb-canvas text-hb-ink hover:border-hb-navy hover:bg-white"
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <CategoryJellyIcon category={WIZARD_OTHER_CATEGORY} size="sm" />
                  <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 min-w-0">
                    <span className="text-hb-sm sm:text-hb-base font-bold text-hb-ink">
                      {otherCategoryMeta.label}
                    </span>
                    {otherCategoryMeta.hint && (
                      <span className="text-hb-xs text-hb-text-muted">
                        {otherCategoryMeta.hint}
                      </span>
                    )}
                  </div>
                </div>
                <span
                  aria-hidden="true"
                  className={`grid h-5 w-5 shrink-0 place-items-center rounded border transition-colors ${
                    otherCategoryActive
                      ? "border-hb-orange bg-hb-orange text-white"
                      : "border-hb-border-strong bg-white text-transparent group-hover:border-hb-navy/60"
                  }`}
                >
                  <Icon d={ICON.check} className="w-3 h-3" />
                </span>
              </button>
            </div>

            {step1Hint && (
              <p
                role="alert"
                className="rounded-md border border-hb-orange/30 bg-hb-orange-subtle px-3.5 py-2.5 text-hb-xs font-semibold text-hb-brand-text"
              >
                {step1Hint}
              </p>
            )}

            {/* 하단 메인 CTA */}
            <div className="pt-1">
              <button
                type="button"
                onClick={goToPhotoStep}
                className={`flex h-12 sm:h-[52px] w-full items-center justify-center gap-2 rounded px-6 text-hb-sm sm:text-hb-base font-bold transition-[background-color,color,transform] duration-150 active:scale-[0.985] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-orange focus-visible:ring-offset-2 [touch-action:manipulation] ${
                  step1Cta.ready
                    ? "bg-hb-orange text-white hover:bg-hb-orange-hover"
                    : "border border-hb-border bg-hb-canvas text-hb-text-muted hover:bg-hb-warm"
                }`}
              >
                <span>{step1Cta.label}</span>
                {step1Cta.ready && <Icon d={ICON.arrow} className="w-4 h-4" />}
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: 사진 첨부 (선택) + 촬영 가이드 */}
        {step === 2 && (
          <div className="space-y-5">
            <div className="space-y-1">
              <h3 className="text-hb-lg sm:text-hb-xl font-bold tracking-[-0.025em] leading-[1.3] text-hb-ink break-keep [text-wrap:balance]">
                사진을 올려주시면 더 정확하게 안내해 드립니다
              </h3>
              <p className="text-hb-sm text-hb-text-muted leading-relaxed break-keep">
                정면 1장, 모델명 스티커 1장이면 충분합니다. 사진 없이 바로 다음으로 넘어가실 수도 있습니다.
              </p>
            </div>

            {/* 사진 업로드 영역 */}
            <div className="space-y-3">
              {selectedFiles.length === 0 ? (
                <label className="group flex flex-col items-center justify-center gap-2 rounded-md border border-dashed border-hb-border-strong bg-hb-canvas px-5 py-8 text-center cursor-pointer hover:border-hb-ink hover:bg-hb-warm transition-colors focus-within:ring-2 focus-within:ring-hb-ink [touch-action:manipulation]">
                  <Icon d={ICON.camera} className="w-6 h-6 text-hb-brand-text" />
                  <div className="space-y-0.5">
                    <p className="text-hb-sm font-bold text-hb-ink">
                      여기를 눌러 사진 선택하기
                    </p>
                    <p className="text-hb-xs text-hb-text-muted">
                      최대 {MAX_INQUIRY_PHOTOS}장까지 한 번에 올릴 수 있습니다
                    </p>
                  </div>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    onChange={handleFileChange}
                  />
                </label>
              ) : (
                <div className="rounded-md border border-hb-border bg-hb-canvas p-4 space-y-3.5">
                  <div className="flex items-center justify-between">
                    <span className="text-hb-sm font-bold text-hb-ink">
                      첨부된 사진
                    </span>
                    <span className="font-mono text-hb-xs font-bold text-hb-brand-text tabular-nums">
                      {selectedFiles.length} / {MAX_INQUIRY_PHOTOS}장
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    {filePreviews.map((src, i) => (
                      <div
                        key={src}
                        className="relative aspect-square w-20 sm:w-24 overflow-hidden rounded bg-white border border-hb-border shrink-0"
                      >
                        <SafeImg
                          src={src}
                          alt={`선택 사진 ${i + 1}`}
                          className="h-full w-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => handleRemoveFile(i)}
                          aria-label={`사진 ${i + 1} 제거`}
                          className="group/del absolute right-0 top-0 grid h-9 w-9 place-items-center cursor-pointer focus-visible:outline-none [touch-action:manipulation]"
                        >
                          <span className="grid h-6 w-6 place-items-center rounded bg-hb-ink/85 text-white group-hover/del:bg-hb-orange group-focus-visible/del:ring-2 group-focus-visible/del:ring-white transition-colors">
                            <Icon d={ICON.close} className="w-3.5 h-3.5" />
                          </span>
                        </button>
                      </div>
                    ))}

                    {selectedFiles.length < MAX_INQUIRY_PHOTOS && (
                      <label className="flex aspect-square w-20 sm:w-24 cursor-pointer flex-col items-center justify-center rounded bg-white text-hb-xs font-semibold text-hb-text-secondary border border-dashed border-hb-border-strong hover:text-hb-brand-text hover:border-hb-orange transition-colors shrink-0 focus-within:ring-2 focus-within:ring-hb-ink [touch-action:manipulation]">
                        <Icon d={ICON.plus} className="w-5 h-5" />
                        <span className="mt-1">추가</span>
                        <input
                          type="file"
                          accept="image/*"
                          multiple
                          className="hidden"
                          onChange={handleFileChange}
                        />
                      </label>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={handleAiPhotoAnalyze}
                    disabled={analyzingAi}
                    className="hb-btn-primary h-10 w-full sm:w-auto px-4 text-hb-xs sm:text-hb-sm disabled:opacity-50 whitespace-nowrap [touch-action:manipulation]"
                  >
                    <Icon
                      d={ICON.camera}
                      className="w-4 h-4 shrink-0 text-hb-orange-light"
                    />
                    <span>
                      {analyzingAi
                        ? "사진 분석 중..."
                        : "사진에서 품목·모델명 자동 채우기"}
                    </span>
                  </button>

                  {aiResult && (
                    <div className="border-t border-hb-border pt-2.5 text-hb-xs text-hb-trust leading-relaxed">
                      <strong className="font-bold text-hb-ink">
                        자동 입력 완료 ·
                      </strong>{" "}
                      {[
                        aiResult.applianceCategory,
                        aiResult.title,
                        aiResult.modelNumber,
                        aiResult.summaryNote,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </div>
                  )}
                </div>
              )}

              {/* 촬영 참고 가이드 (팔기 제외 항상 펼침 · 이미지 단독 노출) */}
              {!isSell && (
                <div className="overflow-hidden rounded-md border border-hb-border bg-white">
                  <div className="flex items-center justify-between gap-2 px-4 py-2.5 border-b border-hb-border">
                    <div className="flex items-center gap-2 text-hb-xs sm:text-hb-sm font-semibold text-hb-ink">
                      <Icon
                        d={ICON.camera}
                        className="w-4 h-4 text-hb-brand-text shrink-0"
                      />
                      <span>어떻게 찍으면 견적이 잘 나오나요?</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setZoomGuide(true)}
                      className="text-hb-xs font-semibold text-hb-brand-text hover:text-hb-ink transition-colors shrink-0 cursor-pointer whitespace-nowrap rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation]"
                    >
                      크게 보기
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => setZoomGuide(true)}
                    className="group relative block w-full overflow-hidden bg-hb-canvas text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-hb-ink cursor-zoom-in"
                    aria-label="권장 촬영 예시 사진 원본 크게 보기"
                  >
                    <SafeImg
                      src={guideInfo.image}
                      alt="권장 촬영 예시 사진 가이드"
                      className="w-full h-auto block transition-transform duration-200 group-hover:scale-[1.01]"
                    />
                  </button>
                </div>
              )}
            </div>

            <div className="pt-1 space-y-2">
              <button
                type="button"
                onClick={() => setStep(3)}
                className="hb-btn-primary h-12 w-full px-6 text-hb-sm sm:text-hb-base [touch-action:manipulation]"
              >
                <span>
                  {selectedFiles.length > 0
                    ? "이 사진으로 다음 단계"
                    : "사진 없이 바로 넘어가기"}
                </span>
                <Icon d={ICON.arrow} className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: 핵심 정보만 간결하게 입력 (마지막 단계) */}
        {step === 3 && (
          <div className="space-y-5">
            <div className="flex items-end justify-between gap-3">
              <h3 className="text-hb-xl sm:text-hb-2xl font-bold tracking-[-0.03em] leading-[1.25] text-hb-ink break-keep">
                {isSell
                  ? "어디로 연락드릴까요?"
                  : "연락받으실 정보를 남겨주세요"}
              </h3>
              <button
                type="button"
                onClick={() => setStep(isSell ? 1 : 2)}
                className="text-hb-xs font-semibold text-hb-brand-text hover:underline shrink-0 cursor-pointer rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-orange [touch-action:manipulation]"
              >
                품목 변경
              </button>
            </div>

            {/* 선택한 항목 1줄 요약 칩 */}
            <div className="flex flex-wrap items-center gap-1.5 text-hb-xs text-hb-text-secondary">
              <span className="inline-flex items-center rounded border border-hb-border bg-hb-canvas px-2.5 py-1 font-semibold text-hb-ink">
                {selectedCategories.join(" · ") ||
                  (selectedFiles.length > 0 ? "사진 참고" : "품목 미지정")}
              </span>
              {selectedFiles.length > 0 && (
                <span className="inline-flex items-center rounded border border-hb-border bg-hb-canvas px-2.5 py-1 font-medium text-hb-text-secondary">
                  사진 {selectedFiles.length}장
                </span>
              )}
              {isSell &&
                (sellModelYearPreview.effectiveYear ||
                  sellModelYearPreview.effectiveModel) && (
                  <span className="inline-flex items-center rounded border border-hb-trust/25 bg-hb-trust-soft px-2.5 py-1 font-semibold text-hb-trust">
                    {[
                      sellModelYearPreview.effectiveYear,
                      sellModelYearPreview.effectiveModel,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                )}
            </div>

            {/* 매입 모드: 연식 미확인 시에만 슬림 1줄 선택 */}
            {isSell &&
              sellNameplateStatus !== "label_verified" &&
              !sellModelYearPreview.effectiveYear &&
              !sellModelYearPreview.effectiveModel && (
                <div className="rounded-md border border-hb-border bg-hb-canvas px-4 py-3.5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-hb-xs font-bold text-hb-ink">
                      제조 연식 <span className="font-normal text-hb-text-muted">(선택)</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setStep(1)}
                      className="text-hb-xs font-semibold text-hb-brand-text hover:underline cursor-pointer whitespace-nowrap"
                    >
                      스티커 사진 올리기
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {SELL_MANUFACTURE_YEAR_CHIPS.map((chip) => {
                      const active = manualYear === chip;
                      return (
                        <button
                          key={chip}
                          type="button"
                          aria-pressed={active}
                          onClick={() =>
                            setManualYear((prev) => (prev === chip ? "" : chip))
                          }
                          className={`h-8 rounded border px-3 text-hb-xs font-semibold transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-orange [touch-action:manipulation] ${
                            active
                              ? "border-hb-orange bg-hb-orange text-white"
                              : "border-hb-border bg-white text-hb-text-secondary hover:border-hb-navy hover:text-hb-ink"
                          }`}
                        >
                          {chip}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

            {/* 1. 지역 선택 */}
            <div className="space-y-2.5">
              <label
                htmlFor={`${uid}-region`}
                className="block text-hb-xs font-bold text-hb-text-secondary"
              >
                {isSell ? "방문 지역" : "배송 · 설치 지역"}
              </label>
              <div className="flex flex-wrap gap-1.5">
                {WIZARD_QUICK_REGIONS.map((preset) => {
                  const selected =
                    region.trim() === preset ||
                    region.trim().startsWith(`${preset} `);
                  return (
                    <button
                      key={preset}
                      type="button"
                      aria-pressed={selected}
                      onClick={() =>
                        setRegion((prev) => applyQuickRegion(prev, preset))
                      }
                      className={`h-9 rounded border px-3.5 text-hb-xs font-semibold transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-orange [touch-action:manipulation] ${
                        selected
                          ? "border-hb-orange bg-hb-orange text-white"
                          : "border-hb-border bg-hb-canvas text-hb-text-secondary hover:border-hb-navy hover:bg-white hover:text-hb-ink"
                      }`}
                    >
                      {preset}
                    </button>
                  );
                })}
              </div>
              <input
                id={`${uid}-region`}
                type="text"
                value={region}
                onChange={(e) => setRegion(e.target.value)}
                placeholder="동 이름 입력 (예: 대전 중구 중촌동)"
                className="w-full h-11 rounded border border-hb-border-strong bg-white px-3.5 text-hb-base sm:text-hb-sm text-hb-ink placeholder:text-hb-text-muted transition-colors focus:border-hb-navy focus:outline-none focus:ring-2 focus:ring-hb-ink/15"
              />
            </div>

            {/* 2. 필수 연락처 3칸 (이름 · 연락처 · 비밀번호) */}
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label
                    htmlFor={`${uid}-name`}
                    className="block text-hb-xs font-bold text-hb-text-secondary"
                  >
                    이름
                  </label>
                  <input
                    id={`${uid}-name`}
                    name="contact_name"
                    type="text"
                    autoComplete="name"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="홍길동"
                    className="w-full h-11 rounded border border-hb-border-strong bg-white px-3.5 text-hb-base sm:text-hb-sm text-hb-ink placeholder:text-hb-text-muted transition-colors focus:border-hb-navy focus:outline-none focus:ring-2 focus:ring-hb-ink/15"
                  />
                </div>
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor={`${uid}-phone`}
                      className="block text-hb-xs font-bold text-hb-text-secondary"
                    >
                      연락처
                    </label>
                    {step3Readiness.phoneValid && (
                      <span className="text-hb-xs font-semibold text-hb-trust">
                        확인됨
                      </span>
                    )}
                  </div>
                  <input
                    id={`${uid}-phone`}
                    name="tel"
                    type="tel"
                    autoComplete="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(formatPhone(e.target.value))}
                    placeholder="010-0000-0000"
                    className="w-full h-11 rounded border border-hb-border-strong bg-white px-3.5 text-hb-base sm:text-hb-sm text-hb-ink placeholder:text-hb-text-muted transition-colors focus:border-hb-navy focus:outline-none focus:ring-2 focus:ring-hb-ink/15 tabular-nums"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor={`${uid}-password`}
                    className="block text-hb-xs font-bold text-hb-text-secondary"
                  >
                    비밀번호
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="text-hb-xs font-semibold text-hb-text-muted hover:text-hb-ink cursor-pointer rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-orange [touch-action:manipulation]"
                  >
                    {showPassword ? "숨기기" : "표시"}
                  </button>
                </div>
                <input
                  id={`${uid}-password`}
                  name="new_password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  required
                  minLength={4}
                  maxLength={32}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="내 글 확인용 4자리 이상"
                  className="w-full h-11 rounded border border-hb-border-strong bg-white px-3.5 text-hb-base sm:text-hb-sm text-hb-ink placeholder:text-hb-text-muted transition-colors focus:border-hb-navy focus:outline-none focus:ring-2 focus:ring-hb-ink/15"
                />
              </div>
            </div>

            {/* 3. 선택 항목 (현장 상황 · 간단 메모) 접기/펼치기 */}
            <div className="rounded-md border border-hb-border bg-hb-canvas px-4 py-3">
              <button
                type="button"
                aria-expanded={showStep3Extras}
                onClick={() => setShowStep3Extras((prev) => !prev)}
                className="flex w-full items-center justify-between gap-2 text-left text-hb-xs font-semibold text-hb-text-secondary hover:text-hb-ink cursor-pointer [touch-action:manipulation]"
              >
                <span className="inline-flex items-center gap-1.5">
                  <Icon
                    d={ICON.plus}
                    className={`w-3.5 h-3.5 text-hb-text-muted transition-transform duration-150 ${
                      showStep3Extras ? "rotate-45" : ""
                    }`}
                  />
                  <span>
                    {isSell
                      ? "현장 상황 · 메모 추가 (선택)"
                      : "설치 조건 · 메모 추가 (선택)"}
                  </span>
                </span>
                {(selectedChips.length > 0 || memo.trim()) && (
                  <span className="font-bold text-hb-brand-text">
                    {selectedChips.length + (memo.trim() ? 1 : 0)}개 입력됨
                  </span>
                )}
              </button>

              {showStep3Extras && (
                <div className="mt-3 space-y-3 pt-3 border-t border-hb-border">
                  <div className="flex flex-wrap gap-1.5">
                    {WIZARD_ENV_CHIPS[inquiryType].map((chip) => {
                      const active = selectedChips.includes(chip);
                      return (
                        <button
                          key={chip}
                          type="button"
                          aria-pressed={active}
                          onClick={() => toggleChip(chip)}
                          className={`h-8 inline-flex items-center gap-1 rounded border px-3 text-hb-xs font-semibold transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-orange [touch-action:manipulation] ${
                            active
                              ? "border-hb-orange bg-hb-orange text-white"
                              : "border-hb-border bg-white text-hb-text-secondary hover:border-hb-navy hover:text-hb-ink"
                          }`}
                        >
                          {active && (
                            <Icon
                              d={ICON.check}
                              className="w-3 h-3 shrink-0"
                            />
                          )}
                          <span>{chip}</span>
                        </button>
                      );
                    })}
                  </div>
                  <input
                    id={`${uid}-memo`}
                    type="text"
                    value={memo}
                    onChange={(e) => setMemo(e.target.value)}
                    placeholder="희망 날짜, 모델명 등 메모"
                    aria-label="간단 메모"
                    className="w-full h-11 rounded border border-hb-border-strong bg-white px-3.5 text-hb-sm text-hb-ink placeholder:text-hb-text-muted transition-colors focus:border-hb-navy focus:outline-none focus:ring-2 focus:ring-hb-ink/15"
                  />
                </div>
              )}
            </div>

            {/* 개인정보 동의 (컴팩트 1줄) */}
            <div className="flex items-center justify-between gap-3 px-1">
              <label
                htmlFor={`${uid}-agreed`}
                className="inline-flex items-center gap-2.5 cursor-pointer select-none min-w-0 [touch-action:manipulation]"
              >
                <input
                  id={`${uid}-agreed`}
                  type="checkbox"
                  checked={agreed}
                  onChange={(e) => setAgreed(e.target.checked)}
                  className="peer sr-only"
                />
                <span
                  aria-hidden="true"
                  className={`grid h-5 w-5 shrink-0 place-items-center rounded border transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-hb-orange peer-focus-visible:ring-offset-2 ${
                    agreed
                      ? "border-hb-orange bg-hb-orange text-white"
                      : "border-hb-border-strong bg-white text-transparent"
                  }`}
                >
                  <Icon d={ICON.check} className="w-3 h-3" />
                </span>
                <span className="text-hb-xs sm:text-hb-sm font-semibold text-hb-ink break-keep">
                  개인정보 수집·이용 동의
                </span>
              </label>
              <Link
                href="/privacy"
                target="_blank"
                rel="noopener noreferrer"
                className="text-hb-xs font-semibold text-hb-text-muted underline underline-offset-2 hover:text-hb-ink shrink-0 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-orange"
              >
                보기
              </Link>
            </div>

            {/* 최종 제출 CTA + 문자 대안 */}
            <div className="space-y-2.5">
              <button
                type="submit"
                disabled={submitting}
                className="hb-btn-accent h-12 sm:h-[52px] w-full rounded px-6 text-hb-base font-bold disabled:opacity-50 [touch-action:manipulation]"
              >
                <span>
                  {submitting
                    ? "접수하는 중..."
                    : isSell
                    ? "무료 매입 견적 신청"
                    : "견적 문의 보내기"}
                </span>
              </button>

              <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-hb-xs text-hb-text-muted">
                <span>
                  {step3Readiness.missingHint || "비밀글로 안전하게 접수됩니다"}
                </span>
                <a
                  href={smsHref(
                    STORE.mobile,
                    `[${STORE.name} ${inquiryType}] 품목: ${selectedCategories.join(
                      ", "
                    ) || (selectedFiles.length > 0 ? "사진 참고" : "상담")} / 조건: ${selectedChips.join(", ")} 문의드립니다.`
                  )}
                  onClick={() =>
                    trackEvent("click_sms_consult", {
                      location: "v2_inquiry_wizard",
                      inquiry_type: inquiryType,
                    })
                  }
                  className="inline-flex items-center gap-1 font-semibold text-hb-text-secondary hover:text-hb-brand-text transition-colors shrink-0 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-orange [touch-action:manipulation]"
                >
                  <Icon d={ICON.chat} className="w-3.5 h-3.5 text-hb-brand-text" />
                  <span>문자로 보내기</span>
                </a>
              </div>
            </div>
          </div>
        )}
      </form>

      <InquiryPhotoGuideModal
        open={zoomGuide}
        onClose={() => setZoomGuide(false)}
        imageSrc={guideInfo.image}
        tip={guideInfo.tip}
      />
    </div>
  );
}
