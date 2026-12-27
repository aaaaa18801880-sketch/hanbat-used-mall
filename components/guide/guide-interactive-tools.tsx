"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { STORE, trackEvent } from "../../lib/site";
import { ICON, Icon } from "../../lib/ui";
import {
  SLUG_TO_GUIDE_TOOL,
  hasGuideInteractiveTool,
} from "../../lib/guides/tool-slugs";

export { hasGuideInteractiveTool };

function ToolActionCtas({
  galleryHref,
  galleryLabel,
  inquiryType = "buy",
  inquiryCategory,
  inquiryTitle,
  envNote,
}: {
  galleryHref: string;
  galleryLabel: string;
  inquiryType?: "buy" | "bulk";
  inquiryCategory: string;
  inquiryTitle: string;
  envNote: string;
}) {
  const inquiryHref = `/inquiry?${new URLSearchParams({
    write: "1",
    type: inquiryType,
    category: inquiryCategory,
    title: inquiryTitle,
    envNote,
  }).toString()}`;

  return (
    <div className="pt-1 grid grid-cols-1 sm:grid-cols-2 gap-2">
      <Link
        href={galleryHref}
        onClick={() =>
          trackEvent("click_guide_tool_action", {
            action: "gallery",
            category: inquiryCategory,
          })
        }
        className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-hb-ink px-3 py-2 text-hb-xs font-semibold text-white hover:bg-hb-navy-hover transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-brand"
      >
        <Icon d={ICON.bag} className="w-3.5 h-3.5 shrink-0" />
        <span>{galleryLabel}</span>
      </Link>
      <Link
        href={inquiryHref}
        onClick={() =>
          trackEvent("click_guide_tool_action", {
            action: "inquiry",
            category: inquiryCategory,
            inquiry_type: inquiryType,
          })
        }
        className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-hb-orange-border bg-hb-orange-subtle px-3 py-2 text-hb-xs font-semibold text-hb-brand-text hover:bg-hb-brand hover:text-white hover:border-hb-brand transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-brand"
      >
        <Icon d={ICON.chat} className="w-3.5 h-3.5 shrink-0" />
        <span>이 조건으로 상담 예약</span>
      </Link>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  공통 래퍼                                                          */
/* ------------------------------------------------------------------ */
function ToolCard({
  badge,
  title,
  subtitle,
  iconPath,
  onReset,
  children,
}: {
  badge: string;
  title: string;
  subtitle: string;
  iconPath: string;
  onReset: () => void;
  children: React.ReactNode;
}) {
  return (
    <section
      aria-label={title}
      className="my-6 rounded-2xl bg-hb-canvas p-4 sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-hb-border">
        <div className="flex items-start gap-3">
          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-hb-ink text-white">
            <Icon d={iconPath} className="w-4 h-4" />
          </span>
          <div>
            <span className="inline-block text-hb-xs font-semibold text-hb-brand-text">
              {badge}
            </span>
            <h3 className="mt-0.5 text-hb-base sm:text-hb-lg font-semibold text-hb-ink leading-snug">
              {title}
            </h3>
            <p className="mt-0.5 text-hb-xs sm:text-hb-sm text-hb-text-secondary">
              {subtitle}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-1.5 rounded-lg border border-hb-border bg-white px-2.5 py-1.5 text-hb-xs font-medium text-hb-text-secondary hover:border-hb-ink hover:text-hb-ink transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-brand"
        >
          <Icon d={ICON.rotate} className="w-3.5 h-3.5" />
          초기화
        </button>
      </div>
      <div className="mt-4">{children}</div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/*  1. 에어컨 냉방 평형 & 전압·차단기 산출기                             */
/* ------------------------------------------------------------------ */
const SPACE_LOAD_TYPES = [
  { id: "home", label: "주거 · 일반 사무실", factor: 1.0, hint: "천고 2.4m · 햇빛 적고 화기 없는 일반 공간" },
  { id: "cafe", label: "통유리 카페 · 베이커리", factor: 1.5, hint: "유리창 햇빛·머신·제빙기 열기 (×1.5)" },
  { id: "food", label: "일반 식당 · 미용실", factor: 2.0, hint: "주방 조리 열기·손님 출입 빈번 (×2.0)" },
  { id: "grill", label: "숯불·직화 고깃집 (닥트)", factor: 3.0, hint: "불판 열기 + 환기통 찬 공기 유실 (×3.0~)" },
] as const;

const ENVELOPE_FACTORS = [
  { id: "normal", label: "보통 창호 · 층고 2.7m 이하", factor: 1.0 },
  { id: "glass", label: "통창·서향 · 높은 천장 3.5m+ (또는 하향 닥트)", factor: 1.3 },
] as const;

const LAYOUT_SHAPES = [
  { id: "open", label: "장애물 없는 트인 직사각 홀" },
  { id: "split", label: "ㄱ자 · 칸막이 · 10m+ 긴 매장" },
] as const;

function AirconSizingTool() {
  const [pyeong, setPyeong] = useState<number>(20);
  const [spaceId, setSpaceId] = useState<(typeof SPACE_LOAD_TYPES)[number]["id"]>("cafe");
  const [envId, setEnvId] = useState<(typeof ENVELOPE_FACTORS)[number]["id"]>("normal");
  const [layoutId, setLayoutId] = useState<(typeof LAYOUT_SHAPES)[number]["id"]>("open");

  const result = useMemo(() => {
    const space = SPACE_LOAD_TYPES.find((s) => s.id === spaceId) ?? SPACE_LOAD_TYPES[0];
    const env = ENVELOPE_FACTORS.find((e) => e.id === envId) ?? ENVELOPE_FACTORS[0];
    const requiredPyeong = Math.round(pyeong * space.factor * env.factor);
    const estCoolingKw = Number((requiredPyeong * 0.4).toFixed(1));

    let modelSpec = "18~23평형 인버터 스탠드 1대";
    let breaker = "단상 220V · 20A 전용 차단기";
    let wireSpec = "2.5SQ (허용 ~25A)";
    let phaseBadge = "단상 220V 가능";
    let isThreePhase = false;
    let splitAdvice = "단독 1대로 커버 가능한 구간입니다.";

    if (requiredPyeong <= 16) {
      modelSpec = "15~18평형 인버터 벽걸이·스탠드";
      breaker = "단상 220V · 20A 단독 차단기";
      wireSpec = "2.5SQ 난연 전선";
      splitAdvice =
        layoutId === "split"
          ? "전용 면적이 작더라도 벽으로 완전히 막힌 방이면 6평+10평 벽걸이 분리가 더 쾌적합니다."
          : "단독 1대로 커버 가능하며 설치비 부담이 가장 적습니다.";
    } else if (requiredPyeong <= 25) {
      modelSpec = "23~25평형 인버터 스탠드 또는 23~25평급 4Way";
      breaker = "단상 220V · 20~30A 단독 차단기";
      wireSpec = "2.5SQ ~ 4SQ 권장";
      splitAdvice =
        layoutId === "split"
          ? "홀과 안쪽 구역이 막혀 있다면 15~18평 스탠드 + 6~8평 벽걸이 보조 조합을 권장합니다."
          : "장애물 없는 구조라면 23~25평형 1대 단독 설치가 가장 경제적입니다.";
    } else if (requiredPyeong <= 36) {
      modelSpec =
        layoutId === "split"
          ? "18평형 + 15~18평형 2대 분산 (또는 36평 1대)"
          : "30~36평형 대용량 스탠드 또는 4Way 1대";
      breaker = "단상 220V · 30A 단독 배선 (2대 분산 시 20A x 2회선)";
      wireSpec = "4SQ 단독 (2대 분산 시 2.5SQ x 2회선)";
      splitAdvice =
        layoutId === "split"
          ? "ㄱ자·칸막이 매장은 36평 1대보다 18평+15평 2대 분산이 사각지대 해소와 고장 대비에 유리합니다."
          : "트인 직사각 홀이라면 30~36평형 1대 설치가 배관·설치비와 실외기 자리 면에서 유리합니다.";
    } else if (requiredPyeong <= 45) {
      modelSpec = "23평형 + 18~20평형 2대 분산 또는 40평형 1대";
      breaker = "2대 분산 시 단상 20A x 2 / 40평 1대 시 단상 40A·삼상 380V";
      wireSpec = "분산 시 2.5SQ x 2 / 대형 1대 시 6SQ 또는 삼상";
      phaseBadge = "40평 경계(전압·분산 비교)";
      isThreePhase = true;
      splitAdvice =
        layoutId === "split"
          ? "40평 1대는 안쪽 코너까지 바람이 못 꺾입니다. 23평+18평 2대 분산으로 단상 한계와 사각지대를 동시에 피하세요."
          : "단상 40평 1대보다 23평형 2대 분산 시 삼상 승압 회피와 성수기 1대 고장 대비에 유리합니다.";
    } else {
      const units = Math.max(2, Math.ceil(requiredPyeong / 40));
      const perUnitPyeong = Math.round(requiredPyeong / units);
      modelSpec = `${perUnitPyeong <= 32 ? "30~36평형" : "40평형급"} ${units}대 분산 (또는 시스템 멀티)`;
      breaker = "삼상 380V 4P 30A~40A 또는 단상 30A 다회선";
      wireSpec = "4SQ ~ 6SQ 4선식";
      phaseBadge = "삼상 380V · 다대수 권장";
      isThreePhase = true;
      splitAdvice =
        spaceId === "grill"
          ? "고깃집은 불판이 뿜는 뜨거운 열기에 더해 테이블 환기통(닥트)이 시원한 실내 공기까지 밖으로 뽑아내므로 실평수의 3~4배가 필요합니다. 에어컨 바람이 환기통 입구로 바로 빨려 들어가지 않게 비켜서 배치하고, 기름기 막힘을 막기 위한 배수 기울기와 380V 전기 지원 여부를 먼저 확인하세요."
          : "부하가 커서 1대로는 구석과 앞자리의 온도 차이가 큽니다. 2대 이상 대각선 분산 배치와 삼상 전기·계약전력 여유를 함께 확인해야 합니다.";
    }

    return {
      requiredPyeong,
      estCoolingKw,
      modelSpec,
      breaker,
      wireSpec,
      phaseBadge,
      isThreePhase,
      splitAdvice,
    };
  }, [pyeong, spaceId, envId, layoutId]);

  const meterPercent = Math.min(100, Math.round((result.requiredPyeong / 120) * 100));

  return (
    <ToolCard
      badge="실무 판정 도구"
      title="매장 발열량 기준 에어컨 권장 평형 · 1대 vs 여러 대 판정기"
      subtitle="실측 면적과 열원·구조를 선택하면 적정 평형, 단상/삼상 전압, 1대 단독 vs 2대 분산 권장안을 계산합니다."
      iconPath={ICON.snowflake}
      onReset={() => {
        setPyeong(20);
        setSpaceId("cafe");
        setEnvId("normal");
        setLayoutId("open");
      }}
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 space-y-4">
          {/* 평수 슬라이더 */}
          <div className="rounded-xl bg-white p-3.5 sm:p-4">
            <div className="flex items-center justify-between gap-2 mb-2">
              <label htmlFor="aircon-pyeong-range" className="text-hb-xs font-semibold text-hb-ink">
                실내 전용 면적 (평수)
              </label>
              <span className="text-hb-base font-bold text-hb-brand-text tabular-nums">
                {pyeong}평 <span className="text-hb-xs font-medium text-hb-text-muted">({Math.round(pyeong * 3.3058)}㎡)</span>
              </span>
            </div>
            <input
              id="aircon-pyeong-range"
              type="range"
              min={8}
              max={60}
              step={2}
              value={pyeong}
              onChange={(e) => setPyeong(Number(e.target.value))}
              className="w-full accent-hb-brand cursor-pointer"
            />
            <div className="mt-2 flex flex-wrap gap-1.5">
              {[10, 15, 20, 25, 30, 40, 50].map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setPyeong(v)}
                  className={`rounded-lg px-2.5 py-1 text-hb-xs font-medium border transition-colors ${
                    pyeong === v
                      ? "bg-hb-ink text-white border-hb-ink font-semibold"
                      : "bg-hb-canvas text-hb-text-secondary border-hb-border hover:border-hb-border-strong"
                  }`}
                >
                  {v}평
                </button>
              ))}
            </div>
          </div>

          {/* 업종 / 열원 */}
          <div className="rounded-xl bg-white p-3.5 sm:p-4">
            <p className="text-hb-xs font-semibold text-hb-ink mb-2">공간 용도 및 기기 발열 조건</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {SPACE_LOAD_TYPES.map((item) => {
                const active = spaceId === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSpaceId(item.id)}
                    className={`rounded-lg border p-2.5 text-left transition-colors ${
                      active
                        ? "border-hb-ink bg-hb-ink text-white"
                        : "border-hb-border bg-hb-canvas/70 hover:border-hb-border-strong"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className={`text-hb-xs font-semibold ${active ? "text-white" : "text-hb-ink"}`}>
                        {item.label}
                      </span>
                      <span className={`text-hb-xs font-medium tabular-nums ${active ? "text-white/80" : "text-hb-text-secondary"}`}>x{item.factor}</span>
                    </div>
                    <p className={`mt-0.5 text-hb-xs ${active ? "text-white/75" : "text-hb-text-secondary"}`}>{item.hint}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 창호 / 층고 */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {ENVELOPE_FACTORS.map((item) => {
              const active = envId === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setEnvId(item.id)}
                  className={`rounded-xl border px-3 py-2.5 text-left transition-colors ${
                    active
                      ? "border-hb-ink bg-hb-ink text-white"
                      : "border-hb-border bg-white text-hb-text-secondary hover:border-hb-border-strong"
                  }`}
                >
                  <p className="text-hb-xs font-semibold">{item.label}</p>
                  <p className={`text-hb-xs tabular-nums ${active ? "text-white/75" : "text-hb-text-muted"}`}>
                    열부하 계수 x{item.factor}
                  </p>
                </button>
              );
            })}
          </div>

          {/* 공간 동선 · 배치 형태 */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {LAYOUT_SHAPES.map((item) => {
              const active = layoutId === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setLayoutId(item.id)}
                  className={`rounded-xl border px-3 py-2.5 text-left transition-colors ${
                    active
                      ? "border-hb-trust bg-hb-trust-soft text-hb-trust"
                      : "border-hb-border bg-white text-hb-text-secondary hover:border-hb-border-strong"
                  }`}
                >
                  <p className="text-hb-xs font-semibold">{item.label}</p>
                  <p className={`text-hb-xs ${active ? "text-hb-trust/90" : "text-hb-text-muted"}`}>
                    {item.id === "open" ? "1대 단독 배치 기준" : "다대수 분산 검토 기준"}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* 산출 결과 패널 */}
        <div className="lg:col-span-5 rounded-xl border border-hb-border bg-white p-4 flex flex-col justify-between space-y-4">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-hb-xs font-medium text-hb-text-muted">환산 필요 냉방용량</span>
              <span
                className={`text-hb-xs font-semibold ${
                  result.isThreePhase
                    ? "text-hb-brand-text"
                    : "text-hb-trust"
                }`}
              >
                {result.phaseBadge}
              </span>
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-hb-2xl font-bold text-hb-ink tabular-nums">
                약 {result.requiredPyeong}평형
              </span>
              <span className="text-hb-xs font-medium text-hb-text-muted tabular-nums">
                (약 {result.estCoolingKw}kW 급)
              </span>
            </div>

            {/* 시각 부하 게이지 바 */}
            <div className="mt-3">
              <div className="h-2.5 w-full rounded-full bg-hb-warm overflow-hidden">
                <div
                  className={`h-full rounded-full transition-[width,background-color] duration-300 ${
                    result.isThreePhase ? "bg-hb-brand" : "bg-hb-trust"
                  }`}
                  style={{ width: `${meterPercent}%` }}
                />
              </div>
              <div className="mt-1 flex justify-between text-hb-xs text-hb-text-muted">
                <span>소형(15평)</span>
                <span>단상한계(40평)</span>
                <span>고깃집·대형(80평+)</span>
              </div>
            </div>

            <dl className="mt-4 space-y-2.5 border-t border-hb-border pt-3 text-hb-xs">
              <div className="flex justify-between gap-2">
                <dt className="text-hb-text-muted shrink-0">추천 기종</dt>
                <dd className="font-semibold text-hb-ink text-right">{result.modelSpec}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-hb-text-muted shrink-0">전압 · 차단기</dt>
                <dd className="font-semibold text-hb-ink text-right">{result.breaker}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-hb-text-muted shrink-0">배선 규격</dt>
                <dd className="font-semibold text-hb-trust text-right">{result.wireSpec}</dd>
              </div>
            </dl>
          </div>

          <div className="rounded-xl bg-hb-canvas p-3 text-hb-xs text-hb-text-secondary leading-relaxed">
            <p className="font-semibold text-hb-ink">현장 배치 가이드</p>
            <p className="mt-1">{result.splitAdvice}</p>
          </div>
          <ToolActionCtas
            galleryHref="/gallery?category=에어컨/냉난방기"
            galleryLabel="에어컨·냉난방기 매물 보기"
            inquiryType="buy"
            inquiryCategory="에어컨/냉난방기"
            inquiryTitle={`[계산기] ${pyeong}평 매장 -> 권장 ${result.requiredPyeong}평급 냉난방기 문의`}
            envNote={`실측 ${pyeong}평 / 권장 냉방용량 ${result.requiredPyeong}평형(약 ${result.estCoolingKw}kW) / 추천: ${result.modelSpec} / 전기: ${result.breaker}`}
          />
        </div>
      </div>
    </ToolCard>
  );
}

/* ------------------------------------------------------------------ */
/*  2. 매장 계약전력(kW) 부하 시뮬레이터                                 */
/* ------------------------------------------------------------------ */
interface LoadApplianceItem {
  id: string;
  label: string;
  kw: number;
  category: string;
  defaultChecked: boolean;
}

const STORE_LOAD_ITEMS: LoadApplianceItem[] = [
  { id: "aircon30", label: "30~40평형 냉난방기 (최대운전 기준)", kw: 3.8, category: "냉난방", defaultChecked: true },
  { id: "fridge45", label: "45박스 냉장고 + 테이블 냉장고", kw: 1.1, category: "냉장", defaultChecked: true },
  { id: "espresso", label: "2그룹 에스프레소 머신 + 온수기", kw: 4.5, category: "가열", defaultChecked: true },
  { id: "icemaker", label: "제빙기 + 쇼케이스 2대", kw: 1.2, category: "카페", defaultChecked: true },
  { id: "dishwasher", label: "상업용 식기세척기 (보일러 히터)", kw: 3.8, category: "가열", defaultChecked: false },
  { id: "fryer", label: "전기 튀김기 / 오븐 / 인덕션 1구", kw: 3.5, category: "가열", defaultChecked: false },
  { id: "base", label: "LED 조명 · 간판 · POS · 냉온수기", kw: 1.2, category: "기본", defaultChecked: true },
];

function PowerContractTool() {
  const [selectedIds, setSelectedIds] = useState<string[]>(() =>
    STORE_LOAD_ITEMS.filter((i) => i.defaultChecked).map((i) => i.id)
  );
  const [simultaneousPct, setSimultaneousPct] = useState<number>(85);

  const toggleItem = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const summary = useMemo(() => {
    const activeItems = STORE_LOAD_ITEMS.filter((i) => selectedIds.includes(i.id));
    const totalInstalledKw = Number(
      activeItems.reduce((sum, item) => sum + item.kw, 0).toFixed(1)
    );
    const peakKw = Number(((totalInstalledKw * simultaneousPct) / 100).toFixed(1));

    let tier = "5kW (소형 일반상가 기본)";
    let phaseNotice = "단상 220V 유지 가능 (메인 30A)";
    let statusTone: "ok" | "warn" | "danger" = "ok";

    if (peakKw > 14) {
      tier = "20kW 이상 증설 + 삼상 380V 검토";
      phaseNotice = "20kW부터는 한국전력 시설부담금과 삼상 380V 분전반 공사가 필요합니다.";
      statusTone = "danger";
    } else if (peakKw > 9.5) {
      tier = "15kW 계약전력 권장 (여유 15~20%)";
      phaseNotice = "단상 최대 구간 또는 삼상 380V 분배 권장 (동시 가열 기기 주의)";
      statusTone = "warn";
    } else if (peakKw > 4.8) {
      tier = "10kW 계약전력 권장";
      phaseNotice = "일반 5kW 상가라면 한전 증설(5kW에서 10kW) 및 간선 굵기 점검 필수";
      statusTone = "warn";
    }

    const barMax = 22;
    const barPct = Math.min(100, Math.round((peakKw / barMax) * 100));

    return { totalInstalledKw, peakKw, tier, phaseNotice, statusTone, barPct, activeCount: activeItems.length };
  }, [selectedIds, simultaneousPct]);

  return (
    <ToolCard
      badge="전기 용량 시뮬레이터"
      title="매장 계약전력(kW) 합계 & 증설 여부 진단기"
      subtitle="창업·추가 도입할 장비를 체크하면 동시 피크 전력(kW)과 5kW·10kW·20kW 경계 초과 여부를 계산합니다."
      iconPath={ICON.bolt}
      onReset={() => {
        setSelectedIds(STORE_LOAD_ITEMS.filter((i) => i.defaultChecked).map((i) => i.id));
        setSimultaneousPct(85);
      }}
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 space-y-2">
          {STORE_LOAD_ITEMS.map((item) => {
            const checked = selectedIds.includes(item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => toggleItem(item.id)}
                className={`w-full flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-colors ${
                  checked
                    ? "border-hb-ink bg-white"
                    : "border-hb-border bg-white/60 text-hb-text-muted"
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                      checked
                        ? "bg-hb-ink border-hb-ink text-white"
                        : "bg-white border-hb-border-strong text-transparent"
                    }`}
                  >
                    <Icon d={ICON.check} className="w-3 h-3" />
                  </span>
                  <span className={`text-hb-xs sm:text-hb-sm font-medium truncate ${checked ? "text-hb-ink font-semibold" : "text-hb-text-muted"}`}>
                    {item.label}
                  </span>
                </div>
                <span className="shrink-0 text-hb-xs font-semibold text-hb-ink tabular-nums">
                  {item.kw.toFixed(1)} kW
                </span>
              </button>
            );
          })}

          <div className="pt-2 rounded-xl bg-white p-3.5 sm:p-4">
            <div className="flex items-center justify-between text-hb-xs">
              <label htmlFor="simultaneous-rate" className="font-semibold text-hb-ink">
                동시 가동률 적용 (피크 시간대 기준)
              </label>
              <span className="font-bold text-hb-ink tabular-nums">{simultaneousPct}%</span>
            </div>
            <input
              id="simultaneous-rate"
              type="range"
              min={65}
              max={100}
              step={5}
              value={simultaneousPct}
              onChange={(e) => setSimultaneousPct(Number(e.target.value))}
              className="mt-2 w-full accent-hb-ink cursor-pointer"
            />
          </div>
        </div>

        <div className="lg:col-span-5 rounded-xl border border-hb-border bg-white p-4 flex flex-col justify-between space-y-4">
          <div>
            <p className="text-hb-xs font-medium text-hb-text-muted">예상 동시 피크 부하 ({summary.activeCount}개 선택)</p>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-hb-2xl font-bold text-hb-ink tabular-nums">{summary.peakKw} kW</span>
              <span className="text-hb-xs text-hb-text-muted tabular-nums">(설비 합계 {summary.totalInstalledKw} kW)</span>
            </div>

            {/* 계약전력 기준 막대 */}
            <div className="mt-4 space-y-1.5">
              <div className="relative h-3 w-full rounded-full bg-hb-warm overflow-hidden">
                <div
                  className={`h-full rounded-full transition-[width,background-color] duration-300 ${
                    summary.statusTone === "danger"
                      ? "bg-hb-brand"
                      : summary.statusTone === "warn"
                        ? "bg-hb-warning"
                        : "bg-hb-trust"
                  }`}
                  style={{ width: `${summary.barPct}%` }}
                />
              </div>
              <div className="flex justify-between text-hb-xs text-hb-text-muted font-medium">
                <span>0</span>
                <span>5kW(기본)</span>
                <span>10kW</span>
                <span>15kW</span>
                <span>20kW+</span>
              </div>
            </div>

            <div className="mt-4 rounded-xl bg-hb-canvas p-3 space-y-1">
              <p className="text-hb-xs font-medium text-hb-text-muted">권장 계약전력 구간</p>
              <p className="text-hb-sm font-semibold text-hb-ink">{summary.tier}</p>
            </div>
          </div>

          <div
            className={`rounded-xl border p-3 text-hb-xs leading-relaxed ${
              summary.statusTone === "danger"
                ? "border-hb-orange-border bg-hb-orange-subtle text-hb-brand-text"
                : summary.statusTone === "warn"
                  ? "border-hb-border-strong bg-hb-canvas text-hb-warning"
                  : "border-hb-trust/25 bg-hb-trust-soft text-hb-trust"
            }`}
          >
            <p className="font-semibold">현장 전기 점검 포인트</p>
            <p className="mt-1">{summary.phaseNotice}</p>
          </div>
          <ToolActionCtas
            galleryHref="/gallery?category=업소용기기"
            galleryLabel="업소용 설비 실매물 보기"
            inquiryType="bulk"
            inquiryCategory="업소용기기"
            inquiryTitle={`[전력 계산기] 예상 피크 ${summary.peakKw}kW (${summary.activeCount}개 설비) 상담`}
            envNote={`선택 설비 ${summary.activeCount}개 합계 ${summary.totalInstalledKw}kW / 동시사용률 ${simultaneousPct}% 피크 ${summary.peakKw}kW / 권장 ${summary.tier}`}
          />
        </div>
      </div>
    </ToolCard>
  );
}

/* ------------------------------------------------------------------ */
/*  3. 출입문 통로 · 엘리베이터 · 사다리차 진입 판정기                     */
/* ------------------------------------------------------------------ */
const APPLIANCE_SIZE_PRESETS = [
  { id: "side-by-side", label: "양문형 냉장고 (800L급)", width: 912, depth: 820, doorDetachDepth: 730, tallNoLay: true },
  { id: "box45", label: "45박스 업소용 냉장고", width: 1260, depth: 800, doorDetachDepth: 735, tallNoLay: true },
  { id: "washer24", label: "대형 드럼세탁기 (24kg)", width: 686, depth: 820, doorDetachDepth: 750, tallNoLay: false },
  { id: "aircon-stand", label: "중대형 스탠드 에어컨", width: 520, depth: 340, doorDetachDepth: 340, tallNoLay: true },
] as const;

function ClearanceEntryTool() {
  const [presetId, setPresetId] = useState<(typeof APPLIANCE_SIZE_PRESETS)[number]["id"]>("side-by-side");
  const [doorWidthMm, setDoorWidthMm] = useState<number>(800);
  const [floorType, setFloorType] = useState<"ground" | "elevator" | "stairs">("elevator");

  const selected = useMemo(
    () => APPLIANCE_SIZE_PRESETS.find((p) => p.id === presetId) ?? APPLIANCE_SIZE_PRESETS[0],
    [presetId]
  );

  const judgment = useMemo(() => {
    const minPassSide = Math.min(selected.width, selected.depth);
    const detachedSide = Math.min(selected.width, selected.doorDetachDepth);
    const clearance = doorWidthMm - minPassSide;
    const detachedClearance = doorWidthMm - detachedSide;

    let statusLabel = "정상 진입 가능";
    let tone: "ok" | "warn" | "danger" = "ok";
    let detail = `가장 좁은 진입 통로(${doorWidthMm}mm) 대비 여유 ${clearance}mm가 확보됩니다.`;

    if (clearance < 0 && detachedClearance >= 20) {
      statusLabel = "도어 분리 후 통과 가능";
      tone = "warn";
      detail = `도어를 달고는 ${Math.abs(clearance)}mm 걸리지만, 현관 전 문짝·경첩을 분리하면 ${detachedClearance}mm 여유로 통과합니다.`;
    } else if (detachedClearance < 20) {
      statusLabel = floorType === "stairs" ? "사다리차 · 샷시 창문 진입 권장" : "통로 간섭 (사다리차 확인)";
      tone = "danger";
      detail = `도어 탈거 시에도 여유가 부족(${detachedClearance}mm)해 찍힘 위험이 큽니다. 베란다·외부 창호 폭 확인이 필요합니다.`;
    } else if (floorType === "stairs") {
      statusLabel = "계단 회전폭 · 사다리차 병행 검토";
      tone = "warn";
      detail = "직선 출입문 폭은 맞지만 계단 참 회전 반경(최소 1,100mm)과 눕힘 금지(오일 역류)를 확인하세요.";
    }

    const fitRatio = Math.min(100, Math.round((minPassSide / doorWidthMm) * 100));
    return { minPassSide, clearance, detachedClearance, statusLabel, tone, detail, fitRatio };
  }, [selected, doorWidthMm, floorType]);

  return (
    <ToolCard
      badge="현장 반입 판정기"
      title="출입문 폭 · 도어 탈거 · 사다리차 필요 여부 판정기"
      subtitle="문틀 안쪽 유효 폭(손잡이 제외)과 제품 규격을 비교해 반입 가능 여부를 확인합니다."
      iconPath={ICON.ruler}
      onReset={() => {
        setPresetId("side-by-side");
        setDoorWidthMm(800);
        setFloorType("elevator");
      }}
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {APPLIANCE_SIZE_PRESETS.map((item) => {
              const active = presetId === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setPresetId(item.id)}
                  className={`rounded-xl border p-3 text-left transition-colors ${
                    active
                      ? "border-hb-ink bg-hb-ink text-white"
                      : "border-hb-border bg-white hover:border-hb-border-strong"
                  }`}
                >
                  <p className={`text-hb-xs font-semibold ${active ? "text-white" : "text-hb-ink"}`}>
                    {item.label}
                  </p>
                  <p className={`mt-0.5 text-hb-xs tabular-nums ${active ? "text-white/75" : "text-hb-text-muted"}`}>
                    W {item.width} x D {item.depth}mm (탈거 시 {item.doorDetachDepth}mm)
                  </p>
                </button>
              );
            })}
          </div>

          <div className="rounded-xl bg-white p-3.5 sm:p-4">
            <div className="flex items-center justify-between text-hb-xs mb-2">
              <label htmlFor="door-width-range" className="font-semibold text-hb-ink">
                현관문 · 엘리베이터 · 주방 문 최소 유효폭
              </label>
              <span className="text-hb-base font-bold text-hb-ink tabular-nums">{doorWidthMm} mm</span>
            </div>
            <input
              id="door-width-range"
              type="range"
              min={680}
              max={1050}
              step={10}
              value={doorWidthMm}
              onChange={(e) => setDoorWidthMm(Number(e.target.value))}
              className="w-full accent-hb-ink cursor-pointer"
            />
            <div className="mt-2 flex flex-wrap gap-1.5">
              {[
                { label: "구형 방문 730", v: 730 },
                { label: "소형 엘리베이터 780", v: 780 },
                { label: "표준 현관 820", v: 820 },
                { label: "상가 양개 950", v: 950 },
              ].map((b) => (
                <button
                  key={b.label}
                  type="button"
                  onClick={() => setDoorWidthMm(b.v)}
                  className={`rounded-lg border px-2.5 py-1 text-hb-xs font-medium ${
                    doorWidthMm === b.v
                      ? "bg-hb-ink text-white border-hb-ink font-semibold"
                      : "bg-hb-canvas text-hb-text-secondary border-hb-border"
                  }`}
                >
                  {b.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {[
              { id: "ground", label: "1층 · 단차 없음" },
              { id: "elevator", label: "엘리베이터 이용" },
              { id: "stairs", label: "2층 이상 계단" },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFloorType(f.id as "ground" | "elevator" | "stairs")}
                className={`rounded-lg border px-3 py-1.5 text-hb-xs font-medium ${
                  floorType === f.id
                    ? "border-hb-ink bg-hb-ink text-white font-semibold"
                    : "border-hb-border bg-white text-hb-text-secondary"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 rounded-xl border border-hb-border bg-white p-4 flex flex-col justify-between space-y-4">
          <div>
            <span
              className={`inline-block text-hb-xs font-semibold ${
                judgment.tone === "danger"
                  ? "text-hb-brand-text"
                  : judgment.tone === "warn"
                    ? "text-hb-warning"
                    : "text-hb-trust"
              }`}
            >
              {judgment.statusLabel}
            </span>

            {/* 문틀 vs 기기 폭 시각 비교 막대 */}
            <div className="mt-3 space-y-2">
              <div className="flex justify-between text-hb-xs font-medium text-hb-text-secondary tabular-nums">
                <span>기기 최소 통과폭: {judgment.minPassSide}mm</span>
                <span>문폭: {doorWidthMm}mm</span>
              </div>
              <div className="h-3.5 w-full rounded-full bg-hb-warm overflow-hidden p-0.5">
                <div
                  className={`h-full rounded-full transition-[width,background-color] duration-300 ${
                    judgment.tone === "danger"
                      ? "bg-hb-brand"
                      : judgment.tone === "warn"
                        ? "bg-hb-warning"
                        : "bg-hb-trust"
                  }`}
                  style={{ width: `${judgment.fitRatio}%` }}
                />
              </div>
              <p className="text-hb-xs text-hb-text-muted tabular-nums">
                도어 분리 시 최소 폭 {selected.doorDetachDepth}mm 기준 여유:{" "}
                <strong className="text-hb-ink">
                  {judgment.detachedClearance >= 0
                    ? `+${judgment.detachedClearance}mm`
                    : `${judgment.detachedClearance}mm 부족`}
                </strong>
              </p>
            </div>
          </div>

          <div className="rounded-xl bg-hb-canvas p-3 text-hb-xs text-hb-text-secondary leading-relaxed space-y-1">
            <p className="font-semibold text-hb-ink">반입 및 운반 주의사항</p>
            <p>{judgment.detail}</p>
            {selected.tallNoLay && (
              <p className="font-medium text-hb-brand-text">
                콤프레샤 탑재 기기는 수직 운반 원칙(부득이 기울일 때도 45도 이내, 설치 후 최소 2~4시간 안정화)을 지켜야 합니다.
              </p>
            )}
          </div>
          {(() => {
            const galleryCat =
              presetId === "box45"
                ? "업소용기기"
                : presetId === "washer24"
                  ? "세탁기/건조기"
                  : presetId === "aircon-stand"
                    ? "에어컨/냉난방기"
                    : "냉장고";
            const floorText =
              floorType === "ground"
                ? "1층 지상"
                : floorType === "elevator"
                  ? "엘리베이터 이동"
                  : "2층 이상 계단";
            return (
              <ToolActionCtas
                galleryHref={`/gallery?category=${encodeURIComponent(galleryCat)}`}
                galleryLabel={`${galleryCat} 매물 보기`}
                inquiryType="buy"
                inquiryCategory={galleryCat}
                inquiryTitle={`[반입 계산기] ${selected.label} · 문폭 ${doorWidthMm}mm (${judgment.statusLabel})`}
                envNote={`품목: ${selected.label} / 최소 문폭 ${doorWidthMm}mm / ${floorText} / 판정: ${judgment.statusLabel}`}
              />
            );
          })()}
        </div>
      </div>
    </ToolCard>
  );
}

/* ------------------------------------------------------------------ */
/*  4. 에너지 라벨 kWh & 기기 차액 회수기간 계산기                         */
/* ------------------------------------------------------------------ */
function EnergyPaybackTool() {
  const [priceHighMan, setPriceHighMan] = useState<number>(130);
  const [kwhHigh, setKwhHigh] = useState<number>(28);
  const [priceAltMan, setPriceAltMan] = useState<number>(58);
  const [kwhAlt, setKwhAlt] = useState<number>(38);
  const [wonPerKwh, setWonPerKwh] = useState<number>(210);

  const calc = useMemo(() => {
    const priceDiffWon = Math.max(0, (priceHighMan - priceAltMan) * 10000);
    const monthlyKwhDiff = kwhAlt - kwhHigh;
    const monthlyFeeDiff = Math.round(monthlyKwhDiff * wonPerKwh);
    const annualFeeDiff = monthlyFeeDiff * 12;

    let headline = "";
    let detail = "";
    let paybackYears = 0;

    if (monthlyKwhDiff <= 0 && priceHighMan > priceAltMan) {
      headline = "차액 회수 불가 (알뜰 모델이 kWh·가격 모두 유리)";
      detail = "비교 대상 B의 월 소비전력이 A와 같거나 더 적어, 초기 구매가 절감액이 그대로 순이익입니다.";
    } else if (monthlyFeeDiff > 0 && priceDiffWon > 0) {
      const months = Math.round(priceDiffWon / monthlyFeeDiff);
      paybackYears = Number((months / 12).toFixed(1));
      headline = `약 ${months}개월 (${paybackYears}년) 후 차액 회수`;
      detail = `기기 가격 차이 ${(priceDiffWon / 10000).toLocaleString()}만원을 월 전기요금 절감(${monthlyFeeDiff.toLocaleString()}원/월)으로 메우는 데 ${paybackYears}년이 걸립니다.`;
    } else {
      headline = "초기 비용 동일 또는 고효율 즉시 이득";
      detail = "구매 가격 차이가 없으므로 월 kWh가 낮은 제품을 선택하는 편이 매달 전기요금을 아낍니다.";
    }

    const maxKwh = Math.max(kwhHigh, kwhAlt, 1);
    return {
      priceDiffWon,
      monthlyKwhDiff,
      monthlyFeeDiff,
      annualFeeDiff,
      headline,
      detail,
      paybackYears,
      highPct: Math.round((kwhHigh / maxKwh) * 100),
      altPct: Math.round((kwhAlt / maxKwh) * 100),
    };
  }, [priceHighMan, kwhHigh, priceAltMan, kwhAlt, wonPerKwh]);

  return (
    <ToolCard
      badge="전기요금 · ROI 계산기"
      title="등급 숫자 대신 라벨 kWh로 계산하는 기기 차액 회수기간"
      subtitle="신품 1등급 vs 최신 3~4등급·중고 가전의 구매가 차액을 전기요금으로 회수하는 데 몇 년이 걸리는지 확인해 보세요."
      iconPath={ICON.sparkles}
      onReset={() => {
        setPriceHighMan(130);
        setKwhHigh(28);
        setPriceAltMan(58);
        setKwhAlt(38);
        setWonPerKwh(210);
      }}
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* 모델 A */}
            <div className="rounded-xl bg-white p-3.5 sm:p-4 space-y-2.5">
              <p className="text-hb-xs font-semibold text-hb-ink">비교 모델 A (신품·고효율 기준)</p>
              <label className="block text-hb-xs text-hb-text-muted">
                구매 가격: <strong className="text-hb-ink tabular-nums">{priceHighMan}만원</strong>
                <input
                  type="range"
                  min={20}
                  max={350}
                  step={5}
                  value={priceHighMan}
                  onChange={(e) => setPriceHighMan(Number(e.target.value))}
                  className="mt-1 w-full accent-hb-ink"
                />
              </label>
              <label className="block text-hb-xs text-hb-text-muted">
                월 소비전력: <strong className="text-hb-trust tabular-nums">{kwhHigh} kWh/월</strong>
                <input
                  type="range"
                  min={15}
                  max={180}
                  step={2}
                  value={kwhHigh}
                  onChange={(e) => setKwhHigh(Number(e.target.value))}
                  className="mt-1 w-full accent-hb-trust"
                />
              </label>
            </div>

            {/* 모델 B */}
            <div className="rounded-xl bg-white p-3.5 sm:p-4 space-y-2.5">
              <p className="text-hb-xs font-semibold text-hb-brand-text">비교 모델 B (3~4등급 · 중고 알뜰)</p>
              <label className="block text-hb-xs text-hb-text-muted">
                구매 가격: <strong className="text-hb-ink tabular-nums">{priceAltMan}만원</strong>
                <input
                  type="range"
                  min={15}
                  max={300}
                  step={5}
                  value={priceAltMan}
                  onChange={(e) => setPriceAltMan(Number(e.target.value))}
                  className="mt-1 w-full accent-hb-brand"
                />
              </label>
              <label className="block text-hb-xs text-hb-text-muted">
                월 소비전력: <strong className="text-hb-brand-text tabular-nums">{kwhAlt} kWh/월</strong>
                <input
                  type="range"
                  min={15}
                  max={180}
                  step={2}
                  value={kwhAlt}
                  onChange={(e) => setKwhAlt(Number(e.target.value))}
                  className="mt-1 w-full accent-hb-brand"
                />
              </label>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 rounded-xl bg-white px-3.5 py-2.5">
            <span className="text-hb-xs font-semibold text-hb-ink mr-1">적용 단가:</span>
            {[
              { label: "상가 일반용 160원", v: 160 },
              { label: "가정 중간구간 210원", v: 210 },
              { label: "여름 고누진 310원", v: 310 },
            ].map((t) => (
              <button
                key={t.label}
                type="button"
                onClick={() => setWonPerKwh(t.v)}
                className={`rounded-lg border px-2.5 py-1 text-hb-xs font-medium ${
                  wonPerKwh === t.v
                    ? "bg-hb-ink text-white border-hb-ink font-semibold"
                    : "bg-hb-canvas text-hb-text-secondary border-hb-border"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 rounded-xl border border-hb-border bg-white p-4 flex flex-col justify-between space-y-4">
          <div>
            <p className="text-hb-xs font-medium text-hb-text-muted">손익분기 판정</p>
            <p className="mt-1 text-hb-lg font-bold text-hb-ink leading-snug tabular-nums">
              {calc.headline}
            </p>

            <div className="mt-3 space-y-2 text-hb-xs">
              <div>
                <div className="flex justify-between font-medium text-hb-text-secondary tabular-nums">
                  <span>모델 A ({kwhHigh}kWh)</span>
                  <span>월 {Math.round(kwhHigh * wonPerKwh).toLocaleString()}원</span>
                </div>
                <div className="mt-1 h-2.5 w-full rounded-full bg-hb-warm overflow-hidden">
                  <div className="h-full bg-hb-trust rounded-full" style={{ width: `${calc.highPct}%` }} />
                </div>
              </div>
              <div>
                <div className="flex justify-between font-medium text-hb-text-secondary tabular-nums">
                  <span>모델 B ({kwhAlt}kWh)</span>
                  <span>월 {Math.round(kwhAlt * wonPerKwh).toLocaleString()}원</span>
                </div>
                <div className="mt-1 h-2.5 w-full rounded-full bg-hb-warm overflow-hidden">
                  <div className="h-full bg-hb-brand rounded-full" style={{ width: `${calc.altPct}%` }} />
                </div>
              </div>
            </div>

            <dl className="mt-4 space-y-1.5 border-t border-hb-border pt-3 text-hb-xs">
              <div className="flex justify-between">
                <dt className="text-hb-text-muted">초기 구매가 차이</dt>
                <dd className="font-semibold text-hb-ink tabular-nums">{(calc.priceDiffWon / 10000).toLocaleString()}만원</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-hb-text-muted">월 전기요금 차이</dt>
                <dd className="font-semibold text-hb-trust tabular-nums">
                  {calc.monthlyFeeDiff >= 0
                    ? `월 ${calc.monthlyFeeDiff.toLocaleString()}원`
                    : `모델 B가 월 ${Math.abs(calc.monthlyFeeDiff).toLocaleString()}원 절감`}
                </dd>
              </div>
            </dl>
          </div>

          <div className="rounded-xl bg-hb-canvas p-3 text-hb-xs text-hb-text-secondary leading-relaxed">
            <p>{calc.detail}</p>
            <p className="mt-1 text-hb-text-muted">
              {STORE.name}에서는 연식·소비전력 kWh 대비 가격 효율이 높은 모델 위주로 맞춤 추천해 드립니다.
            </p>
          </div>
          <ToolActionCtas
            galleryHref="/gallery"
            galleryLabel="전 품목 연식·효율 매물 보기"
            inquiryType="buy"
            inquiryCategory="기타"
            inquiryTitle={`[ROI 계산기] 구매차액 ${(calc.priceDiffWon / 10000).toLocaleString()}만원 · ${calc.headline}`}
            envNote={`모델 A(${priceHighMan}만원, 월 ${kwhHigh}kWh) vs 모델 B(${priceAltMan}만원, 월 ${kwhAlt}kWh) / 단가 ${wonPerKwh}원 / 결과: ${calc.headline}`}
          />
        </div>
      </div>
    </ToolCard>
  );
}

/* ------------------------------------------------------------------ */
/*  외부 Export 진입점                                                  */
/* ------------------------------------------------------------------ */
export function GuideInteractiveTool({ slug }: { slug: string }): React.ReactElement | null {
  const kind = SLUG_TO_GUIDE_TOOL[slug];
  if (!kind) return null;

  switch (kind) {
    case "aircon-sizing":
      return <AirconSizingTool />;
    case "power-contract":
      return <PowerContractTool />;
    case "clearance-entry":
      return <ClearanceEntryTool />;
    case "energy-payback":
      return <EnergyPaybackTool />;
  }
}
