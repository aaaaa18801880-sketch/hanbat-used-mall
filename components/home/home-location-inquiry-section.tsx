// 파일 경로: components/home/home-location-inquiry-section.tsx
"use client";

import React, { useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import { SectionHeading } from "../../lib/ui";
import { Icon, ICON } from "../../lib/icons";
import {
  STORE,
  STORE_MERCHANT_POLICY,
  STORE_NAVIGATION,
  INQUIRY_STATUS,
  isMobileNavigationDevice,
  maskName,
  getInquiryTypeLabel,
  telHref,
  type InquiryTypeValue,
} from "../../lib/site";
import {
  formatInquiryRelativeDate,
  getInquiryTypeTone,
  isInquiryAnswered,
} from "../../lib/inquiry-feed";
import { StoreDirectionsMap } from "../showroom/store-directions-map";

export type HomeInquiryRow = {
  id: string | number;
  inquiry_type?: string | null;
  category: string | null;
  name: string | null;
  masked_name?: string | null;
  status: string | null;
  is_notice: boolean | null;
  created_at?: string | null;
};

const INITIAL_RECENT_COUNT = 7;

const QUICK_FAQS: ReadonlyArray<{ q: string; a: string }> = [
  {
    q: "배송과 방문 매입은 어느 지역까지 가능한가요?",
    a: "대전 전 지역을 비롯해 세종·청주·천안·공주·계룡·논산 등 충청권 전역에 매장 기사가 직접 배송·설치 및 방문 매입을 진행합니다.",
  },
  {
    q: "사용 중 이상이 생기면 A/S는 어떻게 접수하나요?",
    a: `대표전화(${STORE.tel})나 카카오톡으로 증상을 알려주시면 기사 확인 후 점검해 드립니다. ${STORE_MERCHANT_POLICY.warrantyAircon} · ${STORE_MERCHANT_POLICY.warrantyMajor} 범위에서 정상 사용 중 고장은 수리 또는 동급 교환으로 안내합니다.`,
  },
  {
    q: "기존 가전 수거나 보상판매도 같이 되나요?",
    a: "새 가전 배송일에 기존 가전을 현장에서 바로 수거할 수 있습니다. 연식과 작동 상태가 양호한 제품은 매입 금액만큼 차감하는 보상판매로 안내해 드립니다.",
  },
  {
    q: "계단 운반·에어컨 설치비·세금계산서 발급은요?",
    a: "엘리베이터 없는 2층 이상, 사다리차, 에어컨 배관 추가 등 현장 조건에 따른 비용은 사전에 안내해 드립니다. 카드 결제·현금영수증·사업자 전자세금계산서 발행 모두 가능합니다.",
  },
];

const emptySubscribe = () => () => {};
let cachedClientNowMs: number | null = null;
function getClientNowSnapshot(): number {
  if (cachedClientNowMs === null) {
    cachedClientNowMs = Date.now();
  }
  return cachedClientNowMs;
}
function getServerNowSnapshot(): number | null {
  return null;
}

function formatInquiryStaticDateKst(isoDate?: string | null): string {
  if (!isoDate) return "";
  const ts = new Date(isoDate).getTime();
  if (Number.isNaN(ts)) return "";
  const kst = new Date(ts + 9 * 60 * 60 * 1000);
  const mm = String(kst.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(kst.getUTCDate()).padStart(2, "0");
  return `${mm}.${dd}`;
}

export function HomeLocationInquirySection({
  recent,
  onOpenInquiry,
}: {
  recent: HomeInquiryRow[];
  onOpenInquiry: (type?: InquiryTypeValue, productTitle?: string) => void;
}) {
  const [mapMode, setMapMode] = useState<"schematic" | "exterior">("schematic");
  const [rightTab, setRightTab] = useState<"recent" | "faq">(() =>
    recent.length >= 3 ? "recent" : "faq"
  );
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const [showAllRecent, setShowAllRecent] = useState(false);
  const clientNowMs = useSyncExternalStore(
    emptySubscribe,
    getClientNowSnapshot,
    getServerNowSnapshot
  );

  // 상세 페이지 등에서 /#faq-section으로 진입하면 자주 묻는 질문 탭을 자동으로 활성화
  useEffect(() => {
    const syncHash = () => {
      if (typeof window !== "undefined" && window.location.hash === "#faq-section") {
        setRightTab("faq");
      }
    };
    syncHash();
    window.addEventListener("hashchange", syncHash);
    return () => window.removeEventListener("hashchange", syncHash);
  }, []);

  const handleCopyAddress = async () => {
    try {
      await navigator.clipboard.writeText(STORE.roadAddress);
      toast.success(`도로명 주소(${STORE.roadAddress})가 복사되었습니다.`);
    } catch {
      toast.error("주소 복사에 실패했습니다.");
    }
  };

  const handleTmapClick = async (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (isMobileNavigationDevice()) return;
    e.preventDefault();
    try {
      await navigator.clipboard.writeText(STORE.roadAddress);
      toast(
        "티맵 길안내는 스마트폰 앱 전용입니다. 도로명 주소를 복사했으니 모바일에서 실행하거나 네이버·카카오맵을 이용해 주세요.",
        { duration: 4000 }
      );
    } catch {
      toast(
        "티맵 길안내는 스마트폰 앱에서 바로 실행됩니다. PC에서는 네이버 지도·카카오맵을 이용해 주세요.",
        { duration: 4000 }
      );
    }
  };

  return (
    <section
      id="inquiry-section"
      className="hb-section-deferred border-b border-hb-border bg-hb-canvas py-14 sm:py-20"
      aria-labelledby="cta-title"
    >
      <div className="hb-container">
        <SectionHeading
          title={
            <span id="cta-title" className="[text-wrap:balance]">
              매장 오시는 길 ·{" "}
              <span className="hb-heading-accent">실시간 문의</span>
            </span>
          }
        />

        <div className="mt-6 grid gap-5 lg:grid-cols-12 items-stretch">
          {/* 좌측 (7열): 전시장 외관 · 오시는 길 약도 일체형 카드 (#location-section) */}
          <div
            id="location-section"
            aria-labelledby="location-title"
            className="scroll-mt-24 lg:col-span-7 min-w-0 flex flex-col overflow-hidden rounded-xl border border-hb-border bg-white shadow-2xs"
          >
            {/* 상단 단일 뷰 전환 헤더 */}
            <div className="flex items-center justify-between gap-2 border-b border-hb-border bg-white px-4 py-3 sm:px-5">
              <div
                role="tablist"
                aria-label="매장 안내 보기 방식"
                className="grid w-full grid-cols-2 sm:inline-flex sm:w-auto items-center gap-0.5 rounded bg-hb-canvas p-0.5 border border-hb-border"
              >
                {(
                  [
                    { id: "schematic", label: "오시는 길 약도" },
                    { id: "exterior", label: "전시장 외관" },
                  ] as const
                ).map((tab) => {
                  const active = mapMode === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setMapMode(tab.id)}
                      className={`min-h-[34px] sm:min-h-0 rounded px-3 py-1.5 text-hb-xs font-bold whitespace-nowrap transition-colors cursor-pointer text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation] ${
                        active
                          ? "bg-hb-ink text-white"
                          : "text-hb-text-secondary hover:text-hb-ink"
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
              <span className="hidden sm:inline text-hb-xs font-medium text-hb-text-muted whitespace-nowrap">
                1·2층 오프라인 전시장 · 매장 앞 주차
              </span>
            </div>

            {mapMode === "schematic" ? (
              <div className="sm:h-[340px] w-full">
                <StoreDirectionsMap hideAddressBar fitHeight hidePhotos minimal />
              </div>
            ) : (
              <div className="relative aspect-[16/10] sm:aspect-auto sm:h-[340px] w-full overflow-hidden bg-hb-ink">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/store-exterior-front-760w.webp"
                  srcSet="/images/store-exterior-front-760w.webp 760w, /images/store-exterior-front-1520w.webp 1520w"
                  sizes="(max-width: 1024px) 100vw, 720px"
                  alt={`${STORE.name} ${STORE.roadAddress} 1·2층 전시장 외관 전경`}
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover object-center"
                />
              </div>
            )}

            <div className="px-4 sm:px-5 py-4 flex-1 flex flex-col justify-between border-t border-hb-border bg-white space-y-3.5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0 space-y-0.5">
                  <p
                    id="location-title"
                    className="text-hb-base font-bold text-hb-ink tracking-tight break-keep"
                  >
                    {STORE.roadAddress}
                  </p>
                  <p className="text-hb-xs text-hb-text-muted break-keep">
                    {STORE.hours} ({STORE.closed})
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleCopyAddress}
                  className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded border border-hb-border-strong bg-white px-3.5 text-hb-xs font-semibold text-hb-ink transition-[border-color,background-color,color,transform] duration-150 hover:border-hb-ink hover:bg-hb-ink hover:text-white active:scale-[0.98] cursor-pointer w-full sm:w-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation]"
                >
                  <Icon d={ICON.copy} className="w-3.5 h-3.5 shrink-0" />
                  <span>주소 복사</span>
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <a
                  href={STORE_NAVIGATION.naverTo}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-10 items-center justify-center gap-1 rounded border border-hb-border bg-hb-canvas px-3 text-hb-xs font-semibold text-hb-ink whitespace-nowrap transition-[border-color,background-color,color,transform] duration-150 hover:border-hb-ink hover:bg-hb-ink hover:text-white active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation]"
                >
                  <span>네이버 지도</span>
                  <Icon d={ICON.external} className="w-3 h-3 shrink-0 opacity-55" />
                </a>
                <a
                  href={STORE_NAVIGATION.kakaoTo}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-10 items-center justify-center gap-1 rounded border border-hb-border bg-hb-canvas px-3 text-hb-xs font-semibold text-hb-ink whitespace-nowrap transition-[border-color,background-color,color,transform] duration-150 hover:border-hb-ink hover:bg-hb-ink hover:text-white active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation]"
                >
                  <span>카카오맵</span>
                  <Icon d={ICON.external} className="w-3 h-3 shrink-0 opacity-55" />
                </a>
                <a
                  href={STORE_NAVIGATION.tmapUrl}
                  onClick={handleTmapClick}
                  className="inline-flex h-10 items-center justify-center gap-1 rounded border border-hb-border bg-hb-canvas px-3 text-hb-xs font-semibold text-hb-ink whitespace-nowrap transition-[border-color,background-color,color,transform] duration-150 hover:border-hb-ink hover:bg-hb-ink hover:text-white active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation]"
                >
                  <span>티맵 길안내</span>
                  <Icon d={ICON.external} className="w-3 h-3 shrink-0 opacity-55" />
                </a>
                <a
                  href={STORE.daangnLocalProfile}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-10 items-center justify-center gap-1 rounded border border-hb-border bg-hb-canvas px-3 text-hb-xs font-semibold text-hb-ink whitespace-nowrap transition-[border-color,background-color,color,transform] duration-150 hover:border-hb-ink hover:bg-hb-ink hover:text-white active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation]"
                >
                  <span>당근 비즈</span>
                  <Icon d={ICON.external} className="w-3 h-3 shrink-0 opacity-55" />
                </a>
              </div>
            </div>
          </div>

          {/* 우측 (5열): 실시간 문의 현황 · 자주 묻는 질문 통합 보드 (#faq-section) */}
          <div
            id="faq-section"
            className="scroll-mt-24 lg:col-span-5 min-w-0 flex flex-col justify-between"
          >
            <div className="rounded-xl border border-hb-border bg-white shadow-2xs overflow-hidden flex-1 flex flex-col justify-between">
              <div>
                <div className="bg-white border-b border-hb-border px-4 py-3 sm:px-5">
                  <div className="flex items-center justify-between gap-2">
                    <div
                      role="tablist"
                      aria-label="문의 현황 및 자주 묻는 질문"
                      className="inline-flex items-center gap-0.5 rounded bg-hb-canvas p-0.5 border border-hb-border"
                    >
                      {(
                        [
                          { id: "recent", label: "실시간 문의" },
                          { id: "faq", label: "자주 묻는 질문" },
                        ] as const
                      ).map((tab) => {
                        const active = rightTab === tab.id;
                        return (
                          <button
                            key={tab.id}
                            type="button"
                            role="tab"
                            aria-selected={active}
                            onClick={() => setRightTab(tab.id)}
                            className={`min-h-[34px] sm:min-h-0 rounded px-3 py-1.5 text-hb-xs font-bold whitespace-nowrap transition-colors cursor-pointer text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation] ${
                              active
                                ? "bg-hb-ink text-white"
                                : "text-hb-text-secondary hover:text-hb-ink"
                            }`}
                          >
                            {tab.label}
                          </button>
                        );
                      })}
                    </div>
                    <Link
                      href="/inquiry"
                      className="inline-flex items-center gap-0.5 rounded text-hb-xs font-bold text-hb-brand-text hover:underline shrink-0 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink"
                    >
                      <span>전체 게시판</span>
                      <Icon d={ICON.right} className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>

                {/* 탭 콘텐츠: 실시간 문의 리스트 vs 자주 묻는 질문 4선 */}
                {rightTab === "faq" ? (
                  <div className="divide-y divide-hb-border px-4 sm:px-5">
                    {QUICK_FAQS.map((item, idx) => {
                      const open = openFaqIdx === idx;
                      return (
                        <div key={item.q} className="py-1">
                          <button
                            type="button"
                            aria-expanded={open}
                            aria-controls={`quick-faq-panel-${idx}`}
                            onClick={() => setOpenFaqIdx(open ? null : idx)}
                            className="flex w-full items-center justify-between gap-3 py-3 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink rounded [touch-action:manipulation]"
                          >
                            <span className="flex items-center gap-2.5 min-w-0">
                              <span
                                className={`grid h-5 w-5 shrink-0 place-items-center rounded font-mono text-hb-xs font-bold ${
                                  open
                                    ? "bg-hb-ink text-white"
                                    : "bg-hb-canvas text-hb-text-muted border border-hb-border"
                                }`}
                                aria-hidden="true"
                              >
                                Q
                              </span>
                              <span className="text-hb-xs sm:text-hb-sm font-bold text-hb-ink leading-snug break-keep">
                                {item.q}
                              </span>
                            </span>
                            <Icon
                              d={ICON.down}
                              className={`h-4 w-4 shrink-0 text-hb-text-muted transition-transform duration-200 ${
                                open ? "rotate-180 text-hb-ink" : ""
                              }`}
                            />
                          </button>
                          <div
                            id={`quick-faq-panel-${idx}`}
                            data-open={open ? "true" : "false"}
                            aria-hidden={!open}
                            inert={!open}
                            className="hb-faq-panel"
                          >
                            <div className="hb-faq-panel-inner">
                              <p className="pb-3.5 pl-7 pr-2 text-hb-xs sm:text-hb-sm leading-relaxed text-hb-text-secondary break-keep">
                                {item.a.includes(STORE.tel)
                                  ? item.a.split(STORE.tel).map((part, pIdx, arr) => (
                                      <React.Fragment key={pIdx}>
                                        {part}
                                        {pIdx < arr.length - 1 && (
                                          <a
                                            href={telHref(STORE.tel)}
                                            className="font-bold text-hb-brand-text hover:underline tabular-nums"
                                          >
                                            {STORE.tel}
                                          </a>
                                        )}
                                      </React.Fragment>
                                    ))
                                  : item.a}
                              </p>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                <div className="px-4 sm:px-5">
                  {recent.length === 0 ? (
                    <div className="py-6 text-hb-xs text-hb-text-secondary space-y-1.5">
                      <p className="font-bold text-hb-ink">
                        비밀번호로 보호되는 1:1 비공개 견적 게시판입니다.
                      </p>
                      <p className="text-hb-text-secondary leading-relaxed break-keep">
                        가전 구매 재고 확인, 방문 매입, 식당·카페 업소용 묶음 견적을 남겨주시면 신속히 안내해 드립니다.
                      </p>
                    </div>
                  ) : (
                    <>
                      <ul className="divide-y divide-hb-border">
                        {(showAllRecent
                          ? recent
                          : recent.slice(0, INITIAL_RECENT_COUNT)
                        ).map((r) => {
                          const isDone = isInquiryAnswered(r.status);
                          const tone = getInquiryTypeTone(r.inquiry_type);
                          const cleanCategory = (
                            r.category || "상담 문의"
                          ).replace(/^\[[^\]]+\]\s*/, "");
                          const relDate =
                            clientNowMs === null
                              ? formatInquiryStaticDateKst(r.created_at)
                              : formatInquiryRelativeDate(
                                  r.created_at,
                                  clientNowMs
                                );

                          const typeTextClass =
                            tone === "sell"
                              ? "text-hb-brand-text"
                              : tone === "bulk"
                              ? "text-hb-trust"
                              : "text-hb-text-secondary";

                          return (
                            <li
                              key={r.id}
                              className="flex items-center justify-between gap-2.5 py-3 text-hb-xs"
                            >
                              <div className="flex min-w-0 flex-1 items-center gap-1.5">
                                <span
                                  className={`shrink-0 text-hb-xs font-bold whitespace-nowrap ${typeTextClass}`}
                                >
                                  {getInquiryTypeLabel(r.inquiry_type)}
                                </span>
                                <span
                                  className="text-hb-border-strong shrink-0"
                                  aria-hidden="true"
                                >
                                  ·
                                </span>
                                <span className="min-w-0 flex-1 truncate text-hb-xs sm:text-hb-sm font-semibold text-hb-ink">
                                  {cleanCategory || "상담 문의"}
                                </span>
                              </div>
                              <div className="flex shrink-0 items-center gap-1.5 text-hb-xs">
                                <span className="text-hb-text-secondary font-medium">
                                  {r.masked_name || maskName(r.name)}
                                </span>
                                {relDate && (
                                  <span className="hidden sm:inline font-mono text-hb-xs text-hb-text-muted tabular-nums">
                                    {relDate}
                                  </span>
                                )}
                                <span
                                  className="text-hb-border-strong"
                                  aria-hidden="true"
                                >
                                  ·
                                </span>
                                <span
                                  className={`text-hb-xs font-bold whitespace-nowrap ${
                                    isDone
                                      ? "text-hb-trust"
                                      : "text-hb-brand-text"
                                  }`}
                                >
                                  {r.status ?? INQUIRY_STATUS.RECEIVED}
                                </span>
                              </div>
                            </li>
                          );
                        })}
                      </ul>

                      {recent.length < 3 && (
                        <div className="my-3 rounded-lg border border-hb-border bg-hb-canvas/80 p-3.5 text-hb-xs text-hb-text-secondary space-y-1.5">
                          <p className="font-bold text-hb-ink">
                            비밀번호로 보호되는 1:1 비공개 상담
                          </p>
                          <p className="leading-relaxed break-keep">
                            방문 전 재고 확인, 사용 중인 가전 방문 매입, 식당·카페 업소용 묶음 견적을 사진과 함께 남기실 수 있습니다.
                          </p>
                        </div>
                      )}

                      {recent.length > INITIAL_RECENT_COUNT && (
                        <div className="pt-1.5 pb-1 text-center">
                          <button
                            type="button"
                            onClick={() => setShowAllRecent((v) => !v)}
                            className="inline-flex min-h-[32px] items-center gap-1 rounded px-2 text-hb-xs font-bold text-hb-text-secondary hover:text-hb-ink cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-navy [touch-action:manipulation]"
                          >
                            <span>
                              {showAllRecent
                                ? "접기"
                                : `최근 문의 ${recent.length - INITIAL_RECENT_COUNT}건 더 보기`}
                            </span>
                            <Icon
                              d={ICON.down}
                              className={`h-3.5 w-3.5 transition-transform ${
                                showAllRecent ? "rotate-180" : ""
                              }`}
                            />
                          </button>
                        </div>
                      )}
                    </>
                  )}
                </div>
                )}
              </div>

              {/* 하단 즉시 견적 접수 영역 */}
              <div className="mt-2 border-t border-hb-border bg-hb-canvas px-4 py-3.5 sm:px-5 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-hb-xs text-hb-text-secondary">
                  <span className="font-mono font-semibold tabular-nums">
                    {STORE.tel} · {STORE.mobile}
                  </span>
                  <span className="font-semibold text-hb-trust">
                    비공개 비밀글 · 사진 첨부 가능
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenInquiry("구매 문의")}
                  className="hb-btn-accent w-full min-h-[42px] h-10 rounded-full px-4 text-hb-xs sm:text-hb-sm font-bold cursor-pointer active:scale-[0.96] [touch-action:manipulation]"
                >
                  <Icon d={ICON.pen} className="w-3.5 h-3.5" />
                  <span>1:1 문의 남기기</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
