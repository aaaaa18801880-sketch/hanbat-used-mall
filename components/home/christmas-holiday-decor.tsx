// 파일 경로: components/home/christmas-holiday-decor.tsx
"use client";

import React from "react";
import { isChristmasHolidaySeason } from "../../lib/holiday-season";

interface SnowFlakeSpec {
  left: string;
  size: number;
  duration: string;
  delay: string;
  opacity: number;
  kind: "dot" | "crystal";
}

const HERO_SNOWFLAKES: readonly SnowFlakeSpec[] = [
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

const AMBIENT_SNOWFLAKES: readonly SnowFlakeSpec[] = [
  { left: "3%", size: 10, duration: "17s", delay: "-2s", opacity: 0.42, kind: "crystal" },
  { left: "9%", size: 5, duration: "14s", delay: "-6s", opacity: 0.35, kind: "dot" },
  { left: "22%", size: 8, duration: "19s", delay: "-11s", opacity: 0.32, kind: "crystal" },
  { left: "38%", size: 5, duration: "15s", delay: "-4s", opacity: 0.28, kind: "dot" },
  { left: "62%", size: 5, duration: "16s", delay: "-9s", opacity: 0.28, kind: "dot" },
  { left: "78%", size: 9, duration: "18s", delay: "-13s", opacity: 0.34, kind: "crystal" },
  { left: "91%", size: 6, duration: "14.5s", delay: "-5s", opacity: 0.38, kind: "dot" },
  { left: "96%", size: 11, duration: "16.5s", delay: "-8s", opacity: 0.44, kind: "crystal" },
];

const HEADER_SNOWFLAKES: readonly SnowFlakeSpec[] = [
  { left: "3%", size: 9, duration: "5.8s", delay: "-0.8s", opacity: 0.78, kind: "crystal" },
  { left: "10%", size: 4, duration: "4.6s", delay: "-2.1s", opacity: 0.68, kind: "dot" },
  { left: "19%", size: 8, duration: "6.4s", delay: "-3.4s", opacity: 0.74, kind: "crystal" },
  { left: "28%", size: 3.5, duration: "4.9s", delay: "-1.3s", opacity: 0.62, kind: "dot" },
  { left: "36%", size: 10, duration: "6.1s", delay: "-4.2s", opacity: 0.76, kind: "crystal" },
  { left: "45%", size: 4, duration: "5.2s", delay: "-2.7s", opacity: 0.65, kind: "dot" },
  { left: "54%", size: 8, duration: "6.6s", delay: "-0.5s", opacity: 0.72, kind: "crystal" },
  { left: "63%", size: 4, duration: "4.8s", delay: "-3.1s", opacity: 0.66, kind: "dot" },
  { left: "71%", size: 9, duration: "5.9s", delay: "-1.9s", opacity: 0.78, kind: "crystal" },
  { left: "79%", size: 3.5, duration: "5.1s", delay: "-4.5s", opacity: 0.62, kind: "dot" },
  { left: "87%", size: 10, duration: "6.3s", delay: "-2.4s", opacity: 0.75, kind: "crystal" },
  { left: "95%", size: 4.5, duration: "4.7s", delay: "-1.1s", opacity: 0.7, kind: "dot" },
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

/**
 * 히어로 슬라이더 또는 페이지 가장자리에 부드럽게 내리는 순수 CSS 눈꽃 레이어
 */
export function ChristmasSnowfall({
  variant = "hero",
}: {
  variant?: "hero" | "ambient" | "header";
}) {
  if (!isChristmasHolidaySeason()) return null;

  const flakes =
    variant === "header"
      ? HEADER_SNOWFLAKES
      : variant === "hero"
      ? HERO_SNOWFLAKES
      : AMBIENT_SNOWFLAKES;
  const containerClass =
    variant === "header"
      ? "hb-snow-stage pointer-events-none absolute inset-0 z-0 overflow-hidden"
      : variant === "hero"
      ? "hb-snow-stage pointer-events-none absolute inset-0 z-10 overflow-hidden"
      : "hb-snow-stage pointer-events-none fixed inset-0 z-30 overflow-hidden";

  const flakeClass =
    variant === "header"
      ? "hb-snowflake hb-snowflake-header"
      : variant === "hero"
      ? "hb-snowflake hb-snowflake-hero"
      : "hb-snowflake hb-snowflake-ambient";

  return (
    <div aria-hidden="true" className={containerClass}>
      {flakes.map((flake, idx) => (
        <span
          key={`${variant}-${idx}`}
          className={flakeClass}
          style={{
            left: flake.left,
            opacity: flake.opacity,
            animationDuration: flake.duration,
            animationDelay: flake.delay,
          }}
        >
          {flake.kind === "crystal" ? (
            <SnowflakeCrystalSvg size={flake.size} />
          ) : (
            <span
              className="block rounded-full bg-current"
              style={{ width: flake.size, height: flake.size }}
            />
          )}
        </span>
      ))}
    </div>
  );
}

/**
 * 헤더 하단에 은은하게 반짝이는 미니멀 홀리데이 전구 헤어라인 (1월 1일까지 자동 표시)
 */
const GARLAND_BULBS = [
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

export function ChristmasGarlandLights() {
  if (!isChristmasHolidaySeason()) return null;

  return (
    <div
      aria-hidden="true"
      className="hb-christmas-garland pointer-events-none w-full overflow-hidden"
    >
      <div className="hb-container flex items-center justify-between px-4 sm:px-6 lg:px-8 xl:px-10">
        {GARLAND_BULBS.map((bulb, i) => (
          <span
            key={i}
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

/**
 * 섹션 배지/푸터 인사말용 미니멀 크리스마스 리스 · 별 SVG
 */
export function ChristmasSparkleIcon({ className = "h-3.5 w-3.5" }: { className?: string }) {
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

export function ChristmasWreathIcon({ className = "h-5 w-5" }: { className?: string }) {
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
   크리스마스 헤더 전용 미니 일러스트 참 SVG 10종
   (트리·눈사람·종·선물·리본·쿠키·눈덮인 집·산타·케이크·겨울 귤)
   ════════════════════════════════════════════════════════════ */

type CharmKey =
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
  kind: CharmKey;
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

const LEFT_HANGING_CHARMS: ReadonlyArray<{
  kind: CharmKey;
  cordPx: number;
  delay: string;
}> = [
  { kind: "tree", cordPx: 10, delay: "0s" },
  { kind: "snowman", cordPx: 16, delay: "0.9s" },
  { kind: "bell", cordPx: 8, delay: "1.7s" },
  { kind: "ribbon", cordPx: 14, delay: "0.4s" },
];

const RIGHT_HANGING_CHARMS: ReadonlyArray<{
  kind: CharmKey;
  cordPx: number;
  delay: string;
}> = [
  { kind: "gift", cordPx: 12, delay: "0.6s" },
  { kind: "house", cordPx: 7, delay: "1.4s" },
  { kind: "cookie", cordPx: 15, delay: "2.1s" },
  { kind: "tangerine", cordPx: 9, delay: "0.2s" },
];

const SUBNAV_PARADE_CHARMS: readonly CharmKey[] = [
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
 * 1행 파인그린 헤더 좌/우 여백에 금실로 매달린 미니 크리스마스 오너먼트
 */
export function ChristmasHeaderOrnaments({
  side,
}: {
  side: "left" | "right";
}) {
  if (!isChristmasHolidaySeason()) return null;

  const list = side === "left" ? LEFT_HANGING_CHARMS : RIGHT_HANGING_CHARMS;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none hidden lg:flex self-start items-start gap-2.5 xl:gap-3.5 shrink-0 select-none"
    >
      {list.map((item, idx) => (
        <span
          key={`${side}-${item.kind}-${idx}`}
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
 * 2행 크랜베리 서브 내비 중앙 빈 공간에 배치되는 미니 홀리데이 참 라인
 */
export function ChristmasSubnavCharms() {
  if (!isChristmasHolidaySeason()) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none hidden lg:flex items-center gap-1.5 xl:gap-2 shrink-0 select-none opacity-95"
    >
      {SUBNAV_PARADE_CHARMS.map((kind, idx) => (
        <span
          key={`sub-${kind}-${idx}`}
          className={`hb-subnav-charm items-center justify-center drop-shadow-sm ${
            idx >= 4 ? "hidden xl:inline-flex" : "inline-flex"
          }`}
          style={{ animationDelay: `${idx * 0.35}s` }}
        >
          <ChristmasCharmSvg kind={kind} size={19} />
        </span>
      ))}
    </div>
  );
}
