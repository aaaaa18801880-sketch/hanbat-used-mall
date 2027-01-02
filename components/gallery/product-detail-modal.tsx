"use client";

// 파일 경로: components/gallery/product-detail-modal.tsx
// 갤러리 상품 상세 보기 · 사진 확대 라이트박스 · 관리자 단건 수정 모달 (지연 로딩 전용)

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import {
  STORE,
  telHref,
  smsHref,
  splitImages,
  enhanceImageFile,
  PRODUCT_IMAGE_TONE_PRESET,
  revokeObjectUrls,
  validateImageFiles,
  MAX_PHOTOS,
  PRODUCT_CATEGORIES,
  PRODUCT_STATUS,
  isProductSold,
  normalizeProductStatus,
  normalizeProductCategory,
  hasProductPrice,
  formatProductPrice,
  extractModelName,
  extractSpecCapsules,
  buildProductInquirySmsBody,
  triggerQuickInquiry,
  trackEvent,
} from "../../lib/site";
import { splitCardPriceDisplay } from "../../lib/product-card-meta";
import { Icon, ICON, SafeImg, Modal, copyTextAndOpenKakao } from "../../lib/ui";
import {
  ProductTrustMicroStrip,
  type ProductItem,
} from "../products/product-card";
import { ProductStatusBadge } from "../products/product-status-badge";
import {
  CopyPromoPostButton,
  QuoteBasketButton,
} from "../products/product-detail-gallery";
import { CategoryNoticeGuideBanner } from "../products/notice-guide-banner";
import { ProductStructuredDescription } from "../products/product-structured-description";

export function ProductDetailModal({
  product,
  isAdmin,
  onClose,
  onProductUpdated,
  onDeleteProduct,
}: {
  product: ProductItem;
  isAdmin: boolean;
  onClose: () => void;
  onProductUpdated: (updated: ProductItem) => void;
  onDeleteProduct: (id: string) => void;
}) {
  const [loadedDetail, setLoadedDetail] = useState<{
    description: string | null;
    image_url: string | null;
  } | null>(null);
  const [isLoadingDetail, setIsLoadingDetail] = useState(
    () => product.description === undefined
  );

  const resolvedDescription =
    product.description !== undefined
      ? product.description
      : loadedDetail?.description ?? null;
  const resolvedImageUrl =
    product.description !== undefined
      ? product.image_url
      : loadedDetail?.image_url ?? product.image_url;

  const images = splitImages(resolvedImageUrl);
  const displayImages = images.length > 0 ? images : [""];
  const [idx, setIdx] = useState(0);
  const [isZoomOpen, setIsZoomOpen] = useState(false);

  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState(product.title);
  const [editCategory, setEditCategory] = useState<string>(
    normalizeProductCategory(product.category)
  );
  const [editPrice, setEditPrice] = useState(
    product.price && product.price > 0 ? String(product.price) : ""
  );
  const [editGrade, setEditGrade] = useState<string>(
    product.condition_grade || ""
  );
  const [editStatus, setEditStatus] = useState<string>(
    normalizeProductStatus(product.status)
  );
  const [editDescription, setEditDescription] = useState(
    resolvedDescription || ""
  );
  const [editExistingImages, setEditExistingImages] = useState<string[]>(images);
  const [editNewFiles, setEditNewFiles] = useState<File[]>([]);
  const [editNewPreviews, setEditNewPreviews] = useState<string[]>([]);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (product.description !== undefined) return;
    let active = true;
    void (async () => {
      try {
        const { supabase } = await import("../../lib/supabase");
        const { data, error } = await supabase
          .from("products")
          .select("description, image_url")
          .eq("id", product.id)
          .maybeSingle();
        if (!active || error || !data) return;
        const nextDesc =
          typeof data.description === "string" ? data.description : "";
        const nextImageUrl =
          typeof data.image_url === "string" ? data.image_url : product.image_url;
        setLoadedDetail({
          description: nextDesc,
          image_url: nextImageUrl,
        });
        setEditDescription((prev) => (prev ? prev : nextDesc));
        setEditExistingImages((prev) => {
          const fetchedImgs = splitImages(nextImageUrl);
          return fetchedImgs.length > prev.length ? fetchedImgs : prev;
        });
      } finally {
        if (active) setIsLoadingDetail(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [product.id, product.description, product.image_url]);

  const go = useCallback(
    (d: number) => {
      if (displayImages.length < 2) return;
      setIdx((i) => (i + d + displayImages.length) % displayImages.length);
    },
    [displayImages.length]
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (isEditing || displayImages.length < 2) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.key === "ArrowLeft") go(-1);
      if (e.key === "ArrowRight") go(1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [displayImages.length, go, isEditing]);

  const currentStatus = isEditing ? editStatus : product.status;
  const sold = isProductSold(currentStatus);
  const categoryLabel = normalizeProductCategory(product.category);
  const modelName =
    product.model_name !== undefined
      ? product.model_name
      : extractModelName(resolvedDescription, product.title);
  const specCapsules =
    product.spec_capsules && product.spec_capsules.length > 0
      ? product.spec_capsules
      : extractSpecCapsules(
          product.title,
          resolvedDescription,
          4,
          product.category
        );

  const moveExistingImage = (fromIdx: number, toIdx: number) => {
    if (toIdx < 0 || toIdx >= editExistingImages.length) return;
    setEditExistingImages((prev) => {
      const next = [...prev];
      const [moved] = next.splice(fromIdx, 1);
      next.splice(toIdx, 0, moved);
      return next;
    });
  };

  const makePrimaryExistingImage = (targetIdx: number) => {
    if (targetIdx <= 0 || targetIdx >= editExistingImages.length) return;
    setEditExistingImages((prev) => {
      const next = [...prev];
      const [picked] = next.splice(targetIdx, 1);
      return [picked, ...next];
    });
  };

  const removeExistingImage = (targetIdx: number) => {
    setEditExistingImages((prev) => prev.filter((_, i) => i !== targetIdx));
  };

  const handleAddEditFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;
    const picked = Array.from(e.target.files);
    e.target.value = "";
    const remainingSlots =
      MAX_PHOTOS - (editExistingImages.length + editNewFiles.length);
    if (remainingSlots <= 0) {
      toast.error(`사진은 최대 ${MAX_PHOTOS}장까지 등록할 수 있습니다.`);
      return;
    }
    const { ok, error } = validateImageFiles(picked, remainingSlots);
    if (error) toast.error(error);
    if (ok.length === 0) return;

    const toned = await Promise.all(
      ok.map(async (f) => {
        try {
          return await enhanceImageFile(f, PRODUCT_IMAGE_TONE_PRESET);
        } catch {
          return f;
        }
      })
    );

    setEditNewFiles((prev) => [...prev, ...toned]);
    setEditNewPreviews((prev) => [
      ...prev,
      ...toned.map((f) => URL.createObjectURL(f)),
    ]);
  };

  const removeNewEditFile = (targetIdx: number) => {
    revokeObjectUrls([editNewPreviews[targetIdx]]);
    setEditNewFiles((prev) => prev.filter((_, i) => i !== targetIdx));
    setEditNewPreviews((prev) => prev.filter((_, i) => i !== targetIdx));
  };

  const rotateNewEditFile = async (i: number, degrees = 90) => {
    const file = editNewFiles[i];
    if (!file) return;
    try {
      const rotated = await enhanceImageFile(file, { degrees });
      setEditNewFiles((prev) => {
        const next = [...prev];
        next[i] = rotated;
        return next;
      });
      setEditNewPreviews((prev) => {
        const next = [...prev];
        if (next[i]) revokeObjectUrls([next[i]]);
        next[i] = URL.createObjectURL(rotated);
        return next;
      });
      toast.success("사진이 90° 회전되었습니다.");
    } catch {
      toast.error("사진 회전에 실패했습니다.");
    }
  };

  const handleSaveEdit = async () => {
    if (!editTitle.trim()) {
      toast.error("제품명을 입력해 주세요.");
      return;
    }
    if (editExistingImages.length + editNewFiles.length === 0) {
      toast.error("최소 1장의 상품 사진이 필요합니다.");
      return;
    }

    setIsSaving(true);
    try {
      const { updateProductRecord } = await import("../../lib/product-ops");
      const saved = await updateProductRecord({
        id: product.id,
        title: editTitle,
        category: editCategory,
        status: editStatus,
        price: editPrice,
        conditionGrade: editGrade,
        description: editDescription,
        existingImages: editExistingImages,
        originalImages: images,
        newFiles: editNewFiles,
      });

      revokeObjectUrls(editNewPreviews);
      setEditNewFiles([]);
      setEditNewPreviews([]);

      const updated: ProductItem = {
        ...product,
        title: saved.title,
        category: saved.category,
        price: saved.price,
        condition_grade: saved.condition_grade,
        status: saved.status,
        description: saved.description,
        image_url: saved.image_url,
      };

      onProductUpdated(updated);
      setIdx(0);
      setIsEditing(false);
      toast.success("상품 정보가 저장되었습니다.");
    } catch (err: unknown) {
      toast.error(
        "저장 실패: " +
          (err instanceof Error ? err.message : "오류가 발생했습니다.")
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancelEdit = () => {
    revokeObjectUrls(editNewPreviews);
    setEditNewFiles([]);
    setEditNewPreviews([]);
    setEditExistingImages(images);
    setEditTitle(product.title);
    setEditCategory(normalizeProductCategory(product.category));
    setEditPrice(
      product.price && product.price > 0 ? String(product.price) : ""
    );
    setEditGrade(product.condition_grade || "");
    setEditStatus(normalizeProductStatus(product.status));
    setEditDescription(resolvedDescription || "");
    setIsEditing(false);
  };

  const handleCloseDetail = () => {
    if (isEditing) {
      const hasChanges =
        editTitle.trim() !== product.title ||
        editPrice.trim() !==
          (product.price && product.price > 0 ? String(product.price) : "") ||
        editDescription.trim() !== (resolvedDescription || "") ||
        editNewFiles.length > 0;

      if (hasChanges) {
        if (
          !confirm(
            "수정 중인 상품 정보가 저장되지 않았습니다. 수정을 취소하고 창을 닫으시겠습니까?"
          )
        ) {
          return;
        }
      }
      handleCancelEdit();
    }
    onClose();
  };

  const modalSmsBody = buildProductInquirySmsBody({
    id: String(product.id),
    title: product.title,
    category: categoryLabel,
    price: product.price,
    status: product.status,
    modelName,
  });
  const modalPriceParts =
    !sold && hasProductPrice(product.price)
      ? splitCardPriceDisplay(formatProductPrice(product.price, categoryLabel))
      : null;

  return (
    <>
      <Modal
        open={true}
        onClose={handleCloseDetail}
        label={`${product.title} 상세 정보`}
        panelClassName="max-w-xl"
        closeOnOverlayClick={!isEditing && !isZoomOpen}
        closeOnEsc={!isEditing && !isZoomOpen}
      >
        <div className="bg-white rounded-2xl shadow-floating border border-hb-border flex flex-col overflow-hidden max-h-[90vh] w-full">
          {/* 모달 상단 헤더 */}
          <div className="flex items-center justify-between gap-2 px-5 py-3.5 border-b border-hb-border bg-white sticky top-0 z-20">
            <div className="flex flex-wrap items-center gap-1.5 text-hb-xs">
              {!isEditing ? (
                <>
                  <span className="font-medium text-hb-text-secondary">
                    {categoryLabel}
                  </span>
                  <span aria-hidden="true" className="text-hb-border-strong">
                    ·
                  </span>
                  <ProductStatusBadge
                    status={product.status}
                    createdAt={product.created_at}
                  />
                  {product.condition_grade && (
                    <>
                      <span aria-hidden="true" className="text-hb-border-strong">
                        ·
                      </span>
                      <span className="font-medium text-hb-text-secondary">
                        {product.condition_grade}
                      </span>
                    </>
                  )}
                </>
              ) : (
                <span className="font-semibold text-hb-brand-text">
                  상품 정보 및 사진 편집 모드
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {!isEditing && (
                <CopyPromoPostButton
                  product={product}
                  className="hidden sm:inline-flex items-center gap-1 rounded-lg border border-hb-border bg-hb-canvas px-2.5 py-1.5 text-hb-xs font-medium text-hb-ink hover:border-hb-ink transition-colors"
                />
              )}
              {isAdmin && !isEditing && (
                <>
                  <button
                    type="button"
                    onClick={() => setIsEditing(true)}
                    className="inline-flex items-center gap-1 text-hb-xs font-medium text-hb-ink bg-hb-canvas hover:bg-hb-warm border border-hb-border px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer"
                  >
                    <Icon d={ICON.pen} className="w-3.5 h-3.5" /> 수정
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteProduct(product.id)}
                    className="inline-flex items-center gap-1 text-hb-xs font-medium text-red-600 bg-red-50 hover:bg-red-100 border border-red-200 px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer"
                  >
                    삭제
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={handleCloseDetail}
                aria-label="닫기"
                className="text-hb-text-muted hover:text-hb-ink transition-colors p-1 rounded-lg cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink"
              >
                <Icon d={ICON.close} className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* 모달 본문 */}
          <div className="overflow-y-auto flex-1">
            {!isEditing && (
              <>
                <div
                  onClick={() => displayImages[idx] && setIsZoomOpen(true)}
                  className="relative w-full h-[300px] sm:h-[370px] bg-hb-canvas border-b border-hb-border flex items-center justify-center p-3 overflow-hidden cursor-zoom-in group select-none"
                  title="클릭하여 전체화면으로 확대"
                >
                  <SafeImg
                    key={displayImages[idx]}
                    src={displayImages[idx]}
                    alt={product.title}
                    eager
                    className={`max-w-full max-h-full w-auto h-auto object-contain transition-transform duration-300 group-hover:scale-[1.02] ${
                      sold ? "grayscale opacity-75" : ""
                    }`}
                  />

                  {sold && (
                    <div className="absolute inset-0 z-10 flex items-center justify-center bg-hb-ink/45 pointer-events-none">
                      <span className="px-4 py-1.5 rounded-md bg-hb-ink/90 text-white text-hb-sm font-semibold tracking-[0.02em]">
                        판매완료
                      </span>
                    </div>
                  )}

                  {displayImages[idx] && (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute bottom-3 left-3 z-10 grid h-8 w-8 place-items-center rounded-lg bg-white/90 text-hb-ink shadow-xs backdrop-blur-sm transition-opacity duration-200 lg:opacity-0 lg:group-hover:opacity-100"
                    >
                      <Icon d={ICON.search} className="w-4 h-4" />
                    </span>
                  )}

                  {displayImages.length > 1 && (
                    <>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          go(-1);
                        }}
                        aria-label="이전 사진"
                        className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-lg bg-white/95 text-hb-ink border border-hb-border shadow-xs flex items-center justify-center hover:bg-white hover:border-hb-ink z-10 cursor-pointer"
                      >
                        <Icon d={ICON.left} className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          go(1);
                        }}
                        aria-label="다음 사진"
                        className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-lg bg-white/95 text-hb-ink border border-hb-border shadow-xs flex items-center justify-center hover:bg-white hover:border-hb-ink z-10 cursor-pointer"
                      >
                        <Icon d={ICON.right} className="w-4 h-4" />
                      </button>
                      <span className="absolute bottom-3 right-3 bg-hb-ink/70 text-white font-mono text-hb-xs font-medium px-2 py-0.5 rounded-md z-10 pointer-events-none tabular-nums backdrop-blur-sm">
                        {idx + 1} / {displayImages.length}
                      </span>
                    </>
                  )}
                </div>

                {displayImages.length > 1 && (
                  <div className="flex gap-2 p-3 bg-hb-canvas/70 border-b border-hb-border overflow-x-auto">
                    {displayImages.map((img, i) => (
                      <button
                        key={img + i}
                        type="button"
                        onClick={() => setIdx(i)}
                        aria-label={`${i + 1}번 사진 보기`}
                        className={`relative w-14 h-14 shrink-0 rounded-lg overflow-hidden bg-white transition-[box-shadow,opacity] duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink ${
                          i === idx
                            ? "ring-2 ring-hb-ink opacity-100"
                            : "ring-1 ring-hb-border opacity-60 hover:opacity-100"
                        }`}
                      >
                        <SafeImg
                          src={img}
                          alt=""
                          className="w-full h-full object-cover"
                        />
                      </button>
                    ))}
                  </div>
                )}
              </>
            )}

            <div className="p-5 sm:p-6 space-y-5">
              {isEditing ? (
                <div className="space-y-4">
                  {/* 사진 순서 변경 및 대표 이미지 지정 UI */}
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="hb-label">
                        등록된 사진 관리 (
                        {editExistingImages.length + editNewFiles.length}/
                        {MAX_PHOTOS}장)
                      </span>
                      <span className="text-hb-xs font-medium text-hb-brand-text">
                        맨 앞(1번) 사진이 대표 이미지입니다
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-2.5">
                      {editExistingImages.map((imgUrl, i) => (
                        <div
                          key={imgUrl + i}
                          className="relative flex flex-col overflow-hidden rounded-lg border border-hb-border bg-hb-canvas"
                        >
                          <div className="relative aspect-square w-full bg-hb-warm">
                            <SafeImg
                              src={imgUrl}
                              alt={`기존 사진 ${i + 1}`}
                              className="h-full w-full object-cover"
                            />
                            {i === 0 ? (
                              <span className="absolute left-1.5 top-1.5 rounded-md bg-hb-orange px-1.5 py-0.5 text-hb-xs font-semibold text-white">
                                대표
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => makePrimaryExistingImage(i)}
                                className="absolute left-1.5 top-1.5 rounded-md bg-hb-ink/85 px-1.5 py-0.5 text-hb-xs font-medium text-white hover:bg-hb-orange cursor-pointer"
                              >
                                대표 지정
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => removeExistingImage(i)}
                              aria-label="사진 삭제"
                              className="absolute right-1.5 top-1.5 grid h-6 w-6 place-items-center rounded-md bg-black/70 text-white hover:bg-red-600 cursor-pointer"
                            >
                              <Icon d={ICON.close} className="w-3 h-3" />
                            </button>
                          </div>
                          <div className="grid grid-cols-2 divide-x divide-hb-border border-t border-hb-border bg-white text-hb-xs font-medium text-hb-text-secondary">
                            <button
                              type="button"
                              disabled={i === 0}
                              onClick={() => moveExistingImage(i, i - 1)}
                              className="py-1.5 hover:bg-hb-canvas disabled:opacity-30 cursor-pointer"
                            >
                              ← 앞으로
                            </button>
                            <button
                              type="button"
                              disabled={i === editExistingImages.length - 1}
                              onClick={() => moveExistingImage(i, i + 1)}
                              className="py-1.5 hover:bg-hb-canvas disabled:opacity-30 cursor-pointer"
                            >
                              뒤로 →
                            </button>
                          </div>
                        </div>
                      ))}

                      {editNewPreviews.map((preview, i) => (
                        <div
                          key={preview}
                          className="relative aspect-square overflow-hidden rounded-lg border border-hb-orange bg-hb-warm"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={preview}
                            alt={`추가 사진 ${i + 1}`}
                            className="h-full w-full object-cover"
                          />
                          <span className="absolute left-1.5 top-1.5 rounded-md bg-hb-ink px-1.5 py-0.5 text-hb-xs font-medium text-white">
                            신규 추가
                          </span>
                          <button
                            type="button"
                            onClick={() => removeNewEditFile(i)}
                            aria-label="추가 사진 삭제"
                            className="absolute right-1.5 top-1.5 grid h-6 w-6 place-items-center rounded-md bg-black/70 text-white hover:bg-red-600 cursor-pointer"
                          >
                            <Icon d={ICON.close} className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => rotateNewEditFile(i, 90)}
                            title="시계방향 90도 회전"
                            aria-label="시계방향 90도 회전"
                            className="absolute bottom-1.5 right-1.5 grid h-6 w-6 place-items-center rounded-md bg-black/75 text-white hover:bg-hb-orange shadow-sm transition-colors cursor-pointer"
                          >
                            <Icon d={ICON.rotate} className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}

                      {editExistingImages.length + editNewFiles.length <
                        MAX_PHOTOS && (
                        <label
                          htmlFor="detail-edit-photos"
                          className="flex aspect-square cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-hb-border-strong bg-hb-canvas text-hb-xs font-medium text-hb-text-muted hover:border-hb-ink hover:text-hb-ink transition-colors"
                        >
                          <Icon d={ICON.plus} className="h-5 w-5" />
                          <span>사진 추가</span>
                          <input
                            id="detail-edit-photos"
                            type="file"
                            accept="image/*"
                            multiple
                            onChange={handleAddEditFiles}
                            className="sr-only"
                          />
                        </label>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="detail-edit-category" className="hb-label">
                        카테고리
                      </label>
                      <select
                        id="detail-edit-category"
                        value={editCategory}
                        onChange={(e) => setEditCategory(e.target.value)}
                        className="hb-input mt-1 text-hb-base sm:text-hb-sm font-medium"
                      >
                        {PRODUCT_CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label htmlFor="detail-edit-status" className="hb-label">
                        판매 상태
                      </label>
                      <select
                        id="detail-edit-status"
                        value={editStatus}
                        onChange={(e) => setEditStatus(e.target.value)}
                        className="hb-input mt-1 text-hb-base sm:text-hb-sm font-medium"
                      >
                        <option value={PRODUCT_STATUS.SELLING}>판매중</option>
                        <option value={PRODUCT_STATUS.RESERVED}>예약중</option>
                        <option value={PRODUCT_STATUS.SOLD}>판매완료</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label htmlFor="detail-edit-title" className="hb-label">
                      제품명 *
                    </label>
                    <input
                      id="detail-edit-title"
                      type="text"
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      className="hb-input mt-1"
                      placeholder="제품명을 입력하세요"
                    />
                  </div>

                  <div>
                    <label htmlFor="detail-edit-price" className="hb-label">
                      판매 가격 (원)
                    </label>
                    <input
                      id="detail-edit-price"
                      type="text"
                      inputMode="numeric"
                      value={
                        editPrice ? Number(editPrice).toLocaleString() : ""
                      }
                      onChange={(e) =>
                        setEditPrice(e.target.value.replace(/[^0-9]/g, ""))
                      }
                      className="hb-input mt-1"
                      placeholder="비워두면 카테고리별 맞춤 상담 문구로 표시됩니다"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="detail-edit-description"
                      className="hb-label"
                    >
                      제품 규격 및 상세 설명
                    </label>
                    <textarea
                      id="detail-edit-description"
                      rows={8}
                      value={editDescription}
                      onChange={(e) => setEditDescription(e.target.value)}
                      className="hb-input mt-1 h-auto py-2.5 font-mono text-hb-base sm:text-hb-sm leading-relaxed resize-y"
                      placeholder="특징 및 사양 내용을 수정하세요"
                    />
                  </div>
                </div>
              ) : (
                <>
                  <div>
                    <h2 className="text-hb-xl font-semibold text-hb-ink leading-snug tracking-[-0.025em] break-keep">
                      {product.title}
                    </h2>
                    {specCapsules.length > 0 && (
                      <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-hb-xs font-medium text-hb-text-muted">
                        {specCapsules.map((tag, idx) => (
                          <React.Fragment key={tag}>
                            {idx > 0 && (
                              <span aria-hidden="true" className="text-hb-border-strong">
                                ·
                              </span>
                            )}
                            <span>{tag}</span>
                          </React.Fragment>
                        ))}
                      </p>
                    )}
                    {modelName && (
                      <p className="mt-1.5 text-hb-sm font-medium text-hb-text-muted">
                        모델명{" "}
                        <span className="font-mono font-semibold text-hb-ink">
                          {modelName}
                        </span>
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-end justify-between gap-3 border-t border-hb-border pt-4">
                    <div>
                      <span className="text-hb-xs font-medium text-hb-text-muted block mb-0.5">
                        판매 가격
                      </span>
                      {sold ? (
                        <p className="text-hb-2xl font-semibold text-hb-text-muted">
                          판매완료
                        </p>
                      ) : modalPriceParts ? (
                        <p className="inline-flex items-baseline gap-0.5 text-hb-ink tabular-nums">
                          <span className="text-hb-2xl font-bold tracking-[-0.03em]">
                            {modalPriceParts.amount}
                          </span>
                          {modalPriceParts.suffix && (
                            <span className="text-hb-sm font-medium text-hb-text-secondary">
                              {modalPriceParts.suffix}
                            </span>
                          )}
                        </p>
                      ) : (
                        <a
                          href={telHref(STORE.tel)}
                          className="inline-flex items-center gap-2 text-hb-xl font-semibold text-hb-brand-text hover:text-hb-orange-hover"
                        >
                          <span className="underline underline-offset-4">
                            {formatProductPrice(product.price, categoryLabel)}
                          </span>
                        </a>
                      )}
                    </div>

                    <div className="flex items-center gap-2.5">
                      <span className="text-hb-xs font-medium text-hb-text-muted tabular-nums">
                        조회{" "}
                        <span className="font-semibold text-hb-ink">
                          {product.views || 0}
                        </span>
                        회
                      </span>
                      <span aria-hidden="true" className="text-hb-border-strong">
                        ·
                      </span>
                      <Link
                        href={`/${product.id}`}
                        prefetch={false}
                        className="text-hb-xs font-semibold text-hb-ink hover:text-hb-brand-text underline underline-offset-4 transition-colors"
                      >
                        개별 상세페이지 →
                      </Link>
                    </div>
                  </div>

                  {!sold && (
                    <QuoteBasketButton
                      item={{
                        id: product.id,
                        title: product.title,
                        category: categoryLabel,
                        price: product.price,
                        status: product.status,
                        conditionGrade: product.condition_grade,
                        description: resolvedDescription,
                        modelName,
                        imageUrl: images[0] || null,
                        quantity: 1,
                      }}
                    />
                  )}

                  {/* 핵심 가치 아이콘 바 (Trust Micro-strip) */}
                  <ProductTrustMicroStrip
                    category={categoryLabel}
                    className="border-b-0"
                  />

                  <CategoryNoticeGuideBanner
                    category={categoryLabel}
                    variant="card"
                  />

                  {/* 구조화된 제품 상세 사양표 */}
                  {isLoadingDetail ? (
                    <div className="border-t border-hb-border pt-4">
                      <div className="h-24 rounded-xl bg-hb-canvas animate-pulse" />
                    </div>
                  ) : resolvedDescription ? (
                    <div className="border-t border-hb-border pt-2">
                      <ProductStructuredDescription
                        description={resolvedDescription}
                        title={product.title}
                        category={categoryLabel}
                        variant="compact"
                      />
                    </div>
                  ) : null}
                </>
              )}
            </div>
          </div>

          {/* 모달 하단 액션 바 (전화 / 문자 / 카톡 / 온라인 문의) */}
          <div className="p-4 border-t border-hb-border bg-white shrink-0">
            {isEditing ? (
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={handleCancelEdit}
                  disabled={isSaving}
                  className="hb-btn-outline h-11 text-hb-sm font-semibold cursor-pointer"
                >
                  취소
                </button>
                <button
                  type="button"
                  onClick={handleSaveEdit}
                  disabled={isSaving}
                  className="hb-btn-primary h-11 text-hb-sm font-semibold cursor-pointer"
                >
                  {isSaving ? "저장 중..." : "변경사항 저장"}
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <a
                  href={telHref(STORE.tel)}
                  onClick={() =>
                    trackEvent("click_tel_consult", {
                      location: "gallery_detail_modal",
                      product_id: String(product.id),
                    })
                  }
                  className="hb-btn-phone h-11 text-hb-sm font-semibold"
                >
                  <Icon d={ICON.phone} className="w-4 h-4 shrink-0" />
                  <span>전화 문의</span>
                </a>
                <a
                  href={smsHref(STORE.mobile, modalSmsBody)}
                  onClick={() =>
                    trackEvent("click_sms_consult", {
                      location: "gallery_detail_modal",
                      product_id: String(product.id),
                    })
                  }
                  className="hb-btn-sms h-11 text-hb-sm font-semibold"
                >
                  <Icon d={ICON.sms} className="w-4 h-4 shrink-0" />
                  <span>문자 문의</span>
                </a>
                <button
                  type="button"
                  onClick={() =>
                    void copyTextAndOpenKakao(modalSmsBody, "click_kakao_consult", {
                      location: "gallery_detail_modal",
                      product_id: String(product.id),
                    })
                  }
                  className="hb-btn-kakao h-11 text-hb-sm font-semibold cursor-pointer"
                >
                  <Icon d={ICON.chat} className="w-4 h-4" />
                  <span>카톡 상담</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    trackEvent("begin_buy_inquiry", {
                      location: "gallery_detail_modal",
                      product_id: String(product.id),
                    });
                    triggerQuickInquiry({
                      type:
                        categoryLabel === "업소용기기"
                          ? "대량·업소용 상담"
                          : "구매 문의",
                      productId: String(product.id),
                      productTitle: product.title,
                      modelName: modelName || undefined,
                      category: categoryLabel,
                    });
                  }}
                  className="hb-btn-outline h-11 text-hb-sm font-semibold cursor-pointer"
                >
                  <Icon d={ICON.pen} className="w-3.5 h-3.5 text-hb-text-muted" />
                  <span>{sold ? "유사매물 문의" : "온라인 문의"}</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </Modal>

      {/* 전체화면 확대 라이트박스 (Top-Layer Dialog) */}
      <Modal
        open={isZoomOpen}
        onClose={() => setIsZoomOpen(false)}
        variant="lightbox"
        label="사진 전체화면 확대 보기"
        panelClassName="max-w-5xl w-full rounded-none overflow-visible"
      >
        <div
          onClick={() => setIsZoomOpen(false)}
          className="relative flex flex-col items-center justify-center p-2 sm:p-4 select-none"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="mb-3 flex w-full items-center justify-between text-white"
          >
            <span className="text-hb-sm font-mono font-medium bg-white/15 px-3 py-1 rounded-lg tabular-nums">
              {idx + 1} / {displayImages.length}
            </span>
            <button
              type="button"
              onClick={() => setIsZoomOpen(false)}
              className="w-10 h-10 rounded-lg bg-white/15 hover:bg-white/30 flex items-center justify-center text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer"
              aria-label="닫기"
              autoFocus
            >
              <Icon d={ICON.close} className="w-6 h-6" />
            </button>
          </div>

          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-full max-h-[80vh] flex items-center justify-center"
          >
            <SafeImg
              src={displayImages[idx]}
              alt={product.title}
              eager
              className="max-w-full max-h-[80vh] w-auto h-auto object-contain rounded-lg"
            />
          </div>

          {displayImages.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  go(-1);
                }}
                className="absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 w-11 h-11 rounded-lg bg-white/20 hover:bg-white/35 text-white flex items-center justify-center z-20 cursor-pointer"
                aria-label="이전 사진"
              >
                <Icon d={ICON.left} className="w-6 h-6" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  go(1);
                }}
                className="absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 w-11 h-11 rounded-lg bg-white/20 hover:bg-white/35 text-white flex items-center justify-center z-20 cursor-pointer"
                aria-label="다음 사진"
              >
                <Icon d={ICON.right} className="w-6 h-6" />
              </button>
            </>
          )}
        </div>
      </Modal>
    </>
  );
}
