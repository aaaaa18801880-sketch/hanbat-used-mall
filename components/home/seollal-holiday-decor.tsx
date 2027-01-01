// 파일 경로: components/home/seollal-holiday-decor.tsx
"use client";

import React from "react";
import { STORE } from "../../lib/site";

interface SeollalDriftSpec {
  left: string;
  size: number;
  duration: string;
  delay: string;
  opacity: number;
  tone: "sky" | "sun";
}

const SEOLLAL_HEADER_MOTES: readonly SeollalDriftSpec[] = [
  { left: "12%", size: 3, duration: "6.4s", delay: "-1.1s", opacity: 0.62, tone: "sky" },
  { left: "26%", size: 3.5, duration: "7.2s", delay: "-3.4s", opacity: 0.56, tone: "sun" },
  { left: "41%", size: 2.5, duration: "6.8s", delay: "-2.2s", opacity: 0.58, tone: "sky" },
  { left: "59%", size: 3, duration: "6.1s", delay: "-4.5s", opacity: 0.6, tone: "sky" },
  { left: "74%", size: 3.5, duration: "7.0s", delay: "-1.8s", opacity: 0.54, tone: "sun" },
  { left: "88%", size: 2.5, duration: "6.6s", delay: "-3.1s", opacity: 0.62, tone: "sky" },
];

const SEOLLAL_HERO_MOTES: readonly SeollalDriftSpec[] = [
  { left: "9%", size: 4, duration: "18s", delay: "-2s", opacity: 0.56, tone: "sky" },
  { left: "28%", size: 3.5, duration: "16s", delay: "-6s", opacity: 0.5, tone: "sun" },
  { left: "49%", size: 4.5, duration: "20s", delay: "-11s", opacity: 0.46, tone: "sky" },
  { left: "71%", size: 3.5, duration: "17s", delay: "-4s", opacity: 0.52, tone: "sky" },
  { left: "89%", size: 4, duration: "19s", delay: "-9s", opacity: 0.48, tone: "sun" },
];

function KoreanCraneSvg({
  size = 24,
  flip = false,
}: {
  size?: number;
  flip?: boolean;
}) {
  return (
    <svg
      width={size}
      height={Math.round(size * 0.72)}
      viewBox="0 0 36 26"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      style={flip ? { transform: "scaleX(-1)" } : undefined}
    >
      <path
        d="M5 12.2C9.5 11.4 13.8 11.8 18 13.8C22.4 15.8 25.4 17.8 29.8 19.6C25.2 19.2 20.6 18.1 16.4 16.2C12.2 14.3 8.8 13.6 5 12.2Z"
        fill="#FFFFFF"
      />
      <path
        d="M15.8 13.4C14.8 8.6 15.6 4.4 18.2 1.8C19.6 5.4 21 9.2 20.6 13.8"
        fill="#FFFFFF"
      />
      <path
        d="M16.2 6.8C17.4 5.1 18.4 3.4 18.2 1.8C19.4 4.2 20.2 6.8 20.4 9.2C18.8 8 17.5 7.2 16.2 6.8Z"
        fill="#1E293B"
      />
      <path
        d="M18.6 15.8C20.2 19.2 22.4 21.8 26.2 23.4C24.2 20.4 23.2 17.4 22.2 14.6"
        fill="#F8FAFC"
      />
      <path
        d="M6.4 12.4L2.2 11.8L6.1 13.2Z"
        fill="#EA580C"
      />
      <circle cx="7.4" cy="11.6" r="1.2" fill="#EF4444" />
      <path
        d="M27.4 18.6L32.8 20.8M26.6 19.6L31.4 22.2"
        stroke="#0F172A"
        strokeWidth="0.9"
        strokeLinecap="round"
        opacity="0.72"
      />
    </svg>
  );
}

function SwirlingCloudSvg({ size = 26 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={Math.round(size * 0.56)}
      viewBox="0 0 38 21"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d="M3 15.2H18.5C22.4 15.2 24.8 12.6 24.8 9.6C24.8 6.4 22.2 4.2 19.1 4.2C16.6 4.2 14.5 5.8 13.9 8.1M23.2 15.2H32.5C34.4 15.2 35.8 13.8 35.8 12C35.8 10.2 34.3 8.9 32.5 8.9C31.2 8.9 30.1 9.6 29.6 10.7M9.2 11.6C9.2 9.4 10.8 7.8 13 7.8"
        stroke="#DBEAFE"
        strokeWidth="1.65"
        strokeLinecap="round"
      />
    </svg>
  );
}

function SunriseDiskSvg({ size = 22 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 28 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <circle cx="14" cy="14" r="10.5" fill="#F26419" fillOpacity="0.22" />
      <circle cx="14" cy="14" r="7.5" fill="#FB923C" />
      <circle cx="14" cy="15.2" r="6.2" fill="#F26419" />
      <path
        d="M5 19.5C8.5 17.5 12 17.2 15 18.6C18.2 17.1 21 17.6 23 19.5"
        stroke="#DBEAFE"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * 2027 설날 복주머니·청산·학 엠블럼 썸네일 배지 (/images/seollal-emblem.webp)
 */
export function SeollalEmblemThumb({
  size = 36,
  className = "",
}: {
  size?: number;
  className?: string;
}) {
  return (
    <span
      aria-hidden="true"
      style={{ width: size, height: size }}
      className={`hb-seollal-emblem-frame inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full ${className}`}
    >
      <img
        src="/images/seollal-emblem.webp"
        width={size}
        height={size}
        loading="eager"
        decoding="async"
        alt=""
        aria-hidden="true"
        className="h-full w-full object-cover"
      />
    </span>
  );
}

/**
 * 한국 전통 주황·주홍 낙관 도장 배지 ('복')
 */
export function SeollalStampSeal({ size = 20 }: { size?: number }) {
  return (
    <span
      aria-hidden="true"
      style={{
        width: size,
        height: size,
        fontSize: Math.max(10, Math.round(size * 0.56)),
      }}
      className="hb-seollal-seal inline-grid shrink-0 place-items-center rounded-[4px] font-display font-bold leading-none select-none"
    >
      복
    </span>
  );
}

/**
 * 헤더 하단 7px 한옥 기와지붕 수막새 레일
 */
export function SeollalGarlandRail() {
  return (
    <div
      aria-hidden="true"
      className="hb-seollal-giwa-rail pointer-events-none w-full"
    />
  );
}

/**
 * 설날 헤더·히어로 전용 맑은 하늘빛 미세 부유 입자 (CSS GPU 변환, reduced-motion 숨김)
 */
export function SeollalHeaderMotes({
  variant = "header",
}: {
  variant?: "header" | "hero";
}) {
  const isHeader = variant === "header";
  const motes = isHeader ? SEOLLAL_HEADER_MOTES : SEOLLAL_HERO_MOTES;
  const containerClass = isHeader
    ? "hb-seollal-mote-stage pointer-events-none absolute inset-0 z-0 overflow-hidden"
    : "hb-seollal-mote-stage pointer-events-none absolute inset-0 z-10 overflow-hidden";
  const moteClass = isHeader
    ? "hb-seollal-mote hb-seollal-mote-header"
    : "hb-seollal-mote hb-seollal-mote-hero";

  return (
    <div aria-hidden="true" className={containerClass}>
      {motes.map((mote, idx) => (
        <span
          key={`seollal-${variant}-${idx}`}
          className={moteClass}
          style={{
            left: mote.left,
            opacity: mote.opacity,
            animationDuration: mote.duration,
            animationDelay: mote.delay,
          }}
        >
          <span
            className={`block rounded-full ${
              mote.tone === "sun"
                ? "hb-seollal-sun-fleck"
                : "hb-seollal-sky-fleck"
            }`}
            style={{ width: mote.size, height: mote.size }}
          />
        </span>
      ))}
    </div>
  );
}

/**
 * 히어로 우상단 밝은 한지-하늘 '2027 설날 명절' 인사 카드 (학 실루엣 포인트)
 */
export function SeollalHeroMedallion() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none hidden sm:block absolute inset-x-0 top-5 lg:top-7 z-20"
    >
      <div className="hb-container flex justify-end">
        <div className="relative inline-flex items-center">
          <span className="hb-seollal-float-motif absolute -left-6 -top-2.5 drop-shadow-sm">
            <KoreanCraneSvg size={28} />
          </span>
          <div className="hb-seollal-medallion inline-flex items-center gap-3 rounded-full pl-2 pr-4 py-1.5">
            <SeollalEmblemThumb size={44} />
            <div className="flex flex-col leading-tight">
              <span className="inline-flex items-center gap-1.5">
                <span className="hb-seollal-medallion-title text-hb-xs font-bold tracking-[-0.015em]">
                  2027 설날 명절
                </span>
                <SeollalStampSeal size={17} />
              </span>
              <span className="hb-seollal-medallion-sub mt-0.5 text-hb-xs font-medium whitespace-nowrap">
                새해 복 많이 받으세요
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * 푸터 상단 설날 명절 인사 띠 (로열 코발트 청산·일출·학 파노라마)
 */
export function SeollalFooterBanner() {
  return (
    <div className="hb-footer-seollal-bar">
      <div className="hb-container py-3.5 flex flex-wrap items-center justify-center gap-2.5 text-center text-hb-xs sm:text-hb-sm font-medium text-white">
        <SeollalEmblemThumb size={36} />
        <SeollalStampSeal size={20} />
        <span className="break-keep">
          설날을 맞이하여 풍요로운 한 해가 되시길 바라며 새해 복 많이 받으세요 —{" "}
          {STORE.name}
        </span>
      </div>
    </div>
  );
}

/**
 * 1행 검색바 좌우 미니 운문·학·해돋이 플로팅 장식 (매달린 줄·홍등 배제, lg+ 노출)
 */
export function SeollalHeaderOrnaments({ side }: { side: "left" | "right" }) {
  if (side === "left") {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none hidden lg:flex items-center gap-2.5 xl:gap-3.5 shrink-0 select-none"
      >
        <span
          className="hb-seollal-float-motif block"
          style={{ animationDelay: "0s" }}
        >
          <SwirlingCloudSvg size={28} />
        </span>
        <span
          className="hb-seollal-float-motif hidden xl:block"
          style={{ animationDelay: "1.4s" }}
        >
          <KoreanCraneSvg size={24} flip />
        </span>
      </div>
    );
  }

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none hidden lg:flex items-center gap-2.5 xl:gap-3.5 shrink-0 select-none"
    >
      <span
        className="hb-seollal-float-motif hidden xl:block"
        style={{ animationDelay: "0.7s" }}
      >
        <KoreanCraneSvg size={24} />
      </span>
      <span
        className="hb-seollal-float-motif block"
        style={{ animationDelay: "1.8s" }}
      >
        <SunriseDiskSvg size={22} />
      </span>
    </div>
  );
}
