"use client";

import React, { useState, useEffect, useRef, useCallback, useSyncExternalStore } from "react";
import toast from "react-hot-toast";
import { ICON, Icon } from "../../lib/icons";
import {
  isChristmasHolidaySeason,
  useHolidaySeasonTheme,
} from "../../lib/holiday-season";
import {
  StandingRedSheepSvg,
} from "../home/christmas-holiday-decor";
import { SeollalEmblemThumb } from "../home/seollal-holiday-decor";
import {
  STORE,
  buildQuoteBasketSmsBody,
  trackEvent,
  getQuoteBasket,
  EMPTY_QUOTE_BASKET,
  subscribeQuoteBasket,
  type AnalyticsEventName,
  type QuoteBasketItem,
} from "../../lib/site";

const getServerQuoteBasketSnapshot = () => EMPTY_QUOTE_BASKET;

export function useQuoteBasket(): QuoteBasketItem[] {
  return useSyncExternalStore(
    subscribeQuoteBasket,
    getQuoteBasket,
    getServerQuoteBasketSnapshot
  );
}

export async function copyTextAndOpenKakao(
  text: string,
  eventName: AnalyticsEventName,
  eventParams?: Record<string, string | number | boolean | null | undefined>,
  toastMessage = "상품 정보가 복사되었습니다! 카톡 대화창에 붙여넣기(Ctrl+V) 해주세요.",
  duration = 4000
): Promise<void> {
  trackEvent(eventName, eventParams);
  // iOS WKWebView(당근/네이버 인앱 브라우저) 팝업 차단 방지를 위해 클릭 제스처 안에서 동기 오픈
  const opened =
    typeof window !== "undefined"
      ? window.open(STORE.kakaoChat, "_blank", "noopener,noreferrer")
      : null;
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(toastMessage, { duration });
    } catch {
      toast("카카오톡 1:1 상담창을 엽니다.");
    }
  }
  if (!opened && typeof window !== "undefined") {
    window.location.assign(STORE.kakaoChat);
  }
}

export async function copyQuoteAndOpenKakao(
  items: QuoteBasketItem[],
  eventName: "click_quote_basket_kakao" | "click_quote_compare_kakao",
  toastMessage: string,
  duration = 4000
): Promise<void> {
  await copyTextAndOpenKakao(
    buildQuoteBasketSmsBody(items),
    eventName,
    { count: items.length },
    toastMessage,
    duration
  );
}

export function showUndoToast(
  message: string,
  onUndo: () => void,
  options?: {
    undoLabel?: string;
    restoredMessage?: string;
    duration?: number;
  }
): string {
  const undoLabel = options?.undoLabel ?? "되돌리기";
  const restoredMessage =
    options?.restoredMessage ?? "견적함 항목을 되돌렸습니다.";
  const duration = options?.duration ?? 5000;

  toast.dismiss();

  return toast(
    (t) => (
      <div
        data-hb-undo-toast="true"
        className="flex items-center gap-3 text-hb-xs sm:text-hb-sm text-hb-ink"
      >
        <span className="font-medium leading-snug break-keep">{message}</span>
        <button
          type="button"
          onClick={() => {
            toast.dismiss(t.id);
            onUndo();
            toast.success(restoredMessage);
          }}
          className="shrink-0 rounded-lg border border-hb-brand/30 bg-hb-orange-subtle px-2.5 py-1 text-hb-xs font-semibold text-hb-brand-text hover:bg-hb-brand hover:text-white transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation]"
        >
          {undoLabel}
        </button>
      </div>
    ),
    {
      duration,
      style: { maxWidth: "460px" },
    }
  );
}

/* ════════════════════════════════════════════════════════════
   1. 브랜드 로고 시스템
   ════════════════════════════════════════════════════════════ */

// 2027년 1월 10일 23:59:59 (KST)까지 자동 유지 (lib/holiday-season.ts에서 제어)
export const CHRISTMAS_SEASON_ENABLED = isChristmasHolidaySeason();

export function SantaHatSvg({
  className = "",
  flip = false,
  width = 24,
  height = 20,
}: {
  className?: string;
  flip?: boolean;
  width?: number;
  height?: number;
}) {
  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 36 30"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={`${flip ? "-scale-x-100 " : ""}${className}`}
    >
      <path
        d="M5 20C8.5 7.5 17.5 3.5 27.5 8.5C29.8 9.7 31.3 12 31.3 14.3C27.2 12.2 23.2 13.1 21 16.2L24 20H5Z"
        fill="#C81E2B"
      />
      <path
        d="M21 16.2C23.2 13.1 27.2 12.2 31.3 14.3C28.5 16.2 25.6 18 22.4 20H24L21 16.2Z"
        fill="#991B1B"
      />
      <path
        d="M10.5 15.2C12.8 9.8 18.2 7.2 24.2 9.1"
        stroke="#F87171"
        strokeWidth="1.5"
        strokeLinecap="round"
        opacity="0.7"
      />
      <rect
        x="3"
        y="18.5"
        width="23"
        height="6.4"
        rx="3.2"
        fill="#FFFFFF"
        stroke="#CBD5E1"
        strokeWidth="1"
      />
      <circle
        cx="31"
        cy="15.5"
        r="3.5"
        fill="#FFFFFF"
        stroke="#CBD5E1"
        strokeWidth="1"
      />
    </svg>
  );
}

export function HanbatBrandLogo({
  dark = false,
  size = "default",
  disableSeasonDecor = false,
}: {
  dark?: boolean;
  size?: "default" | "compact";
  disableSeasonDecor?: boolean;
}) {
  const season = useHolidaySeasonTheme();
  const isChristmas = !disableSeasonDecor && season === "christmas";
  const isNewYear = !disableSeasonDecor && season === "new-year";
  const isSeollal = !disableSeasonDecor && season === "seollal";
  const primaryInk = dark ? "#FFFFFF" : "#17212D";
  const accentFill = isChristmas
    ? dark
      ? "#22C55E"
      : "#15803D"
    : isSeollal
    ? "#F26419"
    : isNewYear
    ? "#D97706"
    : dark
    ? "#F58458"
    : "#E8521A";

  return (
    <span className="inline-flex items-center gap-2 sm:gap-2.5 select-none whitespace-nowrap shrink-0">
      <span className="relative inline-flex shrink-0">
        {isChristmas && (
          <SantaHatSvg
            flip
            className={
              size === "compact"
                ? "pointer-events-none absolute -top-2.5 -left-2 z-10 h-[18px] w-[22px] -rotate-[18deg] drop-shadow-sm"
                : "pointer-events-none absolute -top-3 -left-2 z-10 h-[21px] w-[25px] -rotate-[18deg] drop-shadow-sm"
            }
          />
        )}
        <svg
          viewBox="0 0 40 40"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
          className={
            size === "compact"
              ? "h-7 w-7 shrink-0"
              : "h-8 w-8 sm:h-9 sm:w-9 shrink-0"
          }
        >
          {/* 스위스 인더스트리얼 H 모노그램 */}
          <rect x="5" y="5" width="9" height="30" rx="1" fill={primaryInk} />
          <rect x="11" y="17.5" width="18" height="7" fill={primaryInk} />
          <rect x="26" y="17.5" width="9" height="17.5" rx="1" fill={primaryInk} />
          <rect x="26" y="5" width="9" height="9" rx="1" fill={accentFill} />
          {isChristmas && (
            <>
              {/* 우상단 정사각 블록을 미니 선물상자 리본으로 연출 */}
              <rect x="29.6" y="5" width="1.8" height="9" fill="#FACC15" />
              <rect x="26" y="8.6" width="9" height="1.8" fill="#FACC15" />
            </>
          )}
          {isNewYear && (
            <>
              {/* 우상단 정사각 블록을 붉은 해돋이 인장 문양으로 연출 */}
              <circle cx="30.5" cy="9.5" r="2.7" fill="#FEF3C7" />
              <circle cx="30.5" cy="9.5" r="1.4" fill="#C81E2B" />
            </>
          )}
          {isSeollal && (
            <>
              {/* 우상단 정사각 블록을 설날 주황 해돋이·청산 문양으로 연출 */}
              <circle cx="30.5" cy="9.2" r="2.2" fill="#FFF7ED" />
              <path
                d="M26 12.6L28.6 10.6L30.8 12.1L33 10.4L35 12.6V14H26V12.6Z"
                fill="#1E4FA2"
              />
            </>
          )}
        </svg>
      </span>
      <span className="relative inline-flex items-center gap-1.5">
        <span
          className={`font-semibold tracking-[-0.025em] leading-none transition-colors duration-200 ${
            size === "compact"
              ? "text-hb-lg"
              : "text-hb-lg sm:text-hb-xl"
          } ${dark ? "text-white" : "text-hb-ink"}`}
        >
          {STORE.name}
        </span>
        {isChristmas && (
          <svg
            viewBox="0 0 18 18"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
            className="-mt-2.5 h-3.5 w-3.5 shrink-0"
          >
            {/* 호랑가시 잎 + 빨간 열매 2알 + 골드 별 반짝임 */}
            <path
              d="M3 11.5C3.4 8.4 6 6.6 9.2 7.2C8.6 10.2 6.2 12 3 11.5Z"
              fill="#15803D"
            />
            <path
              d="M15 11.5C14.6 8.4 12 6.6 8.8 7.2C9.4 10.2 11.8 12 15 11.5Z"
              fill="#16A34A"
            />
            <circle cx="8" cy="11.2" r="2.1" fill="#DC2626" />
            <circle cx="10.8" cy="11.6" r="1.8" fill="#B91C1C" />
            <path
              d="M9 1L9.7 3.1L11.8 3.8L9.7 4.5L9 6.6L8.3 4.5L6.2 3.8L8.3 3.1L9 1Z"
              fill="#EAB308"
            />
          </svg>
        )}
        {isNewYear && (
          <span className="inline-flex items-center gap-1.5 pl-1.5 border-l border-white/25">
            <StandingRedSheepSvg
              width={size === "compact" ? 36 : 42}
              height={size === "compact" ? 30 : 35}
              className="shrink-0 drop-shadow-sm"
            />
          </span>
        )}
        {isSeollal && (
          <span
            className={`inline-flex items-center pl-1.5 border-l ${
              dark ? "border-white/25" : "border-hb-border"
            }`}
          >
            <SeollalEmblemThumb size={size === "compact" ? 30 : 34} />
          </span>
        )}
      </span>
    </span>
  );
}

/* ════════════════════════════════════════════════════════════
   2. 안전 이미지 컴포넌트 (SafeImg)
   ════════════════════════════════════════════════════════════ */
export function SafeImg({
  src,
  alt = "",
  className = "",
  eager = false,
  priority,
  ...props
}: Omit<
  React.ImgHTMLAttributes<HTMLImageElement>,
  "src" | "alt" | "className" | "fetchPriority"
> & {
  src?: string | null;
  alt?: string;
  className?: string;
  eager?: boolean;
  priority?: "high" | "low";
}) {
  const [failedSrc, setFailedSrc] = useState<string | null | undefined>(
    undefined
  );
  const error = Boolean(src && failedSrc === src);

  if (!src || error) {
    return (
      <div
        role="img"
        aria-label={alt || "상품 이미지 준비 중"}
        className={`flex flex-col items-center justify-center gap-1.5 bg-hb-warm text-hb-text-muted text-hb-xs font-medium select-none ${className}`}
      >
        <Icon d={ICON.image} className="w-5 h-5 text-hb-border-strong" />
        <span>이미지 준비 중</span>
      </div>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      loading={eager ? "eager" : "lazy"}
      fetchPriority={priority}
      decoding={eager ? "sync" : "async"}
      onError={() => setFailedSrc(src)}
      className={className}
      {...props}
    />
  );
}

/* ════════════════════════════════════════════════════════════
   3. 공통 섹션 헤더 (SectionHeading)
   ════════════════════════════════════════════════════════════ */
export function SectionHeading({
  eyebrow,
  title,
  desc,
  action,
  dark = false,
  className = "",
}: {
  eyebrow?: string;
  title: React.ReactNode;
  desc?: React.ReactNode;
  action?: React.ReactNode;
  dark?: boolean;
  className?: string;
}) {
  return (
    <div
      className={`${
        action
          ? "flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"
          : ""
      } ${className}`}
    >
      <div className="min-w-0">
        {eyebrow && (
          <p
            className={`mb-2 text-hb-xs font-medium tracking-[-0.01em] ${
              dark ? "text-white/60" : "text-hb-text-muted"
            }`}
          >
            {eyebrow}
          </p>
        )}
        <h2
          className={`text-hb-2xl sm:text-hb-3xl font-semibold leading-[1.2] tracking-[-0.025em] break-keep [text-wrap:balance] ${
            dark ? "text-white" : "text-hb-ink"
          }`}
        >
          {title}
        </h2>
        {desc && (
          <p
            className={`mt-3 max-w-2xl text-hb-sm sm:text-hb-base leading-[1.64] break-keep [text-wrap:pretty] ${
              dark ? "text-white/80" : "text-hb-text-secondary"
            }`}
          >
            {desc}
          </p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

/* ════════════════════════════════════════════════════════════
   4. 접근성 강화 모달 컴포넌트 (Native Top-Layer <dialog>)
   ════════════════════════════════════════════════════════════ */
let cachedDisplayTransitionSupport: boolean | undefined;

function canTransitionDisplay(): boolean {
  if (cachedDisplayTransitionSupport !== undefined) {
    return cachedDisplayTransitionSupport;
  }
  if (
    typeof window === "undefined" ||
    !window.CSS?.supports?.("transition-behavior", "allow-discrete") ||
    !document.body
  ) {
    return false;
  }
  const probe = document.createElement("div");
  probe.style.cssText =
    "transition: display 1s allow-discrete !important; display: block;";
  document.body.appendChild(probe);
  void getComputedStyle(probe).display;
  probe.style.display = "none";
  cachedDisplayTransitionSupport = getComputedStyle(probe).display === "block";
  probe.remove();
  return cachedDisplayTransitionSupport;
}

function supportsTopLayerExit(): boolean {
  return Boolean(
    typeof window !== "undefined" &&
      window.CSS?.supports?.("overlay", "auto") &&
      canTransitionDisplay()
  );
}

async function waitForTopLayerAnimations(el: HTMLDialogElement) {
  const animations =
    typeof el.getAnimations === "function"
      ? el.getAnimations({ subtree: true })
      : [];
  if (animations.length === 0) return;

  const allFinished = Promise.allSettled(animations.map((a) => a.finished));
  if (typeof AbortSignal !== "undefined" && typeof AbortSignal.timeout === "function") {
    const signal = AbortSignal.timeout(400);
    await Promise.race([
      allFinished,
      new Promise<void>((resolve) => {
        if (signal.aborted) {
          resolve();
          return;
        }
        signal.addEventListener("abort", () => resolve(), { once: true });
      }),
    ]);
    return;
  }
  await allFinished;
}

export async function closeTopLayerElement(el: HTMLDialogElement) {
  if (!el.open) return;

  if (!supportsTopLayerExit()) {
    el.setAttribute("data-closing", "");
    await waitForTopLayerAnimations(el);
    el.removeAttribute("data-closing");
    if (el.open) el.close();
    return;
  }

  el.close();
  await waitForTopLayerAnimations(el);
}

export function isOutsideDialogBounds(
  clientX: number,
  clientY: number,
  dialog: HTMLDialogElement
): boolean {
  const rect = dialog.getBoundingClientRect();
  return (
    clientX < rect.left ||
    clientX > rect.right ||
    clientY < rect.top ||
    clientY > rect.bottom
  );
}

export function Modal({
  children,
  onClose,
  label = "대화상자",
  panelClassName = "",
  variant = "default",
  sheet = false,
  open = true,
  closeOnOverlayClick = true,
  closeOnEsc = true,
}: {
  children: React.ReactNode;
  onClose: () => void;
  label?: string;
  panelClassName?: string;
  variant?: "default" | "lightbox";
  sheet?: boolean;
  open?: boolean;
  closeOnOverlayClick?: boolean;
  closeOnEsc?: boolean;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const pressedOutsideRef = useRef(false);
  const isDismissingRef = useRef(false);
  const [prevOpen, setPrevOpen] = useState(open);
  const [closing, setClosing] = useState(false);
  const [dismissedFromDialog, setDismissedFromDialog] = useState(false);

  if (open !== prevOpen) {
    setPrevOpen(open);
    if (!open && dismissedFromDialog) {
      setClosing(false);
      setDismissedFromDialog(false);
    } else {
      setClosing(!open);
      if (open) setDismissedFromDialog(false);
    }
  }

  const dismissWithAnimation = useCallback(async () => {
    const dialog = dialogRef.current;
    if (!dialog || isDismissingRef.current) return;
    isDismissingRef.current = true;
    setClosing(true);
    try {
      await closeTopLayerElement(dialog);
    } finally {
      isDismissingRef.current = false;
      setClosing(false);
    }
    setDismissedFromDialog(true);
    onClose();
  }, [onClose]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      isDismissingRef.current = false;
      dialog.removeAttribute("data-closing");
      if (!dialog.open) {
        try {
          dialog.showModal();
        } catch {
          // Ignore invalid dialog state during teardown
        }
      }
      return;
    }

    if (!isDismissingRef.current) {
      let active = true;
      void closeTopLayerElement(dialog).finally(() => {
        if (active) setClosing(false);
      });
      return () => {
        active = false;
      };
    }
  }, [open]);

  const handleDialogPointerDown = (e: React.PointerEvent<HTMLDialogElement>) => {
    if (!open || !closeOnOverlayClick) return;
    if (typeof HTMLDialogElement !== "undefined" && "closedBy" in HTMLDialogElement.prototype) {
      return;
    }
    pressedOutsideRef.current = isOutsideDialogBounds(
      e.clientX,
      e.clientY,
      e.currentTarget
    );
  };

  const handleDialogPointerUp = (e: React.PointerEvent<HTMLDialogElement>) => {
    if (!open || !closeOnOverlayClick) {
      pressedOutsideRef.current = false;
      return;
    }
    if (typeof HTMLDialogElement !== "undefined" && "closedBy" in HTMLDialogElement.prototype) {
      pressedOutsideRef.current = false;
      return;
    }
    if (
      pressedOutsideRef.current &&
      isOutsideDialogBounds(e.clientX, e.clientY, e.currentTarget)
    ) {
      pressedOutsideRef.current = false;
      void dismissWithAnimation();
      return;
    }
    pressedOutsideRef.current = false;
  };

  const closedByValue =
    closeOnOverlayClick && closeOnEsc
      ? "any"
      : closeOnEsc
      ? "closerequest"
      : "none";

  return (
    <dialog
      ref={dialogRef}
      aria-label={label}
      {...({ closedby: closedByValue } as Record<string, string>)}
      data-variant={variant === "lightbox" ? "lightbox" : undefined}
      onPointerDown={handleDialogPointerDown}
      onPointerUp={handleDialogPointerUp}
      onCancel={(e) => {
        e.preventDefault();
        if (!closeOnEsc) return;
        void dismissWithAnimation();
      }}
      onClose={() => {
        if (!isDismissingRef.current && open) {
          onClose();
        }
      }}
      className={`hb-dialog m-auto w-[calc(100%-1.5rem)] sm:w-[calc(100%-3rem)] max-h-[calc(100dvh-1.5rem)] sm:max-h-[calc(100dvh-3rem)] overflow-y-auto overscroll-contain bg-transparent p-0 border-0 focus:outline-none ${
        sheet ? "hb-dialog-sheet" : ""
      } ${
        variant === "lightbox"
          ? ""
          : sheet
          ? "rounded-t-2xl sm:rounded-2xl shadow-floating"
          : "rounded-2xl shadow-floating"
      } ${panelClassName}`}
    >
      {open || closing ? children : null}
    </dialog>
  );
}
