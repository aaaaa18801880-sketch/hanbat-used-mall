// 파일 경로: components/inquiry/v2-wizard-quick-inquiry.tsx
"use client";

import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import {
  formatPhone,
  formatProductPrice,
  clearQuoteBasket,
  formatQuoteBasketSummary,
  formatStructuredInquiryDescription,
  getQuoteBasket,
  hasProductPrice,
  isProductPendingReview,
  isProductSold,
  matchesSearchQuery,
  normalizeProductCategory,
  type ExtractedFactItem,
  type ProductCardSummaryItem,
  type ProductCardSummarySource,
  INQUIRY_TYPES,
  isValidPhone,
  PRODUCT_CATEGORIES,
  PRODUCT_STATUS,
  PUBLIC_CATALOG_QUERY_LIMIT,
  smsHref,
  splitImages,
  STORE,
  telHref,
  toProductCardSummary,
  trackEvent,
  type InquiryTypeValue,
} from "../../lib/site";
import { Modal, SafeImg, useQuoteBasket } from "../../lib/ui";
import { UNIFIED_CATEGORY_THUMBNAILS } from "../../lib/showroom-categories";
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
  formatCompactPickerProductTitle,
  getInquiryTypeMeta,
  getNameplateLocationGuide,
  getStep3Readiness,
} from "../../lib/purchase-wizard";

interface WizardYesNoQuestion {
  id: string;
  question: string;
  yesSummary: string;
  noSummary: string;
}

const WIZARD_YES_NO_QUESTIONS: Record<
  InquiryTypeValue,
  readonly WizardYesNoQuestion[]
> = {
  "구매 문의": [
    {
      id: "elevator",
      question: "엘리베이터가 있나요? (또는 1층)",
      yesSummary: "엘리베이터 있음(또는 1층)",
      noSummary: "엘리베이터 없음(계단 운반)",
    },
    {
      id: "installNeeded",
      question: "배송·설치까지 함께 필요하신가요?",
      yesSummary: "배송·설치 함께 희망",
      noSummary: "직접 수령 또는 배송만 희망",
    },
    {
      id: "tradeIn",
      question: "기존 가전 수거·보상매입이 필요하신가요?",
      yesSummary: "기존 가전 수거·보상매입 희망",
      noSummary: "기존 가전 수거 불필요",
    },
  ],
  "내 물건 팔기": [
    {
      id: "working",
      question: "제품이 정상 작동하나요?",
      yesSummary: "정상 작동 확인됨",
      noSummary: "고장·작동 점검 필요",
    },
    {
      id: "elevator",
      question: "엘리베이터가 있나요? (또는 1층)",
      yesSummary: "엘리베이터 있음(또는 1층)",
      noSummary: "엘리베이터 없음(계단 운반)",
    },
    {
      id: "bulkClear",
      question: "여러 품목 일괄 정리가 필요하신가요?",
      yesSummary: "다품목·매장 일괄 정리",
      noSummary: "단품 방문 매입",
    },
  ],
  "대량·업소용 상담": [
    {
      id: "elevator",
      question: "1층 또는 엘리베이터 진입이 가능한가요?",
      yesSummary: "1층·엘리베이터 진입 가능",
      noSummary: "계단·별도 운반 필요",
    },
    {
      id: "demolition",
      question: "기존 설비 철거·매입도 함께 필요하신가요?",
      yesSummary: "기존 설비 철거·매입 병행",
      noSummary: "납품·설치만 진행",
    },
    {
      id: "taxInvoice",
      question: "전자세금계산서 발행이 필요하신가요?",
      yesSummary: "전자세금계산서 발행 필요",
      noSummary: "세금계산서 불필요",
    },
  ],
  "기타 문의": [
    {
      id: "asInquiry",
      question: "구매하신 제품의 A/S 문의이신가요?",
      yesSummary: "구매 제품 A/S 문의",
      noSummary: "A/S 외 일반 문의",
    },
    {
      id: "scheduleInquiry",
      question: "배송·방문 일정 조율이 필요하신가요?",
      yesSummary: "배송·방문 일정 조율 필요",
      noSummary: "일정 조율 해당 없음",
    },
    {
      id: "receiptInquiry",
      question: "세금계산서·영수증 등 증빙 문의이신가요?",
      yesSummary: "결제·증빙 서류 문의",
      noSummary: "증빙 문의 해당 없음",
    },
  ],
};

const COMPACT_CATEGORY_LABELS: Record<string, string> = {
  "에어컨/냉난방기": "에어컨",
  냉장고: "냉장고",
  "세탁기/건조기": "세탁·건조",
  업소용기기: "업소용",
  기타: "TV·소형·기타",
};

const ALL_WIZARD_CATEGORIES: readonly string[] = [
  ...WIZARD_PRIMARY_CATEGORIES,
  WIZARD_OTHER_CATEGORY,
];

const CATALOG_CACHE_TTL_MS = 3 * 60 * 1000;
let cachedWizardCatalog: {
  fetchedAt: number;
  items: ProductCardSummaryItem[];
} | null = null;

async function fetchPublishedCatalogForWizard(): Promise<ProductCardSummaryItem[]> {
  if (
    cachedWizardCatalog &&
    Date.now() - cachedWizardCatalog.fetchedAt < CATALOG_CACHE_TTL_MS
  ) {
    return cachedWizardCatalog.items;
  }
  const { supabase } = await import("../../lib/supabase");
  const { data, error } = await supabase
    .from("products")
    .select(
      "id, title, category, description, image_url, price, status, condition_grade, created_at"
    )
    .neq("category", "배송인증")
    .neq("status", PRODUCT_STATUS.PENDING_REVIEW)
    .neq("status", PRODUCT_STATUS.SOLD)
    .order("created_at", { ascending: false })
    .limit(PUBLIC_CATALOG_QUERY_LIMIT);

  if (error) throw error;
  const rows = ((data ?? []) as ProductCardSummarySource[])
    .filter((p) => !isProductPendingReview(p.status) && !isProductSold(p.status))
    .map(toProductCardSummary);

  cachedWizardCatalog = { fetchedAt: Date.now(), items: rows };
  return rows;
}

function CategoryPhotoTile({ category }: { category: string }) {
  const thumb =
    UNIFIED_CATEGORY_THUMBNAILS[category] || UNIFIED_CATEGORY_THUMBNAILS["기타"];
  return (
    <span
      aria-hidden="true"
      className="relative block aspect-[4/5] w-full overflow-hidden bg-hb-surface-muted"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={thumb.src}
        alt=""
        width={160}
        height={213}
        loading="eager"
        decoding="async"
        referrerPolicy="no-referrer"
        className="h-full w-full object-cover object-center select-none pointer-events-none"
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
  layout = "wizard",
  onClose,
  onSuccess,
}: {
  defaultType?: InquiryTypeValue;
  fixedType?: InquiryTypeValue;
  hideTypeSelector?: boolean;
  linkedProduct?: LinkedProductContext | null;
  variant?: "card" | "embedded";
  layout?: "wizard" | "express";
  onClose?: () => void;
  onSuccess?: () => void;
}) {
  const uid = useId();
  const initialType = fixedType || defaultType;
  const isExpress = layout === "express";
  const showTypeTabs = !hideTypeSelector && !fixedType;

  const [step, setStep] = useState<1 | 2>(() =>
    linkedProduct?.productTitle || linkedProduct?.useBundle ? 2 : 1
  );
  const [inquiryType, setInquiryType] = useState<InquiryTypeValue>(initialType);
  const [selectedCategories, setSelectedCategories] = useState<string[]>(
    linkedProduct?.category ? [linkedProduct.category] : []
  );
  const [selectedProducts, setSelectedProducts] = useState<ProductCardSummaryItem[]>(
    []
  );
  const [catalogItems, setCatalogItems] = useState<ProductCardSummaryItem[]>(
    () => cachedWizardCatalog?.items ?? []
  );
  const [catalogStatus, setCatalogStatus] = useState<
    "idle" | "loaded" | "error"
  >(() =>
    cachedWizardCatalog && cachedWizardCatalog.items.length > 0
      ? "loaded"
      : "idle"
  );
  const [catalogSearch, setCatalogSearch] = useState("");
  const [yesNoAnswers, setYesNoAnswers] = useState<Record<string, "yes" | "no">>({});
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
  const [showExtras, setShowExtras] = useState(Boolean(initialMemo));
  const lastAnalyzedFilesKeyRef = useRef("");
  const extraPhotoInputRef = useRef<HTMLInputElement | null>(null);
  const regionInputRef = useRef<HTMLInputElement | null>(null);
  const nameInputRef = useRef<HTMLInputElement | null>(null);
  const phoneInputRef = useRef<HTMLInputElement | null>(null);
  const passwordInputRef = useRef<HTMLInputElement | null>(null);
  const agreedInputRef = useRef<HTMLInputElement | null>(null);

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
          setShowExtras(true);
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
        setShowExtras(true);
      }

      if (linkedProduct.envNote) {
        const envText = `[선택한 설치조건: ${linkedProduct.envNote}]`;
        setMemo((prev) => {
          if (!prev) return envText;
          if (!prev.includes(linkedProduct.envNote!))
            return `${envText}\n${prev}`;
          return prev;
        });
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

  /* 2단계 연락처 상태 */
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submittedSuccess, setSubmittedSuccess] = useState(false);
  const [createdInquiryId, setCreatedInquiryId] = useState<string | null>(null);
  const [submittedTitle, setSubmittedTitle] = useState<string>("");

  /* 촬영 참고 가이드 & 개인정보 처리방침 모달 상태 */
  const [zoomGuide, setZoomGuide] = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);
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

  const navigateStep = (next: 1 | 2) => {
    if (next === 1 && catalogStatus === "error") {
      setCatalogStatus("idle");
    }
    setStep(next);
    const scroller = wizardFormRef.current?.closest(".overflow-y-auto");
    if (scroller instanceof HTMLElement) {
      scroller.scrollTop = 0;
    }
  };

  const isSell = inquiryType === "내 물건 팔기";
  const isEtcInquiry = inquiryType === "기타 문의";
  const isProductSelectable =
    inquiryType === "구매 문의" || inquiryType === "대량·업소용 상담";
  const shouldLoadCatalog =
    step === 1 &&
    isProductSelectable &&
    catalogItems.length === 0 &&
    catalogStatus === "idle";
  const catalogLoading = shouldLoadCatalog;
  const catalogError = catalogStatus === "error";

  useEffect(() => {
    if (!shouldLoadCatalog) return;

    let active = true;

    fetchPublishedCatalogForWizard()
      .then((items) => {
        if (!active) return;
        setCatalogItems(items);
        setCatalogStatus("loaded");
      })
      .catch(() => {
        if (!active) return;
        setCatalogStatus("error");
      });

    return () => {
      active = false;
    };
  }, [shouldLoadCatalog]);

  const togglePublishedProduct = (item: ProductCardSummaryItem) => {
    setStep1Hint(null);
    setSelectedProducts((prev) => {
      const exists = prev.some((p) => String(p.id) === String(item.id));
      if (exists) {
        return prev.filter((p) => String(p.id) !== String(item.id));
      }
      return [...prev, item];
    });
  };

  const filteredCatalogItems = useMemo(() => {
    let list = catalogItems;
    if (selectedCategories.length > 0) {
      list = list.filter((item) =>
        selectedCategories.includes(normalizeProductCategory(item.category))
      );
    }
    if (catalogSearch.trim()) {
      list = list.filter((item) =>
        matchesSearchQuery(
          catalogSearch,
          item.title,
          item.category,
          item.model_name,
          ...(item.spec_capsules ?? [])
        )
      );
    }
    if (inquiryType === "대량·업소용 상담" && selectedCategories.length === 0) {
      list = [...list].sort((a, b) => {
        const aBiz =
          normalizeProductCategory(a.category) === "업소용기기" ||
          Boolean(a.commercial_hint)
            ? 0
            : 1;
        const bBiz =
          normalizeProductCategory(b.category) === "업소용기기" ||
          Boolean(b.commercial_hint)
            ? 0
            : 1;
        return aBiz - bBiz;
      });
    }
    return list;
  }, [catalogItems, selectedCategories, catalogSearch, inquiryType]);

  const canProceedStep1 =
    isEtcInquiry ||
    selectedCategories.length > 0 ||
    (isProductSelectable && selectedProducts.length > 0) ||
    (isSell && selectedFiles.length > 0);

  const goToContactStep = () => {
    if (!canProceedStep1) {
      if (
        isSell &&
        aiResult?.applianceCategory &&
        (PRODUCT_CATEGORIES as readonly string[]).includes(
          aiResult.applianceCategory
        )
      ) {
        setSelectedCategories([aiResult.applianceCategory]);
        setStep1Hint(null);
        navigateStep(2);
        return;
      }
      const msg = isSell
        ? "품목을 선택하거나 사진을 올려주세요."
        : "품목 또는 게시 매물을 하나 이상 선택해 주세요.";
      setStep1Hint(msg);
      toast.error(msg);
      return;
    }
    setStep1Hint(null);
    navigateStep(2);
  };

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

  const activeYesNoQuestions = WIZARD_YES_NO_QUESTIONS[inquiryType];
  const answeredConditionSummaries = activeYesNoQuestions
    .map((q) => {
      const ans = yesNoAnswers[q.id];
      if (!ans) return null;
      return ans === "yes" ? q.yesSummary : q.noSummary;
    })
    .filter((v): v is string => Boolean(v));

  const runAiPhotoAnalyze = useCallback(
    async (options?: { silent?: boolean }) => {
      const silent = Boolean(options?.silent);
      if (selectedFiles.length === 0 || analyzingAi) return;
      setAnalyzingAi(true);
      const toastId = silent
        ? undefined
        : toast.loading("사진에서 품목과 모델명을 확인 중입니다...");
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
          toast.success("사진 분석 완료! 품목 정보가 자동 입력되었습니다.", {
            id: toastId,
          });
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
    if (isExpress && isSell && !canProceedStep1 && !memo.trim()) {
      const msg = "정리하실 품목을 선택하거나 사진을 올려주세요.";
      setStep1Hint(msg);
      toast.error(msg);
      return;
    }
    if (isSell && !region.trim()) {
      toast.error("방문 수거 지역(구·동)을 선택하거나 입력해 주세요.");
      regionInputRef.current?.focus();
      return;
    }
    if (!name.trim()) {
      toast.error("성함 또는 상호명을 입력해 주세요.");
      nameInputRef.current?.focus();
      return;
    }
    if (!isValidPhone(phone)) {
      toast.error("올바른 연락처를 입력해 주세요.");
      phoneInputRef.current?.focus();
      return;
    }
    const pwTrimmed = password.trim();
    if (pwTrimmed.length < 4 || pwTrimmed.length > 32) {
      toast.error("글 확인·수정용 비밀번호(4~32자)를 입력해 주세요.");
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

      const activeSelectedProducts = isProductSelectable ? selectedProducts : [];
      const derivedCategories = Array.from(
        new Set([
          ...selectedCategories,
          ...activeSelectedProducts.map((p) =>
            normalizeProductCategory(p.category)
          ),
        ])
      );

      const catSummary =
        derivedCategories.length > 0
          ? derivedCategories.join(" · ")
          : aiResult?.applianceCategory ||
            (isSell
              ? selectedFiles.length > 0
                ? "사진 참고(미선택)"
                : "방문매입 가전"
              : isEtcInquiry
              ? "일반 상담"
              : "상담 품목");
      const autoTitle =
        activeSelectedProducts.length === 1
          ? `[${inquiryType}] ${activeSelectedProducts[0].title} 견적 신청`
          : activeSelectedProducts.length > 1
          ? `[${inquiryType}] ${activeSelectedProducts[0].title} 외 ${activeSelectedProducts.length - 1}건 견적 신청`
          : `[${inquiryType}] ${catSummary} 견적 신청`;
      const selectedProductsBlock =
        activeSelectedProducts.length > 0
          ? [
              `• 선택 게시 매물 (${activeSelectedProducts.length}건):`,
              ...activeSelectedProducts.map((item, idx) => {
                const cat = normalizeProductCategory(item.category);
                const priceTag = hasProductPrice(item.price)
                  ? ` · ${formatProductPrice(item.price, cat)}`
                  : "";
                return `  ${idx + 1}. [${cat}] ${item.title}${priceTag} (${STORE.url}/${item.id})`;
              }),
            ].join("\n")
          : "";
      const chipLine =
        answeredConditionSummaries.length > 0
          ? `• 현장·설치 확인: ${answeredConditionSummaries.join(", ")}`
          : "";
      const modelYearSummary = isSell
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
              aiResult?.modelNumber ||
              activeSelectedProducts[0]?.model_name ||
              linkedProduct?.modelName ||
              "",
            effectiveYear: "",
            lines: [] as string[],
          };

      const bodyContent = [
        `• 선택 품목: ${catSummary}`,
        selectedProductsBlock,
        ...modelYearSummary.lines,
        chipLine,
        memo.trim() ? `• 상세 메모: ${memo.trim()}` : "",
      ]
        .filter(Boolean)
        .join("\n");

      const effectiveModelForInquiry =
        modelYearSummary.effectiveModel ||
        aiResult?.modelNumber ||
        activeSelectedProducts[0]?.model_name ||
        linkedProduct?.modelName ||
        undefined;

      const resolvedLinkedProductUrl =
        activeSelectedProducts.length === 1
          ? `${STORE.url}/${activeSelectedProducts[0].id}`
          : linkedProduct?.productId
          ? `${STORE.url}/${linkedProduct.productId}`
          : undefined;

      const structuredDescription = formatStructuredInquiryDescription({
        inquiryType,
        customerContent: bodyContent,
        applianceCategory: derivedCategories[0],
        region: region.trim() || "대전/충청",
        linkedProductUrl: resolvedLinkedProductUrl,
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

      if (bundleApplied) {
        clearQuoteBasket();
        setBundleApplied(false);
      }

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

      clearAttachments();
      toast.success(
        isSell
          ? "매입 견적 신청이 정상 접수되었습니다!"
          : "견적 상담 접수가 정상 완료되었습니다!"
      );
      setMemo("");
      setManualYear("");
      setManualModel("");
      setYesNoAnswers({});
      setSelectedProducts([]);
      setCatalogSearch("");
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

  const selectedTypeMeta = getInquiryTypeMeta(inquiryType);
  const step2Readiness = getStep3Readiness({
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

  const extraInputCount =
    (memo.trim() ? 1 : 0) +
    (manualYear ? 1 : 0) +
    (manualModel.trim() ? 1 : 0);
  const optionalCount = extraInputCount + answeredConditionSummaries.length;

  if (submittedSuccess) {
    return (
      <div
        role="status"
        aria-live="polite"
        className={
          variant === "embedded"
            ? "relative py-2 space-y-5"
            : "rounded-2xl border border-hb-border bg-white p-6 sm:p-8 space-y-6"
        }
      >
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="absolute right-0 top-0 grid h-8 w-8 place-items-center rounded-lg text-hb-text-muted hover:bg-hb-canvas hover:text-hb-ink active:scale-[0.95] transition-[background-color,color,transform] duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation]"
          >
            <Icon d={ICON.close} className="w-4 h-4" />
          </button>
        )}
        <div className="text-center space-y-2.5">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-hb-trust/25 bg-hb-trust-soft text-hb-trust">
            <Icon d={ICON.check} className="w-6 h-6" />
          </div>
          <h3 className="text-hb-xl font-semibold tracking-[-0.025em] text-hb-ink break-keep">
            {isSell
              ? "매입 견적 신청이 접수되었습니다"
              : "견적 상담이 정상 접수되었습니다"}
          </h3>
          <p className="mx-auto max-w-md text-hb-sm text-hb-text-muted leading-relaxed break-keep">
            영업시간(월~토 09:00~19:00) 기준 매장 담당자가 확인 후 순차적으로 연락드립니다.
          </p>
        </div>

        {(submittedTitle || createdInquiryId) && (
          <dl className="mx-auto max-w-md border-y border-hb-border divide-y divide-hb-border text-hb-xs sm:text-hb-sm">
            {submittedTitle && (
              <div className="flex items-start justify-between gap-4 py-2.5">
                <dt className="font-medium text-hb-text-muted shrink-0">접수 내용</dt>
                <dd className="font-semibold text-hb-ink text-right break-keep">
                  {submittedTitle}
                </dd>
              </div>
            )}
            {createdInquiryId && (
              <div className="flex items-center justify-between gap-4 py-2.5">
                <dt className="font-medium text-hb-text-muted shrink-0">접수 번호</dt>
                <dd className="font-semibold text-hb-ink tabular-nums">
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
              className="hb-btn-kakao h-10 px-3 text-hb-xs sm:text-hb-sm [touch-action:manipulation]"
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
              className="hb-btn-outline h-10 px-3 text-hb-xs sm:text-hb-sm tabular-nums [touch-action:manipulation]"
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
                if (catalogStatus === "error") {
                  setCatalogStatus("idle");
                }
                setStep(1);
              }}
              className="w-full py-2 text-hb-xs font-medium text-hb-text-muted hover:text-hb-ink transition-colors cursor-pointer rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation]"
            >
              다른 가전 추가로 신청하기
            </button>
          )}
        </div>
      </div>
    );
  }

  const progressPercent = step === 1 ? 50 : 100;
  const expressSellMode = isExpress && isSell;

  return (
    <div className={variant === "embedded" ? "" : "space-y-4"}>
      <form
        ref={wizardFormRef}
        onSubmit={handleWizardSubmit}
        className={
          variant === "embedded"
            ? expressSellMode
              ? "min-w-0 space-y-3"
              : "space-y-4"
            : "rounded-2xl border border-hb-border bg-white p-5 sm:p-7 space-y-5"
        }
      >
        {expressSellMode ? (
          <div className="min-w-0 space-y-3">
            {/* ① 품목 선택 (1줄 컴팩트 카드 5종) */}
            <div className="space-y-1">
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="text-hb-sm font-semibold text-hb-ink break-keep">
                  1. 어떤 가전을 정리하시나요?
                </h3>
                <span className="text-hb-xs text-hb-text-muted shrink-0">
                  {selectedCategories.length > 0 ? (
                    <strong className="font-semibold text-hb-ink tabular-nums">
                      {selectedCategories.length}개 선택
                    </strong>
                  ) : (
                    "복수 선택"
                  )}
                </span>
              </div>

              <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                {ALL_WIZARD_CATEGORIES.map((cat) => {
                  const active = selectedCategories.includes(cat);
                  const shortLabel = COMPACT_CATEGORY_LABELS[cat] ?? cat;
                  const thumb =
                    UNIFIED_CATEGORY_THUMBNAILS[cat] ||
                    UNIFIED_CATEGORY_THUMBNAILS["기타"];
                  return (
                    <button
                      key={cat}
                      type="button"
                      aria-pressed={active}
                      onClick={() => toggleCategory(cat)}
                      className={`group relative flex min-w-0 flex-col overflow-hidden rounded-xl border text-center transition-[border-color,box-shadow,transform] duration-150 active:scale-[0.98] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation] ${
                        active
                          ? "border-hb-ink bg-white ring-1 ring-hb-ink shadow-card"
                          : "border-hb-border bg-white shadow-2xs hover:border-hb-border-strong hover:shadow-card"
                      }`}
                    >
                      {active && (
                        <span
                          aria-hidden="true"
                          className="absolute right-1.5 top-1.5 z-10 grid h-5 w-5 place-items-center rounded-md bg-hb-ink text-white"
                        >
                          <Icon d={ICON.check} className="w-3 h-3" />
                        </span>
                      )}

                      <span
                        aria-hidden="true"
                        className="relative block aspect-[4/5] w-full overflow-hidden bg-hb-surface-muted"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={thumb.src}
                          alt=""
                          width={160}
                          height={200}
                          loading="eager"
                          decoding="async"
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover object-center select-none pointer-events-none"
                        />
                      </span>
                      <span
                        className={`block w-full py-2 px-1 text-hb-xs font-semibold whitespace-nowrap border-t transition-colors ${
                          active
                            ? "border-hb-ink bg-hb-ink text-white"
                            : "border-hb-border/70 bg-white text-hb-ink group-hover:text-hb-brand-text"
                        }`}
                      >
                        {shortLabel}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* ② 사진 첨부 (1줄 슬림 업로드 바) */}
            <div className="space-y-1">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-hb-sm font-semibold text-hb-ink">
                  2. 사진 첨부{" "}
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
                ref={extraPhotoInputRef}
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={handleFileChange}
              />

              {selectedFiles.length === 0 ? (
                <div className="rounded-xl border border-dashed border-hb-border-strong bg-hb-canvas/70 px-3 py-2 flex items-center justify-between gap-2.5">
                  <button
                    type="button"
                    onClick={() => extraPhotoInputRef.current?.click()}
                    className="flex flex-1 min-w-0 min-h-[44px] sm:min-h-[38px] items-center gap-2.5 text-left cursor-pointer rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation]"
                  >
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-hb-border bg-white text-hb-ink">
                      <Icon d={ICON.camera} className="w-4 h-4" />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-hb-xs sm:text-hb-sm font-semibold text-hb-ink leading-tight truncate">
                        사진 올리기{" "}
                        <span className="font-normal text-hb-text-muted">
                          (정면·스티커 2장 권장)
                        </span>
                      </span>
                      <span className="mt-0.5 block text-hb-xs text-hb-text-muted leading-tight truncate">
                        없어도 신청 가능 · 올리면 시세 안내가 빨라요
                      </span>
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => extraPhotoInputRef.current?.click()}
                    className="hb-btn-outline h-9 px-3 text-hb-xs shrink-0 whitespace-nowrap cursor-pointer [touch-action:manipulation]"
                  >
                    선택
                  </button>
                </div>
              ) : (
                <div className="rounded-xl bg-hb-canvas/70 p-3 space-y-2">
                  <div className="flex items-center justify-between gap-2 text-hb-xs">
                    <span className="font-semibold text-hb-ink">
                      첨부 사진{" "}
                      <span className="text-hb-brand-text tabular-nums">
                        {selectedFiles.length} / {MAX_INQUIRY_PHOTOS}
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setZoomGuide(true)}
                      className="font-medium text-hb-brand-text hover:underline cursor-pointer"
                    >
                      스티커 위치 안내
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
                        onClick={() => extraPhotoInputRef.current?.click()}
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
                      모델명·제조년월 스티커를 확인하고 있어요...
                    </p>
                  )}

                  {sellNameplateStatus === "label_verified" && (
                    <p className="text-hb-xs font-semibold text-hb-trust">
                      명판 확인 완료 ·{" "}
                      {[
                        aiResult?.applianceCategory,
                        sellModelYearPreview.effectiveModel,
                        sellModelYearPreview.effectiveYear,
                      ]
                        .filter(Boolean)
                        .join(" · ") || "정상 확인됨"}
                    </p>
                  )}

                  {(sellNameplateStatus === "missing_label" ||
                    sellNameplateStatus === "unreadable_label") && (
                    <p className="text-hb-xs text-hb-text-secondary leading-snug break-keep">
                      <strong className="font-semibold text-hb-ink">안내:</strong>{" "}
                      {nameplateGuide.where} 스티커를 함께 올리면 매입가 안내가 더 빠릅니다.
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* ③ 방문 지역 (1탭 빠른 칩 + 선택 상세 주소) */}
            <fieldset className="min-w-0 space-y-1.5">
              <legend className="text-hb-sm font-semibold text-hb-ink">
                3. 방문 지역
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
                      onClick={() =>
                        setRegion((prev) => applyQuickRegion(prev, preset))
                      }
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
              <input
                ref={regionInputRef}
                id={`${uid}-region`}
                name="region"
                type="text"
                autoComplete="street-address"
                enterKeyHint="next"
                value={region}
                onChange={(e) => setRegion(e.target.value)}
                aria-label="방문 상세 주소"
                placeholder="상세 동·주소 (선택 · 예: 둔산동) — 위 지역만 눌러도 바로 신청됩니다"
                className="w-full h-11 sm:h-10 rounded-lg border border-hb-border-strong bg-white px-3.5 text-hb-base sm:text-hb-sm text-hb-ink placeholder:text-hb-text-muted transition-colors focus:border-hb-ink focus:outline-none focus:ring-2 focus:ring-hb-ink/10"
              />
            </fieldset>

            {/* ④ 연락처 3칸 (PC 1줄 3열 / 모바일 1열) */}
            <div className="min-w-0 space-y-1">
              <span className="block text-hb-sm font-semibold text-hb-ink">
                4. 연락처 입력
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <div className="min-w-0 space-y-0.5">
                  <label
                    htmlFor={`${uid}-name`}
                    className="block text-hb-xs font-medium text-hb-text-secondary"
                  >
                    이름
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
                    className="w-full h-11 sm:h-10 rounded-lg border border-hb-border-strong bg-white px-3 text-hb-base sm:text-hb-sm text-hb-ink placeholder:text-hb-text-muted transition-colors focus:border-hb-ink focus:outline-none focus:ring-2 focus:ring-hb-ink/10"
                  />
                </div>

                <div className="min-w-0 space-y-0.5">
                  <div className="flex items-center justify-between gap-1">
                    <label
                      htmlFor={`${uid}-phone`}
                      className="block text-hb-xs font-medium text-hb-text-secondary"
                    >
                      연락처
                    </label>
                    {step2Readiness.phoneValid && (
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
                    autoComplete="tel"
                    enterKeyHint="next"
                    required
                    value={phone}
                    onChange={(e) => setPhone(formatPhone(e.target.value))}
                    placeholder="010-0000-0000"
                    className="w-full h-11 sm:h-10 rounded-lg border border-hb-border-strong bg-white px-3 text-hb-base sm:text-hb-sm text-hb-ink placeholder:text-hb-text-muted transition-colors focus:border-hb-ink focus:outline-none focus:ring-2 focus:ring-hb-ink/10 tabular-nums"
                  />
                </div>

                <div className="min-w-0 space-y-0.5">
                  <div className="flex items-center justify-between gap-1">
                    <label
                      htmlFor={`${uid}-password`}
                      className="block text-hb-xs font-medium text-hb-text-secondary"
                    >
                      비밀번호 <span className="text-hb-text-muted">(4자+)</span>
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
                    enterKeyHint="done"
                    required
                    minLength={4}
                    maxLength={32}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="내 글 확인용 4자리"
                    className="w-full h-11 sm:h-10 rounded-lg border border-hb-border-strong bg-white px-3 text-hb-base sm:text-hb-sm text-hb-ink placeholder:text-hb-text-muted transition-colors focus:border-hb-ink focus:outline-none focus:ring-2 focus:ring-hb-ink/10"
                  />
                </div>
              </div>
            </div>

            {/* 단일 접이식 옵션 바 (기본 접힘) */}
            <div className="rounded-xl bg-hb-canvas/70 px-3.5 py-2 sm:py-1.5">
              <button
                type="button"
                aria-expanded={showExtras}
                onClick={() => setShowExtras((prev) => !prev)}
                className="flex w-full min-h-[28px] items-center justify-between gap-2 rounded-lg text-left text-hb-xs font-semibold text-hb-text-secondary hover:text-hb-ink cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation]"
              >
                <span className="inline-flex items-center gap-1.5 min-w-0">
                  <Icon
                    d={ICON.plus}
                    className={`w-3.5 h-3.5 shrink-0 text-hb-text-muted transition-transform duration-150 ${
                      showExtras ? "rotate-45" : ""
                    }`}
                  />
                  <span className="truncate">
                    작동 상태 · 엘리베이터 · 연식·메모 추가 (선택)
                  </span>
                </span>
                {optionalCount > 0 && (
                  <span className="font-semibold text-hb-brand-text tabular-nums shrink-0">
                    {optionalCount}개 입력됨
                  </span>
                )}
              </button>

              {showExtras && (
                <div className="mt-3 space-y-3 pt-2.5 border-t border-hb-border">
                  <div className="divide-y divide-hb-border/70 rounded-xl border border-hb-border bg-white px-3.5">
                    {activeYesNoQuestions.map((q) => {
                      const val = yesNoAnswers[q.id];
                      return (
                        <div
                          key={q.id}
                          className="flex items-center justify-between gap-3 py-2.5"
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
                              className={`h-7 rounded-lg border px-3 text-hb-xs font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation] ${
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
                              className={`h-7 rounded-lg border px-3 text-hb-xs font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation] ${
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

                  {!sellModelYearPreview.effectiveYear && (
                    <div className="space-y-1.5">
                      <span className="block text-hb-xs font-medium text-hb-text-muted">
                        대략적인 제조 연식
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
                              className={`h-7 rounded-lg border px-2.5 text-hb-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                                active
                                  ? "border-hb-ink bg-hb-ink text-white"
                                  : "border-hb-border bg-white text-hb-text-secondary hover:border-hb-ink"
                              }`}
                            >
                              {chip}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {!sellModelYearPreview.effectiveModel && (
                    <input
                      type="text"
                      value={manualModel}
                      onChange={(e) => setManualModel(e.target.value)}
                      placeholder="모델명 (아실 때만 입력 · 예: WF21T6000KP)"
                      aria-label="모델명 입력"
                      className="w-full h-10 rounded-lg border border-hb-border-strong bg-white px-3 text-hb-base sm:text-hb-sm text-hb-ink placeholder:text-hb-text-muted focus:border-hb-ink focus:outline-none tabular-nums"
                    />
                  )}

                  <input
                    id={`${uid}-memo`}
                    type="text"
                    value={memo}
                    onChange={(e) => setMemo(e.target.value)}
                    placeholder="희망 날짜, 층수, 궁금한 점 등 간단 메모"
                    aria-label="간단 메모"
                    className="w-full h-10 rounded-lg border border-hb-border-strong bg-white px-3 text-hb-base sm:text-hb-sm text-hb-ink placeholder:text-hb-text-muted focus:border-hb-ink focus:outline-none"
                  />
                </div>
              )}
            </div>

            {step1Hint && (
              <p
                role="alert"
                className="rounded-lg border border-hb-orange-border bg-hb-orange-subtle px-3 py-2 text-hb-xs font-medium text-hb-brand-text"
              >
                {step1Hint}
              </p>
            )}

            {/* 개인정보 동의 + 제출 버튼 */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-3 px-0.5">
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
                  className="rounded-lg border border-hb-border bg-white px-2.5 py-1 text-hb-xs font-medium text-hb-text-secondary hover:border-hb-ink hover:text-hb-ink transition-colors shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation]"
                >
                  내용 보기
                </button>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="hb-btn-accent h-12 sm:h-11 w-full px-6 text-hb-base cursor-pointer [touch-action:manipulation]"
              >
                <span>
                  {submitting
                    ? "접수하는 중..."
                    : "30초 무료 매입 견적 신청"}
                </span>
              </button>

              <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-hb-xs text-hb-text-muted">
                <span>
                  {step2Readiness.missingHint ||
                    "비밀글로 자동 보호되며, 확인 즉시 연락드립니다"}
                </span>
                <a
                  href={smsHref(
                    STORE.mobile,
                    `[${STORE.name} ${inquiryType}] ${
                      `품목: ${
                        selectedCategories.join(", ") ||
                        (selectedFiles.length > 0 ? "사진 참고" : "상담")
                      }`
                    }${
                      answeredConditionSummaries.length > 0
                        ? ` / 조건: ${answeredConditionSummaries.join(", ")}`
                        : ""
                    } 문의드립니다.`
                  )}
                  onClick={() =>
                    trackEvent("click_sms_consult", {
                      location: "v2_inquiry_express",
                      inquiry_type: inquiryType,
                    })
                  }
                  className="inline-flex items-center gap-1 font-medium text-hb-text-secondary hover:text-hb-brand-text transition-colors shrink-0"
                >
                  <Icon
                    d={ICON.chat}
                    className="w-3.5 h-3.5 text-hb-brand-text"
                  />
                  <span>문자로 보내기</span>
                </a>
              </div>
            </div>
          </div>
        ) : (
          <>
        {/* 상단 슬림 2단계 진행 바 */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2 min-h-[28px]">
            {step === 2 ? (
              <button
                type="button"
                onClick={() => navigateStep(1)}
                className="inline-flex items-center gap-1 -ml-1.5 rounded-lg px-2 py-1 text-hb-xs font-semibold text-hb-text-secondary hover:bg-hb-canvas hover:text-hb-ink transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation]"
              >
                <Icon d={ICON.left} className="w-3.5 h-3.5" />
                <span>이전 단계</span>
              </button>
            ) : (
              <span className="text-hb-xs font-medium text-hb-text-muted">
                {showTypeTabs ? "상담 내용 선택" : `${selectedTypeMeta.label} · 품목 선택`}
              </span>
            )}

            <div className="flex items-center gap-2.5">
              <span className="text-hb-xs font-semibold text-hb-ink tabular-nums">
                {step} / 2
              </span>
              {onClose && (
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="닫기"
                  className="grid h-8 w-8 place-items-center rounded-lg text-hb-text-muted hover:bg-hb-canvas hover:text-hb-ink active:scale-[0.95] transition-[background-color,color,transform] duration-150 shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation]"
                >
                  <Icon d={ICON.close} className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          <div
            role="progressbar"
            aria-label="견적 신청 진행률"
            aria-valuenow={progressPercent}
            aria-valuemin={0}
            aria-valuemax={100}
            className="h-1 w-full overflow-hidden rounded-full bg-hb-warm"
          >
            <div
              className="h-full w-full origin-left bg-hb-ink transition-transform duration-300 ease-out"
              style={{ transform: `scaleX(${progressPercent / 100})` }}
            />
          </div>
        </div>

        {/* ═══════════════════════════════════════════════════════════
            STEP 1 (1 / 2): 상담 유형 탭 + 5개 실사 품목 + 슬림 사진 첨부
            ═══════════════════════════════════════════════════════════ */}
        {step === 1 && (
          <div className="space-y-4">
            {/* 1) 상담 유형 세그먼트 탭 (한 화면 즉시 전환) */}
            {showTypeTabs && (
              <div
                role="tablist"
                aria-label="상담 유형 선택"
                className="grid grid-cols-2 sm:grid-cols-4 gap-1 rounded-xl bg-hb-canvas p-1 border border-hb-border"
              >
                {INQUIRY_TYPES.map((t) => {
                  const meta = getInquiryTypeMeta(t);
                  const active = inquiryType === t;
                  return (
                    <button
                      key={t}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => {
                        setInquiryType(t);
                        if (catalogStatus === "error") {
                          setCatalogStatus("idle");
                        }
                        setYesNoAnswers({});
                        setStep1Hint(null);
                      }}
                      className={`h-9 rounded-lg px-2.5 text-hb-xs sm:text-hb-sm font-semibold whitespace-nowrap transition-[background-color,color,box-shadow] duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation] ${
                        active
                          ? "bg-hb-ink text-white shadow-xs"
                          : "text-hb-text-secondary hover:text-hb-ink"
                      }`}
                    >
                      {meta.label}
                    </button>
                  );
                })}
              </div>
            )}

            {/* 견적함 관심 매물 빠른 불러오기 */}
            {!isSell && fixedType !== "내 물건 팔기" && basketItems.length > 0 && (
              <div className="rounded-xl bg-hb-canvas px-3.5 py-2.5 text-hb-xs text-hb-ink flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0">
                  <Icon d={ICON.bag} className="w-4 h-4 text-hb-brand-text shrink-0" />
                  <span className="font-semibold truncate tabular-nums">
                    견적함 관심 매물 {basketItems.length}건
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
                    setShowExtras(true);
                    navigateStep(2);
                    toast.success("견적함 매물이 자동 반영되었습니다.");
                  }}
                  className="hb-btn-primary h-7 px-3 text-hb-xs shrink-0 cursor-pointer [touch-action:manipulation]"
                >
                  불러오기
                </button>
              </div>
            )}

            {/* 2) 5개 실사 품목 컴팩트 선택 그리드 */}
            <div className="space-y-2">
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="text-hb-base sm:text-hb-lg font-semibold tracking-[-0.025em] text-hb-ink break-keep">
                  {isSell
                    ? "어떤 가전을 정리하시나요?"
                    : isEtcInquiry
                    ? "관련 품목이 있다면 골라주세요"
                    : "어떤 품목이 필요하신가요?"}
                </h3>
                <span className="text-hb-xs text-hb-text-muted shrink-0">
                  {selectedCategories.length > 0 ? (
                    <strong className="font-semibold text-hb-ink tabular-nums">
                      {selectedCategories.length}개 선택
                    </strong>
                  ) : isEtcInquiry ? (
                    "선택 사항"
                  ) : (
                    "복수 선택"
                  )}
                </span>
              </div>

              <div className="grid grid-cols-3 sm:grid-cols-5 gap-2.5">
                {ALL_WIZARD_CATEGORIES.map((cat) => {
                  const active = selectedCategories.includes(cat);
                  const shortLabel = COMPACT_CATEGORY_LABELS[cat] ?? cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      aria-pressed={active}
                      onClick={() => toggleCategory(cat)}
                      className={`group relative flex flex-col overflow-hidden rounded-xl border text-center transition-[border-color,box-shadow,transform] duration-150 active:scale-[0.97] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation] ${
                        active
                          ? "border-hb-ink bg-white ring-1 ring-hb-ink shadow-card"
                          : "border-hb-border bg-white shadow-2xs hover:border-hb-border-strong hover:shadow-card-hover hover:-translate-y-0.5"
                      }`}
                    >
                      {active && (
                        <span
                          aria-hidden="true"
                          className="absolute right-1.5 top-1.5 z-10 grid h-5 w-5 place-items-center rounded-md bg-hb-ink text-white"
                        >
                          <Icon d={ICON.check} className="w-3 h-3" />
                        </span>
                      )}

                      <CategoryPhotoTile category={cat} />

                      <span
                        className={`block w-full py-2 px-1 text-hb-xs font-semibold whitespace-nowrap border-t transition-colors ${
                          active
                            ? "border-hb-ink bg-hb-ink text-white"
                            : "border-hb-border/70 bg-white text-hb-ink group-hover:text-hb-brand-text"
                        }`}
                      >
                        {shortLabel}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 3) 구매 문의 · 대량·업소용 전용: 게시된 실매물 다중 선택 피커 (2개 이상 중복 선택 가능) */}
            {isProductSelectable && (
              <div className="rounded-xl bg-hb-canvas/70 p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 min-w-0">
                    <span className="text-hb-xs font-semibold text-hb-ink">
                      게시된 매물 선택
                    </span>
                    <span className="text-hb-xs text-hb-text-muted">
                      (선택 · 2개 이상 중복 가능)
                    </span>
                  </div>
                  {selectedProducts.length > 0 && (
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-hb-xs font-semibold text-hb-ink tabular-nums">
                        {selectedProducts.length}건 선택
                      </span>
                      <button
                        type="button"
                        onClick={() => setSelectedProducts([])}
                        className="text-hb-xs font-medium text-hb-text-muted hover:text-hb-ink cursor-pointer"
                      >
                        초기화
                      </button>
                    </div>
                  )}
                </div>

                {/* 선택한 매물 칩 미리보기 */}
                {selectedProducts.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {selectedProducts.map((item) => {
                      const compact = formatCompactPickerProductTitle(
                        item.title,
                        item.model_name
                      );
                      return (
                        <span
                          key={item.id}
                          className="inline-flex max-w-full items-center gap-1 rounded-lg border border-hb-border-strong bg-white pl-2.5 pr-1.5 py-1 text-hb-xs font-medium text-hb-ink"
                        >
                          <span className="truncate max-w-[200px]">
                            {compact.shortTitle}
                          </span>
                          <button
                            type="button"
                            onClick={() => togglePublishedProduct(item)}
                            aria-label={`${compact.shortTitle} 선택 해제`}
                            className="grid h-4 w-4 shrink-0 place-items-center rounded text-hb-text-muted hover:bg-hb-ink hover:text-white transition-colors cursor-pointer"
                          >
                            <Icon d={ICON.close} className="w-2.5 h-2.5" />
                          </button>
                        </span>
                      );
                    })}
                  </div>
                )}

                {/* 매물 빠른 검색 */}
                <div className="relative">
                  <Icon
                    d={ICON.search}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-hb-text-muted"
                  />
                  <input
                    type="search"
                    value={catalogSearch}
                    onChange={(e) => setCatalogSearch(e.target.value)}
                    placeholder={
                      inquiryType === "대량·업소용 상담"
                        ? "게시 매물 검색 (예: 45박스, 쇼케이스, 제빙기, 30평)"
                        : "게시 매물 검색 (예: 18평, LG, 냉장고, 드럼)"
                    }
                    aria-label="게시된 매물 검색"
                    className="hb-search-input h-9 w-full rounded-lg border border-hb-border bg-white pl-8 pr-8 text-hb-xs text-hb-ink placeholder:text-hb-text-muted focus:border-hb-ink focus:outline-none"
                  />
                  {catalogSearch.trim().length > 0 && (
                    <button
                      type="button"
                      onClick={() => setCatalogSearch("")}
                      aria-label="검색어 지우기"
                      className="absolute right-2 top-1/2 -translate-y-1/2 grid h-5 w-5 place-items-center rounded-md text-hb-text-muted hover:bg-hb-canvas hover:text-hb-ink cursor-pointer"
                    >
                      <Icon d={ICON.close} className="w-3 h-3" />
                    </button>
                  )}
                </div>

                {/* 게시 매물 스크롤 목록 */}
                {catalogLoading ? (
                  <div className="space-y-1.5" aria-hidden="true">
                    {[0, 1, 2].map((n) => (
                      <div
                        key={n}
                        className="flex items-center gap-2.5 rounded-lg border border-hb-border bg-white p-2 animate-pulse"
                      >
                        <div className="h-10 w-10 rounded-md bg-hb-warm shrink-0" />
                        <div className="flex-1 space-y-1.5">
                          <div className="h-3.5 w-3/4 rounded bg-hb-warm" />
                          <div className="h-3 w-1/3 rounded bg-hb-surface-muted" />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : catalogError ? (
                  <p className="py-3 text-center text-hb-xs text-hb-text-muted">
                    매물 목록을 불러오지 못했습니다. 위 품목만 선택하셔도 바로 문의할 수 있습니다.
                  </p>
                ) : filteredCatalogItems.length === 0 ? (
                  <p className="py-3 text-center text-hb-xs text-hb-text-muted">
                    조건에 맞는 게시 매물이 없습니다. 위 품목으로 문의해 주시면 매장 실매물을 확인해 드립니다.
                  </p>
                ) : (
                  <div className="max-h-[176px] overflow-y-auto space-y-1.5 pr-0.5">
                    {filteredCatalogItems.slice(0, 40).map((item) => {
                      const picked = selectedProducts.some(
                        (p) => String(p.id) === String(item.id)
                      );
                      const thumb = splitImages(item.image_url)[0] ?? null;
                      const catLabel = normalizeProductCategory(item.category);
                      const compact = formatCompactPickerProductTitle(
                        item.title,
                        item.model_name
                      );
                      return (
                        <button
                          key={item.id}
                          type="button"
                          aria-pressed={picked}
                          onClick={() => togglePublishedProduct(item)}
                          className={`flex w-full items-center gap-2.5 rounded-lg border px-2.5 py-2 text-left transition-[background-color,border-color] duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation] ${
                            picked
                              ? "border-hb-ink bg-white ring-1 ring-hb-ink"
                              : "border-hb-border bg-white hover:border-hb-border-strong hover:bg-hb-canvas/50"
                          }`}
                        >
                          <span className="relative block h-10 w-10 shrink-0 overflow-hidden rounded-lg border border-hb-border bg-hb-surface-muted">
                            {thumb ? (
                              <SafeImg
                                src={thumb}
                                alt=""
                                width={40}
                                height={40}
                                decoding="async"
                                className="h-full w-full object-cover object-center"
                              />
                            ) : (
                              <span className="grid h-full w-full place-items-center text-hb-text-muted">
                                <Icon d={ICON.bag} className="w-4 h-4" />
                              </span>
                            )}
                          </span>

                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-hb-xs font-semibold text-hb-ink">
                              {compact.shortTitle}
                            </span>
                            <span className="mt-0.5 flex items-center gap-1.5 text-hb-xs text-hb-text-muted truncate">
                              <span>{catLabel}</span>
                              {compact.modelCode && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="text-hb-text-muted tabular-nums">
                                    {compact.modelCode}
                                  </span>
                                </>
                              )}
                              {hasProductPrice(item.price) && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="font-semibold text-hb-ink tabular-nums">
                                    {formatProductPrice(item.price, catLabel)}
                                  </span>
                                </>
                              )}
                            </span>
                          </span>

                          <span
                            aria-hidden="true"
                            className={`grid h-5 w-5 shrink-0 place-items-center rounded-md border transition-colors ${
                              picked
                                ? "border-hb-ink bg-hb-ink text-white"
                                : "border-hb-border-strong bg-white text-transparent"
                            }`}
                          >
                            <Icon d={ICON.check} className="w-3 h-3" />
                          </span>
                        </button>
                      );
                    })}
                    {filteredCatalogItems.length > 40 && (
                      <p className="pt-1 text-center text-hb-xs text-hb-text-muted">
                        검색어를 입력하면 나머지 {filteredCatalogItems.length - 40}개 매물도 바로 찾을 수 있습니다.
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* 4) 매입(가전 팔기) 전용 사진 첨부 (구매·업소·기타에서는 불필요하므로 숨김) */}
            {isSell && (
              <div className="space-y-2">
                <input
                  ref={extraPhotoInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={handleFileChange}
                />

                {selectedFiles.length === 0 ? (
                  <div className="rounded-xl bg-hb-canvas p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-hb-xs sm:text-hb-sm font-semibold text-hb-ink break-keep">
                        사진 2장을 올려주시면 정확한 매입가를 안내해 드립니다
                      </span>
                      <button
                        type="button"
                        onClick={() => setZoomGuide(true)}
                        className="text-hb-xs font-medium text-hb-brand-text hover:underline cursor-pointer whitespace-nowrap shrink-0"
                      >
                        스티커 위치 안내
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => extraPhotoInputRef.current?.click()}
                        className="group flex flex-col overflow-hidden rounded-xl border border-hb-border bg-white text-left shadow-2xs hover:border-hb-ink hover:shadow-card transition-[border-color,box-shadow] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation]"
                      >
                        <span className="relative block aspect-[16/10] w-full overflow-hidden border-b border-hb-border bg-hb-surface-muted">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src="/images/guide-slot-front.webp?v=4"
                            alt="제품 정면 사진 예시"
                            width={488}
                            height={305}
                            loading="eager"
                            decoding="async"
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover object-center"
                          />
                          <span className="absolute bottom-2 right-2 grid h-7 w-7 place-items-center rounded-lg bg-white/95 text-hb-ink border border-hb-border group-hover:bg-hb-ink group-hover:text-white group-hover:border-hb-ink transition-colors">
                            <Icon d={ICON.camera} className="w-3.5 h-3.5" />
                          </span>
                        </span>
                        <span className="flex items-center justify-between gap-2 px-3 py-2.5">
                          <span className="min-w-0">
                            <span className="block text-hb-xs font-semibold text-hb-ink leading-tight">
                              제품 정면 사진
                            </span>
                            <span className="mt-0.5 block text-hb-xs text-hb-text-muted truncate">
                              외관 전체 1장
                            </span>
                          </span>
                          <span className="rounded-lg bg-hb-canvas px-2.5 py-1 text-hb-xs font-semibold text-hb-ink group-hover:bg-hb-ink group-hover:text-white transition-colors shrink-0">
                            올리기
                          </span>
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => extraPhotoInputRef.current?.click()}
                        className="group flex flex-col overflow-hidden rounded-xl border border-hb-border bg-white text-left shadow-2xs hover:border-hb-ink hover:shadow-card transition-[border-color,box-shadow] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation]"
                      >
                        <span className="relative block aspect-[16/10] w-full overflow-hidden border-b border-hb-border bg-hb-surface-muted">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src="/images/guide-slot-sticker.webp?v=4"
                            alt="모델명·연식 스티커 예시"
                            width={488}
                            height={305}
                            loading="eager"
                            decoding="async"
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover object-center"
                          />
                          <span className="absolute bottom-2 right-2 grid h-7 w-7 place-items-center rounded-lg bg-hb-ink text-white">
                            <Icon d={ICON.camera} className="w-3.5 h-3.5" />
                          </span>
                        </span>
                        <span className="flex items-center justify-between gap-2 px-3 py-2.5">
                          <span className="min-w-0">
                            <span className="block text-hb-xs font-semibold text-hb-ink leading-tight">
                              모델명·연식 스티커
                            </span>
                            <span className="mt-0.5 block text-hb-xs text-hb-text-muted truncate">
                              명판 가까이 1장
                            </span>
                          </span>
                          <span className="rounded-lg bg-hb-canvas px-2.5 py-1 text-hb-xs font-semibold text-hb-ink group-hover:bg-hb-ink group-hover:text-white transition-colors shrink-0">
                            올리기
                          </span>
                        </span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-xl bg-hb-canvas/70 p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between gap-2 text-hb-xs">
                      <span className="font-semibold text-hb-ink">
                        첨부 사진{" "}
                        <span className="text-hb-brand-text tabular-nums">
                          {selectedFiles.length} / {MAX_INQUIRY_PHOTOS}
                        </span>
                      </span>
                      <button
                        type="button"
                        onClick={() => setZoomGuide(true)}
                        className="font-medium text-hb-brand-text hover:underline cursor-pointer"
                      >
                        스티커 위치 안내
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
                          onClick={() => extraPhotoInputRef.current?.click()}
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
                        모델명·제조년월 스티커를 확인하고 있어요...
                      </p>
                    )}

                    {sellNameplateStatus === "label_verified" && (
                      <p className="text-hb-xs font-semibold text-hb-trust">
                        명판 확인 완료 ·{" "}
                        {[
                          aiResult?.applianceCategory,
                          sellModelYearPreview.effectiveModel,
                          sellModelYearPreview.effectiveYear,
                        ]
                          .filter(Boolean)
                          .join(" · ") || "정상 확인됨"}
                      </p>
                    )}

                    {(sellNameplateStatus === "missing_label" ||
                      sellNameplateStatus === "unreadable_label") && (
                      <p className="text-hb-xs text-hb-text-secondary leading-snug break-keep">
                        <strong className="font-semibold text-hb-ink">안내:</strong>{" "}
                        {nameplateGuide.where} 스티커를 함께 올리면 매입가 안내가 더 빠릅니다.
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}

            {step1Hint && (
              <p
                role="alert"
                className="rounded-lg border border-hb-orange-border bg-hb-orange-subtle px-3 py-2 text-hb-xs font-medium text-hb-brand-text"
              >
                {step1Hint}
              </p>
            )}

            {/* 하단 다음 단계 CTA */}
            <button
              type="button"
              onClick={goToContactStep}
              className={`flex h-12 w-full items-center justify-center gap-2 rounded-lg px-6 text-hb-sm sm:text-hb-base font-semibold transition-[background-color,color,transform] duration-150 active:scale-[0.985] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 [touch-action:manipulation] ${
                canProceedStep1
                  ? "bg-hb-ink text-white hover:bg-hb-navy-hover shadow-xs focus-visible:ring-hb-ink"
                  : "border border-hb-border bg-hb-canvas text-hb-text-muted hover:bg-hb-warm focus-visible:ring-hb-ink"
              }`}
            >
              <span>
                {canProceedStep1
                  ? isEtcInquiry
                    ? "정보 입력하기"
                    : isProductSelectable && selectedProducts.length > 0
                    ? `선택한 매물 ${selectedProducts.length}건 · 연락처 입력하기`
                    : "연락처 입력하기"
                  : isSell
                  ? "품목을 선택하거나 사진을 올려주세요"
                  : "품목 또는 게시 매물을 선택해 주세요"}
              </span>
              {canProceedStep1 && <Icon d={ICON.arrow} className="w-4 h-4" />}
            </button>
          </div>
        )}

        {/* ═══════════════════════════════════════════════════════════
            STEP 2 (2 / 2): 지역 + 필수 3칸(이름·연락처·비밀번호) + 접수
            ═══════════════════════════════════════════════════════════ */}
        {step === 2 && (
          <div className="space-y-4">
            {/* 선택 요약 1줄 */}
            <div className="flex items-center justify-between gap-2 rounded-xl bg-hb-canvas/70 px-3.5 py-2.5">
              <div className="flex flex-wrap items-center gap-1.5 min-w-0 text-hb-xs">
                <span className="font-semibold text-hb-brand-text">
                  {selectedTypeMeta.label}
                </span>
                <span aria-hidden="true" className="text-hb-border-strong">
                  ·
                </span>
                <span className="font-semibold text-hb-ink truncate">
                  {isProductSelectable && selectedProducts.length > 0
                    ? (() => {
                        const firstShort = formatCompactPickerProductTitle(
                          selectedProducts[0].title,
                          selectedProducts[0].model_name
                        ).shortTitle;
                        return selectedProducts.length === 1
                          ? firstShort
                          : `${firstShort} 외 ${selectedProducts.length - 1}건`;
                      })()
                    : selectedCategories
                        .map((c) => COMPACT_CATEGORY_LABELS[c] ?? c)
                        .join(", ") ||
                      (selectedFiles.length > 0 ? "사진 참고" : "일반 상담")}
                </span>
                {isSell && selectedFiles.length > 0 && (
                  <>
                    <span aria-hidden="true" className="text-hb-border-strong">
                      ·
                    </span>
                    <span className="font-medium text-hb-text-secondary">
                      사진 {selectedFiles.length}장
                    </span>
                  </>
                )}
              </div>
              <button
                type="button"
                onClick={() => navigateStep(1)}
                className="text-hb-xs font-semibold text-hb-ink hover:text-hb-brand-text shrink-0 cursor-pointer"
              >
                변경
              </button>
            </div>

            {/* 1) 방문/배송 상세 주소 */}
            <div className="space-y-1.5">
              <label
                htmlFor={`${uid}-region`}
                className="block text-hb-xs font-semibold text-hb-text-secondary"
              >
                {isSell ? "방문 상세 주소" : "배송 · 설치 상세 주소"}
              </label>
              <input
                id={`${uid}-region`}
                type="text"
                autoComplete="street-address"
                value={region}
                onChange={(e) => setRegion(e.target.value)}
                placeholder="예: 대전 중구 중촌동 주공아파트 101동 502호 / 계룡로 123"
                className="w-full h-10 rounded-lg border border-hb-border-strong bg-white px-3.5 text-hb-sm text-hb-ink placeholder:text-hb-text-muted transition-colors focus:border-hb-ink focus:outline-none focus:ring-2 focus:ring-hb-ink/10"
              />
              <p className="text-hb-xs text-hb-text-muted leading-snug break-keep">
                아파트는 <strong className="font-semibold text-hb-text-secondary">단지명·동·호수</strong>, 주택·상가는 <strong className="font-semibold text-hb-text-secondary">도로명 또는 일반 주소</strong>를 입력해 주세요.
              </p>
            </div>

            {/* 2) 이름 · 연락처 · 비밀번호 */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <label
                  htmlFor={`${uid}-name`}
                  className="block text-hb-xs font-semibold text-hb-text-secondary"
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
                  className="w-full h-10 rounded-lg border border-hb-border-strong bg-white px-3.5 text-hb-sm text-hb-ink placeholder:text-hb-text-muted transition-colors focus:border-hb-ink focus:outline-none focus:ring-2 focus:ring-hb-ink/10"
                />
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor={`${uid}-phone`}
                    className="block text-hb-xs font-semibold text-hb-text-secondary"
                  >
                    연락처
                  </label>
                  {step2Readiness.phoneValid && (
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
                  className="w-full h-10 rounded-lg border border-hb-border-strong bg-white px-3.5 text-hb-sm text-hb-ink placeholder:text-hb-text-muted transition-colors focus:border-hb-ink focus:outline-none focus:ring-2 focus:ring-hb-ink/10 tabular-nums"
                />
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label
                  htmlFor={`${uid}-password`}
                  className="block text-hb-xs font-semibold text-hb-text-secondary"
                >
                  비밀번호 <span className="font-normal text-hb-text-muted">(내 글 확인용 4자리 이상)</span>
                </label>
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="text-hb-xs font-medium text-hb-text-muted hover:text-hb-ink cursor-pointer"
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
                placeholder="숫자·문자 4자리 이상"
                className="w-full h-10 rounded-lg border border-hb-border-strong bg-white px-3.5 text-hb-sm text-hb-ink placeholder:text-hb-text-muted transition-colors focus:border-hb-ink focus:outline-none focus:ring-2 focus:ring-hb-ink/10"
              />
            </div>

            {/* 3) 핵심 확인 질문 3개 (항상 노출) */}
            <div className="space-y-1.5">
              <span className="block text-hb-xs font-semibold text-hb-text-secondary">
                간단 확인{" "}
                <span className="font-normal text-hb-text-muted">(선택)</span>
              </span>
              <div className="divide-y divide-hb-border/70 rounded-xl border border-hb-border bg-white px-3.5">
                {activeYesNoQuestions.map((q) => {
                  const val = yesNoAnswers[q.id];
                  return (
                    <div
                      key={q.id}
                      className="flex items-center justify-between gap-3 py-2.5"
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
                          className={`h-7 rounded-lg border px-3 text-hb-xs font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation] ${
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
                          className={`h-7 rounded-lg border px-3 text-hb-xs font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation] ${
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
            </div>

            {/* 4) 추가 입력 (연식 · 모델명 · 메모) 단일 접이식 */}
            <div className="rounded-xl bg-hb-canvas/70 px-3.5 py-3">
              <button
                type="button"
                aria-expanded={showExtras}
                onClick={() => setShowExtras((prev) => !prev)}
                className="flex w-full items-center justify-between gap-2 rounded-lg text-left text-hb-xs font-semibold text-hb-text-secondary hover:text-hb-ink cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation]"
              >
                <span className="inline-flex items-center gap-1.5">
                  <Icon
                    d={ICON.plus}
                    className={`w-3.5 h-3.5 text-hb-text-muted transition-transform duration-150 ${
                      showExtras ? "rotate-45" : ""
                    }`}
                  />
                  <span>
                    {isSell
                      ? "연식 · 모델명 · 메모 추가 (선택)"
                      : "요청사항 · 메모 추가 (선택)"}
                  </span>
                </span>
                {extraInputCount > 0 && (
                  <span className="font-semibold text-hb-brand-text tabular-nums">
                    {extraInputCount}개 입력됨
                  </span>
                )}
              </button>

              {showExtras && (
                <div className="mt-3 space-y-3 pt-2.5 border-t border-hb-border">
                  {isSell && !sellModelYearPreview.effectiveYear && (
                    <div className="space-y-1.5">
                      <span className="block text-hb-xs font-medium text-hb-text-muted">
                        대략적인 제조 연식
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
                              className={`h-7 rounded-lg border px-2.5 text-hb-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                                active
                                  ? "border-hb-ink bg-hb-ink text-white"
                                  : "border-hb-border bg-white text-hb-text-secondary hover:border-hb-ink"
                              }`}
                            >
                              {chip}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {isSell && !sellModelYearPreview.effectiveModel && (
                    <input
                      type="text"
                      value={manualModel}
                      onChange={(e) => setManualModel(e.target.value)}
                      placeholder="모델명 (아실 때만 입력 · 예: WF21T6000KP)"
                      aria-label="모델명 입력"
                      className="w-full h-9 rounded-lg border border-hb-border-strong bg-white px-3 text-hb-xs sm:text-hb-sm text-hb-ink placeholder:text-hb-text-muted focus:border-hb-ink focus:outline-none tabular-nums"
                    />
                  )}

                  <input
                    id={`${uid}-memo`}
                    type="text"
                    value={memo}
                    onChange={(e) => setMemo(e.target.value)}
                    placeholder="희망 날짜, 층수, 궁금한 점 등 간단 메모"
                    aria-label="간단 메모"
                    className="w-full h-9 rounded-lg border border-hb-border-strong bg-white px-3 text-hb-xs sm:text-hb-sm text-hb-ink placeholder:text-hb-text-muted focus:border-hb-ink focus:outline-none"
                  />
                </div>
              )}
            </div>

            {/* 4) 개인정보 동의 + 제출 버튼 */}
            <div className="space-y-2.5 pt-0.5">
              <div className="flex items-center justify-between gap-3 px-0.5">
                <label
                  htmlFor={`${uid}-agreed`}
                  className="inline-flex items-center gap-2 cursor-pointer select-none min-w-0 [touch-action:manipulation]"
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
                  className="rounded-lg border border-hb-border bg-white px-2.5 py-1 text-hb-xs font-medium text-hb-text-secondary hover:border-hb-ink hover:text-hb-ink transition-colors shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation]"
                >
                  내용 보기
                </button>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="hb-btn-accent h-12 w-full px-6 text-hb-sm sm:text-hb-base disabled:opacity-50 cursor-pointer [touch-action:manipulation]"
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
                  {step2Readiness.missingHint || "비밀글로 안전하게 접수됩니다"}
                </span>
                <a
                  href={smsHref(
                    STORE.mobile,
                    `[${STORE.name} ${inquiryType}] ${
                      isProductSelectable && selectedProducts.length > 0
                        ? `선택매물: ${selectedProducts.map((p) => p.title).join(", ")}`
                        : `품목: ${
                            selectedCategories.join(", ") ||
                            (selectedFiles.length > 0 ? "사진 참고" : "상담")
                          }`
                    } / 조건: ${answeredConditionSummaries.join(", ")} 문의드립니다.`
                  )}
                  onClick={() =>
                    trackEvent("click_sms_consult", {
                      location: "v2_inquiry_wizard",
                      inquiry_type: inquiryType,
                    })
                  }
                  className="inline-flex items-center gap-1 font-medium text-hb-text-secondary hover:text-hb-brand-text transition-colors shrink-0"
                >
                  <Icon d={ICON.chat} className="w-3.5 h-3.5 text-hb-brand-text" />
                  <span>문자로 보내기</span>
                </a>
              </div>
            </div>
          </div>
        )}
          </>
        )}
      </form>

      <InquiryPhotoGuideModal
        open={zoomGuide}
        onClose={() => setZoomGuide(false)}
        imageSrc={guideInfo.image}
        tip={guideInfo.tip}
        mode="nameplate-locations"
        selectedCategories={selectedCategories}
      />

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
                  <li>중고가전·업소용 기기 구매 상담, 재고 확인, 배송·설치 견적 안내</li>
                  <li>고객 보유 가전 방문 매입 견적 산정 및 수거 일정 조율</li>
                  <li>문의게시판 비밀글 본인 확인 및 관리자 답변 안내</li>
                </ul>
              </div>

              <div className="space-y-1">
                <p className="font-semibold text-hb-ink">2. 수집 항목</p>
                <p>
                  <strong className="font-semibold text-hb-ink">필수:</strong> 성함(또는 상호명), 연락처, 게시글 조회용 비밀번호(암호화 저장), 문의 내용
                </p>
                <p>
                  <strong className="font-semibold text-hb-ink">선택:</strong> 제품 품목·모델명, 방문·배송 주소, 현장 조건, 첨부 사진
                </p>
              </div>

              <div className="space-y-1">
                <p className="font-semibold text-hb-ink">3. 보유 및 이용기간</p>
                <p>
                  상담·거래 목적 달성 시 지체 없이 파기하며, 작성자는 비밀번호로 언제든 직접 삭제할 수 있습니다. (관계법령상 계약·결제 기록 5년, 분쟁처리 기록 3년 보관)
                </p>
              </div>

              <div className="space-y-1">
                <p className="font-semibold text-hb-ink">4. 비공개 보호 및 보호책임자</p>
                <p>
                  제3자에게 제공하지 않으며 목록에서는 성함을 마스킹하고 연락처·본문을 비공개 처리합니다. ({STORE.name} · 개인정보 보호책임자 {STORE.privacyOfficer} · {STORE.tel})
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
                확인하고 동의하기
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
