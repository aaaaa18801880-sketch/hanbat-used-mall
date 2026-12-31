// 파일 경로: components/home/christmas-holiday-decor.tsx
"use client";

import React from "react";
import { useHolidaySeasonTheme } from "../../lib/holiday-season";

interface DriftParticleSpec {
  left: string;
  size: number;
  duration: string;
  delay: string;
  opacity: number;
  kind: "dot" | "crystal";
}

const HERO_PARTICLES: readonly DriftParticleSpec[] = [
  { left: "4%", size: 11, duration: "11s", delay: "-1.5s", opacity: 0.72, kind: "crystal" },
  { left: "11%", size: 5, duration: "8.5s", delay: "-4.2s", opacity: 0.65, kind: "dot" },
  { left: "18%", size: 13, duration: "13s", delay: "-7.1s", opacity: 0.62, kind: "crystal" },
  { left: "26%", size: 4, duration: "9.2s", delay: "-2.3s", opacity: 0.58, kind: "dot" },
  { left: "34%", size: 10, duration: "12.4s", delay: "-5.8s", opacity: 0.66, kind: "crystal" },
  { left: "43%", size: 5, duration: "8.8s", delay: "-0.9s", opacity: 0.6, kind: "dot" },
  { left: "51%", size: 12, duration: "13.5s", delay: "-8.4s", opacity: 0.68, kind: "crystal" },
  { left: "59%", size: 4, duration: "9.6s", delay: "-3.1s", opacity: 0.55, kind: "dot" },
  { left: "67%", size: 11, duration: "11.8s", delay: "-6.5s", opacity: 0.7, kind: "crystal" },
  { left: "75%", size: 6, duration: "8.9s", delay: "-1.8s", opacity: 0.64, kind: "dot" },
  { left: "82%", size: 14, duration: "14s", delay: "-9.2s", opacity: 0.66, kind: "crystal" },
  { left: "89%", size: 5, duration: "9.4s", delay: "-4.6s", opacity: 0.62, kind: "dot" },
  { left: "95%", size: 10, duration: "11.2s", delay: "-2.7s", opacity: 0.7, kind: "crystal" },
];

const NEW_YEAR_HERO_MOTES: readonly DriftParticleSpec[] = [
  { left: "8%", size: 10, duration: "16s", delay: "-2s", opacity: 0.55, kind: "crystal" },
  { left: "22%", size: 4, duration: "14s", delay: "-5.5s", opacity: 0.62, kind: "dot" },
  { left: "38%", size: 11, duration: "18s", delay: "-9s", opacity: 0.48, kind: "crystal" },
  { left: "54%", size: 3.5, duration: "15s", delay: "-3s", opacity: 0.58, kind: "dot" },
  { left: "69%", size: 10, duration: "17s", delay: "-11s", opacity: 0.52, kind: "crystal" },
  { left: "83%", size: 4.5, duration: "13.5s", delay: "-6.5s", opacity: 0.64, kind: "dot" },
  { left: "93%", size: 9, duration: "16.5s", delay: "-1.5s", opacity: 0.5, kind: "crystal" },
];

const NEW_YEAR_HEADER_MOTES: readonly DriftParticleSpec[] = [
  { left: "3%", size: 9, duration: "5.6s", delay: "-0.7s", opacity: 0.88, kind: "crystal" },
  { left: "11%", size: 4, duration: "4.6s", delay: "-2.2s", opacity: 0.76, kind: "dot" },
  { left: "19%", size: 8, duration: "6.2s", delay: "-3.1s", opacity: 0.84, kind: "crystal" },
  { left: "27%", size: 3.5, duration: "4.9s", delay: "-1.4s", opacity: 0.72, kind: "dot" },
  { left: "36%", size: 10, duration: "5.9s", delay: "-4.0s", opacity: 0.86, kind: "crystal" },
  { left: "45%", size: 4, duration: "5.2s", delay: "-2.6s", opacity: 0.74, kind: "dot" },
  { left: "54%", size: 8.5, duration: "6.4s", delay: "-0.5s", opacity: 0.82, kind: "crystal" },
  { left: "63%", size: 4, duration: "4.7s", delay: "-3.2s", opacity: 0.76, kind: "dot" },
  { left: "71%", size: 9.5, duration: "5.8s", delay: "-1.8s", opacity: 0.88, kind: "crystal" },
  { left: "79%", size: 3.5, duration: "5.0s", delay: "-4.4s", opacity: 0.72, kind: "dot" },
  { left: "87%", size: 10, duration: "6.1s", delay: "-2.3s", opacity: 0.84, kind: "crystal" },
  { left: "95%", size: 4.5, duration: "4.8s", delay: "-1.0s", opacity: 0.8, kind: "dot" },
];

const AMBIENT_PARTICLES: readonly DriftParticleSpec[] = [
  { left: "3%", size: 10, duration: "17s", delay: "-2s", opacity: 0.42, kind: "crystal" },
  { left: "9%", size: 5, duration: "14s", delay: "-6s", opacity: 0.35, kind: "dot" },
  { left: "22%", size: 8, duration: "19s", delay: "-11s", opacity: 0.32, kind: "crystal" },
  { left: "38%", size: 5, duration: "15s", delay: "-4s", opacity: 0.28, kind: "dot" },
  { left: "62%", size: 5, duration: "16s", delay: "-9s", opacity: 0.28, kind: "dot" },
  { left: "78%", size: 9, duration: "18s", delay: "-13s", opacity: 0.34, kind: "crystal" },
  { left: "91%", size: 6, duration: "14.5s", delay: "-5s", opacity: 0.38, kind: "dot" },
  { left: "96%", size: 11, duration: "16.5s", delay: "-8s", opacity: 0.44, kind: "crystal" },
];

const HEADER_PARTICLES: readonly DriftParticleSpec[] = [
  { left: "3%", size: 9, duration: "5.8s", delay: "-0.8s", opacity: 0.8, kind: "crystal" },
  { left: "10%", size: 4, duration: "4.6s", delay: "-2.1s", opacity: 0.7, kind: "dot" },
  { left: "19%", size: 8, duration: "6.4s", delay: "-3.4s", opacity: 0.76, kind: "crystal" },
  { left: "28%", size: 3.5, duration: "4.9s", delay: "-1.3s", opacity: 0.64, kind: "dot" },
  { left: "36%", size: 10, duration: "6.1s", delay: "-4.2s", opacity: 0.78, kind: "crystal" },
  { left: "45%", size: 4, duration: "5.2s", delay: "-2.7s", opacity: 0.66, kind: "dot" },
  { left: "54%", size: 8, duration: "6.6s", delay: "-0.5s", opacity: 0.74, kind: "crystal" },
  { left: "63%", size: 4, duration: "4.8s", delay: "-3.1s", opacity: 0.68, kind: "dot" },
  { left: "71%", size: 9, duration: "5.9s", delay: "-1.9s", opacity: 0.8, kind: "crystal" },
  { left: "79%", size: 3.5, duration: "5.1s", delay: "-4.5s", opacity: 0.64, kind: "dot" },
  { left: "87%", size: 10, duration: "6.3s", delay: "-2.4s", opacity: 0.76, kind: "crystal" },
  { left: "95%", size: 4.5, duration: "4.7s", delay: "-1.1s", opacity: 0.72, kind: "dot" },
];

function SnowflakeCrystalSvg({ size }: { size: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d="M8 1.2V14.8M1.8 4.6L14.2 11.4M14.2 4.6L1.8 11.4"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinecap="round"
      />
      <circle cx="8" cy="8" r="1.4" fill="currentColor" />
    </svg>
  );
}

function PlumPetalSvg({ size }: { size: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d="M8 2.2C10.8 4.2 12.2 7.5 10.6 10.8C9.6 12.8 7.5 13.8 5.6 12.6C3.8 11.4 4.1 8.4 5.4 5.8C6.1 4.4 7 3.1 8 2.2Z"
        fill="currentColor"
      />
      <circle cx="8" cy="8.2" r="1" fill="#FDE68A" />
    </svg>
  );
}

function GoldSparkleMoteSvg({ size }: { size: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d="M8 1L9.6 6.4L15 8L9.6 9.6L8 15L6.4 9.6L1 8L6.4 6.4L8 1Z"
        fill="#FDE047"
      />
    </svg>
  );
}

/**
 * 시즌별 부유 입자 레이어
 * - 크리스마스: 헤더·히어로·배경 눈꽃 결정
 * - 2027 붉은 양의 해 신년: 헤더·히어로에 화사한 금빛 별빛 & 홍매화 꽃잎 (전체 본문 ambient는 깔끔하게 비움)
 */
export function ChristmasSnowfall({
  variant = "hero",
}: {
  variant?: "hero" | "ambient" | "header";
}) {
  const theme = useHolidaySeasonTheme();
  if (theme === "none") return null;

  const isNewYear = theme === "new-year";
  if (isNewYear && variant === "ambient") return null;

  const flakes = isNewYear
    ? variant === "header"
      ? NEW_YEAR_HEADER_MOTES
      : NEW_YEAR_HERO_MOTES
    : variant === "header"
    ? HEADER_PARTICLES
    : variant === "hero"
    ? HERO_PARTICLES
    : AMBIENT_PARTICLES;

  const containerClass =
    variant === "header"
      ? "hb-snow-stage pointer-events-none absolute inset-0 z-0 overflow-hidden"
      : variant === "hero"
      ? "hb-snow-stage pointer-events-none absolute inset-0 z-10 overflow-hidden"
      : "hb-snow-stage pointer-events-none fixed inset-0 z-30 overflow-hidden";

  const flakeClass = isNewYear
    ? variant === "header"
      ? "hb-snowflake hb-newyear-mote-header"
      : "hb-snowflake hb-newyear-petal-hero"
    : variant === "header"
    ? "hb-snowflake hb-snowflake-header"
    : variant === "hero"
    ? "hb-snowflake hb-snowflake-hero"
    : "hb-snowflake hb-snowflake-ambient";

  return (
    <div aria-hidden="true" className={containerClass}>
      {flakes.map((flake, idx) => (
        <span
          key={`${theme}-${variant}-${idx}`}
          className={flakeClass}
          style={{
            left: flake.left,
            opacity: flake.opacity,
            animationDuration: flake.duration,
            animationDelay: flake.delay,
          }}
        >
          {flake.kind === "crystal" ? (
            isNewYear ? (
              idx % 2 === 0 ? (
                <GoldSparkleMoteSvg size={flake.size} />
              ) : (
                <PlumPetalSvg size={flake.size} />
              )
            ) : (
              <SnowflakeCrystalSvg size={flake.size} />
            )
          ) : (
            <span
              className="block rounded-full"
              style={{
                width: flake.size,
                height: flake.size,
                backgroundColor: isNewYear ? "#FDE68A" : "currentColor",
              }}
            />
          )}
        </span>
      ))}
    </div>
  );
}

const CHRISTMAS_GARLAND_BULBS = [
  { color: "#FDE047", delay: "0s" },
  { color: "#FFFFFF", delay: "0.7s" },
  { color: "#4ADE80", delay: "1.4s" },
  { color: "#FBBF24", delay: "2.1s" },
  { color: "#FFFFFF", delay: "0.4s" },
  { color: "#FDE047", delay: "1.1s" },
  { color: "#4ADE80", delay: "1.8s" },
  { color: "#FBBF24", delay: "2.5s" },
  { color: "#FFFFFF", delay: "0.2s" },
  { color: "#FDE047", delay: "0.9s" },
  { color: "#4ADE80", delay: "1.6s" },
  { color: "#FFFFFF", delay: "2.3s" },
  { color: "#FBBF24", delay: "0.5s" },
  { color: "#FDE047", delay: "1.2s" },
  { color: "#4ADE80", delay: "1.9s" },
  { color: "#FFFFFF", delay: "2.6s" },
  { color: "#FBBF24", delay: "0.8s" },
  { color: "#FDE047", delay: "1.5s" },
] as const;

const NEW_YEAR_GARLAND_BULBS = [
  { color: "#FDE047", delay: "0s" },
  { color: "#FFFBEB", delay: "0.5s" },
  { color: "#FB7185", delay: "1.0s" },
  { color: "#F59E0B", delay: "1.5s" },
  { color: "#FDE68A", delay: "2.0s" },
  { color: "#FDE047", delay: "0.3s" },
  { color: "#FB7185", delay: "0.8s" },
  { color: "#FFFBEB", delay: "1.3s" },
  { color: "#F59E0B", delay: "1.8s" },
  { color: "#FDE68A", delay: "2.3s" },
  { color: "#FDE047", delay: "0.6s" },
  { color: "#FB7185", delay: "1.1s" },
  { color: "#FFFBEB", delay: "1.6s" },
  { color: "#F59E0B", delay: "2.1s" },
  { color: "#FDE68A", delay: "0.4s" },
  { color: "#FDE047", delay: "0.9s" },
  { color: "#FB7185", delay: "1.4s" },
  { color: "#FFFBEB", delay: "1.9s" },
] as const;

/**
 * 헤더 하단 마감 라인
 * - 크리스마스: 반짝임 전구 스트립
 * - 2027 붉은 양의 해: 청사초롱 금빛·다홍 등롱 가랜드 라인
 */
export function ChristmasGarlandLights() {
  const theme = useHolidaySeasonTheme();
  if (theme === "none") return null;

  if (theme === "new-year") {
    return (
      <div
        aria-hidden="true"
        className="hb-newyear-garland pointer-events-none w-full overflow-hidden"
      >
        <div className="hb-container flex items-center justify-between px-4 sm:px-6 lg:px-8 xl:px-10">
          {NEW_YEAR_GARLAND_BULBS.map((bulb, i) => (
            <span
              key={`ny-bulb-${i}`}
              className={`hb-newyear-bulb ${i % 2 === 1 ? "hidden sm:inline-block" : "inline-block"}`}
              style={{
                backgroundColor: bulb.color,
                color: bulb.color,
                animationDelay: bulb.delay,
              }}
            />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div
      aria-hidden="true"
      className="hb-christmas-garland pointer-events-none w-full overflow-hidden"
    >
      <div className="hb-container flex items-center justify-between px-4 sm:px-6 lg:px-8 xl:px-10">
        {CHRISTMAS_GARLAND_BULBS.map((bulb, i) => (
          <span
            key={`xmas-bulb-${i}`}
            className={`hb-christmas-bulb ${i % 2 === 1 ? "hidden sm:inline-block" : "inline-block"}`}
            style={{
              backgroundColor: bulb.color,
              animationDelay: bulb.delay,
            }}
          />
        ))}
      </div>
    </div>
  );
}

export function ChristmasSparkleIcon({
  className = "h-3.5 w-3.5",
}: {
  className?: string;
}) {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 16 16"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M8 1L9.5 6.5L15 8L9.5 9.5L8 15L6.5 9.5L1 8L6.5 6.5L8 1Z"
        fill="#FACC15"
      />
    </svg>
  );
}

export function ChristmasWreathIcon({
  className = "h-5 w-5",
}: {
  className?: string;
}) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      <circle
        cx="12"
        cy="12"
        r="7.5"
        stroke="#22C55E"
        strokeWidth="3.2"
        strokeDasharray="4.5 1.8"
      />
      <circle cx="12" cy="12" r="7.5" stroke="#15803D" strokeWidth="1.5" />
      <circle cx="9.2" cy="5.5" r="1.3" fill="#EF4444" />
      <circle cx="14.8" cy="5.5" r="1.3" fill="#FACC15" />
      <circle cx="18.6" cy="12" r="1.3" fill="#EF4444" />
      <circle cx="5.4" cy="12" r="1.3" fill="#FACC15" />
      <path
        d="M9.5 18.2L12 16.5L14.5 18.2L13.7 21L12 19.6L10.3 21L9.5 18.2Z"
        fill="#DC2626"
      />
    </svg>
  );
}

/* ════════════════════════════════════════════════════════════
   2027 정미년(丁未年) 붉은 양의 해 — 고급 한국 신년 엠블럼 세트
   ════════════════════════════════════════════════════════════ */

/**
 * 로고 옆·히어로 메달리온·푸터에 당당하게 서 있는 '붉은 양(丁未)' 전신 엠블럼 SVG
 * - 풍성한 붉은 양털 실루엣 + 황금빛 나선형 양뿔 + 금빛 구름 받침
 */
export function StandingRedSheepSvg({
  className = "",
  width = 38,
  height = 32,
}: {
  className?: string;
  width?: number;
  height?: number;
}) {
  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 48 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      {/* 은은한 새해 해돋이 금빛 후광 */}
      <circle cx="17" cy="16" r="11.5" fill="#F59E0B" fillOpacity="0.16" />
      <path
        d="M6.5 34.5H41.5"
        stroke="#FACC15"
        strokeOpacity="0.55"
        strokeWidth="1.2"
        strokeLinecap="round"
      />

      {/* 뒤쪽 다리 2개 */}
      <path
        d="M21 26.5L20 33.8M34.5 26.5L35.4 33.8"
        stroke="#7F1D1D"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      {/* 앞쪽 다리 2개 */}
      <path
        d="M17.2 26.2L16.2 34.2M31.2 26.4L32.1 34.2"
        stroke="#450A0A"
        strokeWidth="2.7"
        strokeLinecap="round"
      />
      {/* 금빛 발굽 포인트 */}
      <circle cx="16.2" cy="34.2" r="1.2" fill="#FDE68A" />
      <circle cx="32.1" cy="34.2" r="1.2" fill="#FDE68A" />

      {/* 동글동글 꼬리 */}
      <circle cx="39.5" cy="21" r="3.1" fill="#DC2626" stroke="#FDE68A" strokeWidth="0.7" />

      {/* 풍성한 붉은 양털 전신 몸통 (구름 곡선 레이어) */}
      <path
        d="M15.5 26.8C13.2 26.4 11.8 24.4 12.2 22C11.4 19.8 12.5 17.4 14.8 16.6C15.8 13.8 18.8 12.4 21.8 13.2C24 11.2 27.6 11.2 29.8 13.2C32.8 12.5 35.8 14.1 36.6 16.9C38.8 17.9 39.6 20.5 38.4 22.8C38.4 25.3 36.4 27 33.8 27C31.8 28.4 28.6 28.5 26.4 27.4C24.2 28.6 20.8 28.6 18.8 27.3C17.6 27.5 16.4 27.3 15.5 26.8Z"
        fill="#C81E2B"
        stroke="#FDE68A"
        strokeWidth="0.95"
        strokeLinejoin="round"
      />
      {/* 몸통 위 따뜻한 다홍·금빛 양털 하이라이트 */}
      <path
        d="M18.5 16.4C20.2 14.6 23.2 14.4 25.2 15.8C27.2 14.2 30.6 14.5 32.4 16.6"
        stroke="#FB7185"
        strokeWidth="1.5"
        strokeLinecap="round"
        opacity="0.85"
      />
      <path
        d="M21 21.4C22.4 20.2 24.6 20.2 26 21.4C27.6 20.2 30 20.3 31.4 21.6"
        stroke="#FDE68A"
        strokeWidth="1.15"
        strokeLinecap="round"
        opacity="0.55"
      />

      {/* 목·얼굴 (우아하게 세운 고개, 좌측 전방 응시) */}
      <ellipse
        cx="12.6"
        cy="17.8"
        rx="5.4"
        ry="4.8"
        transform="rotate(-12 12.6 17.8)"
        fill="#FEF3C7"
        stroke="#D97706"
        strokeWidth="0.9"
      />
      {/* 쫑긋한 귀 */}
      <ellipse
        cx="16.8"
        cy="15.2"
        rx="2.6"
        ry="1.35"
        transform="rotate(20 16.8 15.2)"
        fill="#FCA5A5"
        stroke="#991B1B"
        strokeWidth="0.7"
      />
      {/* 이마 위 붉은 양털 갈기 */}
      <circle cx="13.2" cy="12.6" r="2.7" fill="#DC2626" />
      <circle cx="16.2" cy="13.2" r="2.6" fill="#EF4444" />
      <circle cx="10.8" cy="13.4" r="2.1" fill="#E11D48" />

      {/* 붉은 양의 상징: 우아하게 말린 황금빛 숫양 뿔 */}
      <path
        d="M15.4 12.2C16.8 8.2 21.4 7.4 22.8 10.6C23.8 13 21.6 15.6 19.2 15.1C17.8 14.8 17.4 13.4 18.4 12.4"
        stroke="#FACC15"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path
        d="M15.4 12.2C16.8 8.2 21.4 7.4 22.8 10.6"
        stroke="#FEF9C3"
        strokeWidth="0.9"
        strokeLinecap="round"
      />

      {/* 또렷한 눈·온화한 코·볼터치 */}
      <circle cx="10.6" cy="17.1" r="1.05" fill="#1C1917" />
      <circle cx="10.2" cy="16.7" r="0.32" fill="#FFFFFF" />
      <circle cx="12.6" cy="19.1" r="1.25" fill="#FB7185" fillOpacity="0.5" />
      <path
        d="M8.4 19.6C9.1 20.3 10.2 20.3 10.8 19.7"
        stroke="#92400E"
        strokeWidth="1"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * 한국 전통 인장(낙관) 스타일 '丁未' 정사각 도장 배지
 */
export function NewYearStampSeal({ size = 20 }: { size?: number }) {
  return (
    <span
      aria-hidden="true"
      style={{ width: size, height: size }}
      className="hb-newyear-seal inline-grid shrink-0 place-items-center rounded-[3px] font-display font-bold leading-none select-none"
    >
      丁未
    </span>
  );
}

type NewYearCharmKey =
  | "bokjumeoni"
  | "lantern"
  | "sunrise"
  | "plum"
  | "kite"
  | "coin"
  | "firework"
  | "fan";

function NewYearCharmSvg({
  kind,
  size = 22,
}: {
  kind: NewYearCharmKey;
  size?: number;
}) {
  switch (kind) {
    case "bokjumeoni":
      return (
        <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true">
          <path d="M9.5 7.5L14 9.5L18.5 7.5L16.5 4.8H11.5L9.5 7.5Z" fill="#B91C1C" stroke="#FDE68A" strokeWidth="0.8" />
          <path d="M8.2 10.2C5.2 13 4.8 18.8 7.5 22C9.4 24.2 18.6 24.2 20.5 22C23.2 18.8 22.8 13 19.8 10.2H8.2Z" fill="#DC2626" stroke="#FDE047" strokeWidth="1" />
          <path d="M8.6 9.8H19.4" stroke="#FACC15" strokeWidth="2" strokeLinecap="round" />
          <path d="M10.2 10.4L8.2 13.4M17.8 10.4L19.8 13.4" stroke="#FDE68A" strokeWidth="1" strokeLinecap="round" />
          <circle cx="14" cy="17.2" r="3.4" stroke="#FDE047" strokeWidth="1" fill="#991B1B" />
          <path d="M14 15.2V19.2M12.2 17.2H15.8" stroke="#FEF08A" strokeWidth="1.1" strokeLinecap="round" />
          <path d="M14 23.6V26.2" stroke="#FACC15" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      );
    case "lantern":
      return (
        <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true">
          <path d="M14 2.5V5.2" stroke="#FDE047" strokeWidth="1.3" strokeLinecap="round" />
          <rect x="9.5" y="5.2" width="9" height="2.4" rx="0.8" fill="#FACC15" />
          <rect x="8.2" y="7.6" width="11.6" height="6.8" rx="1.6" fill="#DC2626" />
          <rect x="8.2" y="14.4" width="11.6" height="6.8" rx="1.6" fill="#1D4ED8" />
          <rect x="8.2" y="7.6" width="11.6" height="13.6" rx="1.8" stroke="#FDE68A" strokeWidth="0.9" />
          <circle cx="14" cy="14.4" r="2.6" fill="#FEF08A" fillOpacity="0.65" />
          <rect x="9.5" y="21.2" width="9" height="2.2" rx="0.8" fill="#FACC15" />
          <path d="M14 23.4V26.5" stroke="#FB7185" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    case "sunrise":
      return (
        <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true">
          <path d="M14 3.5V6.2M6.2 6.8L8.1 8.7M21.8 6.8L19.9 8.7M3.5 14H6.2M21.8 14H24.5" stroke="#FDE047" strokeWidth="1.5" strokeLinecap="round" />
          <circle cx="14" cy="14.5" r="6.2" fill="#EF4444" stroke="#FDE68A" strokeWidth="1" />
          <circle cx="14" cy="14.5" r="4.2" fill="#F97316" fillOpacity="0.65" />
          <path d="M4 20.5C5.6 18.2 8.4 17.8 10.6 19.2C12.2 17 15.8 17 17.4 19.2C19.6 17.8 22.4 18.2 24 20.5C24.8 21.8 23.6 23.5 21.8 23.5H6.2C4.4 23.5 3.2 21.8 4 20.5Z" fill="#FEF3C7" stroke="#F59E0B" strokeWidth="0.9" />
        </svg>
      );
    case "plum":
      return (
        <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true">
          <circle cx="14" cy="8.2" r="4.1" fill="#FB7185" />
          <circle cx="19.5" cy="12.2" r="4.1" fill="#F43F5E" />
          <circle cx="17.4" cy="18.7" r="4.1" fill="#FB7185" />
          <circle cx="10.6" cy="18.7" r="4.1" fill="#F43F5E" />
          <circle cx="8.5" cy="12.2" r="4.1" fill="#FB7185" />
          <circle cx="14" cy="14" r="3" fill="#FDE047" />
          <circle cx="12.6" cy="12.7" r="0.7" fill="#B45309" />
          <circle cx="15.4" cy="12.7" r="0.7" fill="#B45309" />
          <circle cx="14" cy="15.5" r="0.7" fill="#B45309" />
        </svg>
      );
    case "kite":
      return (
        <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true">
          <rect x="6.5" y="4.5" width="15" height="15" rx="1" fill="#FFFBEB" stroke="#F59E0B" strokeWidth="0.9" />
          <path d="M6.5 4.5H21.5V9.5L14 7.5L6.5 9.5V4.5Z" fill="#DC2626" />
          <path d="M6.5 19.5L14 13.5L21.5 19.5H6.5Z" fill="#2563EB" />
          <circle cx="14" cy="11.5" r="3" fill="#FACC15" stroke="#B91C1C" strokeWidth="0.9" />
          <path d="M9 19.5L7.6 25M14 19.5V25.5M19 19.5L20.4 25" stroke="#FDE68A" strokeWidth="1.2" strokeLinecap="round" />
        </svg>
      );
    case "coin":
      return (
        <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true">
          <path d="M11 4.2L14 7.5L17 4.2" stroke="#EF4444" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="14" cy="15.2" r="8.2" fill="#FACC15" stroke="#B45309" strokeWidth="1" />
          <circle cx="14" cy="15.2" r="6.2" stroke="#FEF9C3" strokeWidth="0.8" />
          <rect x="11.6" y="12.8" width="4.8" height="4.8" rx="0.6" fill="#991B1B" stroke="#FEF08A" strokeWidth="0.8" />
        </svg>
      );
    case "firework":
      return (
        <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true">
          <path d="M14 3.5V9M14 19V24.5M3.5 14H9M19 14H24.5" stroke="#FDE047" strokeWidth="1.7" strokeLinecap="round" />
          <path d="M6.6 6.6L10.4 10.4M17.6 17.6L21.4 21.4M21.4 6.6L17.6 10.4M10.4 17.6L6.6 21.4" stroke="#FB7185" strokeWidth="1.6" strokeLinecap="round" />
          <circle cx="14" cy="14" r="2.8" fill="#FEF08A" />
          <circle cx="14" cy="3.5" r="1.2" fill="#FFFFFF" />
          <circle cx="24.5" cy="14" r="1.2" fill="#FFFFFF" />
          <circle cx="14" cy="24.5" r="1.2" fill="#FACC15" />
          <circle cx="3.5" cy="14" r="1.2" fill="#FACC15" />
        </svg>
      );
    case "fan":
    default:
      return (
        <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true">
          <path d="M4.2 18.8A11.5 11.5 0 0 1 23.8 18.8L14 23.2L4.2 18.8Z" fill="#DC2626" stroke="#FDE047" strokeWidth="1" />
          <path d="M8.5 12.2L14 23.2M14 8.5V23.2M19.5 12.2L14 23.2" stroke="#FDE68A" strokeWidth="0.9" strokeLinecap="round" />
          <circle cx="14" cy="23.2" r="1.4" fill="#FACC15" />
        </svg>
      );
  }
}

const NEW_YEAR_LEFT_HANGING: ReadonlyArray<{
  kind: NewYearCharmKey;
  cordPx: number;
  delay: string;
}> = [
  { kind: "lantern", cordPx: 10, delay: "0s" },
  { kind: "bokjumeoni", cordPx: 16, delay: "0.8s" },
  { kind: "plum", cordPx: 8, delay: "1.5s" },
  { kind: "sunrise", cordPx: 14, delay: "0.3s" },
];

const NEW_YEAR_RIGHT_HANGING: ReadonlyArray<{
  kind: NewYearCharmKey;
  cordPx: number;
  delay: string;
}> = [
  { kind: "kite", cordPx: 12, delay: "0.6s" },
  { kind: "coin", cordPx: 7, delay: "1.3s" },
  { kind: "firework", cordPx: 15, delay: "2.0s" },
  { kind: "lantern", cordPx: 9, delay: "0.2s" },
];

const NEW_YEAR_SUBNAV_LEFT: readonly NewYearCharmKey[] = [
  "bokjumeoni",
  "lantern",
  "plum",
];

const NEW_YEAR_SUBNAV_RIGHT: readonly NewYearCharmKey[] = [
  "sunrise",
  "kite",
  "coin",
];

/**
 * 2행 서브 내비 중앙: 한국 전통 참 + '[丁未] 2027 붉은 양의 해' 화려한 인장 배너
 */
export function NewYearHeaderSeal() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none hidden lg:inline-flex items-center gap-2.5 shrink-0 select-none"
    >
      <span className="hidden 2xl:inline-flex items-center gap-1.5">
        {NEW_YEAR_SUBNAV_LEFT.map((kind, idx) => (
          <span
            key={`ny-sub-l-${kind}`}
            className="hb-subnav-charm inline-flex items-center justify-center drop-shadow-sm"
            style={{ animationDelay: `${idx * 0.3}s` }}
          >
            <NewYearCharmSvg kind={kind} size={18} />
          </span>
        ))}
      </span>
      <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-2.5 py-0.5 backdrop-blur-sm">
        <ChristmasSparkleIcon className="h-3 w-3 shrink-0" />
        <NewYearStampSeal size={21} />
        <span className="hb-newyear-gold-text text-hb-xs font-semibold tracking-[0.08em] whitespace-nowrap">
          2027 붉은 양의 해
        </span>
        <ChristmasSparkleIcon className="h-3 w-3 shrink-0" />
      </span>
      <span className="hidden 2xl:inline-flex items-center gap-1.5">
        {NEW_YEAR_SUBNAV_RIGHT.map((kind, idx) => (
          <span
            key={`ny-sub-r-${kind}`}
            className="hb-subnav-charm inline-flex items-center justify-center drop-shadow-sm"
            style={{ animationDelay: `${(idx + 3) * 0.3}s` }}
          >
            <NewYearCharmSvg kind={kind} size={18} />
          </span>
        ))}
      </span>
    </div>
  );
}

/**
 * 히어로 우상단 플로팅 '2027 정미년 붉은 양의 해' 옻칠 유리 메달리온
 */
export function NewYearHeroMedallion() {
  const theme = useHolidaySeasonTheme();
  if (theme !== "new-year") return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none hidden sm:block absolute inset-x-0 top-5 lg:top-7 z-20"
    >
      <div className="hb-container flex justify-end">
        <div className="hb-newyear-medallion inline-flex items-center gap-3 rounded-full pl-3 pr-4 py-1.5">
          <StandingRedSheepSvg width={40} height={34} className="shrink-0" />
          <div className="flex flex-col leading-tight">
            <span className="inline-flex items-center gap-1.5">
              <NewYearStampSeal size={17} />
              <span className="hb-newyear-gold-text text-hb-xs font-bold tracking-[0.06em]">
                2027 붉은 양의 해
              </span>
            </span>
            <span className="mt-0.5 text-hb-xs font-medium text-white/85 whitespace-nowrap">
              새해 복 많이 받으세요
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════
   크리스마스 전용 헤더 미니 일러스트 참 SVG 10종 (12/31까지)
   ════════════════════════════════════════════════════════════ */

type ChristmasCharmKey =
  | "tree"
  | "snowman"
  | "bell"
  | "gift"
  | "ribbon"
  | "cookie"
  | "house"
  | "santa"
  | "cake"
  | "tangerine";

function ChristmasCharmSvg({
  kind,
  size = 22,
}: {
  kind: ChristmasCharmKey;
  size?: number;
}) {
  switch (kind) {
    case "tree":
      return (
        <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true">
          <rect x="12" y="21.5" width="4" height="4" rx="0.8" fill="#92400E" />
          <path d="M14 5.5L6.5 15H21.5L14 5.5Z" fill="#16A34A" />
          <path d="M14 10.2L5 22H23L14 10.2Z" fill="#15803D" />
          <path d="M14 5.5L8.2 13H19.8L14 5.5Z" fill="#22C55E" />
          <path
            d="M14 1.8L14.9 4.1L17.3 4.3L15.4 5.9L16 8.2L14 6.9L12 8.2L12.6 5.9L10.7 4.3L13.1 4.1L14 1.8Z"
            fill="#FACC15"
          />
          <circle cx="11.2" cy="14.2" r="1.3" fill="#EF4444" />
          <circle cx="16.8" cy="15.4" r="1.2" fill="#FDE047" />
          <circle cx="13.8" cy="18.8" r="1.3" fill="#38BDF8" />
          <circle cx="18.2" cy="19.6" r="1.2" fill="#F87171" />
          <circle cx="9.6" cy="19.6" r="1.1" fill="#FDE047" />
        </svg>
      );
    case "snowman":
      return (
        <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true">
          <circle cx="14" cy="19.2" r="6.3" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="0.9" />
          <circle cx="14" cy="10.4" r="4.5" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="0.9" />
          <rect x="10.4" y="4.2" width="7.2" height="2.6" rx="0.8" fill="#1E293B" />
          <rect x="9" y="6.2" width="10" height="1.4" rx="0.7" fill="#DC2626" />
          <circle cx="12.4" cy="9.9" r="0.8" fill="#1E293B" />
          <circle cx="15.6" cy="9.9" r="0.8" fill="#1E293B" />
          <path d="M14 10.9L17.4 11.7L14 12.5V10.9Z" fill="#F97316" />
          <rect x="9.6" y="13.8" width="8.8" height="2.3" rx="1.1" fill="#DC2626" />
          <rect x="15.4" y="15.4" width="2.1" height="4.2" rx="1" fill="#B91C1C" />
          <circle cx="14" cy="18.5" r="0.85" fill="#334155" />
          <circle cx="14" cy="21.4" r="0.85" fill="#334155" />
        </svg>
      );
    case "bell":
      return (
        <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true">
          <circle cx="14" cy="22.4" r="2.2" fill="#B45309" />
          <path
            d="M14 6C9.8 6 7.5 9.2 7.5 13.6V17.4L5.6 20.2C5.2 20.8 5.6 21.6 6.4 21.6H21.6C22.4 21.6 22.8 20.8 22.4 20.2L20.5 17.4V13.6C20.5 9.2 18.2 6 14 6Z"
            fill="#FACC15"
            stroke="#CA8A04"
            strokeWidth="0.9"
          />
          <path d="M10.4 10.4C9.8 11.8 9.6 13.6 9.6 15.8" stroke="#FEF9C3" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M9.6 6.8C9.6 5.2 11.6 4.4 13.4 6.2C15.2 4.4 17.4 5.2 17.4 6.8C17.4 8 15.4 8.2 14 7.3C12.6 8.2 9.6 8 9.6 6.8Z" fill="#DC2626" />
          <circle cx="14" cy="6.6" r="1.2" fill="#EF4444" />
        </svg>
      );
    case "gift":
      return (
        <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true">
          <rect x="5.5" y="11" width="17" height="13" rx="2" fill="#DC2626" />
          <rect x="4.5" y="8.2" width="19" height="4.2" rx="1.2" fill="#EF4444" />
          <rect x="12.4" y="8.2" width="3.2" height="15.8" fill="#FACC15" />
          <rect x="5.5" y="16" width="17" height="2.8" fill="#FACC15" />
          <path
            d="M14 8.2C11.4 8.2 9.2 6.8 9.6 5C10 3.4 12.6 4.4 14 7.2C15.4 4.4 18 3.4 18.4 5C18.8 6.8 16.6 8.2 14 8.2Z"
            fill="#FDE047"
            stroke="#CA8A04"
            strokeWidth="0.7"
          />
        </svg>
      );
    case "ribbon":
      return (
        <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true">
          <path d="M12.5 14.5L7.2 23.2L10.6 22.2L13.5 16.2L12.5 14.5Z" fill="#B91C1C" />
          <path d="M15.5 14.5L20.8 23.2L17.4 22.2L14.5 16.2L15.5 14.5Z" fill="#B91C1C" />
          <path
            d="M13.6 13.5C9.4 15.8 5 14.2 5.2 10.6C5.4 7.4 9.6 6.8 13.6 11.4V13.5Z"
            fill="#EF4444"
            stroke="#991B1B"
            strokeWidth="0.8"
          />
          <path
            d="M14.4 13.5C18.6 15.8 23 14.2 22.8 10.6C22.6 7.4 18.4 6.8 14.4 11.4V13.5Z"
            fill="#EF4444"
            stroke="#991B1B"
            strokeWidth="0.8"
          />
          <circle cx="14" cy="12.5" r="2.7" fill="#FACC15" stroke="#B45309" strokeWidth="0.8" />
        </svg>
      );
    case "cookie":
      return (
        <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true">
          <circle cx="14" cy="8.4" r="4.2" fill="#C2783B" stroke="#92400E" strokeWidth="0.8" />
          <path
            d="M7.2 14.2C6 14.2 5.4 15.8 6.6 16.5L10.2 17.5L9.2 23.4C9 24.4 10.4 25 11.2 24.3L14 21.4L16.8 24.3C17.6 25 19 24.4 18.8 23.4L17.8 17.5L21.4 16.5C22.6 15.8 22 14.2 20.8 14.2H17.2C16.8 13 15.6 12.2 14 12.2C12.4 12.2 11.2 13 10.8 14.2H7.2Z"
            fill="#C2783B"
            stroke="#92400E"
            strokeWidth="0.8"
          />
          <circle cx="12.5" cy="7.8" r="0.75" fill="#FFFFFF" />
          <circle cx="15.5" cy="7.8" r="0.75" fill="#FFFFFF" />
          <path d="M12.3 9.9C13.2 10.8 14.8 10.8 15.7 9.9" stroke="#FFFFFF" strokeWidth="1" strokeLinecap="round" />
          <circle cx="14" cy="15.6" r="1.1" fill="#EF4444" />
          <circle cx="14" cy="18.6" r="1.1" fill="#22C55E" />
        </svg>
      );
    case "house":
      return (
        <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true">
          <rect x="7" y="13" width="14" height="11" rx="1.2" fill="#B45309" />
          <path d="M4.5 14L14 5.5L23.5 14H4.5Z" fill="#DC2626" />
          <path
            d="M4.2 13.6L14 4.8L23.8 13.6C22.5 14.8 20.8 14.5 19.6 13.4C18.3 14.5 16.2 14.4 15 13.2L14 12.3L13 13.2C11.8 14.4 9.7 14.5 8.4 13.4C7.2 14.5 5.5 14.8 4.2 13.6Z"
            fill="#FFFFFF"
            stroke="#CBD5E1"
            strokeWidth="0.7"
          />
          <rect x="9.2" y="16" width="3.8" height="3.8" rx="0.6" fill="#FDE047" />
          <rect x="15.2" y="17.5" width="3.6" height="6.5" rx="0.8" fill="#7F1D1D" />
          <circle cx="17.8" cy="20.8" r="0.55" fill="#FACC15" />
        </svg>
      );
    case "santa":
      return (
        <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true">
          <path d="M6.8 12.2C7.8 6.4 13.2 4.2 19.8 6.8C21.2 7.4 22.2 9 22 10.6L19.8 12.2H6.8Z" fill="#DC2626" />
          <circle cx="22.4" cy="11.2" r="2.1" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="0.7" />
          <circle cx="14" cy="15.6" r="5.6" fill="#FDBA74" />
          <path
            d="M8.2 16.4C8.4 21.4 11 24.4 14 24.4C17 24.4 19.6 21.4 19.8 16.4C17.8 17.6 15.8 17.2 14 18C12.2 17.2 10.2 17.6 8.2 16.4Z"
            fill="#FFFFFF"
            stroke="#CBD5E1"
            strokeWidth="0.7"
          />
          <rect x="6.8" y="10.8" width="14.4" height="3.2" rx="1.6" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="0.7" />
          <circle cx="12.1" cy="15.3" r="0.8" fill="#1E293B" />
          <circle cx="15.9" cy="15.3" r="0.8" fill="#1E293B" />
          <circle cx="14" cy="16.8" r="1.1" fill="#EF4444" />
        </svg>
      );
    case "cake":
      return (
        <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true">
          <rect x="5.5" y="13.5" width="17" height="10" rx="2" fill="#FFFBEB" stroke="#E5E7EB" strokeWidth="0.8" />
          <rect x="5.5" y="17.8" width="17" height="2.4" fill="#FCA5A5" />
          <path
            d="M5.5 14.5C5.5 12.4 7 11.4 9 11.4H19C21 11.4 22.5 12.4 22.5 14.5C21.2 15.5 19.8 15.3 18.8 14.2C17.7 15.6 15.7 15.6 14.6 14.3C13.4 15.6 11.4 15.6 10.3 14.2C9.2 15.3 6.8 15.5 5.5 14.5Z"
            fill="#FFFFFF"
          />
          <path d="M14 5.8C12 5.8 11 7.6 11.4 9.6C11.8 11.2 16.2 11.2 16.6 9.6C17 7.6 16 5.8 14 5.8Z" fill="#EF4444" />
          <path d="M11.6 6.8C12.5 5.6 13.5 5.5 14 6.4C14.5 5.5 15.6 5.6 16.4 6.8" stroke="#16A34A" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      );
    case "tangerine":
    default:
      return (
        <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true">
          <ellipse cx="14" cy="16.2" rx="7.6" ry="6.8" fill="#F97316" stroke="#EA580C" strokeWidth="0.8" />
          <path d="M9.6 14.2C10.2 12.4 11.6 11.4 13.2 11.2" stroke="#FED7AA" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M14 9.4V7.2" stroke="#78350F" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M14.2 8.4C15.8 6.4 19 6.6 19.6 8.4C17.8 9.8 15.6 9.6 14.2 8.4Z" fill="#22C55E" />
        </svg>
      );
  }
}

const CHRISTMAS_LEFT_HANGING: ReadonlyArray<{
  kind: ChristmasCharmKey;
  cordPx: number;
  delay: string;
}> = [
  { kind: "tree", cordPx: 10, delay: "0s" },
  { kind: "snowman", cordPx: 16, delay: "0.9s" },
  { kind: "bell", cordPx: 8, delay: "1.7s" },
  { kind: "ribbon", cordPx: 14, delay: "0.4s" },
];

const CHRISTMAS_RIGHT_HANGING: ReadonlyArray<{
  kind: ChristmasCharmKey;
  cordPx: number;
  delay: string;
}> = [
  { kind: "gift", cordPx: 12, delay: "0.6s" },
  { kind: "house", cordPx: 7, delay: "1.4s" },
  { kind: "cookie", cordPx: 15, delay: "2.1s" },
  { kind: "tangerine", cordPx: 9, delay: "0.2s" },
];

const CHRISTMAS_SUBNAV_CHARMS: readonly ChristmasCharmKey[] = [
  "cake",
  "santa",
  "tree",
  "gift",
  "bell",
  "cookie",
  "snowman",
  "tangerine",
];

/**
 * 1행 매달린 오너먼트: 크리스마스 참 또는 2027 신년 한국 전통 오너먼트 렌더링
 */
export function ChristmasHeaderOrnaments({
  side,
}: {
  side: "left" | "right";
}) {
  const theme = useHolidaySeasonTheme();
  if (theme === "none") return null;

  if (theme === "new-year") {
    const nyList =
      side === "left" ? NEW_YEAR_LEFT_HANGING : NEW_YEAR_RIGHT_HANGING;
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none hidden lg:flex self-start items-start gap-2.5 xl:gap-3.5 shrink-0 select-none"
      >
        {nyList.map((item, idx) => (
          <span
            key={`ny-${side}-${item.kind}-${idx}`}
            className={`hb-ornament-drop flex-col items-center ${
              idx >= 2 ? "hidden xl:flex" : "flex"
            }`}
            style={{ animationDelay: item.delay }}
          >
            <span
              className="hb-newyear-cord block w-px"
              style={{ height: item.cordPx }}
            />
            <span className="-mt-0.5 block drop-shadow-sm">
              <NewYearCharmSvg kind={item.kind} size={23} />
            </span>
          </span>
        ))}
      </div>
    );
  }

  const list =
    side === "left" ? CHRISTMAS_LEFT_HANGING : CHRISTMAS_RIGHT_HANGING;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none hidden lg:flex self-start items-start gap-2.5 xl:gap-3.5 shrink-0 select-none"
    >
      {list.map((item, idx) => (
        <span
          key={`xmas-${side}-${item.kind}-${idx}`}
          className={`hb-ornament-drop flex-col items-center ${
            idx >= 2 ? "hidden xl:flex" : "flex"
          }`}
          style={{ animationDelay: item.delay }}
        >
          <span
            className="block w-px bg-white/35"
            style={{ height: item.cordPx }}
          />
          <span className="-mt-0.5 block drop-shadow-sm">
            <ChristmasCharmSvg kind={item.kind} size={22} />
          </span>
        </span>
      ))}
    </div>
  );
}

/**
 * 2행 중앙: 크리스마스는 미니 참 라인, 신년은 정갈한 '丁未 2027 붉은 양의 해' 낙관 인장
 */
export function ChristmasSubnavCharms() {
  const theme = useHolidaySeasonTheme();
  if (theme === "none") return null;

  if (theme === "new-year") {
    return <NewYearHeaderSeal />;
  }

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none hidden 2xl:flex items-center gap-2 shrink-0 select-none opacity-95"
    >
      {CHRISTMAS_SUBNAV_CHARMS.map((kind, idx) => (
        <span
          key={`xmas-sub-${kind}-${idx}`}
          className="hb-subnav-charm inline-flex items-center justify-center drop-shadow-sm"
          style={{ animationDelay: `${idx * 0.35}s` }}
        >
          <ChristmasCharmSvg kind={kind} size={19} />
        </span>
      ))}
    </div>
  );
}
