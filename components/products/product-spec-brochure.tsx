// 파일 경로: components/products/product-spec-brochure.tsx
// 시안 B: 테크니컬 치수 · 설치 브로셔 UI (Server Component — 100% 자체 벡터 도해 · 저작권 이슈 제로)
import React from "react";
import Link from "next/link";
import {
  type ApplianceVisualShape,
  type ProductSpecBrochureData,
  type VisualDimensions,
  type VisualEnergyOrCooling,
  type VisualHeadlineMetric,
  type VisualPowerMetric,
} from "../../lib/product-spec-visual";
import { Icon, ICON } from "../../lib/icons";

function formatDimensionHeader(dim: VisualDimensions): string {
  const parts: string[] = [];
  if (dim.widthMm) parts.push(`W ${dim.widthMm.toLocaleString()}`);
  if (dim.depthMm) parts.push(`D ${dim.depthMm.toLocaleString()}`);
  if (dim.heightMm) parts.push(`H ${dim.heightMm.toLocaleString()}`);
  return parts.length > 0 ? `${parts.join(" × ")} mm` : "";
}

function ApplianceBlueprintSvg({
  shape,
  dimensions,
  headline,
  power,
}: {
  shape: ApplianceVisualShape;
  dimensions: VisualDimensions | null;
  headline: VisualHeadlineMetric | null;
  power: VisualPowerMetric | null;
}) {
  const wLabel = dimensions?.widthMm
    ? `폭 ${dimensions.widthMm.toLocaleString()}mm`
    : null;
  const dLabel = dimensions?.depthMm
    ? `깊이 ${dimensions.depthMm.toLocaleString()}mm`
    : null;
  const hLabel = dimensions?.heightMm
    ? `${dimensions.heightMm.toLocaleString()}mm`
    : null;

  const badgeMain = headline?.value ?? power?.voltageLabel ?? "실물 확인";
  const badgeSub =
    power?.watts !== null && power?.watts !== undefined
      ? `${power.watts.toLocaleString()}W`
      : power?.voltageLabel ?? null;

  if (shape === "aircon-stand") {
    return (
      <svg
        viewBox="0 0 340 220"
        className="w-full max-w-[340px] h-auto mx-auto"
        role="img"
        aria-label="스탠드 에어컨 외관 및 규격 도해"
      >
        {/* 좌측 높이 보조선 (치수 있을 때만 숫자 표기) */}
        <line
          x1="82"
          y1="24"
          x2="82"
          y2="184"
          className="stroke-hb-border-strong"
          strokeWidth="1.2"
          strokeDasharray="4 3"
        />
        <line x1="76" y1="24" x2="88" y2="24" className="stroke-hb-text-muted" strokeWidth="1.2" />
        <line x1="76" y1="184" x2="88" y2="184" className="stroke-hb-text-muted" strokeWidth="1.2" />
        <text
          x="72"
          y="108"
          textAnchor="end"
          fontSize={12}
          fontWeight={700}
          className="fill-hb-ink tabular-nums"
        >
          {hLabel ?? "스탠드형"}
        </text>

        {/* 정면 본체 */}
        <rect
          x="114"
          y="24"
          width="68"
          height="160"
          rx="10"
          className="fill-white stroke-hb-ink"
          strokeWidth="1.8"
        />
        <circle
          cx="148"
          cy="58"
          r="17"
          className="fill-hb-orange-subtle stroke-hb-brand"
          strokeWidth="1.8"
        />
        <circle cx="148" cy="58" r="6" className="fill-hb-brand/25" />
        <rect x="133" y="88" width="30" height="10" rx="4" className="fill-hb-border" />
        <line x1="126" y1="124" x2="170" y2="124" className="stroke-hb-border-strong" strokeWidth="1.4" />
        <line x1="126" y1="135" x2="170" y2="135" className="stroke-hb-border-strong" strokeWidth="1.4" />
        <line x1="126" y1="146" x2="170" y2="146" className="stroke-hb-border-strong" strokeWidth="1.4" />
        <line x1="126" y1="157" x2="170" y2="157" className="stroke-hb-border-strong" strokeWidth="1.4" />

        {/* 측면/실외기 안내 */}
        <rect
          x="212"
          y="24"
          width="48"
          height="160"
          rx="8"
          className="fill-hb-warm stroke-hb-border-strong"
          strokeWidth="1.4"
        />
        <text
          x="236"
          y="100"
          textAnchor="middle"
          fontSize={12}
          fontWeight={600}
          className="fill-hb-text-muted"
        >
          측면
        </text>
        <text
          x="236"
          y="118"
          textAnchor="middle"
          fontSize={12}
          fontWeight={700}
          className="fill-hb-ink tabular-nums"
        >
          {badgeMain}
        </text>

        {/* 하단 가로·깊이 표기 */}
        <line
          x1="114"
          y1="196"
          x2="182"
          y2="196"
          className="stroke-hb-border-strong"
          strokeWidth="1.2"
          strokeDasharray="4 3"
        />
        <text
          x="148"
          y="213"
          textAnchor="middle"
          fontSize={12}
          fontWeight={700}
          className="fill-hb-ink tabular-nums"
        >
          {wLabel ?? "실내기 정면"}
        </text>

        <line
          x1="212"
          y1="196"
          x2="260"
          y2="196"
          className="stroke-hb-border-strong"
          strokeWidth="1.2"
          strokeDasharray="4 3"
        />
        <text
          x="236"
          y="213"
          textAnchor="middle"
          fontSize={12}
          fontWeight={600}
          className="fill-hb-text-muted tabular-nums"
        >
          {dLabel ?? badgeSub ?? "실외기 별도"}
        </text>
      </svg>
    );
  }

  if (shape === "aircon-wall") {
    return (
      <svg
        viewBox="0 0 340 220"
        className="w-full max-w-[340px] h-auto mx-auto"
        role="img"
        aria-label="벽걸이 에어컨 외관 및 규격 도해"
      >
        {/* 벽면 상단 설치 라인 */}
        <line
          x1="36"
          y1="38"
          x2="304"
          y2="38"
          className="stroke-hb-border-strong"
          strokeWidth="1.2"
          strokeDasharray="5 4"
        />
        <text
          x="170"
          y="28"
          textAnchor="middle"
          fontSize={12}
          fontWeight={600}
          className="fill-hb-text-muted"
        >
          벽면 상부 설치 · 배관 타공 연결
        </text>

        {/* 좌측 높이 */}
        <line
          x1="56"
          y1="62"
          x2="56"
          y2="132"
          className="stroke-hb-border-strong"
          strokeWidth="1.2"
          strokeDasharray="4 3"
        />
        <text
          x="48"
          y="101"
          textAnchor="end"
          fontSize={12}
          fontWeight={700}
          className="fill-hb-ink tabular-nums"
        >
          {hLabel ?? "높이"}
        </text>

        {/* 벽걸이 본체 */}
        <rect
          x="74"
          y="62"
          width="192"
          height="70"
          rx="12"
          className="fill-white stroke-hb-ink"
          strokeWidth="1.8"
        />
        <line x1="90" y1="112" x2="250" y2="112" className="stroke-hb-brand" strokeWidth="2" />
        <text
          x="170"
          y="96"
          textAnchor="middle"
          fontSize={13}
          fontWeight={700}
          className="fill-hb-ink tabular-nums"
        >
          {badgeMain}
        </text>

        {/* 하향 토출 기류 표시 */}
        <path
          d="M120 142 L112 162 M170 142 L170 166 M220 142 L228 162"
          className="stroke-hb-brand/60"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeDasharray="3 3"
        />

        {/* 하단 가로 치수 */}
        <line
          x1="74"
          y1="190"
          x2="266"
          y2="190"
          className="stroke-hb-border-strong"
          strokeWidth="1.2"
          strokeDasharray="4 3"
        />
        <text
          x="170"
          y="210"
          textAnchor="middle"
          fontSize={12}
          fontWeight={700}
          className="fill-hb-ink tabular-nums"
        >
          {wLabel ? `${wLabel}${dLabel ? ` · ${dLabel}` : ""}` : `벽걸이형${badgeSub ? ` · ${badgeSub}` : ""}`}
        </text>
      </svg>
    );
  }

  if (shape === "aircon-ceiling") {
    return (
      <svg
        viewBox="0 0 340 220"
        className="w-full max-w-[340px] h-auto mx-auto"
        role="img"
        aria-label="천장형 시스템 에어컨 규격 도해"
      >
        <rect
          x="96"
          y="30"
          width="148"
          height="148"
          rx="12"
          className="fill-white stroke-hb-ink"
          strokeWidth="1.8"
        />
        {/* 4방향 토출 슬릿 */}
        <rect x="122" y="42" width="96" height="8" rx="4" className="fill-hb-brand/25 stroke-hb-brand" strokeWidth="1" />
        <rect x="122" y="158" width="96" height="8" rx="4" className="fill-hb-brand/25 stroke-hb-brand" strokeWidth="1" />
        <rect x="108" y="56" width="8" height="96" rx="4" className="fill-hb-brand/25 stroke-hb-brand" strokeWidth="1" />
        <rect x="224" y="56" width="8" height="96" rx="4" className="fill-hb-brand/25 stroke-hb-brand" strokeWidth="1" />
        <rect x="130" y="64" width="80" height="80" rx="6" className="fill-hb-canvas stroke-hb-border-strong" strokeWidth="1.2" />
        <text
          x="170"
          y="108"
          textAnchor="middle"
          fontSize={13}
          fontWeight={700}
          className="fill-hb-ink tabular-nums"
        >
          {badgeMain}
        </text>
        <text
          x="170"
          y="206"
          textAnchor="middle"
          fontSize={12}
          fontWeight={700}
          className="fill-hb-ink tabular-nums"
        >
          {wLabel ? `${wLabel}${dLabel ? ` · ${dLabel}` : ""}` : "천장 매립 · 시스템형"}
        </text>
      </svg>
    );
  }

  if (shape === "fridge-table") {
    return (
      <svg
        viewBox="0 0 340 220"
        className="w-full max-w-[340px] h-auto mx-auto"
        role="img"
        aria-label="테이블 작업대 냉장고 치수 도해"
      >
        {/* 좌측 높이 */}
        <line
          x1="54"
          y1="58"
          x2="54"
          y2="168"
          className="stroke-hb-border-strong"
          strokeWidth="1.2"
          strokeDasharray="4 3"
        />
        <text
          x="46"
          y="116"
          textAnchor="end"
          fontSize={12}
          fontWeight={700}
          className="fill-hb-ink tabular-nums"
        >
          {hLabel ?? "작업대"}
        </text>

        {/* 상판 */}
        <rect x="70" y="58" width="218" height="14" rx="3" className="fill-hb-warm stroke-hb-ink" strokeWidth="1.6" />
        {/* 본체 */}
        <rect x="74" y="72" width="210" height="96" rx="4" className="fill-white stroke-hb-ink" strokeWidth="1.8" />
        {/* 좌측 기계실 */}
        <rect x="80" y="78" width="42" height="84" rx="3" className="fill-hb-canvas stroke-hb-border-strong" strokeWidth="1.2" />
        <line x1="88" y1="98" x2="114" y2="98" className="stroke-hb-border-strong" strokeWidth="1.5" />
        <line x1="88" y1="108" x2="114" y2="108" className="stroke-hb-border-strong" strokeWidth="1.5" />
        <line x1="88" y1="118" x2="114" y2="118" className="stroke-hb-border-strong" strokeWidth="1.5" />
        <text x="101" y="146" textAnchor="middle" fontSize={12} fontWeight={600} className="fill-hb-text-muted">
          기계
        </text>
        {/* 우측 2도어 */}
        <rect x="128" y="78" width="72" height="84" rx="3" className="fill-hb-trust-soft stroke-hb-trust/40" strokeWidth="1.2" />
        <rect x="206" y="78" width="72" height="84" rx="3" className="fill-hb-trust-soft stroke-hb-trust/40" strokeWidth="1.2" />
        <text x="164" y="124" textAnchor="middle" fontSize={12} fontWeight={700} className="fill-hb-ink">
          도어 1
        </text>
        <text x="242" y="124" textAnchor="middle" fontSize={12} fontWeight={700} className="fill-hb-ink">
          도어 2
        </text>

        {/* 하단 가로 치수 */}
        <line
          x1="70"
          y1="188"
          x2="288"
          y2="188"
          className="stroke-hb-border-strong"
          strokeWidth="1.2"
          strokeDasharray="4 3"
        />
        <text
          x="179"
          y="208"
          textAnchor="middle"
          fontSize={12}
          fontWeight={700}
          className="fill-hb-ink tabular-nums"
        >
          {wLabel ? `${wLabel}${dLabel ? ` · ${dLabel}` : ""}` : `수평 테이블형${badgeMain ? ` · ${badgeMain}` : ""}`}
        </text>
      </svg>
    );
  }

  if (shape === "fridge-4door" || shape === "fridge-stand") {
    const isFour = shape === "fridge-4door";
    return (
      <svg
        viewBox="0 0 340 220"
        className="w-full max-w-[340px] h-auto mx-auto"
        role="img"
        aria-label="냉장고 외관 치수 도해"
      >
        {/* 높이 보조선 */}
        <line
          x1="68"
          y1="22"
          x2="68"
          y2="180"
          className="stroke-hb-border-strong"
          strokeWidth="1.2"
          strokeDasharray="4 3"
        />
        <line x1="62" y1="22" x2="74" y2="22" className="stroke-hb-text-muted" strokeWidth="1.2" />
        <line x1="62" y1="180" x2="74" y2="180" className="stroke-hb-text-muted" strokeWidth="1.2" />
        <text
          x="58"
          y="105"
          textAnchor="end"
          fontSize={12}
          fontWeight={700}
          className="fill-hb-ink tabular-nums"
        >
          {hLabel ?? "스탠드"}
        </text>

        {/* 정면 본체 */}
        <rect
          x="88"
          y="22"
          width="126"
          height="158"
          rx="6"
          className="fill-white stroke-hb-ink"
          strokeWidth="1.8"
        />
        {isFour ? (
          <>
            <line x1="151" y1="22" x2="151" y2="180" className="stroke-hb-border-strong" strokeWidth="1.4" />
            <line x1="88" y1="101" x2="214" y2="101" className="stroke-hb-border-strong" strokeWidth="1.4" />
            <rect x="96" y="30" width="47" height="63" rx="4" className="fill-hb-canvas" />
            <rect x="159" y="30" width="47" height="63" rx="4" className="fill-hb-canvas" />
            <rect x="96" y="109" width="47" height="63" rx="4" className="fill-hb-canvas" />
            <rect x="159" y="109" width="47" height="63" rx="4" className="fill-hb-canvas" />
            <text x="151" y="106" textAnchor="middle" fontSize={12} fontWeight={700} className="fill-hb-ink tabular-nums">
              {badgeMain}
            </text>
          </>
        ) : (
          <>
            <line x1="88" y1="88" x2="214" y2="88" className="stroke-hb-border-strong" strokeWidth="1.4" />
            <rect x="96" y="30" width="110" height="50" rx="4" className="fill-hb-canvas" />
            <rect x="96" y="96" width="110" height="76" rx="4" className="fill-hb-canvas" />
            <text x="151" y="138" textAnchor="middle" fontSize={13} fontWeight={700} className="fill-hb-ink tabular-nums">
              {badgeMain}
            </text>
          </>
        )}

        {/* 측면 깊이 */}
        <rect
          x="236"
          y="22"
          width="58"
          height="158"
          rx="6"
          className="fill-hb-warm stroke-hb-border-strong"
          strokeWidth="1.4"
        />
        <text x="265" y="105" textAnchor="middle" fontSize={12} fontWeight={600} className="fill-hb-text-muted">
          측면
        </text>

        {/* 하단 가로·깊이 */}
        <line x1="88" y1="194" x2="214" y2="194" className="stroke-hb-border-strong" strokeWidth="1.2" strokeDasharray="4 3" />
        <text x="151" y="212" textAnchor="middle" fontSize={12} fontWeight={700} className="fill-hb-ink tabular-nums">
          {wLabel ?? "정면"}
        </text>

        <line x1="236" y1="194" x2="294" y2="194" className="stroke-hb-border-strong" strokeWidth="1.2" strokeDasharray="4 3" />
        <text x="265" y="212" textAnchor="middle" fontSize={12} fontWeight={600} className="fill-hb-text-muted tabular-nums">
          {dLabel ?? badgeSub ?? "반입 확인"}
        </text>
      </svg>
    );
  }

  if (shape === "washer" || shape === "dryer") {
    return (
      <svg
        viewBox="0 0 340 220"
        className="w-full max-w-[340px] h-auto mx-auto"
        role="img"
        aria-label="세탁기 건조기 외관 치수 도해"
      >
        <line x1="68" y1="40" x2="68" y2="180" className="stroke-hb-border-strong" strokeWidth="1.2" strokeDasharray="4 3" />
        <line x1="62" y1="40" x2="74" y2="40" className="stroke-hb-text-muted" strokeWidth="1.2" />
        <line x1="62" y1="180" x2="74" y2="180" className="stroke-hb-text-muted" strokeWidth="1.2" />
        <text x="58" y="114" textAnchor="end" fontSize={12} fontWeight={700} className="fill-hb-ink tabular-nums">
          {hLabel ?? "높이"}
        </text>

        <rect x="90" y="40" width="110" height="140" rx="8" className="fill-white stroke-hb-ink" strokeWidth="1.8" />
        <line x1="90" y1="68" x2="200" y2="68" className="stroke-hb-border-strong" strokeWidth="1.2" />
        <rect x="102" y="49" width="28" height="10" rx="3" className="fill-hb-border" />
        <circle cx="145" cy="54" r="6" className="fill-hb-brand" />
        <circle cx="145" cy="124" r="36" className="fill-hb-canvas stroke-hb-ink" strokeWidth="1.8" />
        <circle
          cx="145"
          cy="124"
          r="25"
          className="fill-none stroke-hb-brand"
          strokeWidth="1.4"
          strokeDasharray="4 3"
        />
        <text x="145" y="128" textAnchor="middle" fontSize={12} fontWeight={700} className="fill-hb-ink tabular-nums">
          {badgeMain}
        </text>

        <rect x="224" y="40" width="76" height="140" rx="8" className="fill-hb-warm stroke-hb-border-strong" strokeWidth="1.4" />
        <text x="262" y="114" textAnchor="middle" fontSize={12} fontWeight={600} className="fill-hb-text-muted">
          측면
        </text>

        <line x1="90" y1="194" x2="200" y2="194" className="stroke-hb-border-strong" strokeWidth="1.2" strokeDasharray="4 3" />
        <text x="145" y="212" textAnchor="middle" fontSize={12} fontWeight={700} className="fill-hb-ink tabular-nums">
          {wLabel ?? "전면 투입"}
        </text>
        <line x1="224" y1="194" x2="300" y2="194" className="stroke-hb-border-strong" strokeWidth="1.2" strokeDasharray="4 3" />
        <text x="262" y="212" textAnchor="middle" fontSize={12} fontWeight={600} className="fill-hb-text-muted tabular-nums">
          {dLabel ?? badgeSub ?? "배수 확인"}
        </text>
      </svg>
    );
  }

  if (shape === "tv") {
    return (
      <svg
        viewBox="0 0 340 220"
        className="w-full max-w-[340px] h-auto mx-auto"
        role="img"
        aria-label="TV 화면 및 외관 치수 도해"
      >
        <line x1="56" y1="36" x2="56" y2="178" className="stroke-hb-border-strong" strokeWidth="1.2" strokeDasharray="4 3" />
        <text x="48" y="110" textAnchor="end" fontSize={12} fontWeight={700} className="fill-hb-ink tabular-nums">
          {hLabel ?? "화면"}
        </text>

        <rect x="76" y="36" width="224" height="124" rx="4" className="fill-white stroke-hb-ink" strokeWidth="2" />
        <line
          x1="84"
          y1="152"
          x2="292"
          y2="44"
          className="stroke-hb-brand"
          strokeWidth="1.4"
          strokeDasharray="5 3"
        />
        <rect x="142" y="84" width="92" height="28" rx="6" className="fill-hb-canvas stroke-hb-brand" strokeWidth="1.2" />
        <text x="188" y="102" textAnchor="middle" fontSize={12} fontWeight={700} className="fill-hb-ink tabular-nums">
          {badgeMain}
        </text>
        <line x1="118" y1="160" x2="110" y2="178" className="stroke-hb-ink" strokeWidth="2.4" strokeLinecap="round" />
        <line x1="258" y1="160" x2="266" y2="178" className="stroke-hb-ink" strokeWidth="2.4" strokeLinecap="round" />

        <line x1="76" y1="194" x2="300" y2="194" className="stroke-hb-border-strong" strokeWidth="1.2" strokeDasharray="4 3" />
        <text x="188" y="212" textAnchor="middle" fontSize={12} fontWeight={700} className="fill-hb-ink tabular-nums">
          {wLabel ? `${wLabel}${dLabel ? ` · ${dLabel}` : ""}` : headline?.sub ?? "와이드 디스플레이"}
        </text>
      </svg>
    );
  }

  // generic appliance wireframe
  return (
    <svg
      viewBox="0 0 340 220"
      className="w-full max-w-[340px] h-auto mx-auto"
      role="img"
      aria-label="제품 외관 및 규격 도해"
    >
      <line x1="70" y1="36" x2="70" y2="176" className="stroke-hb-border-strong" strokeWidth="1.2" strokeDasharray="4 3" />
      <text x="60" y="110" textAnchor="end" fontSize={12} fontWeight={700} className="fill-hb-ink tabular-nums">
        {hLabel ?? "높이"}
      </text>

      <rect x="92" y="36" width="156" height="140" rx="10" className="fill-white stroke-hb-ink" strokeWidth="1.8" />
      <rect x="108" y="52" width="124" height="24" rx="4" className="fill-hb-canvas stroke-hb-border-strong" strokeWidth="1.2" />
      <text x="170" y="122" textAnchor="middle" fontSize={14} fontWeight={700} className="fill-hb-ink tabular-nums">
        {badgeMain}
      </text>
      {badgeSub && (
        <text x="170" y="144" textAnchor="middle" fontSize={12} fontWeight={600} className="fill-hb-text-muted tabular-nums">
          {badgeSub}
        </text>
      )}

      <line x1="92" y1="192" x2="248" y2="192" className="stroke-hb-border-strong" strokeWidth="1.2" strokeDasharray="4 3" />
      <text x="170" y="210" textAnchor="middle" fontSize={12} fontWeight={700} className="fill-hb-ink tabular-nums">
        {wLabel ? `${wLabel}${dLabel ? ` · ${dLabel}` : ""}` : "실물 규격 확인"}
      </text>
    </svg>
  );
}

function EnergyOrCoolingBlock({ energy }: { energy: VisualEnergyOrCooling }) {
  if (energy.energyGrade !== null) {
    const grades = [1, 2, 3, 4, 5] as const;
    return (
      <div className="space-y-2.5">
        <div
          className="grid grid-cols-5 gap-1 rounded-lg bg-white/80 p-1"
          aria-label={`에너지소비효율 ${energy.energyGrade}등급`}
        >
          {grades.map((grade) => {
            const active = grade === energy.energyGrade;
            return (
              <div
                key={grade}
                className={`rounded-md py-1.5 text-center text-hb-xs tabular-nums transition-colors ${
                  active
                    ? grade === 1
                      ? "bg-hb-trust text-white font-semibold"
                      : "bg-hb-ink text-white font-semibold"
                    : "text-hb-text-muted font-medium"
                }`}
              >
                {grade}등급
              </div>
            );
          })}
        </div>
        {energy.coolingType && (
          <p className="text-hb-xs text-hb-text-secondary">
            냉각 방식:{" "}
            <span className="font-semibold text-hb-ink">
              {energy.coolingType}
            </span>
          </p>
        )}
      </div>
    );
  }

  if (energy.coolingType) {
    return (
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2 text-hb-xs">
          <span className="font-medium text-hb-text-muted">냉각 방식</span>
          <span className="font-semibold text-hb-ink">{energy.coolingType}</span>
        </div>
        {energy.note && (
          <p className="text-hb-xs text-hb-text-muted leading-relaxed break-keep">
            {energy.note}
          </p>
        )}
      </div>
    );
  }

  return null;
}

export function ProductSpecBrochure({
  data,
  sectionId = "detail-info",
  className = "",
}: {
  data: ProductSpecBrochureData;
  sectionId?: string;
  className?: string;
}) {
  const {
    shape,
    shapeLabel,
    brand,
    modelCode,
    officialSearchUrl,
    officialSearchLabel,
    dimensions,
    headline,
    power,
    energy,
    basicItems,
    installItems,
    fallbackMemo,
    hasVisualContent,
  } = data;

  const hasAnySpecRows = basicItems.length > 0 || installItems.length > 0;

  if (!hasAnySpecRows && !fallbackMemo) {
    return (
      <section
        id={sectionId}
        tabIndex={-1}
        aria-label="주요 제원"
        className={`scroll-mt-36 hb-card-elevated rounded-2xl bg-white p-6 sm:p-8 focus:outline-none ${className}`.trim()}
      >
        <h2 className="text-hb-lg sm:text-hb-xl font-semibold tracking-[-0.025em] text-hb-ink">
          주요 제원
        </h2>
        <p className="mt-3 text-hb-sm leading-relaxed text-hb-text-muted">
          상세 규격은 전화 또는 카카오톡으로 문의해 주시면 매장 실물을 확인해 안내해 드립니다.
        </p>
      </section>
    );
  }

  if (!hasAnySpecRows && fallbackMemo) {
    return (
      <section
        id={sectionId}
        tabIndex={-1}
        aria-label="주요 제원"
        className={`scroll-mt-36 hb-card-elevated rounded-2xl bg-white p-6 sm:p-8 lg:p-10 focus:outline-none space-y-5 ${className}`.trim()}
      >
        <h2 className="text-hb-lg sm:text-hb-xl font-semibold tracking-[-0.025em] text-hb-ink">
          주요 제원
        </h2>
        <p className="text-hb-sm sm:text-hb-base leading-[1.75] text-hb-text-secondary whitespace-pre-line break-keep">
          {fallbackMemo}
        </p>
      </section>
    );
  }

  const dimHeaderText = dimensions ? formatDimensionHeader(dimensions) : "";
  const showScaleInLeftFooter = !dimensions?.doorwayNote && Boolean(headline?.scale);
  const hasPowerMetricDetail = Boolean(
    power && (power.watts !== null || power.amps !== null || power.isThreePhase)
  );
  const hasRightWellContent = Boolean(
    headline || hasPowerMetricDetail || power?.voltageLabel || energy
  );
  const allMatrixItems = [
    ...basicItems,
    ...installItems.filter(
      (inst) => !basicItems.some((b) => b.label === inst.label)
    ),
  ];

  return (
    <section
      id={sectionId}
      tabIndex={-1}
      aria-label="주요 제원 · 치수 · 설치 규격"
      className={`scroll-mt-36 hb-card-elevated rounded-2xl bg-white p-5 sm:p-8 lg:p-10 focus:outline-none space-y-7 ${className}`.trim()}
    >
      {/* 1. 상단 브로셔 헤더 + 제조사 모델 스펙 외부 검색 버튼 */}
      <div className="flex flex-wrap items-end justify-between gap-3 pb-5 border-b border-hb-border">
        <div className="min-w-0">
          {(modelCode || brand) && (
            <p className="font-mono text-hb-xs font-medium text-hb-brand-text tabular-nums truncate">
              {[brand, modelCode].filter(Boolean).join(" · ")}
            </p>
          )}
          <h2 className="mt-0.5 text-hb-lg sm:text-hb-xl font-semibold tracking-[-0.025em] text-hb-ink">
            {hasVisualContent ? "주요 제원 · 치수 · 설치 규격" : "주요 제원"}
          </h2>
        </div>

        {officialSearchUrl && officialSearchLabel && (
          <a
            href={officialSearchUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-hb-border-strong bg-white px-3.5 text-hb-xs font-medium text-hb-ink hover:border-hb-ink transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink"
          >
            <span>{officialSearchLabel}</span>
            <Icon d={ICON.external} className="h-3.5 w-3.5 text-hb-text-muted shrink-0" />
          </a>
        )}
      </div>

      {/* 2. 테크니컬 도해 + 핵심 수치 (보더 없는 소프트 웰 + 1px 헤어라인 구분) */}
      {hasVisualContent && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {/* 좌측 7열: 벡터 Blueprint 도해 소프트 웰 */}
          <div
            className={`${
              hasRightWellContent ? "lg:col-span-7" : "lg:col-span-12"
            } rounded-xl bg-hb-canvas/70 p-5 sm:p-6 flex flex-col justify-between gap-4`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-hb-xs font-semibold text-hb-ink">
                {dimensions
                  ? `${dimensions.sourceLabel ?? "외관 치수"} 도해 (단위: mm)`
                  : `${shapeLabel} 규격 도해`}
              </span>
              {dimHeaderText ? (
                <span className="font-mono text-hb-xs font-medium tabular-nums text-hb-text-secondary">
                  {dimHeaderText}
                </span>
              ) : headline ? (
                <span className="font-mono text-hb-xs font-medium tabular-nums text-hb-text-secondary">
                  {headline.value}
                </span>
              ) : null}
            </div>

            <div className="py-1">
              <ApplianceBlueprintSvg
                shape={shape}
                dimensions={dimensions}
                headline={headline}
                power={power}
              />
            </div>

            {/* 좌측 하단 헤어라인 체크 바 */}
            {dimensions?.doorwayNote ? (
              <div className="border-t border-hb-border/80 pt-3.5 flex flex-wrap items-center justify-between gap-2 text-hb-xs">
                <span className="font-medium text-hb-ink break-keep">
                  반입 체크 · {dimensions.doorwayNote}
                </span>
                <Link
                  href="/guide/ladder-truck-and-clearance"
                  prefetch={false}
                  className="font-medium text-hb-text-muted underline decoration-hb-border-strong underline-offset-4 hover:text-hb-brand-text hover:decoration-hb-brand-text transition-colors shrink-0"
                >
                  문폭 실측법
                </Link>
              </div>
            ) : showScaleInLeftFooter && headline?.scale ? (
              <div className="border-t border-hb-border/80 pt-3.5 space-y-2">
                <div className="h-1.5 rounded-full bg-hb-warm overflow-hidden">
                  <div
                    className="h-full rounded-full bg-hb-ink"
                    style={{ width: `${headline.scale.pct}%` }}
                  />
                </div>
                <div className="flex items-center justify-between gap-2 text-hb-xs tabular-nums">
                  <span className="text-hb-text-muted">{headline.scale.minLabel}</span>
                  <span className="font-semibold text-hb-ink">
                    이 제품 {headline.scale.markerLabel}
                  </span>
                  <span className="text-hb-text-muted">{headline.scale.maxLabel}</span>
                </div>
              </div>
            ) : null}
          </div>

          {/* 우측 5열: 핵심 사실 수치 통합 소프트 웰 (헤어라인 구분) */}
          {hasRightWellContent && (
            <div className="lg:col-span-5 rounded-xl bg-hb-canvas/70 p-5 sm:p-6 flex flex-col justify-between divide-y divide-hb-border/80">
              {/* 용량 · 평형 · 화면 크기 */}
              {headline && (
                <div className="py-4 first:pt-0 last:pb-0 space-y-1.5">
                  <p className="text-hb-xs font-medium text-hb-text-muted">
                    {headline.label}
                  </p>
                  <p className="text-hb-2xl font-bold tracking-[-0.03em] tabular-nums text-hb-ink">
                    {headline.value}
                  </p>
                  {headline.sub && (
                    <p className="text-hb-xs text-hb-text-secondary break-keep">
                      {headline.sub}
                    </p>
                  )}
                  {!showScaleInLeftFooter && headline.scale && (
                    <div className="pt-2 space-y-1.5">
                      <div className="h-1.5 rounded-full bg-hb-warm overflow-hidden">
                        <div
                          className="h-full rounded-full bg-hb-ink"
                          style={{ width: `${headline.scale.pct}%` }}
                        />
                      </div>
                      <div className="flex items-center justify-between text-hb-xs text-hb-text-muted tabular-nums">
                        <span>{headline.scale.minLabel}</span>
                        <span className="font-semibold text-hb-ink">
                          {headline.scale.markerLabel}
                        </span>
                        <span>{headline.scale.maxLabel}</span>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* 소비전력 · 운전전류 · 16A 콘센트 안전 부하 */}
              {hasPowerMetricDetail && power && (
                <div className="py-4 first:pt-0 last:pb-0 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-hb-xs font-medium text-hb-text-muted">
                      소비전력 · 운전전류
                    </span>
                    {power.outletStatus && (
                      <span
                        className={`inline-flex items-center rounded-md px-2 py-0.5 text-hb-xs font-medium whitespace-nowrap ${
                          power.outletTone === "trust"
                            ? "bg-hb-trust-soft text-hb-trust"
                            : "bg-hb-orange-subtle text-hb-brand-text"
                        }`}
                      >
                        {power.outletStatus}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                    {power.watts !== null && (
                      <span className="text-hb-xl font-bold tracking-[-0.025em] tabular-nums text-hb-ink">
                        {power.watts.toLocaleString()}W
                      </span>
                    )}
                    {power.amps !== null && (
                      <span className="text-hb-sm font-medium tabular-nums text-hb-text-secondary">
                        ({power.isEstimatedAmps ? "약 " : ""}
                        {power.amps}A
                        {power.kwhPerHour ? ` · ${power.kwhPerHour}` : ""})
                      </span>
                    )}
                  </div>

                  {power.loadPct !== null && (
                    <div className="space-y-1">
                      <div className="h-1.5 rounded-full bg-hb-warm overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            power.outletTone === "trust"
                              ? "bg-hb-trust"
                              : "bg-hb-brand"
                          }`}
                          style={{ width: `${power.loadPct}%` }}
                        />
                      </div>
                      <div className="flex items-center justify-between text-hb-xs text-hb-text-muted tabular-nums">
                        <span>0A</span>
                        <span>단독 권장 10A</span>
                        <span>벽면 16A</span>
                      </div>
                    </div>
                  )}

                  {power.outletNote && (
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-hb-xs">
                      <span className="text-hb-text-secondary break-keep">
                        {power.outletNote}
                      </span>
                      <Link
                        href={
                          power.isThreePhase
                            ? "/guide/voltage-220v-vs-380v"
                            : "/guide/appliance-watt-amp-kwh-spec-guide"
                        }
                        prefetch={false}
                        className="font-medium text-hb-text-muted underline decoration-hb-border-strong underline-offset-4 hover:text-hb-brand-text hover:decoration-hb-brand-text transition-colors shrink-0"
                      >
                        읽는 법
                      </Link>
                    </div>
                  )}
                </div>
              )}

              {/* 전원 규격 + 에너지효율등급 / 냉각방식 */}
              {(power?.voltageLabel || energy) && (
                <div className="py-4 first:pt-0 last:pb-0 space-y-3">
                  {power?.voltageLabel && (
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-hb-xs font-medium text-hb-text-muted">
                        전원 규격
                      </span>
                      <span className="text-hb-sm font-semibold tabular-nums text-hb-ink">
                        {power.voltageLabel}
                      </span>
                    </div>
                  )}
                  {energy && <EnergyOrCoolingBlock energy={energy} />}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* 3. 하단 2열 헤어라인 상세 제원 */}
      <div className="space-y-3 pt-1">
        <h3 className="text-hb-sm font-semibold text-hb-ink">상세 제원</h3>

        <dl className="grid grid-cols-1 md:grid-cols-2 border-t border-hb-border">
          {allMatrixItems.map((item, idx) => {
            const specGuideHref =
              item.label === "소비전력"
                ? "/guide/appliance-watt-amp-kwh-spec-guide"
                : item.label === "전원 규격"
                ? "/guide/voltage-220v-vs-380v"
                : null;
            return (
              <div
                key={`matrix-${item.label}-${idx}`}
                className="flex items-baseline justify-between gap-4 py-3 border-b border-hb-border md:odd:pr-8 md:even:pl-8"
              >
                <dt className="text-hb-xs sm:text-hb-sm font-medium text-hb-text-muted shrink-0 break-keep">
                  {item.label}
                </dt>
                <dd className="min-w-0 text-right text-hb-xs sm:text-hb-sm font-semibold text-hb-ink tabular-nums break-keep">
                  <span>{item.value}</span>
                  {item.note && (
                    <span className="ml-1 text-hb-xs font-normal text-hb-text-muted">
                      ({item.note})
                    </span>
                  )}
                  {specGuideHref && (
                    <Link
                      href={specGuideHref}
                      prefetch={false}
                      className="ml-2 inline-flex items-center text-hb-xs font-medium text-hb-text-muted underline decoration-hb-border-strong underline-offset-4 hover:text-hb-brand-text hover:decoration-hb-brand-text transition-colors"
                    >
                      읽는 법
                    </Link>
                  )}
                </dd>
              </div>
            );
          })}
        </dl>
      </div>
    </section>
  );
}
