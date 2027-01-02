// 파일 경로: components/purchase/purchase-step-widget.tsx
"use client";

import React, { useCallback, useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import {
  formatPhone,
  formatStructuredInquiryDescription,
  isValidPhone,
  PRODUCT_CATEGORIES,
  smsHref,
  STORE,
  trackEvent,
  type ExtractedFactItem,
  type ProductCategoryValue,
} from "../../lib/site";
import { Modal, SafeImg } from "../../lib/ui";
import { Icon, ICON } from "../../lib/icons";
import {
  analyzeInquiryPhotos,
  dispatchTelegramFallback,
  INQUIRY_PHOTO_GUIDES,
  MAX_INQUIRY_PHOTOS,
  postInquirySubmission,
  uploadInquiryAttachmentsViaSignedUrl,
} from "../../lib/inquiry-client";
import { InquiryPhotoGuideModal } from "../inquiry/inquiry-photo-guide-modal";
import { useInquiryAttachments } from "../inquiry/use-inquiry-attachments";
import {
  applyQuickRegion,
  buildBuybackSpecLines,
  buildSellModelYearSummaryLines,
  BUYBACK_SPEC_CATALOG,
  evaluateSellNameplateStatus,
  formatBuybackSpecItemSummary,
  getNameplateLocationGuide,
  getStep3Readiness,
  WIZARD_QUICK_REGIONS,
  type BuybackSpecItem,
} from "../../lib/purchase-wizard";
import {
  BUYBACK_CATEGORY_ICONS,
  BUYBACK_CATEGORY_PLACEHOLDERS,
  BUYBACK_YEARS,
  getBuybackBrandsForCategory,
  getBuybackModelsForSelection,
  getPopularModelsForCategory,
  inferSamsungYearFromCode,
  searchBuybackModels,
  type BuybackModelEntry,
} from "../../lib/buyback-models";
import {
  DesktopAwarePhoneLink,
  TrackedKakaoLink,
} from "../layout/desktop-consult-dock";

type StepNumber = 1 | 2 | 3;

const STEP_META: readonly { step: StepNumber; label: string }[] = [
  { step: 1, label: "품목 선택" },
  { step: 2, label: "정보 입력" },
  { step: 3, label: "연락처·동의" },
];

const SITE_CONDITION_QUESTIONS: readonly {
  id: string;
  question: string;
  yesSummary: string;
  noSummary: string;
}[] = [
  {
    id: "working",
    question: "잘 작동하나요?",
    yesSummary: "정상 작동 확인됨",
    noSummary: "고장·점검 필요",
  },
  {
    id: "elevator",
    question: "엘리베이터가 있나요? (또는 1층)",
    yesSummary: "엘리베이터 있음(또는 1층)",
    noSummary: "엘리베이터 없음(계단 운반)",
  },
  {
    id: "bulkClear",
    question: "여러 대 한 번에 정리하나요?",
    yesSummary: "다품목·매장 일괄 정리",
    noSummary: "단품 방문 매입",
  },
];

const CUSTOM_MODEL_OPTION = "__CUSTOM__";

export function PurchaseStepWidget() {
  const uid = useId();
  const [step, setStep] = useState<StepNumber>(1);
  const [maxReachedStep, setMaxReachedStep] = useState<StepNumber>(1);

  /* Step 1: 현재 선택 품목 + 실시간 모델 검색 + 담은 품목 리스트 */
  const [activeCategory, setActiveCategory] =
    useState<ProductCategoryValue>("에어컨/냉난방기");
  const [searchQuery, setSearchQuery] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);
  const [pendingYearModel, setPendingYearModel] =
    useState<BuybackModelEntry | null>(null);
  const [specItems, setSpecItems] = useState<BuybackSpecItem[]>([]);
  const [noModelBypass, setNoModelBypass] = useState(false);
  const [step1Error, setStep1Error] = useState<string | null>(null);

  /* 제조사·연도·모델 직접 선택 모달 상태 */
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerCategory, setPickerCategory] =
    useState<ProductCategoryValue>("에어컨/냉난방기");
  const [pickerBrand, setPickerBrand] = useState("삼성");
  const [pickerYear, setPickerYear] = useState<string>("2023년");
  const [pickerModelId, setPickerModelId] = useState("");
  const [pickerCustomModel, setPickerCustomModel] = useState("");
  const [pickerQty, setPickerQty] = useState(1);

  /* Step 2: 사진 첨부(AI 명판 분석) + 방문 지역 + 현장 확인 */
  const [region, setRegion] = useState("");
  const [step2Error, setStep2Error] = useState<string | null>(null);
  const [yesNoAnswers, setYesNoAnswers] = useState<
    Record<string, "yes" | "no">
  >({});
  const [analyzingAi, setAnalyzingAi] = useState(false);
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

  /* Step 3: 연락처 · 메모 · 동의 */
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [memo, setMemo] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submittedSuccess, setSubmittedSuccess] = useState(false);
  const [createdInquiryId, setCreatedInquiryId] = useState<string | null>(null);
  const [submittedTitle, setSubmittedTitle] = useState("");

  /* 모달 상태 */
  const [zoomGuide, setZoomGuide] = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);

  /* Refs */
  const lastAnalyzedFilesKeyRef = useRef("");
  const searchBoxRef = useRef<HTMLDivElement | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const step1HeadingRef = useRef<HTMLHeadingElement | null>(null);
  const step2HeadingRef = useRef<HTMLHeadingElement | null>(null);
  const step3HeadingRef = useRef<HTMLHeadingElement | null>(null);
  const regionInputRef = useRef<HTMLInputElement | null>(null);
  const nameInputRef = useRef<HTMLInputElement | null>(null);
  const phoneInputRef = useRef<HTMLInputElement | null>(null);
  const passwordInputRef = useRef<HTMLInputElement | null>(null);
  const agreedInputRef = useRef<HTMLInputElement | null>(null);
  const specItemSeqRef = useRef(1);

  const {
    selectedFiles,
    filePreviews,
    cachedUploadedUrls,
    setCachedUploadedUrls,
    handleFileChange,
    handleRemoveFile,
    clearAttachments,
  } = useInquiryAttachments({
    onFilesAdded: () => {
      setStep1Error(null);
      setStep2Error(null);
    },
    onEmptyAfterRemove: () => {
      setAiResult(null);
      lastAnalyzedFilesKeyRef.current = "";
    },
  });

  /* 검색 드롭다운 외부 클릭 닫기 */
  useEffect(() => {
    if (!searchFocused) return;
    const onPointerDown = (e: PointerEvent) => {
      if (
        searchBoxRef.current &&
        !searchBoxRef.current.contains(e.target as Node)
      ) {
        setSearchFocused(false);
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [searchFocused]);

  /* 직접 선택 모달 카테고리/브랜드/연도 동기화 헬퍼 */
  const syncPickerModels = (
    cat: ProductCategoryValue,
    brand: string,
    year: string
  ) => {
    const models = getBuybackModelsForSelection(cat, brand, year);
    setPickerModelId(models[0]?.id ?? CUSTOM_MODEL_OPTION);
    setPickerCustomModel("");
  };

  const openPickerModal = (cat?: ProductCategoryValue) => {
    const targetCat = cat || activeCategory;
    const brands = getBuybackBrandsForCategory(targetCat);
    const firstBrand = brands[0] ?? "삼성";
    const defaultYear = "2023년";
    setPickerCategory(targetCat);
    setPickerBrand(firstBrand);
    setPickerYear(defaultYear);
    setPickerQty(1);
    syncPickerModels(targetCat, firstBrand, defaultYear);
    setPickerOpen(true);
  };

  const handlePickerCategoryChange = (cat: ProductCategoryValue) => {
    const brands = getBuybackBrandsForCategory(cat);
    const nextBrand = brands[0] ?? "삼성";
    setPickerCategory(cat);
    setPickerBrand(nextBrand);
    setPickerQty(1);
    syncPickerModels(cat, nextBrand, pickerYear);
  };

  const handlePickerBrandChange = (brand: string) => {
    setPickerBrand(brand);
    syncPickerModels(pickerCategory, brand, pickerYear);
  };

  const handlePickerYearChange = (year: string) => {
    setPickerYear(year);
    syncPickerModels(pickerCategory, pickerBrand, year);
  };

  const pushSpecItem = (item: Omit<BuybackSpecItem, "id">) => {
    const id = `spec-${specItemSeqRef.current++}`;
    setSpecItems((prev) => [...prev, { id, ...item }]);
    setNoModelBypass(false);
    setStep1Error(null);
  };

  const handleAddFromPicker = (keepOpen: boolean) => {
    const available = getBuybackModelsForSelection(
      pickerCategory,
      pickerBrand,
      pickerYear
    );
    const chosen = available.find((m) => m.id === pickerModelId);
    const specLabel =
      pickerModelId === CUSTOM_MODEL_OPTION
        ? pickerCustomModel.trim() || "기타 모델"
        : chosen
        ? chosen.series
        : "기타 모델";

    pushSpecItem({
      category: pickerCategory,
      brand: pickerBrand,
      spec: specLabel,
      year: pickerYear,
      quantity: Math.max(1, Math.min(99, pickerQty)),
    });

    if (keepOpen) {
      toast.success("목록에 추가했습니다.");
      setPickerQty(1);
    } else {
      setPickerOpen(false);
    }
  };

  const handlePickSearchEntry = (entry: BuybackModelEntry) => {
    setSearchFocused(false);
    if (entry.years.length === 1) {
      pushSpecItem({
        category: entry.category,
        brand: entry.brand,
        spec: entry.series,
        year: entry.years[0],
        quantity: 1,
      });
      setSearchQuery("");
      setPendingYearModel(null);
      toast.success(`${entry.brand} ${entry.series} 추가됨`);
      return;
    }
    setPendingYearModel(entry);
    setSearchQuery("");
  };

  const handleConfirmPendingYear = (year: string) => {
    if (!pendingYearModel) return;
    pushSpecItem({
      category: pendingYearModel.category,
      brand: pendingYearModel.brand,
      spec: pendingYearModel.series,
      year,
      quantity: 1,
    });
    toast.success(`${pendingYearModel.brand} ${pendingYearModel.series} (${year}) 추가됨`);
    setPendingYearModel(null);
  };

  const handleAddCustomSearchQuery = () => {
    const trimmed = searchQuery.trim();
    if (!trimmed) return;
    const guessedYear = inferSamsungYearFromCode(trimmed) || "잘 모름";
    pushSpecItem({
      category: activeCategory,
      brand: "",
      spec: trimmed,
      year: guessedYear,
      quantity: 1,
    });
    setSearchQuery("");
    setSearchFocused(false);
    setPendingYearModel(null);
  };

  const removeSpecItem = (id: string) => {
    setSpecItems((prev) => prev.filter((item) => item.id !== id));
  };

  /* 전체 선택된 카테고리 집합 */
  const derivedCategorySet = new Set<ProductCategoryValue>();
  for (const item of specItems) derivedCategorySet.add(item.category);
  if (
    aiResult?.applianceCategory &&
    (PRODUCT_CATEGORIES as readonly string[]).includes(
      aiResult.applianceCategory
    )
  ) {
    derivedCategorySet.add(aiResult.applianceCategory as ProductCategoryValue);
  }
  if (derivedCategorySet.size === 0) {
    derivedCategorySet.add(activeCategory);
  }
  const derivedCategories = Array.from(derivedCategorySet);

  const focusStepHeading = (target: StepNumber) => {
    requestAnimationFrame(() => {
      if (target === 1) step1HeadingRef.current?.focus();
      if (target === 2) step2HeadingRef.current?.focus();
      if (target === 3) step3HeadingRef.current?.focus();
    });
  };

  const goToStep = (target: StepNumber) => {
    setStep(target);
    setMaxReachedStep((prev) => (target > prev ? target : prev));
    focusStepHeading(target);
  };

  const handleStep1Next = () => {
    if (specItems.length === 0 && !noModelBypass && selectedFiles.length === 0) {
      setStep1Error(
        "가전을 검색·선택하거나 '모델명 없이 접수'를 눌러 진행해 주세요."
      );
      return;
    }
    setStep1Error(null);
    goToStep(2);
  };

  const handleNoModelBypass = () => {
    setNoModelBypass(true);
    setStep1Error(null);
    goToStep(2);
  };

  const handleStep2Next = () => {
    if (!region.trim()) {
      setStep2Error("방문 지역을 고르거나 입력해 주세요.");
      regionInputRef.current?.focus();
      return;
    }
    setStep2Error(null);
    goToStep(3);
  };

  /* AI 명판 사진 자동 판독 */
  const runAiPhotoAnalyze = useCallback(async () => {
    if (selectedFiles.length === 0 || analyzingAi) return;
    setAnalyzingAi(true);
    try {
      const data = await analyzeInquiryPhotos({
        files: selectedFiles,
        inquiryType: "내 물건 팔기",
        userTitle: memo,
        userDescription: memo,
        userRegion: region,
        fallbackError: "사진 확인에 실패했습니다.",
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
        setActiveCategory(data.applianceCategory as ProductCategoryValue);
      }
    } catch {
      // 자동 분석 실패 시 수동 접수 흐름을 방해하지 않음
    } finally {
      setAnalyzingAi(false);
    }
  }, [analyzingAi, memo, region, selectedFiles]);

  useEffect(() => {
    if (selectedFiles.length === 0 || analyzingAi) return;
    const filesKey = selectedFiles
      .map((f) => `${f.name}:${f.size}:${f.lastModified}`)
      .join("|");
    if (filesKey === lastAnalyzedFilesKeyRef.current) return;
    lastAnalyzedFilesKeyRef.current = filesKey;
    void runAiPhotoAnalyze();
  }, [analyzingAi, selectedFiles, runAiPhotoAnalyze]);

  const setYesNoAnswer = (questionId: string, answer: "yes" | "no") => {
    setYesNoAnswers((prev) => {
      if (prev[questionId] === answer) {
        const next = { ...prev };
        delete next[questionId];
        return next;
      }
      return { ...prev, [questionId]: answer };
    });
  };

  const answeredConditionSummaries = SITE_CONDITION_QUESTIONS.map((q) => {
    const ans = yesNoAnswers[q.id];
    if (!ans) return null;
    return ans === "yes" ? q.yesSummary : q.noSummary;
  }).filter((v): v is string => Boolean(v));

  const guideInfo = INQUIRY_PHOTO_GUIDES["내 물건 팔기"];
  const nameplateGuide = getNameplateLocationGuide(derivedCategories);
  const sellNameplateStatus = evaluateSellNameplateStatus({
    hasPhotos: selectedFiles.length > 0,
    analyzing: analyzingAi,
    safetyLabelReadability: aiResult?.safetyLabelReadability,
    modelNumber: aiResult?.modelNumber,
    manufacturingDate: aiResult?.manufacturingDate,
    manualYear: specItems[0]?.year,
  });
  const sellModelYearPreview = buildSellModelYearSummaryLines({
    modelNumber: aiResult?.modelNumber,
    manufacturingDate: aiResult?.manufacturingDate,
    manualYear:
      specItems.length === 1 && specItems[0].year !== "잘 모름"
        ? specItems[0].year
        : undefined,
    safetyLabelReadability: aiResult?.safetyLabelReadability,
    hasPhotos: selectedFiles.length > 0,
  });

  const step3Readiness = getStep3Readiness({
    name,
    phone,
    password,
    agreed,
    requireRegion: true,
    region,
  });

  const selectionSummaryText = (() => {
    if (specItems.length > 0) {
      const first = specItems[0];
      const firstShort = BUYBACK_SPEC_CATALOG[first.category].shortLabel;
      const head = `[${firstShort}] ${formatBuybackSpecItemSummary(first)}`;
      return specItems.length > 1 ? `${head} 외 ${specItems.length - 1}건` : head;
    }
    if (selectedFiles.length > 0) {
      return `${BUYBACK_SPEC_CATALOG[activeCategory].shortLabel} · 사진 ${selectedFiles.length}장`;
    }
    return `${BUYBACK_SPEC_CATALOG[activeCategory].shortLabel} (모델명 미입력)`;
  })();

  const searchResults = searchQuery.trim()
    ? searchBuybackModels(searchQuery, activeCategory, 6)
    : getPopularModelsForCategory(activeCategory, 5);

  const inferredYearForQuery = searchQuery.trim()
    ? inferSamsungYearFromCode(searchQuery)
    : null;

  const pickerBrands = getBuybackBrandsForCategory(pickerCategory);
  const pickerModels = getBuybackModelsForSelection(
    pickerCategory,
    pickerBrand,
    pickerYear
  );

  /* 모달 상단 탭 키보드 이동 */
  const handlePickerTabKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const idx = PRODUCT_CATEGORIES.indexOf(pickerCategory);
    if (idx < 0) return;
    let nextIdx = idx;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") {
      e.preventDefault();
      nextIdx = (idx + 1) % PRODUCT_CATEGORIES.length;
    } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
      e.preventDefault();
      nextIdx =
        (idx - 1 + PRODUCT_CATEGORIES.length) % PRODUCT_CATEGORIES.length;
    } else if (e.key === "Home") {
      e.preventDefault();
      nextIdx = 0;
    } else if (e.key === "End") {
      e.preventDefault();
      nextIdx = PRODUCT_CATEGORIES.length - 1;
    } else {
      return;
    }
    const nextCat = PRODUCT_CATEGORIES[nextIdx];
    handlePickerCategoryChange(nextCat);
    document.getElementById(`${uid}-pick-tab-${nextCat}`)?.focus();
  };

  /* 최종 제출 */
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    if (!region.trim()) {
      toast.error("방문 지역을 고르거나 입력해 주세요.");
      goToStep(2);
      requestAnimationFrame(() => regionInputRef.current?.focus());
      return;
    }
    if (!name.trim()) {
      toast.error("이름을 입력해 주세요.");
      nameInputRef.current?.focus();
      return;
    }
    if (!isValidPhone(phone)) {
      toast.error("연락처를 정확히 입력해 주세요.");
      phoneInputRef.current?.focus();
      return;
    }
    const pwTrimmed = password.trim();
    if (pwTrimmed.length < 4 || pwTrimmed.length > 32) {
      toast.error("비밀번호 4자 이상을 입력해 주세요.");
      passwordInputRef.current?.focus();
      return;
    }
    if (!agreed) {
      toast.error("개인정보 수집·이용에 동의해 주세요.");
      agreedInputRef.current?.focus();
      return;
    }

    setSubmitting(true);
    try {
      let uploadedUrls = cachedUploadedUrls ?? [];
      if (!cachedUploadedUrls && selectedFiles.length > 0) {
        uploadedUrls = await uploadInquiryAttachmentsViaSignedUrl(selectedFiles);
        setCachedUploadedUrls(uploadedUrls);
      }

      const catSummary = derivedCategories.join(" · ");
      const autoTitle =
        specItems.length === 1
          ? `[내 물건 팔기] ${BUYBACK_SPEC_CATALOG[specItems[0].category].shortLabel} (${[specItems[0].brand, specItems[0].spec].filter(Boolean).join(" ")}) 견적 신청`
          : specItems.length > 1
          ? `[내 물건 팔기] ${BUYBACK_SPEC_CATALOG[specItems[0].category].shortLabel} 외 ${specItems.length - 1}건 견적 신청`
          : `[내 물건 팔기] ${catSummary} 견적 신청`;

      const specLines = buildBuybackSpecLines(specItems);
      const chipLine =
        answeredConditionSummaries.length > 0
          ? `• 현장 확인: ${answeredConditionSummaries.join(", ")}`
          : "";
      const modelYearSummary = buildSellModelYearSummaryLines({
        modelNumber: aiResult?.modelNumber,
        manufacturingDate: aiResult?.manufacturingDate,
        manualYear:
          specItems.length === 1 && specItems[0].year !== "잘 모름"
            ? specItems[0].year
            : undefined,
        safetyLabelReadability: aiResult?.safetyLabelReadability,
        hasPhotos: selectedFiles.length > 0,
      });

      const bodyContent = [
        `• 선택 품목: ${catSummary}`,
        ...specLines,
        ...modelYearSummary.lines,
        chipLine,
        memo.trim() ? `• 메모: ${memo.trim()}` : "",
      ]
        .filter(Boolean)
        .join("\n");

      const effectiveModelForInquiry =
        modelYearSummary.effectiveModel ||
        aiResult?.modelNumber ||
        (specItems.length === 1 ? specItems[0].spec : undefined);

      const structuredDescription = formatStructuredInquiryDescription({
        inquiryType: "내 물건 팔기",
        customerContent: bodyContent,
        applianceCategory: derivedCategories[0],
        region: region.trim() || "대전/충청",
        modelNumber: effectiveModelForInquiry,
        aiReference: aiResult
          ? {
              summaryNote:
                aiResult.summaryNote ||
                (aiResult.title
                  ? `[사진 판독] ${aiResult.title}`
                  : "사진 판독 정보"),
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
          password: pwTrimmed,
          inquiry_type: "내 물건 팔기",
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
        inquiry_type: "내 물건 팔기",
        has_photos: uploadedUrls.length > 0,
      });

      const newId = resJson.inquiryId;
      if (!resJson.telegramNotified && newId) {
        dispatchTelegramFallback({
          inquiryId: newId,
          name: name.trim(),
          phone: phone.trim(),
          type: "내 물건 팔기",
          title: autoTitle,
        });
      }

      clearAttachments();
      toast.success("매입 신청이 접수되었습니다.");
      setCreatedInquiryId(newId ? String(newId) : null);
      setSubmittedTitle(autoTitle);
      setSubmittedSuccess(true);
      setPassword("");
      setAgreed(false);
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : "접수에 실패했습니다."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const resetForm = () => {
    setSubmittedSuccess(false);
    setCreatedInquiryId(null);
    setSubmittedTitle("");
    setSpecItems([]);
    setSearchQuery("");
    setPendingYearModel(null);
    setNoModelBypass(false);
    setRegion("");
    setYesNoAnswers({});
    setMemo("");
    setAiResult(null);
    lastAnalyzedFilesKeyRef.current = "";
    setStep(1);
    setMaxReachedStep(1);
    focusStepHeading(1);
  };

  return (
    <div className="hb-card-elevated rounded-2xl border border-hb-border-strong/70 bg-white overflow-hidden">
      {/* 상단 위젯 헤더 + 미니멀 3단계 스텝퍼 */}
      <div className="px-5 pt-5 pb-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h2
              id="purchase-form-heading"
              className="text-hb-lg font-semibold tracking-[-0.02em] text-hb-ink"
            >
              방문 매입 신청
            </h2>
            <p className="mt-0.5 text-hb-xs text-hb-text-muted break-keep">
              모델을 검색하거나 품목만 골라 간편하게 접수하세요.
            </p>
          </div>
        </div>

        {!submittedSuccess && (
          <nav aria-label="매입 신청 단계" className="mt-4">
            <ol className="relative grid grid-cols-3 gap-1">
              <li
                aria-hidden="true"
                className="pointer-events-none absolute left-[17%] right-[17%] top-[13px] h-px bg-hb-border"
              />
              {STEP_META.map((item) => {
                const isActive = step === item.step;
                const isDone = step > item.step;
                const canJump =
                  item.step <= maxReachedStep && item.step !== step;
                return (
                  <li
                    key={item.step}
                    aria-current={isActive ? "step" : undefined}
                    className="relative z-10 flex flex-col items-center text-center"
                  >
                    <button
                      type="button"
                      disabled={!canJump}
                      onClick={() => canJump && goToStep(item.step)}
                      className={`flex flex-col items-center gap-1 rounded-lg px-1 py-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink ${
                        canJump ? "cursor-pointer" : "cursor-default"
                      }`}
                    >
                      <span
                        className={`grid h-[26px] w-[26px] place-items-center rounded-full border text-hb-xs font-semibold tabular-nums transition-colors ${
                          isActive
                            ? "border-hb-brand bg-hb-brand text-white"
                            : isDone
                            ? "border-hb-trust bg-hb-trust text-white"
                            : "border-hb-border-strong bg-white text-hb-text-muted"
                        }`}
                      >
                        {isDone ? (
                          <Icon d={ICON.check} className="w-3.5 h-3.5" />
                        ) : (
                          item.step
                        )}
                      </span>
                      <span
                        className={`text-hb-xs leading-tight whitespace-nowrap ${
                          isActive
                            ? "font-semibold text-hb-ink"
                            : isDone
                            ? "font-medium text-hb-trust"
                            : "font-medium text-hb-text-muted"
                        }`}
                      >
                        {item.label}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </nav>
        )}
      </div>

      {/* 본문 폼 영역 */}
      <div className="px-5 pb-5">
        {submittedSuccess ? (
          <div className="py-5 text-center space-y-4">
            <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-hb-trust-soft text-hb-trust">
              <Icon d={ICON.check} className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h3 className="text-hb-base font-semibold text-hb-ink">
                매입 신청이 접수되었습니다
              </h3>
              <p className="text-hb-xs sm:text-hb-sm text-hb-text-secondary break-keep">
                확인 후 남기신 연락처로 예상 매입가와 방문 일정을 알려드립니다.
              </p>
              {submittedTitle && (
                <p className="pt-1 text-hb-xs font-medium text-hb-text-muted break-keep">
                  {submittedTitle}
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <Link
                href={
                  createdInquiryId
                    ? `/inquiry?highlight=${encodeURIComponent(createdInquiryId)}`
                    : "/inquiry"
                }
                className="hb-btn-primary h-10 px-3 text-hb-xs whitespace-nowrap"
              >
                내 글 확인
              </Link>
              <button
                type="button"
                onClick={resetForm}
                className="hb-btn-outline h-10 px-3 text-hb-xs whitespace-nowrap cursor-pointer"
              >
                하나 더 신청
              </button>
            </div>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            aria-labelledby="purchase-form-heading"
            noValidate
          >
            {/* ═════════════ STEP 1: 품목 아이콘 + 모델 검색 + 직접 선택 ═════════════ */}
            {step === 1 && (
              <div className="space-y-4">
                <div className="space-y-2">
                  <h3
                    ref={step1HeadingRef}
                    tabIndex={-1}
                    className="flex items-center gap-1.5 text-hb-xs font-semibold text-hb-text-secondary focus:outline-none"
                  >
                    <span
                      aria-hidden="true"
                      className="h-1.5 w-1.5 rounded-full bg-hb-brand"
                    />
                    <span>매입 가능 가전</span>
                  </h3>

                  {/* 5종 스튜디오 컷아웃 아이콘 타일 */}
                  <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                    {PRODUCT_CATEGORIES.map((cat) => {
                      const isSelected = activeCategory === cat;
                      const count = specItems.filter(
                        (i) => i.category === cat
                      ).length;
                      const shortLabel = BUYBACK_SPEC_CATALOG[cat].shortLabel;
                      return (
                        <button
                          key={cat}
                          type="button"
                          aria-pressed={isSelected}
                          onClick={() => {
                            setActiveCategory(cat);
                            setPendingYearModel(null);
                            setStep1Error(null);
                          }}
                          className={`group relative flex flex-col items-center justify-center rounded-xl border px-1.5 py-2.5 text-center transition-[border-color,background-color,transform] duration-150 active:scale-[0.98] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation] ${
                            isSelected
                              ? "border-hb-brand bg-hb-orange-subtle/60"
                              : "border-transparent bg-hb-canvas hover:border-hb-border-strong"
                          }`}
                        >
                          {count > 0 && (
                            <span
                              aria-hidden="true"
                              className="absolute right-1 top-1 grid h-4 min-w-[16px] px-1 place-items-center rounded-full bg-hb-brand text-white text-hb-xs leading-none font-semibold tabular-nums"
                            >
                              {count}
                            </span>
                          )}
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={BUYBACK_CATEGORY_ICONS[cat]}
                            alt=""
                            width={48}
                            height={48}
                            loading="eager"
                            decoding="async"
                            referrerPolicy="no-referrer"
                            className="h-11 w-11 object-contain mix-blend-multiply select-none pointer-events-none"
                          />
                          <span
                            className={`mt-1.5 text-hb-xs whitespace-nowrap leading-none ${
                              isSelected
                                ? "font-semibold text-hb-brand-text"
                                : "font-medium text-hb-text-secondary group-hover:text-hb-ink"
                            }`}
                          >
                            {shortLabel}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 메인 모델명 검색 카드 */}
                <div ref={searchBoxRef} className="relative">
                  <div className="overflow-hidden rounded-xl border border-hb-border-strong bg-white shadow-2xs focus-within:border-hb-ink transition-colors">
                    <div className="bg-hb-brand px-4 py-2.5 text-hb-sm font-semibold text-white">
                      매입할 가전 검색하기
                    </div>
                    <div className="flex items-center gap-2 px-3.5 py-2.5 bg-white">
                      <label htmlFor={`${uid}-model-search`} className="sr-only">
                        모델명 또는 시리즈 검색
                      </label>
                      <input
                        id={`${uid}-model-search`}
                        type="search"
                        value={searchQuery}
                        onFocus={() => setSearchFocused(true)}
                        onChange={(e) => {
                          setSearchQuery(e.target.value);
                          setSearchFocused(true);
                          setPendingYearModel(null);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" && !e.nativeEvent.isComposing) {
                            e.preventDefault();
                            if (searchResults.length > 0 && searchQuery.trim()) {
                              handlePickSearchEntry(searchResults[0]);
                            } else if (searchQuery.trim()) {
                              handleAddCustomSearchQuery();
                            }
                          }
                        }}
                        placeholder={BUYBACK_CATEGORY_PLACEHOLDERS[activeCategory]}
                        autoComplete="off"
                        spellCheck={false}
                        className="w-full min-h-[28px] bg-transparent text-hb-base sm:text-hb-sm text-hb-ink placeholder:text-hb-text-muted focus:outline-none"
                      />
                      <Icon
                        d={ICON.search}
                        className="h-4 w-4 shrink-0 text-hb-text-muted"
                      />
                    </div>
                  </div>

                  {/* 검색 자동완성 결과 드롭다운 */}
                  {searchFocused && (
                    <div className="mt-1.5 rounded-xl border border-hb-border-strong bg-white shadow-floating overflow-hidden">
                      <div className="flex items-center justify-between border-b border-hb-border bg-hb-canvas/70 px-3.5 py-2 text-hb-xs text-hb-text-muted">
                        <span>
                          {searchQuery.trim()
                            ? `'${searchQuery.trim()}' 검색 결과`
                            : `${BUYBACK_SPEC_CATALOG[activeCategory].shortLabel} 주요 모델`}
                        </span>
                        <button
                          type="button"
                          onClick={() => setSearchFocused(false)}
                          className="font-medium text-hb-text-secondary hover:text-hb-ink cursor-pointer"
                        >
                          닫기
                        </button>
                      </div>

                      <ul className="max-h-60 overflow-y-auto divide-y divide-hb-border/70">
                        {searchResults.map((entry) => (
                          <li key={entry.id}>
                            <button
                              type="button"
                              onClick={() => handlePickSearchEntry(entry)}
                              className="w-full flex items-center justify-between gap-2 px-3.5 py-2.5 text-left hover:bg-hb-canvas/80 transition-colors cursor-pointer"
                            >
                              <div className="min-w-0">
                                <p className="text-hb-xs sm:text-hb-sm font-semibold text-hb-ink truncate">
                                  {entry.brand} {entry.series}
                                </p>
                                <p className="text-hb-xs text-hb-text-muted truncate tabular-nums">
                                  {entry.modelPrefix}
                                </p>
                              </div>
                              <span className="shrink-0 rounded-md bg-hb-canvas px-2 py-0.5 text-hb-xs font-medium text-hb-text-secondary tabular-nums">
                                {entry.years.length === 1
                                  ? entry.years[0]
                                  : "연도 선택"}
                              </span>
                            </button>
                          </li>
                        ))}

                        {searchQuery.trim().length >= 2 && (
                          <li>
                            <button
                              type="button"
                              onClick={handleAddCustomSearchQuery}
                              className="w-full flex items-center justify-between gap-2 bg-hb-orange-subtle/50 px-3.5 py-2.5 text-left hover:bg-hb-orange-subtle transition-colors cursor-pointer"
                            >
                              <span className="text-hb-xs sm:text-hb-sm font-semibold text-hb-brand-text truncate">
                                + &ldquo;{searchQuery.trim()}&rdquo; 그대로 추가
                              </span>
                              {inferredYearForQuery && (
                                <span className="shrink-0 text-hb-xs font-semibold text-hb-trust tabular-nums">
                                  {inferredYearForQuery} 추정
                                </span>
                              )}
                            </button>
                          </li>
                        )}
                      </ul>
                    </div>
                  )}
                </div>

                {/* 검색 결과 선택 후 연도 1클릭 확정 바 */}
                {pendingYearModel && (
                  <div className="rounded-xl border border-hb-orange-border bg-hb-orange-subtle/50 p-3.5 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-hb-xs font-semibold text-hb-brand-text">
                          제조연도를 선택해 주세요
                        </p>
                        <p className="text-hb-sm font-semibold text-hb-ink truncate">
                          {pendingYearModel.brand} {pendingYearModel.series}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setPendingYearModel(null)}
                        aria-label="연도 선택 닫기"
                        className="grid h-6 w-6 place-items-center rounded text-hb-text-muted hover:text-hb-ink cursor-pointer"
                      >
                        <Icon d={ICON.close} className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {[...pendingYearModel.years, "잘 모름"].map((yr) => (
                        <button
                          key={yr}
                          type="button"
                          onClick={() => handleConfirmPendingYear(yr)}
                          className="min-h-[34px] rounded-lg border border-hb-border-strong bg-white px-2.5 text-hb-xs font-semibold text-hb-ink hover:border-hb-brand hover:text-hb-brand-text transition-colors cursor-pointer tabular-nums"
                        >
                          {yr}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* 담은 품목 목록 + 다음 버튼 */}
                {specItems.length > 0 && (
                  <div className="space-y-2.5">
                    <div className="rounded-xl border border-hb-border bg-hb-canvas/70 p-3 space-y-2">
                      <div className="flex items-center justify-between gap-2 text-hb-xs">
                        <span className="font-semibold text-hb-ink">
                          담은 가전{" "}
                          <span className="text-hb-brand-text tabular-nums">
                            {specItems.length}건
                          </span>
                        </span>
                        <button
                          type="button"
                          onClick={() => openPickerModal()}
                          className="font-medium text-hb-brand-text hover:underline cursor-pointer"
                        >
                          + 더 담기
                        </button>
                      </div>
                      <ul className="space-y-1.5">
                        {specItems.map((item) => (
                          <li
                            key={item.id}
                            className="flex items-center justify-between gap-2 rounded-lg border border-hb-border bg-white px-2.5 py-2 text-hb-xs"
                          >
                            <span className="min-w-0 break-keep text-hb-ink">
                              <strong className="font-semibold mr-1.5">
                                {BUYBACK_SPEC_CATALOG[item.category].shortLabel}
                              </strong>
                              <span className="text-hb-text-secondary">
                                {formatBuybackSpecItemSummary(item)}
                              </span>
                            </span>
                            <button
                              type="button"
                              onClick={() => removeSpecItem(item.id)}
                              aria-label="품목 삭제"
                              className="grid h-6 w-6 shrink-0 place-items-center rounded text-hb-text-muted hover:bg-hb-canvas hover:text-hb-ink cursor-pointer"
                            >
                              <Icon d={ICON.close} className="w-3.5 h-3.5" />
                            </button>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <button
                      type="button"
                      onClick={handleStep1Next}
                      className="hb-btn-primary h-11 w-full px-4 text-hb-sm cursor-pointer [touch-action:manipulation]"
                    >
                      <span>다음 (정보 입력)</span>
                      <Icon d={ICON.right} className="w-4 h-4 shrink-0" />
                    </button>
                  </div>
                )}

                {step1Error && (
                  <p
                    role="alert"
                    className="rounded-lg border border-hb-orange-border bg-hb-orange-subtle px-3 py-2 text-hb-xs font-medium text-hb-brand-text"
                  >
                    {step1Error}
                  </p>
                )}

                {/* 하단 깔끔한 원형 필 보조 버튼 2종 */}
                <div className="flex flex-col items-center gap-2 pt-2 text-center">
                  <p className="text-hb-xs text-hb-text-muted">
                    찾는 모델이 없나요?
                  </p>
                  <button
                    type="button"
                    onClick={() => openPickerModal()}
                    className="inline-flex h-10 items-center justify-center gap-2 rounded-full bg-hb-orange-subtle px-5 text-hb-xs sm:text-hb-sm font-semibold text-hb-brand-text hover:bg-hb-brand hover:text-white transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation]"
                  >
                    <Icon d={ICON.grid} className="h-4 w-4 shrink-0" />
                    <span>제조사·연도로 선택</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleNoModelBypass}
                    className="inline-flex h-10 items-center justify-center gap-2 rounded-full bg-hb-canvas px-5 text-hb-xs sm:text-hb-sm font-semibold text-hb-ink hover:bg-hb-border transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation]"
                  >
                    <span className="grid h-4 w-4 place-items-center rounded-full bg-hb-brand text-white">
                      <Icon d={ICON.plus} className="h-3 w-3" />
                    </span>
                    <span>모델명 없이 접수</span>
                  </button>
                </div>
              </div>
            )}

            {/* ═════════════ STEP 2: 사진 · 방문 지역 · 현장 확인 ═════════════ */}
            {step === 2 && (
              <div className="space-y-3.5">
                <div className="flex items-center justify-between gap-2 rounded-lg bg-hb-canvas/80 px-3 py-2 text-hb-xs">
                  <span className="min-w-0 truncate text-hb-text-secondary">
                    <strong className="font-semibold text-hb-ink mr-1.5">
                      품목
                    </strong>
                    {selectionSummaryText}
                  </span>
                  <button
                    type="button"
                    onClick={() => goToStep(1)}
                    className="shrink-0 font-semibold text-hb-brand-text hover:underline cursor-pointer rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink"
                  >
                    변경
                  </button>
                </div>

                <h3
                  ref={step2HeadingRef}
                  tabIndex={-1}
                  className="sr-only focus:outline-none"
                >
                  2단계 사진과 방문 지역 입력
                </h3>

                {/* 사진 첨부 (선택) */}
                <div className="space-y-1.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-hb-sm font-semibold text-hb-ink">
                      사진{" "}
                      <span className="text-hb-xs font-normal text-hb-text-muted">
                        (선택)
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setZoomGuide(true)}
                      className="text-hb-xs font-medium text-hb-brand-text hover:underline cursor-pointer whitespace-nowrap shrink-0 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink"
                    >
                      촬영 예시
                    </button>
                  </div>

                  <input
                    ref={photoInputRef}
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    onChange={handleFileChange}
                  />

                  {selectedFiles.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-hb-border-strong bg-hb-canvas/70 px-3 py-2.5 flex items-center justify-between gap-2.5">
                      <button
                        type="button"
                        onClick={() => photoInputRef.current?.click()}
                        className="flex flex-1 min-w-0 min-h-[44px] items-center gap-2.5 text-left cursor-pointer rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation]"
                      >
                        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-hb-border bg-white text-hb-ink">
                          <Icon d={ICON.camera} className="w-4 h-4" />
                        </span>
                        <span className="min-w-0">
                          <span className="block text-hb-xs sm:text-hb-sm font-semibold text-hb-ink leading-snug break-keep">
                            사진 올리기
                          </span>
                          <span className="mt-0.5 block text-hb-xs text-hb-text-muted leading-snug break-keep">
                            없어도 접수 가능 · 정면·스티커 2장
                          </span>
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => photoInputRef.current?.click()}
                        className="hb-btn-outline h-9 px-3 text-hb-xs shrink-0 whitespace-nowrap cursor-pointer [touch-action:manipulation]"
                      >
                        선택
                      </button>
                    </div>
                  ) : (
                    <div className="rounded-xl bg-hb-canvas/70 p-3 space-y-2">
                      <div className="flex items-center justify-between gap-2 text-hb-xs">
                        <span className="font-semibold text-hb-ink">
                          사진{" "}
                          <span className="text-hb-brand-text tabular-nums">
                            {selectedFiles.length} / {MAX_INQUIRY_PHOTOS}
                          </span>
                        </span>
                        <button
                          type="button"
                          onClick={() => setZoomGuide(true)}
                          className="font-medium text-hb-brand-text hover:underline cursor-pointer"
                        >
                          스티커 위치
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {filePreviews.map((src, i) => (
                          <div
                            key={src}
                            className="relative h-14 w-14 overflow-hidden rounded-lg bg-white border border-hb-border shrink-0"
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
                              className="absolute right-0.5 top-0.5 grid h-5 w-5 place-items-center rounded-md bg-hb-ink/85 text-white hover:bg-hb-brand cursor-pointer"
                            >
                              <Icon d={ICON.close} className="w-3 h-3" />
                            </button>
                          </div>
                        ))}
                        {selectedFiles.length < MAX_INQUIRY_PHOTOS && (
                          <button
                            type="button"
                            onClick={() => photoInputRef.current?.click()}
                            aria-label="사진 추가"
                            className="flex h-14 w-14 flex-col items-center justify-center rounded-lg border border-dashed border-hb-border-strong bg-white text-hb-xs font-semibold text-hb-text-secondary hover:border-hb-ink hover:text-hb-ink cursor-pointer"
                          >
                            <Icon d={ICON.plus} className="w-4 h-4" />
                          </button>
                        )}
                      </div>

                      {sellNameplateStatus === "checking" && (
                        <p
                          role="status"
                          className="text-hb-xs font-medium text-hb-text-secondary"
                        >
                          사진에서 모델명·연식을 확인하고 있어요...
                        </p>
                      )}
                      {sellNameplateStatus === "label_verified" && (
                        <p className="text-hb-xs font-semibold text-hb-trust">
                          스티커 확인됨 ·{" "}
                          {[
                            aiResult?.applianceCategory,
                            sellModelYearPreview.effectiveModel,
                            sellModelYearPreview.effectiveYear,
                          ]
                            .filter(Boolean)
                            .join(" · ") || "확인 완료"}
                        </p>
                      )}
                      {(sellNameplateStatus === "missing_label" ||
                        sellNameplateStatus === "unreadable_label") && (
                        <p className="text-hb-xs text-hb-text-secondary leading-snug break-keep">
                          {nameplateGuide.where} 스티커 사진이 있으면 더 빨라요.
                        </p>
                      )}
                    </div>
                  )}
                </div>

                {/* 방문 지역 (필수) */}
                <fieldset className="min-w-0 space-y-1.5">
                  <legend className="text-hb-sm font-semibold text-hb-ink">
                    방문 지역 <span className="text-hb-brand-text">*</span>
                  </legend>
                  <div className="flex flex-wrap gap-1.5">
                    {WIZARD_QUICK_REGIONS.map((preset) => {
                      const trimmed = region.trim();
                      const isSelected =
                        trimmed === preset || trimmed.startsWith(`${preset} `);
                      return (
                        <button
                          key={preset}
                          type="button"
                          aria-pressed={isSelected}
                          onClick={() => {
                            setStep2Error(null);
                            setRegion((prev) => applyQuickRegion(prev, preset));
                          }}
                          className={`min-h-[36px] sm:min-h-[32px] rounded-lg border px-2.5 text-hb-xs whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation] ${
                            isSelected
                              ? "border-hb-ink bg-hb-ink text-white font-semibold"
                              : "border-hb-border bg-white text-hb-text-secondary font-medium hover:border-hb-border-strong hover:text-hb-ink"
                          }`}
                        >
                          {preset}
                        </button>
                      );
                    })}
                  </div>
                  <label htmlFor={`${uid}-region`} className="sr-only">
                    동 이름 (선택)
                  </label>
                  <input
                    ref={regionInputRef}
                    id={`${uid}-region`}
                    name="region"
                    type="text"
                    autoComplete="street-address"
                    enterKeyHint="next"
                    value={region}
                    onChange={(e) => {
                      setStep2Error(null);
                      setRegion(e.target.value);
                    }}
                    placeholder="동 이름 (선택 · 예: 둔산동)"
                    className="w-full min-h-[44px] sm:min-h-[40px] rounded-lg border border-hb-border-strong bg-white px-3 text-hb-base sm:text-hb-sm text-hb-ink placeholder:text-hb-text-muted transition-colors focus:border-hb-ink focus:outline-none focus:ring-2 focus:ring-hb-ink/10"
                  />
                </fieldset>

                {/* 간단한 현장 확인 (선택) */}
                <div className="divide-y divide-hb-border/70 rounded-xl border border-hb-border bg-white px-3">
                  {SITE_CONDITION_QUESTIONS.map((q) => {
                    const val = yesNoAnswers[q.id];
                    return (
                      <div
                        key={q.id}
                        className="flex items-center justify-between gap-2 py-2"
                      >
                        <span className="text-hb-xs font-medium text-hb-ink leading-snug break-keep">
                          {q.question}
                        </span>
                        <div
                          role="group"
                          aria-label={q.question}
                          className="inline-flex items-center gap-1 shrink-0"
                        >
                          <button
                            type="button"
                            aria-pressed={val === "yes"}
                            onClick={() => setYesNoAnswer(q.id, "yes")}
                            className={`h-7 rounded-lg border px-2.5 text-hb-xs font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation] ${
                              val === "yes"
                                ? "border-hb-ink bg-hb-ink text-white"
                                : "border-hb-border bg-white text-hb-text-secondary hover:border-hb-ink hover:text-hb-ink"
                            }`}
                          >
                            예
                          </button>
                          <button
                            type="button"
                            aria-pressed={val === "no"}
                            onClick={() => setYesNoAnswer(q.id, "no")}
                            className={`h-7 rounded-lg border px-2.5 text-hb-xs font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation] ${
                              val === "no"
                                ? "border-hb-ink bg-hb-ink text-white"
                                : "border-hb-border bg-white text-hb-text-secondary hover:border-hb-ink hover:text-hb-ink"
                            }`}
                          >
                            아니요
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {step2Error && (
                  <p
                    role="alert"
                    className="rounded-lg border border-hb-orange-border bg-hb-orange-subtle px-3 py-2 text-hb-xs font-medium text-hb-brand-text"
                  >
                    {step2Error}
                  </p>
                )}

                <div className="flex items-center gap-2 pt-0.5">
                  <button
                    type="button"
                    onClick={() => goToStep(1)}
                    className="hb-btn-outline h-11 px-3.5 text-hb-xs sm:text-hb-sm shrink-0 cursor-pointer [touch-action:manipulation]"
                  >
                    <Icon d={ICON.left} className="w-4 h-4 shrink-0" />
                    <span>이전</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleStep2Next}
                    className="hb-btn-primary h-11 flex-1 px-4 text-hb-sm cursor-pointer [touch-action:manipulation]"
                  >
                    <span>다음</span>
                    <Icon d={ICON.right} className="w-4 h-4 shrink-0" />
                  </button>
                </div>
              </div>
            )}

            {/* ═════════════ STEP 3: 연락처 · 동의 · 신청 ═════════════ */}
            {step === 3 && (
              <div className="space-y-3">
                <h3
                  ref={step3HeadingRef}
                  tabIndex={-1}
                  className="sr-only focus:outline-none"
                >
                  3단계 연락처 입력
                </h3>

                {/* 1·2단계 요약 */}
                <div className="rounded-xl bg-hb-canvas/80 px-3 py-2.5 text-hb-xs space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="min-w-0 truncate text-hb-text-secondary">
                      <strong className="font-semibold text-hb-ink mr-1.5">
                        품목
                      </strong>
                      {selectionSummaryText}
                    </span>
                    <button
                      type="button"
                      onClick={() => goToStep(1)}
                      className="shrink-0 font-semibold text-hb-brand-text hover:underline cursor-pointer"
                    >
                      변경
                    </button>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="min-w-0 truncate text-hb-text-secondary">
                      <strong className="font-semibold text-hb-ink mr-1.5">
                        지역
                      </strong>
                      {region.trim()}
                      {selectedFiles.length > 0 &&
                        ` · 사진 ${selectedFiles.length}장`}
                    </span>
                    <button
                      type="button"
                      onClick={() => goToStep(2)}
                      className="shrink-0 font-semibold text-hb-brand-text hover:underline cursor-pointer"
                    >
                      변경
                    </button>
                  </div>
                </div>

                {/* 단일 열 입력 */}
                <div className="space-y-2.5">
                  <div className="space-y-1">
                    <label
                      htmlFor={`${uid}-name`}
                      className="block text-hb-xs font-medium text-hb-text-secondary"
                    >
                      이름 <span className="text-hb-brand-text">*</span>
                    </label>
                    <input
                      ref={nameInputRef}
                      id={`${uid}-name`}
                      name="contact_name"
                      type="text"
                      autoComplete="name"
                      enterKeyHint="next"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="홍길동"
                      className="w-full min-h-[44px] sm:min-h-[40px] rounded-lg border border-hb-border-strong bg-white px-3 text-hb-base sm:text-hb-sm text-hb-ink placeholder:text-hb-text-muted focus:border-hb-ink focus:outline-none focus:ring-2 focus:ring-hb-ink/10"
                    />
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <label
                        htmlFor={`${uid}-phone`}
                        className="block text-hb-xs font-medium text-hb-text-secondary"
                      >
                        연락처 <span className="text-hb-brand-text">*</span>
                      </label>
                      {step3Readiness.phoneValid && (
                        <span className="text-hb-xs font-semibold text-hb-trust">
                          확인됨
                        </span>
                      )}
                    </div>
                    <input
                      ref={phoneInputRef}
                      id={`${uid}-phone`}
                      name="tel"
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      enterKeyHint="next"
                      required
                      value={phone}
                      onChange={(e) => setPhone(formatPhone(e.target.value))}
                      placeholder="010-0000-0000"
                      className="w-full min-h-[44px] sm:min-h-[40px] rounded-lg border border-hb-border-strong bg-white px-3 text-hb-base sm:text-hb-sm text-hb-ink placeholder:text-hb-text-muted focus:border-hb-ink focus:outline-none focus:ring-2 focus:ring-hb-ink/10 tabular-nums"
                    />
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <label
                        htmlFor={`${uid}-password`}
                        className="block text-hb-xs font-medium text-hb-text-secondary"
                      >
                        비밀번호{" "}
                        <span className="text-hb-text-muted">(4자 이상)</span>{" "}
                        <span className="text-hb-brand-text">*</span>
                      </label>
                      <button
                        type="button"
                        aria-pressed={showPassword}
                        onClick={() => setShowPassword((v) => !v)}
                        className="text-hb-xs font-medium text-hb-text-muted hover:text-hb-ink cursor-pointer rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink"
                      >
                        {showPassword ? "숨김" : "보기"}
                      </button>
                    </div>
                    <input
                      ref={passwordInputRef}
                      id={`${uid}-password`}
                      name="new_password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="new-password"
                      enterKeyHint="next"
                      required
                      minLength={4}
                      maxLength={32}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="내 글 확인용 4자리"
                      className="w-full min-h-[44px] sm:min-h-[40px] rounded-lg border border-hb-border-strong bg-white px-3 text-hb-base sm:text-hb-sm text-hb-ink placeholder:text-hb-text-muted focus:border-hb-ink focus:outline-none focus:ring-2 focus:ring-hb-ink/10"
                    />
                  </div>

                  <div className="space-y-1">
                    <label
                      htmlFor={`${uid}-memo`}
                      className="block text-hb-xs font-medium text-hb-text-secondary"
                    >
                      메모 <span className="text-hb-text-muted">(선택)</span>
                    </label>
                    <input
                      id={`${uid}-memo`}
                      name="memo"
                      type="text"
                      enterKeyHint="done"
                      value={memo}
                      onChange={(e) => setMemo(e.target.value)}
                      placeholder="희망 날짜, 에어컨 철거 여부 등"
                      className="w-full min-h-[44px] sm:min-h-[40px] rounded-lg border border-hb-border-strong bg-white px-3 text-hb-base sm:text-hb-sm text-hb-ink placeholder:text-hb-text-muted focus:border-hb-ink focus:outline-none focus:ring-2 focus:ring-hb-ink/10"
                    />
                  </div>
                </div>

                {/* 개인정보 동의 */}
                <div className="flex items-center justify-between gap-2 pt-0.5">
                  <label
                    htmlFor={`${uid}-agreed`}
                    className="inline-flex items-center gap-2 cursor-pointer select-none min-w-0 [touch-action:manipulation]"
                  >
                    <input
                      ref={agreedInputRef}
                      id={`${uid}-agreed`}
                      type="checkbox"
                      checked={agreed}
                      onChange={(e) => setAgreed(e.target.checked)}
                      className="peer sr-only"
                    />
                    <span
                      aria-hidden="true"
                      className={`grid h-5 w-5 shrink-0 place-items-center rounded border transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-hb-ink peer-focus-visible:ring-offset-2 ${
                        agreed
                          ? "border-hb-ink bg-hb-ink text-white"
                          : "border-hb-border-strong bg-white text-transparent"
                      }`}
                    >
                      <Icon d={ICON.check} className="w-3 h-3" />
                    </span>
                    <span className="text-hb-xs sm:text-hb-sm font-medium text-hb-ink break-keep">
                      개인정보 수집·이용 동의
                    </span>
                  </label>
                  <button
                    type="button"
                    onClick={() => setPrivacyOpen(true)}
                    className="rounded-lg border border-hb-border bg-white px-2.5 py-1 text-hb-xs font-medium text-hb-text-secondary hover:border-hb-ink hover:text-hb-ink transition-colors shrink-0 cursor-pointer"
                  >
                    보기
                  </button>
                </div>

                {/* 제출 버튼 */}
                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => goToStep(2)}
                    className="hb-btn-outline h-12 px-3.5 text-hb-xs sm:text-hb-sm shrink-0 cursor-pointer [touch-action:manipulation]"
                  >
                    <Icon d={ICON.left} className="w-4 h-4 shrink-0" />
                    <span>이전</span>
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="hb-btn-accent h-12 flex-1 px-4 text-hb-sm sm:text-hb-base cursor-pointer disabled:opacity-60 [touch-action:manipulation]"
                  >
                    <span>
                      {submitting ? "접수 중..." : "매입 신청하기"}
                    </span>
                  </button>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-hb-xs text-hb-text-muted">
                  <span>
                    {step3Readiness.missingHint ||
                      "비밀글로 접수되며 확인 후 연락드립니다"}
                  </span>
                  <a
                    href={smsHref(
                      STORE.mobile,
                      `[${STORE.name} 매입 문의] 품목: ${selectionSummaryText}${
                        region.trim() ? ` / 지역: ${region.trim()}` : ""
                      } 문의드립니다.`
                    )}
                    onClick={() =>
                      trackEvent("click_sms_consult", {
                        location: "purchase_step_widget",
                        inquiry_type: "내 물건 팔기",
                      })
                    }
                    className="inline-flex items-center gap-1 font-medium text-hb-text-secondary hover:text-hb-brand-text shrink-0"
                  >
                    <Icon
                      d={ICON.sms}
                      className="w-3.5 h-3.5 text-hb-brand-text"
                    />
                    <span>문자 문의</span>
                  </a>
                </div>
              </div>
            )}
          </form>
        )}
      </div>

      {/* 하단 바로 문의하기 바 */}
      <div className="border-t border-hb-border bg-hb-canvas/60 px-5 py-3.5 space-y-2.5">
        <div className="flex items-center justify-between gap-2 text-hb-xs">
          <span className="font-semibold text-hb-ink">바로 문의하기</span>
          <span className="text-hb-text-muted tabular-nums">{STORE.hours}</span>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <TrackedKakaoLink
            location="purchase_sidebar"
            className="hb-btn-kakao h-10 w-full px-3 text-hb-xs sm:text-hb-sm whitespace-nowrap"
          >
            <Icon d={ICON.chat} className="h-4 w-4 shrink-0" />
            <span>카톡 문의</span>
          </TrackedKakaoLink>
          <DesktopAwarePhoneLink
            phone={STORE.tel}
            location="purchase_sidebar"
            className="hb-btn-phone h-10 w-full px-3 text-hb-xs sm:text-hb-sm whitespace-nowrap tabular-nums"
          >
            <Icon d={ICON.phone} className="h-4 w-4 shrink-0" />
            <span>전화 문의</span>
          </DesktopAwarePhoneLink>
        </div>
        <div className="flex items-center justify-between gap-2 text-hb-xs text-hb-text-muted tabular-nums">
          <span>
            대표{" "}
            <DesktopAwarePhoneLink
              phone={STORE.tel}
              label="대표 전화"
              location="purchase_sidebar_tel"
              className="font-medium text-hb-text-secondary hover:underline"
            >
              {STORE.tel}
            </DesktopAwarePhoneLink>
          </span>
          <span>
            매입 직통{" "}
            <DesktopAwarePhoneLink
              phone={STORE.mobile}
              label="매입 직통"
              location="purchase_sidebar_mobile"
              className="font-semibold text-hb-brand-text hover:underline"
            >
              {STORE.mobile}
            </DesktopAwarePhoneLink>
          </span>
        </div>
      </div>

      {/* ═════════════ 제조사 · 연도 · 모델 선택 모달 (깔끔한 3단 드롭다운 + 상단 스튜디오 아이콘 탭) ═════════════ */}
      {pickerOpen && (
        <Modal
          open={pickerOpen}
          onClose={() => setPickerOpen(false)}
          label="매입 가전 직접 선택"
          panelClassName="max-w-lg w-full"
        >
          <div className="overflow-hidden rounded-2xl border border-hb-border bg-white shadow-floating flex flex-col max-h-[86vh]">
            <div className="flex items-center justify-between gap-3 border-b border-hb-border px-5 py-4 bg-white shrink-0">
              <div className="min-w-0">
                <p className="text-hb-xs font-semibold text-hb-brand-text">
                  제조사 · 연도별 선택
                </p>
                <h3 className="mt-0.5 text-hb-base sm:text-hb-lg font-semibold text-hb-ink tracking-[-0.02em]">
                  매입 가전 선택하기
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPickerOpen(false)}
                aria-label="닫기"
                className="grid h-8 w-8 place-items-center rounded-lg text-hb-text-muted hover:bg-hb-canvas hover:text-hb-ink transition-colors cursor-pointer"
              >
                <Icon d={ICON.close} className="w-4 h-4" />
              </button>
            </div>

            {/* 상단 5종 스튜디오 아이콘 가로 탭 */}
            <div
              role="tablist"
              aria-orientation="horizontal"
              aria-label="가전 품목"
              onKeyDown={handlePickerTabKeyDown}
              className="grid grid-cols-5 gap-1.5 border-b border-hb-border bg-hb-canvas/70 px-4 py-3 shrink-0"
            >
              {PRODUCT_CATEGORIES.map((cat) => {
                const selected = pickerCategory === cat;
                const shortLabel = BUYBACK_SPEC_CATALOG[cat].shortLabel;
                return (
                  <button
                    key={cat}
                    id={`${uid}-pick-tab-${cat}`}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    tabIndex={selected ? 0 : -1}
                    onClick={() => handlePickerCategoryChange(cat)}
                    className={`flex flex-col items-center justify-center rounded-xl border py-2 px-1 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation] ${
                      selected
                        ? "border-hb-brand bg-white text-hb-brand-text font-semibold shadow-2xs"
                        : "border-transparent bg-transparent text-hb-text-secondary font-medium hover:bg-white/60 hover:text-hb-ink"
                    }`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={BUYBACK_CATEGORY_ICONS[cat]}
                      alt=""
                      width={32}
                      height={32}
                      loading="eager"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      className="h-8 w-8 object-contain mix-blend-multiply"
                    />
                    <span className="mt-1 text-hb-xs whitespace-nowrap leading-none">
                      {shortLabel}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* 3단 드롭다운 (제조사 → 제조연도 → 대표 모델) */}
            <div
              role="tabpanel"
              aria-labelledby={`${uid}-pick-tab-${pickerCategory}`}
              className="overflow-y-auto bg-white px-5 py-5 space-y-4"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="space-y-1.5">
                  <label
                    htmlFor={`${uid}-pick-brand`}
                    className="block text-hb-xs font-semibold text-hb-text-secondary"
                  >
                    제조사
                  </label>
                  <select
                    id={`${uid}-pick-brand`}
                    value={pickerBrand}
                    onChange={(e) => handlePickerBrandChange(e.target.value)}
                    className="w-full min-h-[44px] rounded-lg border border-hb-border-strong bg-white px-3 text-hb-base sm:text-hb-sm text-hb-ink focus:border-hb-ink focus:outline-none focus:ring-2 focus:ring-hb-ink/10"
                  >
                    {pickerBrands.map((brand) => (
                      <option key={brand} value={brand}>
                        {brand}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor={`${uid}-pick-year`}
                    className="block text-hb-xs font-semibold text-hb-text-secondary"
                  >
                    제조연도
                  </label>
                  <select
                    id={`${uid}-pick-year`}
                    value={pickerYear}
                    onChange={(e) => handlePickerYearChange(e.target.value)}
                    className="w-full min-h-[44px] rounded-lg border border-hb-border-strong bg-white px-3 text-hb-base sm:text-hb-sm text-hb-ink focus:border-hb-ink focus:outline-none focus:ring-2 focus:ring-hb-ink/10 tabular-nums"
                  >
                    {BUYBACK_YEARS.map((yr) => (
                      <option key={yr} value={yr}>
                        {yr}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor={`${uid}-pick-model`}
                  className="block text-hb-xs font-semibold text-hb-text-secondary"
                >
                  모델 · 시리즈 ({pickerBrand} · {pickerYear})
                </label>
                <select
                  id={`${uid}-pick-model`}
                  value={pickerModelId}
                  onChange={(e) => setPickerModelId(e.target.value)}
                  className="w-full min-h-[44px] rounded-lg border border-hb-border-strong bg-white px-3 text-hb-base sm:text-hb-sm text-hb-ink focus:border-hb-ink focus:outline-none focus:ring-2 focus:ring-hb-ink/10"
                >
                  {pickerModels.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.series} ({m.modelPrefix})
                    </option>
                  ))}
                  <option value={CUSTOM_MODEL_OPTION}>
                    기타 · 모델명 직접 입력
                  </option>
                </select>
              </div>

              {pickerModelId === CUSTOM_MODEL_OPTION && (
                <div className="space-y-1.5">
                  <label
                    htmlFor={`${uid}-pick-custom`}
                    className="block text-hb-xs font-semibold text-hb-text-secondary"
                  >
                    모델명 입력 (선택)
                  </label>
                  <input
                    id={`${uid}-pick-custom`}
                    type="text"
                    value={pickerCustomModel}
                    onChange={(e) => setPickerCustomModel(e.target.value)}
                    placeholder="예: RF85C9121AP 또는 4도어 냉장고"
                    className="w-full min-h-[44px] rounded-lg border border-hb-border-strong bg-white px-3 text-hb-base sm:text-hb-sm text-hb-ink placeholder:text-hb-text-muted focus:border-hb-ink focus:outline-none"
                  />
                </div>
              )}

              <div className="flex items-center justify-between gap-2 rounded-xl bg-hb-canvas px-3.5 py-2.5">
                <span className="text-hb-xs font-semibold text-hb-text-secondary">
                  수량
                </span>
                <div className="inline-flex items-center rounded-lg border border-hb-border-strong bg-white">
                  <button
                    type="button"
                    onClick={() => setPickerQty((q) => Math.max(1, q - 1))}
                    aria-label="수량 1 감소"
                    className="h-8 w-8 grid place-items-center text-hb-ink hover:bg-hb-canvas rounded-l-lg cursor-pointer"
                  >
                    -
                  </button>
                  <span className="w-9 text-center text-hb-xs font-semibold text-hb-ink tabular-nums">
                    {pickerQty}대
                  </span>
                  <button
                    type="button"
                    onClick={() => setPickerQty((q) => Math.min(99, q + 1))}
                    aria-label="수량 1 증가"
                    className="h-8 w-8 grid place-items-center text-hb-ink hover:bg-hb-canvas rounded-r-lg cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 border-t border-hb-border bg-white px-5 py-3.5 shrink-0">
              <button
                type="button"
                onClick={() => handleAddFromPicker(true)}
                className="hb-btn-outline h-11 px-3.5 text-hb-xs sm:text-hb-sm whitespace-nowrap cursor-pointer [touch-action:manipulation]"
              >
                계속 추가
              </button>
              <button
                type="button"
                onClick={() => handleAddFromPicker(false)}
                className="hb-btn-accent h-11 flex-1 px-4 text-hb-sm whitespace-nowrap cursor-pointer [touch-action:manipulation]"
              >
                목록에 추가
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* 촬영 예시 모달 */}
      <InquiryPhotoGuideModal
        open={zoomGuide}
        onClose={() => setZoomGuide(false)}
        imageSrc={guideInfo.image}
        tip={guideInfo.tip}
        mode="nameplate-locations"
        selectedCategories={derivedCategories}
      />

      {/* 개인정보 수집·이용 동의 모달 */}
      {privacyOpen && (
        <Modal
          open={privacyOpen}
          onClose={() => setPrivacyOpen(false)}
          label="개인정보 수집·이용 동의 안내"
          panelClassName="max-w-lg w-full"
        >
          <div className="overflow-hidden rounded-2xl border border-hb-border bg-white shadow-floating flex flex-col max-h-[84vh]">
            <div className="flex items-center justify-between gap-3 border-b border-hb-border px-5 py-3.5 bg-white shrink-0">
              <h3 className="text-hb-base font-semibold text-hb-ink tracking-[-0.02em]">
                개인정보 수집·이용 동의 안내
              </h3>
              <button
                type="button"
                onClick={() => setPrivacyOpen(false)}
                aria-label="닫기"
                className="grid h-8 w-8 place-items-center rounded-lg text-hb-text-muted hover:bg-hb-canvas hover:text-hb-ink transition-colors cursor-pointer"
              >
                <Icon d={ICON.close} className="w-4 h-4" />
              </button>
            </div>

            <div className="overflow-y-auto px-5 py-4 space-y-4 text-hb-xs sm:text-hb-sm leading-relaxed text-hb-text-secondary">
              <div className="space-y-1">
                <p className="font-semibold text-hb-ink">1. 수집 및 이용 목적</p>
                <ul className="list-disc pl-4 space-y-0.5">
                  <li>방문 매입 견적 안내 및 수거 일정 확인</li>
                  <li>비밀글 본인 확인 및 답변 안내</li>
                </ul>
              </div>

              <div className="space-y-1">
                <p className="font-semibold text-hb-ink">2. 수집 항목</p>
                <p>
                  <strong className="font-semibold text-hb-ink">필수:</strong>{" "}
                  이름, 연락처, 글 확인용 비밀번호(암호화 저장), 방문 지역
                </p>
                <p>
                  <strong className="font-semibold text-hb-ink">선택:</strong>{" "}
                  가전 품목·모델명·연식, 현장 상태, 첨부 사진, 메모
                </p>
              </div>

              <div className="space-y-1">
                <p className="font-semibold text-hb-ink">3. 보유 기간</p>
                <p>
                  상담·거래가 끝나면 바로 지우며, 작성자는 비밀번호로 언제든
                  직접 삭제할 수 있습니다. (법령상 계약·결제 기록 5년, 분쟁
                  기록 3년 보관)
                </p>
              </div>

              <div className="space-y-1">
                <p className="font-semibold text-hb-ink">4. 보호 및 문의</p>
                <p>
                  외부에 제공하지 않으며 목록에서는 이름을 가리고 연락처와
                  내용은 비공개로 처리합니다. ({STORE.name} ·{" "}
                  {STORE.privacyOfficer} · {STORE.tel})
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-hb-border bg-hb-canvas/70 px-5 py-3 shrink-0">
              <button
                type="button"
                onClick={() => setPrivacyOpen(false)}
                className="hb-btn-outline h-9 px-4 text-hb-xs cursor-pointer [touch-action:manipulation]"
              >
                닫기
              </button>
              <button
                type="button"
                onClick={() => {
                  setAgreed(true);
                  setPrivacyOpen(false);
                }}
                className="hb-btn-primary h-9 px-5 text-hb-xs cursor-pointer [touch-action:manipulation]"
              >
                동의하기
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
