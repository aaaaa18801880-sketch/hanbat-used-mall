"use client";

import React, { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import toast from "react-hot-toast";
import { ICON, Icon } from "../../lib/icons";
import { STORE, telHref, trackEvent, triggerQuickInquiry } from "../../lib/site";

// Verified ISO/IEC 18004 QR Code (Version 3-M) for STORE.kakaoChat: https://pf.kakao.com/_XmyrX/chat
const KAKAO_CHAT_QR_PATH =
  "M1 1.5h7m2 0h1m1 0h5m1 0h1m2 0h1m1 0h7M1 2.5h1m5 0h1m3 0h7m1 0h1m1 0h1m1 0h1m5 0h1M1 3.5h1m1 0h3m1 0h1m1 0h3m1 0h2m1 0h1m2 0h3m1 0h1m1 0h3m1 0h1M1 4.5h1m1 0h3m1 0h1m1 0h1m1 0h1m3 0h2m1 0h1m1 0h2m1 0h1m1 0h3m1 0h1M1 5.5h1m1 0h3m1 0h1m1 0h2m1 0h1m3 0h4m1 0h1m1 0h1m1 0h3m1 0h1M1 6.5h1m5 0h1m1 0h1m2 0h2m7 0h1m1 0h1m5 0h1M1 7.5h7m1 0h1m1 0h1m1 0h1m1 0h1m1 0h1m1 0h1m1 0h1m1 0h7M9 8.5h1m2 0h1m2 0h1m1 0h1m2 0h2M1 9.5h1m1 0h5m2 0h2m1 0h1m3 0h2m1 0h1m2 0h5M1 10.5h3m1 0h2m1 0h2m2 0h5m1 0h1m1 0h1m1 0h4m3 0h1M1 11.5h1m3 0h1m1 0h2m2 0h7m1 0h1m1 0h2m1 0h1M1 12.5h1m3 0h1m3 0h1m4 0h1m1 0h1m4 0h1m4 0h1m1 0h1M3 13.5h2m1 0h6m1 0h1m1 0h2m1 0h1m1 0h1m5 0h2M2 14.5h3m1 0h1m3 0h1m1 0h1m3 0h2m2 0h6m3 0h1M2 15.5h1m4 0h2m1 0h1m2 0h1m4 0h2m1 0h3m2 0h2M3 16.5h1m6 0h1m1 0h2m1 0h1m1 0h1m1 0h3m1 0h2m3 0h1M7 17.5h1m1 0h2m9 0h1m5 0h2M1 18.5h1m1 0h2m4 0h2m1 0h1m1 0h3m1 0h1m1 0h4m1 0h1m1 0h1m1 0h1M1 19.5h1m1 0h2m1 0h2m1 0h1m4 0h3m2 0h1m1 0h2m4 0h1M1 20.5h1m3 0h1m2 0h1m1 0h1m1 0h1m1 0h1m1 0h2m1 0h2m3 0h2m2 0h1M1 21.5h1m1 0h1m1 0h5m1 0h1m1 0h1m1 0h5m1 0h5m1 0h3M9 22.5h1m1 0h1m5 0h3m1 0h1m3 0h5M1 23.5h7m2 0h4m2 0h3m1 0h2m1 0h1m1 0h3M1 24.5h1m5 0h1m1 0h2m2 0h1m1 0h2m3 0h2m3 0h1m2 0h1M1 25.5h1m1 0h3m1 0h1m1 0h1m1 0h3m2 0h1m1 0h1m2 0h5m1 0h2M1 26.5h1m1 0h3m1 0h1m1 0h1m2 0h2m1 0h1m1 0h1m1 0h1m1 0h1m4 0h4M1 27.5h1m1 0h3m1 0h1m1 0h1m1 0h1m1 0h1m1 0h2m1 0h11M1 28.5h1m5 0h1m8 0h1m4 0h1m1 0h1m1 0h2m1 0h1M1 29.5h7m1 0h1m1 0h1m2 0h2m2 0h1m4 0h1m1 0h3";

export function KakaoChatQrSvg({
  className = "h-[76px] w-[76px]",
}: {
  className?: string;
}) {
  return (
    <div
      className={`shrink-0 rounded-lg border border-hb-border bg-white p-1.5 ${className}`}
    >
      <svg
        viewBox="0 0 31 31"
        shapeRendering="crispEdges"
        role="img"
        aria-label={`${STORE.name} 카카오톡 1:1 상담 QR코드`}
        className="h-full w-full text-hb-ink"
      >
        <path stroke="currentColor" strokeWidth="1" d={KAKAO_CHAT_QR_PATH} />
      </svg>
    </div>
  );
}

export function isDesktopViewport(): boolean {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(min-width: 1024px)").matches
  );
}

export async function copyContactText(
  value: string,
  successMessage: string
): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(value);
    toast.success(successMessage);
    return true;
  } catch {
    toast.error("복사에 실패했습니다. 화면의 번호를 직접 입력해 주세요.");
    return false;
  }
}

export function DesktopAwarePhoneLink({
  phone,
  location,
  label = "대표전화",
  className = "",
  ariaLabel,
  children,
}: {
  phone: string;
  location: string;
  label?: string;
  className?: string;
  ariaLabel?: string;
  children: React.ReactNode;
}) {
  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    trackEvent("click_tel_consult", { location });
    if (isDesktopViewport()) {
      e.preventDefault();
      void copyContactText(
        phone,
        `${label} ${phone} 복사됨 — 핸드폰으로 바로 전화해 주세요.`
      );
    }
  };

  return (
    <a
      href={telHref(phone)}
      onClick={handleClick}
      aria-label={ariaLabel}
      className={className}
    >
      {children}
    </a>
  );
}

export function TrackedKakaoLink({
  href = STORE.kakaoChat,
  location,
  className = "",
  children,
}: {
  href?: string;
  location: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      onClick={() => trackEvent("click_kakao_consult", { location })}
      className={className}
    >
      {children}
    </a>
  );
}

const getScrollThresholdServerSnapshot = () => false;
const getScrollThresholdSnapshot = () =>
  typeof window !== "undefined" && window.scrollY > 220;

function subscribeScrollThreshold(onStoreChange: () => void) {
  if (typeof window === "undefined") return () => {};
  let wasScrolled = getScrollThresholdSnapshot();
  const onScroll = () => {
    const next = getScrollThresholdSnapshot();
    if (next !== wasScrolled) {
      wasScrolled = next;
      onStoreChange();
    }
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  return () => window.removeEventListener("scroll", onScroll);
}

export function DesktopConsultDock() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [copiedKey, setCopiedKey] = useState<"tel" | "mobile" | null>(null);
  const dockRef = useRef<HTMLElement | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  const isScrolled = useSyncExternalStore(
    subscribeScrollThreshold,
    getScrollThresholdSnapshot,
    getScrollThresholdServerSnapshot
  );

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    const onPointerDown = (e: PointerEvent) => {
      if (dockRef.current && !dockRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [open]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const handleCopyNumber = async (
    key: "tel" | "mobile",
    phone: string,
    label: string
  ) => {
    trackEvent(key === "tel" ? "click_tel_consult" : "click_sms_consult", {
      location: "desktop_consult_dock",
    });
    const ok = await copyContactText(phone, `${label} ${phone} 복사되었습니다.`);
    if (ok) {
      setCopiedKey(key);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        setCopiedKey(null);
        copyTimerRef.current = null;
      }, 2000);
    }
  };

  const handleOpenCallback = () => {
    const isPurchase = Boolean(pathname?.startsWith("/purchase"));
    setOpen(false);
    trackEvent(isPurchase ? "begin_buyback_inquiry" : "begin_buy_inquiry", {
      location: "desktop_consult_dock",
    });
    triggerQuickInquiry({
      type: isPurchase ? "내 물건 팔기" : "구매 문의",
    });
  };

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // /purchase 페이지는 우측 고정 매입 신청·상담 카드가 상시 노출되므로 하단 플로팅 FAB 겹침을 방지합니다.
  if (pathname?.startsWith("/purchase")) {
    return null;
  }

  return (
    <aside
      ref={dockRef}
      aria-label="데스크톱 빠른 상담 안내"
      className="fixed bottom-5 right-4 2xl:bottom-6 2xl:right-6 z-40 hidden lg:flex flex-col items-end gap-2"
    >
      {open && (
        <div
          id="desktop-consult-panel"
          role="dialog"
          aria-label="PC 빠른 상담 안내"
          className="w-[324px] rounded-2xl border border-hb-border-strong bg-white p-4 shadow-floating text-hb-ink"
        >
          <div className="flex items-start justify-between gap-2 pb-3 border-b border-hb-border">
            <div className="min-w-0">
              <p className="text-hb-sm font-semibold text-hb-ink">
                PC 빠른 상담 안내
              </p>
              <p className="mt-0.5 text-hb-xs text-hb-text-muted tabular-nums">
                {STORE.hours} · {STORE.closed}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="상담 안내 닫기"
              className="grid h-7 w-7 shrink-0 place-items-center rounded-lg text-hb-text-muted hover:bg-hb-canvas hover:text-hb-ink transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink"
            >
              <Icon d={ICON.close} className="w-4 h-4" />
            </button>
          </div>

          <div className="mt-3 space-y-2">
            {/* 대표 전화 복사 */}
            <div className="flex items-center justify-between gap-2 rounded-xl border border-hb-border bg-hb-canvas/70 px-3 py-2.5">
              <div className="min-w-0">
                <p className="text-hb-xs text-hb-text-muted">매장 대표전화</p>
                <p className="text-hb-sm font-bold text-hb-ink tabular-nums">
                  {STORE.tel}
                </p>
              </div>
              <button
                type="button"
                onClick={() => void handleCopyNumber("tel", STORE.tel, "대표전화")}
                className="hb-btn-phone h-8 px-3 text-hb-xs font-semibold shrink-0 cursor-pointer [touch-action:manipulation]"
              >
                <Icon
                  d={copiedKey === "tel" ? ICON.check : ICON.copy}
                  className="w-3.5 h-3.5 shrink-0"
                />
                <span>{copiedKey === "tel" ? "복사됨" : "번호 복사"}</span>
              </button>
            </div>

            {/* 매입·사진 문자 번호 복사 */}
            <div className="flex items-center justify-between gap-2 rounded-xl border border-hb-border bg-hb-canvas/70 px-3 py-2.5">
              <div className="min-w-0">
                <p className="text-hb-xs text-hb-text-muted">매입 · 사진 문자</p>
                <p className="text-hb-sm font-bold text-hb-ink tabular-nums">
                  {STORE.mobile}
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  void handleCopyNumber("mobile", STORE.mobile, "매입·문자 번호")
                }
                className="hb-btn-sms h-8 px-3 text-hb-xs font-semibold shrink-0 cursor-pointer [touch-action:manipulation]"
              >
                <Icon
                  d={copiedKey === "mobile" ? ICON.check : ICON.copy}
                  className="w-3.5 h-3.5 shrink-0"
                />
                <span>{copiedKey === "mobile" ? "복사됨" : "번호 복사"}</span>
              </button>
            </div>

            {/* 카카오톡 PC 열기 + 스마트폰 QR */}
            <div className="flex items-center gap-3 rounded-xl border border-hb-border bg-white p-2.5">
              <div className="min-w-0 flex-1 space-y-2">
                <a
                  href={STORE.kakaoChat}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() =>
                    trackEvent("click_kakao_consult", {
                      location: "desktop_consult_dock",
                    })
                  }
                  className="hb-btn-kakao h-9 w-full px-3 text-hb-xs font-semibold whitespace-nowrap"
                >
                  <Icon d={ICON.chat} className="w-3.5 h-3.5 shrink-0" />
                  <span>PC 카톡 상담</span>
                </a>
                <p className="text-hb-xs leading-snug text-hb-text-muted break-keep">
                  휴대폰 카메라로 QR을 비추면 카톡으로 바로 사진 전송 가능
                </p>
              </div>
              <KakaoChatQrSvg className="h-[78px] w-[78px]" />
            </div>

            {/* 빠른 전화 회신 요청 */}
            <button
              type="button"
              onClick={handleOpenCallback}
              className="hb-btn-primary h-10 w-full px-3 text-hb-xs font-semibold cursor-pointer [touch-action:manipulation]"
            >
              <Icon d={ICON.phone} className="w-3.5 h-3.5 shrink-0" />
              <span>연락처 남기고 전화 회신 받기</span>
            </button>
          </div>
        </div>
      )}

      <div className="flex items-center gap-2">
        {isScrolled && (
          <button
            type="button"
            onClick={scrollToTop}
            title="맨 위로 이동"
            aria-label="맨 위로 이동"
            className="grid h-11 w-11 place-items-center rounded-full border border-hb-border-strong bg-white/95 text-hb-ink shadow-floating hover:border-hb-ink hover:-translate-y-0.5 active:scale-95 transition-[transform,border-color,background-color] duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink focus-visible:ring-offset-2 [touch-action:manipulation]"
          >
            <Icon d={ICON.up} className="w-4 h-4" />
          </button>
        )}

        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-expanded={open}
          aria-controls="desktop-consult-panel"
          className={`inline-flex h-11 items-center gap-2 rounded-full px-4 text-hb-sm font-semibold shadow-floating transition-[transform,background-color,color,border-color] duration-150 hover:-translate-y-0.5 active:scale-95 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink focus-visible:ring-offset-2 [touch-action:manipulation] ${
            open
              ? "bg-hb-ink text-white border border-hb-ink"
              : "bg-white text-hb-ink border border-hb-border-strong hover:border-hb-ink"
          }`}
        >
          <span
            className={`grid h-6 w-6 place-items-center rounded-full ${
              open
                ? "bg-white/15 text-white"
                : "bg-hb-kakao text-hb-kakao-text"
            }`}
          >
            <Icon d={open ? ICON.close : ICON.chat} className="w-3.5 h-3.5" />
          </span>
          <span className="whitespace-nowrap">
            {open ? "상담 닫기" : "전화 · 카톡 상담"}
          </span>
        </button>
      </div>
    </aside>
  );
}
