// 파일 경로: components/showroom/directions-vector-svg.tsx
"use client";

import React, { useId } from "react";
import { STORE } from "../../lib/site";
import type { DirectionRouteId } from "../../lib/store-directions";

export interface DirectionsVectorSvgProps {
  activeRoute: DirectionRouteId;
  highlightedStep?: number | null;
  onSelectStep?: (stepIndex: number) => void;
  svgRef?: React.RefObject<SVGSVGElement | null>;
  className?: string;
}

const MAP_FONT =
  '"Pretendard Variable", Pretendard, -apple-system, BlinkMacSystemFont, system-ui, sans-serif';

/**
 * 한밭중고전자 오프라인 매장(대전광역시 중구 대전천서로 691-62 · 중촌동 144)
 * 고정밀 웨이파인딩 약도 SVG (viewBox 760×390)
 * - 1:1 픽셀 밀도에 가까운 760×390 좌표계 + 텍스트 필터 배제로 자글거림 없이 또렷한 글꼴 유지
 * - 중촌주공2단지·주공하나마트·4.5m 철교·중촌사회복지관·백제타운·호남선 철로·중촌고가교·대전천 실제 지형 반영
 */
export function DirectionsVectorSvg({
  activeRoute,
  highlightedStep = null,
  onSelectStep,
  svgRef,
  className = "w-full h-auto block",
}: DirectionsVectorSvgProps) {
  const uid = useId().replace(/:/g, "");
  const arrowId = `hb-dir-arrow-${uid}`;
  const arrowGradId = `hb-dir-arrow-grad-${uid}`;
  const routeGradId = `hb-route-grad-${uid}`;
  const riverGradId = `hb-river-grad-${uid}`;

  const isNorth = activeRoute === "north";
  const isSouth = activeRoute === "south";
  const isAll = activeRoute === "all";

  const interactive = typeof onSelectStep === "function";

  const renderStepNode = (
    stepIndex: number,
    cx: number,
    cy: number,
    label: string,
    accentFill: string,
    ariaTitle: string
  ) => {
    const isHot = highlightedStep === stepIndex;
    return (
      <g
        key={label}
        role={interactive ? "button" : undefined}
        tabIndex={interactive ? 0 : undefined}
        aria-label={
          interactive
            ? `STEP ${label} 현장 사진 크게 보기: ${ariaTitle}`
            : undefined
        }
        onClick={
          interactive
            ? (e) => {
                e.stopPropagation();
                onSelectStep(stepIndex);
              }
            : undefined
        }
        onKeyDown={
          interactive
            ? (e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  e.stopPropagation();
                  onSelectStep(stepIndex);
                }
              }
            : undefined
        }
        className={
          interactive
            ? "cursor-pointer focus:outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-hb-orange focus-visible:outline-offset-2"
            : undefined
        }
      >
        {isHot && (
          <circle
            cx={cx}
            cy={cy}
            r={23}
            fill={accentFill}
            fillOpacity={0.2}
          />
        )}
        {/* 벡터 드롭 섀도 (텍스트와 분리하여 래스터 흐림 방지) */}
        <circle cx={cx} cy={cy + 2} r={isHot ? 15.5 : 14} fill="#0F172A" fillOpacity={0.18} />
        <circle
          cx={cx}
          cy={cy}
          r={isHot ? 15.5 : 14}
          fill={accentFill}
          stroke="#FFFFFF"
          strokeWidth={2.8}
        />
        <text
          x={cx}
          y={cy + 4.5}
          textAnchor="middle"
          fill="#FFFFFF"
          fontFamily={MAP_FONT}
          fontSize="12"
          fontWeight="800"
        >
          {label}
        </text>
      </g>
    );
  };

  return (
    <svg
      ref={svgRef}
      xmlns="http://www.w3.org/2000/svg"
      xmlnsXlink="http://www.w3.org/1999/xlink"
      viewBox="0 0 760 390"
      textRendering="geometricPrecision"
      role="img"
      aria-label={`${STORE.name} 오시는 길 약도 — 대전천서로 주공하나마트 옆 골목 끝까지 직진, 중촌고가교 밑 (${STORE.roadAddress})`}
      className={className}
    >
      <defs>
        <linearGradient id={routeGradId} x1="100%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#38BDF8" />
          <stop offset="48%" stopColor="#2563EB" />
          <stop offset="100%" stopColor="#1E40AF" />
        </linearGradient>

        <linearGradient id={arrowGradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#3B82F6" />
          <stop offset="100%" stopColor="#1D4ED8" />
        </linearGradient>

        <linearGradient id={riverGradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#CBE5FB" />
          <stop offset="100%" stopColor="#B9DCF8" />
        </linearGradient>

        <marker
          id={arrowId}
          viewBox="0 0 18 18"
          refX="11.2"
          refY="9"
          markerWidth="7.4"
          markerHeight="7.4"
          orient="auto-start-reverse"
        >
          {/* 입체 날개형 내비게이션 화살촉 + 화이트 케이싱 + 글로시 내부 쉐브론 */}
          <path
            d="M 2.2 2.4 L 15.8 9 L 2.2 15.6 L 5.6 9 Z"
            fill={`url(#${arrowGradId})`}
            stroke="#FFFFFF"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <path
            d="M 5.4 5.5 L 11.4 9 L 5.4 12.5"
            fill="none"
            stroke="#E0F2FE"
            strokeWidth="1.25"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </marker>
      </defs>

      {/* 1. 밝은 지도 바탕 */}
      <rect x="0" y="0" width="760" height="390" fill="#F4F3EE" />

      {/* 2. 녹지 · 하천 · 지형 블록 */}
      <g>
        {/* 좌하단 녹지 / 고가교 주변 완충 녹지 */}
        <path
          d="M 0 156 Q 74 196, 148 258 L 96 390 L 0 390 Z"
          fill="#E4EFE5"
        />
        {/* 하단 무릉어린이공원 녹지 */}
        <rect
          x="456"
          y="336"
          width="88"
          height="42"
          rx="10"
          fill="#DCECDC"
          stroke="#C5DFC6"
          strokeWidth="1"
        />

        {/* 대전천 수변 공원 띠 */}
        <path
          d="M 596 0 L 638 176 L 690 390 L 760 390 L 760 0 Z"
          fill="#EBF2E9"
        />
        {/* 대전천 본류 */}
        <path
          d="M 612 0 L 656 176 L 708 390 L 750 390 L 698 176 L 654 0 Z"
          fill={`url(#${riverGradId})`}
        />
        {/* 대전천 잔물결 보조선 */}
        <path
          d="M 636 28 L 674 176 L 722 368"
          fill="none"
          stroke="#FFFFFF"
          strokeOpacity="0.45"
          strokeWidth="1.5"
          strokeDasharray="10 14"
        />

        {/* 주거·상가 단지 구획(블록) */}
        {/* 중촌주공2단지 구획 */}
        <polygon
          points="330,44 504,18 538,144 362,188"
          fill="#ECE9E0"
          stroke="#E0DDD2"
          strokeWidth="1"
        />
        {/* 중촌주공 아파트 건물 풋프린트 */}
        <g fill="#E1DDD2" stroke="#D1CCC0" strokeWidth="0.9">
          <rect x="356" y="64" width="66" height="16" rx="3" transform="rotate(-12 389 72)" />
          <rect x="436" y="48" width="58" height="16" rx="3" transform="rotate(-12 465 56)" />
          <rect x="372" y="96" width="74" height="16" rx="3" transform="rotate(-12 409 104)" />
          <rect x="386" y="130" width="64" height="16" rx="3" transform="rotate(-12 418 138)" />
        </g>

        {/* 좌상단 중촌역 푸르지오/주거 블록 */}
        <polygon
          points="24,18 232,18 202,124 24,84"
          fill="#ECE9E0"
          stroke="#E0DDD2"
          strokeWidth="1"
        />
        <g fill="#E1DDD2" stroke="#D1CCC0" strokeWidth="0.9">
          <rect x="52" y="34" width="58" height="14" rx="3" />
          <rect x="122" y="34" width="68" height="14" rx="3" />
          <rect x="64" y="58" width="66" height="14" rx="3" />
        </g>

        {/* 백제타운 종합상가 건물 */}
        <rect
          x="266"
          y="186"
          width="66"
          height="32"
          rx="5"
          fill="#E5E1D6"
          stroke="#CFCAC0"
          strokeWidth="1"
          transform="rotate(-15 299 202)"
        />

        {/* 중촌사회복지관 건물 */}
        <rect
          x="398"
          y="162"
          width="68"
          height="28"
          rx="5"
          fill="#DFE7F0"
          stroke="#BDCBDC"
          strokeWidth="1"
          transform="rotate(-15 432 176)"
        />

        {/* 주공하나마트 진입 코너 랜드마크 건물 (앰버 강조) */}
        <rect
          x="484"
          y="138"
          width="58"
          height="32"
          rx="6"
          fill="#FDE68A"
          stroke="#D97706"
          strokeWidth="1.4"
          transform="rotate(-15 513 154)"
        />
        <circle cx="513" cy="154" r="3" fill="#B45309" />
      </g>

      {/* 3. 호남선 철로 (4.5m 철교로 연결되는 실제 철길) */}
      <g fill="none">
        <path
          d="M 278 0 L 210 218 L 154 390"
          stroke="#CBD5E1"
          strokeWidth="6"
        />
        <path
          d="M 278 0 L 210 218 L 154 390"
          stroke="#94A3B8"
          strokeWidth="2.2"
        />
        <path
          d="M 278 0 L 210 218 L 154 390"
          stroke="#64748B"
          strokeWidth="5"
          strokeDasharray="2 7"
        />
      </g>

      {/* 4. 도로망 (대전천서로 · 한남로 · 진입 골목 · 어덕마을로 · 중촌고가교) */}
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        {/* 도로 외곽선 */}
        <g stroke="#D9D5CA">
          {/* 대전천서로 */}
          <path d="M 518 0 L 542 74 L 570 184 L 622 390" strokeWidth="30" />
          {/* 한남로 연결 */}
          <path d="M 710 0 L 542 74 L 478 102" strokeWidth="22" />
          {/* 진입 골목길 (주공하나마트 옆 → 매장) */}
          <path d="M 570 184 L 246 276" strokeWidth="22" />
          {/* 어덕마을로 (골목 남측 보조도로) */}
          <path d="M 588 260 L 348 326" strokeWidth="14" />
        </g>

        {/* 도로 노면 */}
        <g stroke="#FFFFFF">
          <path d="M 518 0 L 542 74 L 570 184 L 622 390" strokeWidth="26" />
          <path d="M 710 0 L 542 74 L 478 102" strokeWidth="18" />
          <path d="M 570 184 L 246 276" strokeWidth="18" />
          <path d="M 588 260 L 348 326" strokeWidth="11" />
        </g>

        {/* 대전천서로 중앙 점선 */}
        <path
          d="M 518 6 L 542 74 L 570 184 L 622 384"
          stroke="#CBD5E1"
          strokeWidth="1.4"
          strokeDasharray="7 7"
        />
        {/* 한남로 교량 중앙선 */}
        <path
          d="M 704 2 L 546 72"
          stroke="#CBD5E1"
          strokeWidth="1.2"
          strokeDasharray="6 6"
        />

        {/* 4.5m 철교 구조물 (대전천서로 위 횡단 철교) */}
        <g strokeLinecap="butt">
          <path d="M 548 206 L 604 190" stroke="#64748B" strokeWidth="10" />
          <path d="M 548 206 L 604 190" stroke="#E2E8F0" strokeWidth="5.5" />
          <path
            d="M 550 205 L 602 191"
            stroke="#94A3B8"
            strokeWidth="1.4"
            strokeDasharray="4 4"
          />
        </g>

        {/* 중촌고가교 (초록 고가 — 그림자 + 시그니처 딥그린 거더 + 도로면) */}
        <g strokeLinecap="butt">
          <path
            d="M -10 118 Q 134 176, 224 274 T 330 400"
            stroke="#0F172A"
            strokeOpacity="0.1"
            strokeWidth="30"
            transform="translate(0 5)"
          />
          <path
            d="M -10 118 Q 134 176, 224 274 T 330 400"
            stroke="#1E6B47"
            strokeWidth="26"
          />
          <path
            d="M -10 118 Q 134 176, 224 274 T 330 400"
            stroke="#F8FAF8"
            strokeWidth="19"
          />
          <path
            d="M -10 118 Q 134 176, 224 274 T 330 400"
            stroke="#A7C4B5"
            strokeWidth="1.3"
            strokeDasharray="8 8"
          />
        </g>
      </g>

      {/* 5. 매장 건축물(1·2층) 풋프린트 */}
      <g>
        {/* 건물 그림자 */}
        <rect
          x="219"
          y="233"
          width="48"
          height="32"
          rx="5"
          fill="#0F172A"
          fillOpacity="0.14"
          transform="rotate(-15 243 249)"
        />
        {/* 1·2층 직영 전시장 본체 */}
        <rect
          x="217"
          y="230"
          width="48"
          height="32"
          rx="5"
          fill="#FFFFFF"
          stroke="#1E293B"
          strokeWidth="2"
          transform="rotate(-15 241 246)"
        />
        {/* 파란 간판 띠 */}
        <rect
          x="220"
          y="233"
          width="42"
          height="7"
          rx="2"
          fill="#1B64DA"
          transform="rotate(-15 241 246)"
        />
        {/* 주황 포인트 스트라이프 */}
        <rect
          x="220"
          y="243"
          width="42"
          height="3.5"
          rx="1.5"
          fill="#EA580C"
          transform="rotate(-15 241 246)"
        />
      </g>

      {/* 6. 주행 동선 (입체 내비게이션 리본 + 끊임없는 방향 광류 · 광선 스윕 애니메이션) */}
      <g
        key={`route-${activeRoute}`}
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {isAll && (
          <>
            {/* 부드러운 코발트 글로우 그림자 */}
            <path
              d="M 570 184 L 296 262"
              stroke="#1D4ED8"
              strokeOpacity="0.16"
              strokeWidth="18"
            />
            {/* 화이트 케이싱 */}
            <path d="M 570 184 L 296 262" stroke="#FFFFFF" strokeWidth="14" />
            {/* 코발트-스카이 그라데이션 본선 + 날개형 화살촉 */}
            <path
              d="M 570 184 L 296 262"
              stroke={`url(#${routeGradId})`}
              strokeWidth="8.5"
              pathLength={1}
              className="hb-route-draw"
              markerEnd={`url(#${arrowId})`}
            />
            {/* 끊임없이 흐르는 스카이 광선 스윕 */}
            <path
              d="M 570 184 L 306 259"
              stroke="#BAE6FD"
              strokeWidth="5.2"
              pathLength={1}
              className="hb-route-beam"
            />
            {/* 끊임없이 흐르는 화이트 진행 방향 대시 스트림 */}
            <path
              d="M 570 184 L 306 259"
              stroke="#FFFFFF"
              strokeOpacity="0.9"
              strokeWidth="2.6"
              className="hb-route-stream"
            />
            {/* 화살촉 도착 지점 잔잔한 리플 펄스 */}
            <circle
              cx="296"
              cy="262"
              r="11"
              fill="#3B82F6"
              className="hb-route-tip-pulse"
            />
          </>
        )}

        {isNorth && (
          <>
            <path
              d="M 678 14 L 552 69 Q 542 74 545 86 L 566 171 Q 570 184 556 188 L 296 262"
              stroke="#1D4ED8"
              strokeOpacity="0.16"
              strokeWidth="18"
            />
            <path
              d="M 678 14 L 552 69 Q 542 74 545 86 L 566 171 Q 570 184 556 188 L 296 262"
              stroke="#FFFFFF"
              strokeWidth="14"
            />
            <path
              d="M 678 14 L 552 69 Q 542 74 545 86 L 566 171 Q 570 184 556 188 L 296 262"
              stroke={`url(#${routeGradId})`}
              strokeWidth="8.5"
              pathLength={1}
              className="hb-route-draw"
              markerEnd={`url(#${arrowId})`}
            />
            <path
              d="M 678 14 L 552 69 Q 542 74 545 86 L 566 171 Q 570 184 556 188 L 306 259"
              stroke="#BAE6FD"
              strokeWidth="5.2"
              pathLength={1}
              className="hb-route-beam"
            />
            <path
              d="M 678 14 L 552 69 Q 542 74 545 86 L 566 171 Q 570 184 556 188 L 306 259"
              stroke="#FFFFFF"
              strokeOpacity="0.9"
              strokeWidth="2.6"
              className="hb-route-stream"
            />
            <circle
              cx="296"
              cy="262"
              r="11"
              fill="#3B82F6"
              className="hb-route-tip-pulse"
            />
          </>
        )}

        {isSouth && (
          <>
            {/* 선화동·중앙로 북상(우측 차로) → 중촌지하차도 앞 유턴 → 남행(좌측 차로) → 하나마트 옆 우회전 */}
            <path
              d="M 624 364 L 578 182 L 550 72 L 535 24 C 530 10, 513 12, 517 27 L 534 76 L 560 172 Q 564 185 550 189 L 296 262"
              stroke="#1D4ED8"
              strokeOpacity="0.14"
              strokeWidth="16"
            />
            <path
              d="M 624 364 L 578 182 L 550 72 L 535 24 C 530 10, 513 12, 517 27 L 534 76 L 560 172 Q 564 185 550 189 L 296 262"
              stroke="#FFFFFF"
              strokeWidth="13"
            />
            {/* 북상 접근 구간 (선화동·중앙로 → 중촌지하차도 · 연속 흐름 대시) */}
            <path
              d="M 624 364 L 578 182 L 550 72 L 535 24 C 530 10, 513 12, 517 27"
              stroke="#3B82F6"
              strokeWidth="5.5"
              strokeDasharray="10 6"
              className="hb-route-dash-flow"
            />
            {/* 유턴 후 남행 → 골목 우회전 직진 구간 */}
            <path
              d="M 517 27 L 534 76 L 560 172 Q 564 185 550 189 L 296 262"
              stroke={`url(#${routeGradId})`}
              strokeWidth="8"
              pathLength={1}
              className="hb-route-draw-delayed"
              markerEnd={`url(#${arrowId})`}
            />
            <path
              d="M 517 27 L 534 76 L 560 172 Q 564 185 550 189 L 306 259"
              stroke="#BAE6FD"
              strokeWidth="4.8"
              pathLength={1}
              className="hb-route-beam"
            />
            <path
              d="M 517 27 L 534 76 L 560 172 Q 564 185 550 189 L 306 259"
              stroke="#FFFFFF"
              strokeOpacity="0.9"
              strokeWidth="2.5"
              className="hb-route-stream"
            />
            <circle
              cx="296"
              cy="262"
              r="11"
              fill="#3B82F6"
              className="hb-route-tip-pulse"
            />
            {/* 중촌지하차도 앞 유턴 강조 배지 */}
            <g className="hb-route-badge-pop">
              <rect
                x="356"
                y="10"
                width="144"
                height="24"
                rx="7"
                fill="#1D4ED8"
                stroke="#FFFFFF"
                strokeWidth="2"
              />
              <text
                x="428"
                y="26"
                textAnchor="middle"
                fill="#FFFFFF"
                fontFamily={MAP_FONT}
                fontSize="11"
                fontWeight="800"
              >
                중촌지하차도 앞 유턴 ↺
              </text>
            </g>
          </>
        )}
      </g>

      {/* 7. 지형·도로·랜드마크 라벨 (필터 없음 — 100% 벡터 텍스트 선명도) */}
      <g fontFamily={MAP_FONT} paintOrder="stroke">
        {/* 방면 안내 */}
        <text
          x="622"
          y="24"
          textAnchor="middle"
          fill={isNorth ? "#1D4ED8" : "#64748B"}
          stroke="#F4F3EE"
          strokeWidth="4"
          fontSize="11"
          fontWeight="800"
          transform="rotate(-22 622 24)"
        >
          한남로 · 오정동 {isNorth ? "↓" : "↗"}
        </text>

        {!isSouth && (
          <text
            x="458"
            y="18"
            textAnchor="middle"
            fill="#64748B"
            stroke="#F4F3EE"
            strokeWidth="3.5"
            fontSize="10.5"
            fontWeight="700"
          >
            중촌지하차도 ↑
          </text>
        )}

        <text
          x="616"
          y="379"
          textAnchor="middle"
          fill={isSouth ? "#1D4ED8" : "#64748B"}
          stroke="#F4F3EE"
          strokeWidth="4"
          fontSize="11"
          fontWeight="800"
        >
          선화동 · 중앙로 {isSouth ? "↑" : "↓"}
        </text>

        {/* 도로명 */}
        <text
          x="546"
          y="124"
          textAnchor="middle"
          fill="#475569"
          stroke="#FFFFFF"
          strokeWidth="4"
          fontSize="11"
          fontWeight="800"
          transform="rotate(75 546 124)"
        >
          대전천서로
        </text>

        <text
          x="198"
          y="258"
          textAnchor="middle"
          fill="#1B5E3F"
          stroke="#F8FAF8"
          strokeWidth="4"
          fontSize="11.5"
          fontWeight="800"
          transform="rotate(42 198 258)"
        >
          중촌고가교 (초록 고가)
        </text>

        <text
          x="456"
          y="302"
          textAnchor="middle"
          fill="#64748B"
          stroke="#FFFFFF"
          strokeWidth="3.5"
          fontSize="10.5"
          fontWeight="700"
          transform="rotate(-15 456 302)"
        >
          어덕마을로
        </text>

        <text
          x="258"
          y="52"
          textAnchor="middle"
          fill="#64748B"
          stroke="#F4F3EE"
          strokeWidth="3.5"
          fontSize="10.5"
          fontWeight="700"
          transform="rotate(-72 258 52)"
        >
          호남선 철로
        </text>

        {/* 하천 & 공원 */}
        <text
          x="706"
          y="290"
          textAnchor="middle"
          fill="#3B7EB5"
          fontSize="11.5"
          fontWeight="800"
          letterSpacing="0.14em"
        >
          대전천
        </text>

        <text
          x="500"
          y="361"
          textAnchor="middle"
          fill="#3E7A4B"
          fontSize="10.5"
          fontWeight="700"
        >
          무릉어린이공원
        </text>

        {/* 주변 실제 랜드마크 */}
        <text
          x="426"
          y="84"
          textAnchor="middle"
          fill="#475569"
          stroke="#ECE9E0"
          strokeWidth="3.5"
          fontSize="11.5"
          fontWeight="800"
        >
          중촌주공2단지
        </text>

        <text
          x="428"
          y="179"
          textAnchor="middle"
          fill="#334155"
          stroke="#DFE7F0"
          strokeWidth="3"
          fontSize="10.5"
          fontWeight="800"
        >
          중촌사회복지관
        </text>

        <text
          x="306"
          y="204"
          textAnchor="middle"
          fill="#475569"
          stroke="#E5E1D6"
          strokeWidth="3"
          fontSize="10.5"
          fontWeight="800"
        >
          백제타운 상가
        </text>

        {/* 주공하나마트 + 4.5m 철교 (진입 핵심 지표) */}
        <text
          x="504"
          y="128"
          textAnchor="middle"
          fill="#92400E"
          stroke="#F4F3EE"
          strokeWidth="4"
          fontSize="12"
          fontWeight="900"
        >
          주공하나마트
        </text>

        {/* 4.5m 철교 캡슐 */}
        <rect
          x="588"
          y="205"
          width="66"
          height="21"
          rx="6"
          fill="#FFFFFF"
          stroke="#94A3B8"
          strokeWidth="1.2"
        />
        <text
          x="621"
          y="219.5"
          textAnchor="middle"
          fill="#334155"
          fontSize="10.5"
          fontWeight="800"
        >
          4.5m 철교
        </text>
      </g>

      {/* 8. 핵심 01 · 02 동선 안내 텍스트 */}
      <g fontFamily={MAP_FONT} paintOrder="stroke">
        <text
          x="592"
          y="178"
          fill="#0F172A"
          stroke="#F4F3EE"
          strokeWidth="5"
          fontSize="13.5"
          fontWeight="900"
          letterSpacing="-0.02em"
        >
          하나마트 옆 진입
        </text>
        <text
          x="592"
          y="194"
          fill="#1D4ED8"
          stroke="#F4F3EE"
          strokeWidth="4.5"
          fontSize="11"
          fontWeight="800"
        >
          철교 바로 직전
        </text>

        <text
          x="430"
          y="264"
          textAnchor="middle"
          fill="#1D4ED8"
          stroke="#F4F3EE"
          strokeWidth="5"
          fontSize="13"
          fontWeight="900"
          letterSpacing="-0.02em"
        >
          골목 끝까지 직진 200m (2분)
        </text>
      </g>

      {/* 9. 01 · 02 인터랙티브 핀 */}
      {renderStepNode(
        0,
        570,
        184,
        "01",
        "#2563EB",
        "철교(4.5m) 직전 골목 진입"
      )}
      {renderStepNode(
        1,
        430,
        224,
        "02",
        "#1D4ED8",
        "골목길 끝까지 직진"
      )}

      {/* 10. 히어로 목적지: 03 한밭중고전자 (필터 없는 선명한 벡터 카드) */}
      <g>
        {/* 바닥 하이라이트 링 */}
        <ellipse
          cx="244"
          cy="242"
          rx={highlightedStep === 2 ? "30" : "24"}
          ry={highlightedStep === 2 ? "12" : "9.5"}
          fill="#C84312"
          fillOpacity={highlightedStep === 2 ? "0.22" : "0.14"}
        />

        {/* 03 오렌지 티어드롭 핀 (벡터 그림자 + 선명한 글꼴) */}
        <g
          role={interactive ? "button" : undefined}
          tabIndex={interactive ? 0 : undefined}
          aria-label={
            interactive
              ? "STEP 03 현장 사진 크게 보기: 중촌고가교 밑 매장 도착"
              : undefined
          }
          onClick={
            interactive
              ? (e) => {
                  e.stopPropagation();
                  onSelectStep(2);
                }
              : undefined
          }
          onKeyDown={
            interactive
              ? (e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    e.stopPropagation();
                    onSelectStep(2);
                  }
                }
              : undefined
          }
          className={
            interactive
              ? "cursor-pointer focus:outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-hb-orange focus-visible:outline-offset-2"
              : undefined
          }
        >
          <path
            d="M 244 184 C 230 184, 221 193, 221 206 C 221 222, 244 242, 244 242 C 244 242, 267 222, 267 206 C 267 193, 258 184, 244 184 Z"
            fill="#0F172A"
            fillOpacity="0.18"
            transform="translate(0 3)"
          />
          <path
            d="M 244 184 C 230 184, 221 193, 221 206 C 221 222, 244 242, 244 242 C 244 242, 267 222, 267 206 C 267 193, 258 184, 244 184 Z"
            fill="#C84312"
            stroke="#FFFFFF"
            strokeWidth={highlightedStep === 2 ? "3.2" : "2.6"}
          />
          <text
            x="244"
            y="211"
            textAnchor="middle"
            fill="#FFFFFF"
            fontFamily={MAP_FONT}
            fontSize="13"
            fontWeight="900"
          >
            03
          </text>
        </g>

        {/* 다크 잉크 목적지 카드 — SVG filter 제거로 글꼴 100% 또렷함 */}
        <g>
          {/* 말풍선 꼬리 연결선 */}
          <line
            x1="244"
            y1="168"
            x2="244"
            y2="181"
            stroke="#141A23"
            strokeWidth="2"
            strokeDasharray="2 2"
          />
          {/* 벡터 소프트 그림자 */}
          <rect
            x="154"
            y="114"
            width="180"
            height="54"
            rx="12"
            fill="#0F172A"
            fillOpacity="0.16"
          />
          {/* 카드 본체 */}
          <rect
            x="154"
            y="110"
            width="180"
            height="54"
            rx="12"
            fill="#141A23"
            stroke={highlightedStep === 2 ? "#F97316" : "#1E293B"}
            strokeWidth={highlightedStep === 2 ? "2" : "1.2"}
          />
          <text
            x="244"
            y="133"
            textAnchor="middle"
            fill="#FFFFFF"
            fontFamily={MAP_FONT}
            fontSize="15.5"
            fontWeight="900"
            letterSpacing="-0.02em"
          >
            {STORE.name}
          </text>
          <text
            x="244"
            y="152"
            textAnchor="middle"
            fill="#FDBA74"
            fontFamily={MAP_FONT}
            fontSize="11.5"
            fontWeight="800"
          >
            중촌고가교 바로 밑 · 1·2층
          </text>
        </g>
      </g>
    </svg>
  );
}
