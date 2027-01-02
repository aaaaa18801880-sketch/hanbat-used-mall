// 파일 경로: components/products/product-detail-gallery.tsx
"use client";

import React, { useState, useCallback, useEffect, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import toast from "react-hot-toast";
import {
  Icon,
  ICON,
  Modal,
  SafeImg,
  copyTextAndOpenKakao,
  showUndoToast,
  useQuoteBasket,
} from "../../lib/ui";
import {
  KakaoChatQrSvg,
  copyContactText,
  isDesktopViewport,
} from "../layout/desktop-consult-dock";
import { getOptionalAdminAuthHeaders } from "../../lib/admin-auth";
import { useIsAdminSession } from "../../lib/use-admin-session";
import {
  buildProductInquirySmsBody,
  canUseNextImageUrl,
  generatePromoPostText,
  isProductSold,
  MAX_QUOTE_BASKET_ITEMS,
  restoreQuoteBasket,
  smsHref,
  STORE,
  telHref,
  toggleQuoteBasketItem,
  trackEvent,
  triggerQuickInquiry,
  type QuoteBasketItem,
} from "../../lib/site";
import {
  resolveSwipeDirection,
  wrapGalleryIndex,
} from "../../lib/gallery-gesture";

const PRODUCT_VIEW_SYNC_EVENT = "hb-product-view-sync";

export function ProductViewCount({
  productId,
  initialViews,
}: {
  productId: string;
  initialViews: number;
}) {
  const [views, setViews] = useState(initialViews);

  useEffect(() => {
    const onSync = (event: Event) => {
      const custom = event as CustomEvent<{ id?: string; views?: number }>;
      if (
        custom.detail?.id === productId &&
        typeof custom.detail.views === "number"
      ) {
        setViews(custom.detail.views);
      }
    };
    window.addEventListener(PRODUCT_VIEW_SYNC_EVENT, onSync);
    return () => window.removeEventListener(PRODUCT_VIEW_SYNC_EVENT, onSync);
  }, [productId]);

  return <span>조회 {views}</span>;
}

export function ProductDetailGallery({
  id,
  title,
  category,
  price,
  modelName,
  conditionGrade,
  images,
  status,
}: {
  id?: string;
  title: string;
  category?: string;
  price?: number | null;
  modelName?: string | null;
  conditionGrade?: string | null;
  images: string[];
  status: string | null;
  createdAt?: string | null;
}) {
  const displayImages = images.length > 0 ? images : [""];
  const [idx, setIdx] = useState(0);
  const [isZoomOpen, setIsZoomOpen] = useState(false);
  const [lightboxZoomed, setLightboxZoomed] = useState(false);
  const [failedUrls, setFailedUrls] = useState<Record<string, true>>({});
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const suppressClickUntilRef = useRef(0);
  const sold = isProductSold(status);
  const markFailedUrl = useCallback((url: string) => {
    setFailedUrls((prev) => (prev[url] ? prev : { ...prev, [url]: true }));
  }, []);

  useEffect(() => {
    if (!id) return;
    trackEvent("view_item", {
      id: String(id),
      category: category || "기타",
      model: modelName || undefined,
      price: price ?? undefined,
    });

    // 상세 페이지 직접 유입 및 조회수 집계 (sessionStorage "viewed_products" JSON 배열 기준 1회 집계)
    try {
        const raw = sessionStorage.getItem("viewed_products");
        const list: string[] = raw ? JSON.parse(raw) : [];
        if (!list.includes(String(id))) {
          getOptionalAdminAuthHeaders().then((authHeaders) => {
            fetch(`/api/products/${id}/view`, {
              method: "POST",
              headers: authHeaders,
            })
              .then(async (res) => {
                if (res.ok) {
                  try {
                    const data = (await res.json().catch(() => null)) as {
                      views?: number;
                    } | null;
                    if (typeof data?.views === "number") {
                      window.dispatchEvent(
                        new CustomEvent(PRODUCT_VIEW_SYNC_EVENT, {
                          detail: { id: String(id), views: data.views },
                        })
                      );
                    }
                    const currentRaw = sessionStorage.getItem("viewed_products");
                    const currentList: string[] = currentRaw
                      ? JSON.parse(currentRaw)
                      : [];
                    if (!currentList.includes(String(id))) {
                      currentList.push(String(id));
                      sessionStorage.setItem(
                        "viewed_products",
                        JSON.stringify(currentList)
                      );
                    }
                  } catch {}
                }
              })
              .catch(() => {
                // 조회수 집계 비동기 실패는 조용히 무시
              });
          });
        }
      } catch {}
  }, [id, title, category, price, status, conditionGrade, modelName, images]);

  const selectIndex = useCallback(
    (nextIndex: number) => {
      setIdx(wrapGalleryIndex(nextIndex, 0, displayImages.length));
      setLightboxZoomed(false);
    },
    [displayImages.length]
  );

  const go = useCallback(
    (d: number) => {
      if (displayImages.length < 2) return;
      setIdx((i) => wrapGalleryIndex(i, d, displayImages.length));
      setLightboxZoomed(false);
    },
    [displayImages.length]
  );

  const openLightboxAt = useCallback(
    (targetIdx?: number) => {
      if (performance.now() < suppressClickUntilRef.current) {
        suppressClickUntilRef.current = 0;
        return;
      }
      if (typeof targetIdx === "number") {
        setIdx(wrapGalleryIndex(targetIdx, 0, displayImages.length));
      }
      setLightboxZoomed(false);
      setIsZoomOpen(true);
    },
    [displayImages.length]
  );

  const closeLightbox = useCallback(() => {
    setLightboxZoomed(false);
    setIsZoomOpen(false);
  }, []);

  const handleTouchStart = useCallback(
    (e: React.TouchEvent) => {
      if (displayImages.length < 2 || e.touches.length !== 1) return;
      const touch = e.touches[0];
      touchStartRef.current = { x: touch.clientX, y: touch.clientY };
    },
    [displayImages.length]
  );

  const handleTouchEnd = useCallback(
    (e: React.TouchEvent, disabled = false) => {
      const start = touchStartRef.current;
      touchStartRef.current = null;
      if (disabled || !start || e.changedTouches.length === 0) return;
      const touch = e.changedTouches[0];
      const dir = resolveSwipeDirection(
        touch.clientX - start.x,
        touch.clientY - start.y
      );
      if (dir !== 0) {
        suppressClickUntilRef.current = performance.now() + 250;
        go(dir);
      }
    },
    [go]
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (displayImages.length < 2) return;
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
      if (isZoomOpen && e.key === "Home") selectIndex(0);
      if (isZoomOpen && e.key === "End") selectIndex(displayImages.length - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [displayImages.length, go, isZoomOpen, selectIndex]);

  const renderCleanPhoto = (
    src: string,
    photoIndex: number,
    options: {
      priorityLoad?: boolean;
      sizes: string;
      aspectClass: string;
      showCounter?: boolean;
      showStatus?: boolean;
      showNavArrows?: boolean;
    }
  ) => {
    const useNextImg = canUseNextImageUrl(src) && !failedUrls[src];
    return (
      <div
        className={`group relative w-full overflow-hidden rounded-xl border border-hb-border/70 bg-hb-canvas/70 select-none ${options.aspectClass}`}
      >
        <div className="relative z-0 flex h-full w-full items-center justify-center p-2 sm:p-3">
          <div className="relative h-full w-full">
            {useNextImg ? (
              <Image
                key={`${src}-${photoIndex}`}
                src={src}
                alt={`${title} - 사진 ${photoIndex + 1}`}
                fill
                sizes={options.sizes}
                loading={options.priorityLoad ? "eager" : "lazy"}
                fetchPriority={options.priorityLoad ? "high" : undefined}
                quality={85}
                referrerPolicy="no-referrer"
                onError={() => markFailedUrl(src)}
                className={`object-contain transition-transform duration-300 group-hover:scale-[1.015] ${
                  sold ? "grayscale opacity-75" : ""
                }`}
              />
            ) : (
              <SafeImg
                key={`${src}-${photoIndex}`}
                src={src}
                alt={`${title} - 사진 ${photoIndex + 1}`}
                eager={options.priorityLoad}
                className={`h-full w-full object-contain transition-transform duration-300 group-hover:scale-[1.015] ${
                  sold ? "grayscale opacity-75" : ""
                }`}
              />
            )}
          </div>
        </div>

        {src && (
          <button
            type="button"
            onClick={() => openLightboxAt(photoIndex)}
            aria-label={`${photoIndex + 1}번 사진 크게 보기`}
            aria-haspopup="dialog"
            title="클릭하여 원본 비율 전체화면으로 확대"
            className="absolute inset-0 z-10 cursor-zoom-in [touch-action:manipulation] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-hb-ink"
          >
            <span className="sr-only">상품 사진 크게 보기</span>
          </button>
        )}

        {options.showNavArrows && displayImages.length > 1 && (
          <>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                go(-1);
              }}
              aria-label="이전 사진"
              className="absolute left-3 top-1/2 z-30 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg border border-hb-border bg-white/95 text-hb-ink shadow-card hover:border-hb-ink transition-opacity duration-200 md:opacity-0 md:group-hover:opacity-100 focus-visible:opacity-100 cursor-pointer [touch-action:manipulation] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink"
            >
              <Icon d={ICON.left} className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                go(1);
              }}
              aria-label="다음 사진"
              className="absolute right-3 top-1/2 z-30 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg border border-hb-border bg-white/95 text-hb-ink shadow-card hover:border-hb-ink transition-opacity duration-200 md:opacity-0 md:group-hover:opacity-100 focus-visible:opacity-100 cursor-pointer [touch-action:manipulation] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink"
            >
              <Icon d={ICON.right} className="h-4 w-4" />
            </button>
          </>
        )}

        {options.showStatus && status === "예약중" && (
          <div className="pointer-events-none absolute left-3 top-3 z-20">
            <span className="inline-flex h-6 items-center rounded-md bg-hb-brand-text/90 px-2.5 text-hb-xs font-medium text-white backdrop-blur-sm">
              예약중
            </span>
          </div>
        )}

        {options.showStatus && sold && (
          <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center bg-hb-ink/45">
            <span className="rounded-md bg-hb-ink/90 px-4 py-1.5 text-hb-sm font-semibold tracking-[0.02em] text-white">
              판매완료
            </span>
          </div>
        )}

        {src && (
          <div className="pointer-events-none absolute bottom-3 right-3 z-20 flex items-center gap-1.5">
            {options.showCounter && displayImages.length > 1 && (
              <span className="rounded-md bg-hb-ink/70 px-2 py-0.5 font-mono text-hb-xs font-medium text-white tabular-nums backdrop-blur-sm">
                {photoIndex + 1} / {displayImages.length}
              </span>
            )}
            <span
              aria-hidden="true"
              className="grid h-8 w-8 place-items-center rounded-lg bg-white/90 text-hb-ink shadow-xs transition-opacity duration-200 lg:opacity-0 lg:group-hover:opacity-100"
            >
              <Icon d={ICON.search} className="h-4 w-4" />
            </span>
          </div>
        )}
      </div>
    );
  };

  return (
    <>
      <div className="flex flex-col">
        {/* 모바일 (< md): 스와이프 가능한 단일 사진 + 하단 썸네일 스트립 */}
        <div
          onTouchStart={handleTouchStart}
          onTouchEnd={(e) => handleTouchEnd(e, false)}
          className="relative md:hidden touch-pan-y"
        >
          {renderCleanPhoto(displayImages[idx], idx, {
            priorityLoad: idx === 0,
            sizes: "100vw",
            aspectClass: "aspect-[4/3] max-h-[290px]",
            showCounter: true,
            showStatus: true,
            showNavArrows: true,
          })}

          {displayImages.length > 1 && (
            <div className="mt-2 flex gap-2 overflow-x-auto pb-0.5 p-0.5">
              {displayImages.map((img, i) => (
                <button
                  key={`m-${img}-${i}`}
                  type="button"
                  onClick={() => selectIndex(i)}
                  aria-label={`${i + 1}번 사진 선택`}
                  aria-current={i === idx ? "true" : undefined}
                  className={`relative h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-hb-canvas/70 transition-[box-shadow,opacity] cursor-pointer [touch-action:manipulation] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink ${
                    i === idx
                      ? "ring-2 ring-hb-ink opacity-100"
                      : "ring-1 ring-hb-border opacity-65 hover:opacity-100"
                  }`}
                >
                  <SafeImg
                    src={img}
                    alt=""
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* 데스크톱 (md+): 좌측 세로 썸네일 레일 + 우측 단일 대형 메인 사진 */}
        <div className="hidden md:flex items-start gap-3">
          {displayImages.length >= 2 && (
            <div
              aria-label="상품 사진 썸네일 목록"
              className="w-[68px] xl:w-[76px] shrink-0 flex flex-col gap-2.5 max-h-[650px] overflow-y-auto p-0.5"
            >
              {displayImages.map((img, i) => (
                <button
                  key={`d-${img}-${i}`}
                  type="button"
                  onClick={() => selectIndex(i)}
                  aria-label={`${i + 1}번 사진 보기`}
                  aria-current={i === idx ? "true" : undefined}
                  className={`relative aspect-square w-full shrink-0 overflow-hidden rounded-lg bg-hb-canvas/70 transition-[box-shadow,opacity] cursor-pointer [touch-action:manipulation] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink ${
                    i === idx
                      ? "ring-2 ring-hb-ink opacity-100"
                      : "ring-1 ring-hb-border opacity-65 hover:opacity-100"
                  }`}
                >
                  {canUseNextImageUrl(img) && !failedUrls[img] ? (
                    <Image
                      src={img}
                      alt=""
                      width={76}
                      height={76}
                      sizes="76px"
                      quality={75}
                      referrerPolicy="no-referrer"
                      onError={() => markFailedUrl(img)}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <SafeImg
                      src={img}
                      alt=""
                      className="h-full w-full object-cover"
                    />
                  )}
                </button>
              ))}
            </div>
          )}

          <div className="flex-1 min-w-0">
            {renderCleanPhoto(displayImages[idx], idx, {
              priorityLoad: idx === 0,
              sizes: "(max-width: 1024px) 88vw, 52vw",
              aspectClass: "aspect-[4/3] max-h-[540px] lg:aspect-auto lg:max-h-none lg:h-[min(70vh,650px)] lg:min-h-[560px]",
              showCounter: true,
              showStatus: true,
              showNavArrows: true,
            })}
          </div>
        </div>
      </div>

      {/* 전체화면 확대 라이트박스 (Top-Layer Dialog + 스와이프·확대·썸네일 점프) */}
      <Modal
        open={isZoomOpen}
        onClose={closeLightbox}
        variant="lightbox"
        label="상품 사진 전체화면 확대"
        panelClassName="max-w-5xl w-full rounded-none overflow-visible"
      >
        <div
          onClick={closeLightbox}
          onTouchStart={handleTouchStart}
          onTouchEnd={(e) => handleTouchEnd(e, lightboxZoomed)}
          className="relative flex flex-col items-center justify-center p-2 sm:p-4 select-none"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="mb-3 flex w-full items-center justify-between gap-2 text-white"
          >
            <span className="text-hb-sm font-mono font-medium bg-white/15 px-3 py-1 rounded-lg tabular-nums">
              {idx + 1} / {displayImages.length}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setLightboxZoomed((z) => !z)}
                aria-pressed={lightboxZoomed}
                aria-label={lightboxZoomed ? "사진 원본 크기로 보기" : "사진 2배 확대 보기"}
                className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-white/15 px-3.5 text-hb-xs font-semibold text-white hover:bg-white/30 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <Icon d={ICON.search} className="w-4 h-4" />
                <span>{lightboxZoomed ? "원본 크기" : "크게 확대"}</span>
              </button>
              <button
                type="button"
                onClick={closeLightbox}
                aria-label="확대 창 닫기"
                autoFocus
                className="w-10 h-10 rounded-lg bg-white/15 hover:bg-white/30 flex items-center justify-center text-white cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <Icon d={ICON.close} className="w-6 h-6" />
              </button>
            </div>
          </div>

          <div
            onClick={(e) => {
              e.stopPropagation();
              if (performance.now() < suppressClickUntilRef.current) {
                suppressClickUntilRef.current = 0;
                return;
              }
              setLightboxZoomed((z) => !z);
            }}
            className={`relative max-w-full max-h-[72vh] flex items-center justify-center rounded ${
              lightboxZoomed
                ? "overflow-auto cursor-zoom-out"
                : "overflow-hidden cursor-zoom-in"
            }`}
          >
            <SafeImg
              src={displayImages[idx]}
              alt={`${title} - 확대 사진 ${idx + 1}`}
              eager
              className={`rounded transition-transform duration-200 ${
                lightboxZoomed
                  ? "max-w-none w-[165vw] sm:w-[1300px] h-auto object-contain"
                  : "max-w-full max-h-[72vh] w-auto h-auto object-contain"
              }`}
            />
          </div>

          {displayImages.length > 1 && !lightboxZoomed && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  go(-1);
                }}
                aria-label="이전 사진"
                className="absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 w-11 h-11 rounded-lg bg-white/20 hover:bg-white/35 text-white flex items-center justify-center z-20 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <Icon d={ICON.left} className="w-6 h-6" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  go(1);
                }}
                aria-label="다음 사진"
                className="absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 w-11 h-11 rounded-lg bg-white/20 hover:bg-white/35 text-white flex items-center justify-center z-20 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <Icon d={ICON.right} className="w-6 h-6" />
              </button>
            </>
          )}

          {displayImages.length > 1 && (
            <div
              onClick={(e) => e.stopPropagation()}
              className="mt-3 flex max-w-full items-center gap-2 overflow-x-auto rounded-md bg-black/45 p-2 backdrop-blur-sm"
              aria-label="확대 보기 썸네일 이동"
            >
              {displayImages.map((img, i) => (
                <button
                  key={`lb-${img}-${i}`}
                  type="button"
                  onClick={() => selectIndex(i)}
                  aria-label={`${i + 1}번 사진 보기`}
                  aria-current={i === idx ? "true" : undefined}
                  className={`relative h-12 w-12 shrink-0 overflow-hidden rounded border transition-[border-color,opacity,transform] cursor-pointer [touch-action:manipulation] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                    i === idx
                      ? "border-hb-orange-light ring-2 ring-hb-orange-light/60 opacity-100"
                      : "border-white/25 opacity-60 hover:opacity-100"
                  }`}
                >
                  <SafeImg
                    src={img}
                    alt=""
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>
      </Modal>
    </>
  );
}

/**
 * 상품 상세 링크 복사 버튼 (카톡/문자 공유용)
 */
export function CopyProductLinkButton({
  productTitle,
}: {
  productTitle: string;
}) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleCopy = async () => {
    try {
      const shareUrl = window.location.href;
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
      timerRef.current = window.setTimeout(() => {
        setCopied(false);
        timerRef.current = null;
      }, 2000);
      toast.success("상품 페이지 주소가 복사되었습니다.");
    } catch {
      toast.error("주소 복사에 실패했습니다.");
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-live="polite"
      className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-3 text-hb-xs font-medium transition-[border-color,background-color,color,transform] active:scale-[0.98] cursor-pointer [touch-action:manipulation] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink ${
        copied
          ? "border-hb-trust/40 bg-hb-trust-soft text-hb-trust"
          : "border-hb-border bg-white text-hb-text-secondary hover:border-hb-ink hover:text-hb-ink"
      }`}
      title={`${productTitle} 링크 복사`}
    >
      <Icon
        d={copied ? ICON.check : ICON.copy}
        className={`w-3.5 h-3.5 ${copied ? "text-hb-trust" : "text-hb-text-muted"}`}
      />
      <span>{copied ? "복사됨" : "링크 복사"}</span>
    </button>
  );
}

/**
 * 모델명 원클릭 복사 칩 (치수·스펙 검색 편의)
 */
export function CopyModelCodeButton({ modelCode }: { modelCode: string }) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(modelCode);
      setCopied(true);
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
      timerRef.current = window.setTimeout(() => {
        setCopied(false);
        timerRef.current = null;
      }, 1800);
      toast.success(`모델명(${modelCode})이 복사되었습니다.`);
    } catch {
      toast.error("모델명 복사에 실패했습니다.");
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      title="모델명 복사"
      aria-label={`모델명 ${modelCode} 복사`}
      className={`inline-flex min-h-[32px] max-w-full items-center gap-1.5 rounded-md border px-2.5 py-1 font-mono text-hb-xs font-medium tabular-nums transition-colors cursor-pointer [touch-action:manipulation] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink ${
        copied
          ? "border-hb-trust/40 bg-hb-trust-soft text-hb-trust"
          : "border-hb-border bg-hb-canvas text-hb-text-secondary hover:border-hb-ink hover:text-hb-ink"
      }`}
    >
      <span className="truncate">{modelCode}</span>
      <Icon
        d={copied ? ICON.check : ICON.copy}
        className="h-3.5 w-3.5 shrink-0"
      />
    </button>
  );
}

export function QuoteBasketButton({
  item,
  className = "",
  compact = false,
  pill = false,
  slim = false,
  primary = false,
}: {
  item: QuoteBasketItem;
  className?: string;
  compact?: boolean;
  pill?: boolean;
  slim?: boolean;
  primary?: boolean;
}) {
  const basketItems = useQuoteBasket();
  const inBasket = basketItems.some((x) => x.id === item.id);

  const handleToggle = () => {
    const previousSnapshot = [...basketItems];
    const res = toggleQuoteBasketItem(item);
    if (res.limitReached) {
      toast.error(
        `견적함에는 최대 ${MAX_QUOTE_BASKET_ITEMS}개까지 담을 수 있습니다.`
      );
      return;
    }
    if (res.added) {
      trackEvent("add_to_quote_basket", {
        category: item.category,
        location: "detail",
      });
      toast.success("관심 매물 견적함에 담았습니다.");
    } else {
      showUndoToast(
        "견적함에서 제외했습니다.",
        () => restoreQuoteBasket(previousSnapshot),
        { restoredMessage: "견적함에 다시 담았습니다." }
      );
    }
  };

  const defaultClasses = primary
    ? inBasket
      ? "inline-flex items-center justify-center gap-1.5 rounded-lg border border-hb-orange bg-hb-orange-soft text-hb-brand-text hover:bg-hb-orange-subtle px-4 h-12 text-hb-sm font-semibold transition-[background-color,border-color,color,transform] active:scale-[0.98] w-full whitespace-nowrap cursor-pointer [touch-action:manipulation] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink"
      : "hb-btn-accent h-12 w-full px-4 text-hb-sm font-semibold whitespace-nowrap cursor-pointer [touch-action:manipulation]"
    : slim
    ? `inline-flex items-center justify-center gap-1 rounded-lg border px-2 h-10 text-hb-xs sm:text-hb-sm font-semibold transition-[background-color,border-color,color,transform] active:scale-[0.98] w-full whitespace-nowrap cursor-pointer [touch-action:manipulation] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink ${
        inBasket
          ? "border-hb-orange bg-hb-orange-soft text-hb-brand-text"
          : "border-hb-border-strong bg-white text-hb-ink hover:border-hb-ink"
      }`
    : pill
    ? `inline-flex items-center justify-center gap-2 rounded-full border px-5 h-11 text-hb-sm font-semibold transition-[background-color,border-color,color,transform] duration-150 active:scale-[0.98] w-full cursor-pointer [touch-action:manipulation] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink ${
        inBasket
          ? "border-hb-orange bg-hb-orange-subtle text-hb-brand-text"
          : "border-hb-border-strong bg-hb-canvas/70 text-hb-ink hover:border-hb-ink hover:bg-hb-ink hover:text-white"
      }`
    : `inline-flex items-center justify-center gap-1.5 rounded-lg border px-4 h-11 text-hb-sm font-semibold transition-[background-color,border-color,color,transform] active:scale-[0.98] w-full cursor-pointer [touch-action:manipulation] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink ${
        inBasket
          ? "border-hb-orange bg-hb-orange-soft text-hb-brand-text"
          : "border-hb-border-strong bg-hb-canvas/70 text-hb-ink hover:border-hb-ink hover:bg-white"
      }`;

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-pressed={inBasket}
      className={className || defaultClasses}
    >
      <Icon
        d={inBasket ? ICON.check : ICON.plus}
        className={`w-4 h-4 shrink-0 ${
          inBasket ? "text-hb-brand-text" : "text-current"
        }`}
      />
      <span className="truncate">
        {compact
          ? inBasket
            ? "견적함 담김"
            : "견적함 담기"
          : inBasket
          ? "관심 매물 견적함에 담김 (클릭 시 제외)"
          : "관심 매물 견적함에 담기 (복수 비교·묶음 문의)"}
      </span>
    </button>
  );
}

/**
 * [신규 기능] 네이버 블로그 / 당근마켓 / 중고나라 홍보글 원클릭 복사 버튼
 * - useIsAdminSession 내부의 isAuthorizedAdminUser 검증을 통과한 관리자에게만 노출됩니다.
 */
export function CopyPromoPostButton({
  product,
  className = "",
}: {
  product: {
    id: string;
    title: string;
    category?: string | null;
    price?: number | null;
    status?: string | null;
    condition_grade?: string | null;
    description?: string | null;
  };
  className?: string;
}) {
  const isAdmin = useIsAdminSession();

  if (!isAdmin) return null;

  const handleCopyPromo = async () => {
    try {
      let description = product.description;
      if (description === undefined) {
        const { supabase } = await import("../../lib/supabase");
        const { data } = await supabase
          .from("products")
          .select("description")
          .eq("id", product.id)
          .maybeSingle();
        description =
          typeof data?.description === "string" ? data.description : "";
      }
      const text = generatePromoPostText({ ...product, description });
      await navigator.clipboard.writeText(text);
      toast.success(
        "블로그·당근마켓용 홍보글 양식이 복사되었습니다. 그대로 붙여넣기(Ctrl+V) 하세요!"
      );
    } catch {
      toast.error("홍보글 복사에 실패했습니다.");
    }
  };

  return (
    <div className="inline-flex items-center gap-1.5">
      <Link
        href={`/admin?search=${encodeURIComponent(product.id)}`}
        className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-hb-border bg-white px-3 text-hb-xs font-medium text-hb-ink hover:border-hb-ink transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink"
        title="관리자 페이지에서 이 상품 정보 수정하기"
      >
        <Icon d={ICON.pen} className="w-3.5 h-3.5 text-hb-text-muted" />
        <span>상품 수정</span>
      </Link>
      <button
        type="button"
        onClick={handleCopyPromo}
        className={
          className ||
          "inline-flex h-8 items-center gap-1.5 rounded-lg border border-hb-border bg-white px-3 text-hb-xs font-medium text-hb-ink hover:border-hb-ink transition-colors cursor-pointer [touch-action:manipulation] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink"
        }
        title="네이버 블로그·당근마켓·카페 게시글 양식으로 상품 요약 복사 (관리자 전용)"
      >
        <Icon d={ICON.copy} className="w-3.5 h-3.5 text-hb-text-muted" />
        <span>홍보글 복사</span>
      </button>
    </div>
  );
}

/**
 * [인터랙티브 시너지 컴포넌트]
 * 상품 상세 우측의 설치 환경 체크리스트를 고객이 직접 클릭해 선택하면,
 * 온라인 문의 / 문자(SMS) / 견적함에 해당 현장 조건이 자동으로 첨부됩니다.
 */
export function InteractiveChecklistAndCta({
  product,
  specSummary,
  categoryLabel,
  sold,
  modelName,
  firstImageUrl,
}: {
  product: {
    id: string;
    title: string;
    price: number | null;
    status: string | null;
    condition_grade?: string | null;
    description?: string | null;
  };
  specSummary?: string | null;
  categoryLabel: string;
  sold: boolean;
  modelName: string | null;
  firstImageUrl: string | null;
}) {
  const [desktopGuide, setDesktopGuide] = useState<"phone" | "sms" | null>(
    null
  );

  const smsBody = buildProductInquirySmsBody({
    id: product.id,
    title: product.title,
    category: categoryLabel,
    price: product.price,
    status: product.status,
    modelName,
  });

  const galleryCategoryHref = `/gallery?category=${encodeURIComponent(categoryLabel)}`;

  const handlePhoneClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    trackEvent("click_tel_consult", {
      location: "product_detail_cta",
      product_id: product.id,
    });
    if (isDesktopViewport()) {
      e.preventDefault();
      setDesktopGuide((prev) => (prev === "phone" ? null : "phone"));
    }
  };

  const handleSmsClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    trackEvent("click_sms_consult", {
      location: "product_detail_cta",
      product_id: product.id,
    });
    if (isDesktopViewport()) {
      e.preventDefault();
      setDesktopGuide((prev) => (prev === "sms" ? null : "sms"));
    }
  };

  return (
    <div className="space-y-2">
      {sold && (
        <div className="rounded-xl bg-hb-orange-soft px-3.5 py-2.5 text-hb-xs font-medium text-hb-brand-text leading-relaxed">
          판매가 완료된 매물입니다. 매장에 비슷한 규격의 다른 매물이 있는지 문의해 주세요.
        </div>
      )}

      <QuoteBasketButton
        compact
        primary
        item={{
          id: String(product.id),
          title: product.title,
          category: categoryLabel,
          price: product.price,
          status: product.status,
          conditionGrade: product.condition_grade,
          description: product.description ?? specSummary ?? "",
          modelName,
          imageUrl: firstImageUrl,
          quantity: 1,
        }}
      />

      <div className="grid grid-cols-3 gap-2">
        <a
          href={telHref(STORE.tel)}
          onClick={handlePhoneClick}
          aria-expanded={desktopGuide === "phone"}
          aria-label={`${STORE.name} 전화 문의 (${STORE.tel})`}
          className="hb-btn-phone h-11 px-2 text-hb-xs sm:text-hb-sm font-semibold whitespace-nowrap [touch-action:manipulation]"
        >
          <Icon d={ICON.phone} className="w-4 h-4 shrink-0" />
          <span>전화 문의</span>
        </a>

        <button
          type="button"
          onClick={() =>
            void copyTextAndOpenKakao(smsBody, "click_kakao_consult", {
              location: "product_detail_cta",
              product_id: product.id,
            })
          }
          aria-label={`${STORE.name} 카카오톡 1:1 상담창 열기`}
          className="hb-btn-kakao h-11 px-2 text-hb-xs sm:text-hb-sm font-semibold whitespace-nowrap cursor-pointer [touch-action:manipulation]"
        >
          <Icon d={ICON.chat} className="w-4 h-4 shrink-0" />
          <span>카카오톡</span>
        </button>

        <a
          href={smsHref(STORE.mobile, smsBody)}
          onClick={handleSmsClick}
          aria-expanded={desktopGuide === "sms"}
          className="hb-btn-sms h-11 px-2 text-hb-xs sm:text-hb-sm font-semibold whitespace-nowrap [touch-action:manipulation]"
        >
          <Icon d={ICON.sms} className="w-4 h-4 shrink-0" />
          <span>문자 문의</span>
        </a>
      </div>

      {desktopGuide === "phone" && (
        <div
          role="region"
          aria-label="PC 전화 상담 안내"
          className="hidden lg:block rounded-xl border border-hb-border-strong bg-hb-canvas/85 p-3.5 space-y-2.5"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-hb-xs font-medium text-hb-text-muted">
                매장 대표전화 ({STORE.hours})
              </p>
              <p className="mt-0.5 text-hb-lg font-bold text-hb-ink tabular-nums">
                {STORE.tel}
              </p>
              <p className="mt-0.5 text-hb-xs text-hb-text-secondary truncate">
                문의 품목: {modelName ? `${modelName} · ` : ""}
                {product.title}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setDesktopGuide(null)}
              aria-label="전화 안내 닫기"
              className="grid h-7 w-7 shrink-0 place-items-center rounded-lg text-hb-text-muted hover:bg-white hover:text-hb-ink transition-colors cursor-pointer"
            >
              <Icon d={ICON.close} className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() =>
                void copyContactText(
                  STORE.tel,
                  `대표전화 ${STORE.tel} 복사되었습니다.`
                )
              }
              className="hb-btn-outline h-9 px-3 text-hb-xs font-semibold cursor-pointer"
            >
              <Icon d={ICON.copy} className="w-3.5 h-3.5 shrink-0" />
              <span>전화번호 복사</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setDesktopGuide(null);
                trackEvent("begin_buy_inquiry", {
                  location: "product_detail_desktop_callback",
                  product_id: product.id,
                });
                triggerQuickInquiry({
                  type:
                    categoryLabel === "업소용기기"
                      ? "대량·업소용 상담"
                      : "구매 문의",
                  productId: product.id,
                  productTitle: product.title,
                  modelName: modelName || undefined,
                  category: categoryLabel,
                });
              }}
              className="hb-btn-primary h-9 px-3 text-hb-xs font-semibold cursor-pointer"
            >
              <span>전화 회신 요청</span>
            </button>
          </div>
        </div>
      )}

      {desktopGuide === "sms" && (
        <div
          role="region"
          aria-label="PC 문자 및 모바일 QR 상담 안내"
          className="hidden lg:flex items-center gap-3 rounded-xl border border-hb-border-strong bg-hb-canvas/85 p-3.5"
        >
          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-hb-xs font-medium text-hb-text-muted">
                  문자 · 사진 전송 번호
                </p>
                <p className="mt-0.5 text-hb-base font-bold text-hb-ink tabular-nums">
                  {STORE.mobile}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDesktopGuide(null)}
                aria-label="문자 안내 닫기"
                className="grid h-7 w-7 shrink-0 place-items-center rounded-lg text-hb-text-muted hover:bg-white hover:text-hb-ink transition-colors cursor-pointer"
              >
                <Icon d={ICON.close} className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() =>
                  void copyContactText(
                    STORE.mobile,
                    `문자 번호 ${STORE.mobile} 복사되었습니다.`
                  )
                }
                className="hb-btn-outline h-8 px-2.5 text-hb-xs font-semibold cursor-pointer"
              >
                <Icon d={ICON.copy} className="w-3 h-3 shrink-0" />
                <span>번호 복사</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  void copyContactText(
                    smsBody,
                    "상품 문의 문구가 복사되었습니다. 문자나 카톡에 붙여넣어 보내세요."
                  )
                }
                className="hb-btn-sms h-8 px-2.5 text-hb-xs font-semibold cursor-pointer"
              >
                <Icon d={ICON.copy} className="w-3 h-3 shrink-0" />
                <span>문의 문구 복사</span>
              </button>
            </div>
            <p className="text-hb-xs text-hb-text-muted break-keep">
              휴대폰 카메라로 우측 QR을 찍으면 카톡 상담창이 바로 열립니다.
            </p>
          </div>
          <KakaoChatQrSvg className="h-[78px] w-[78px]" />
        </div>
      )}

      {sold && (
        <Link
          href={galleryCategoryHref}
          className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-lg border border-hb-orange-border bg-hb-orange-soft hover:bg-hb-orange text-hb-brand-text hover:text-white px-4 text-hb-xs sm:text-hb-sm font-semibold transition-[background-color,border-color,color,transform] duration-150 active:scale-[0.98] [touch-action:manipulation] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink"
        >
          <Icon d={ICON.grid} className="h-3.5 w-3.5 shrink-0" />
          <span>{categoryLabel} 유사 매물 보기</span>
        </Link>
      )}
    </div>
  );
}
