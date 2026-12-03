// 파일 경로: components/home/home-faq-section.tsx
"use client";

import React, { useState } from "react";
import { Icon, ICON } from "../../lib/icons";
import { STORE, telHref, type InquiryTypeValue } from "../../lib/site";

const CORE_FAQS: ReadonlyArray<{
  tag: string;
  q: string;
  a: string;
}> = [
  {
    tag: "직거래 비교 · 매장 구매 혜택",
    q: "당근 등 개인 직거래 대신 매장에서 구매하면 어떤 점이 더 좋나요?",
    a: `개인 직거래는 용달 섭외와 무거운 가전 운반을 직접 해야 하고, 집에 가져와서 고장 나도 환불이나 수리를 받기 어렵습니다. ${STORE.name}에서는 매장 직영 기사가 집 안까지 직접 배송하고 수평·배관 설치까지 안전하게 마무리해 드립니다. 현장 확인 후 고압세척과 배송 전 작동 점검을 마친 제품만 판매하며, 에어컨 최대 8개월, 일반 가전 최대 4개월간 무상 A/S를 보증해 드리니 안심하고 쓰실 수 있습니다.`,
  },
  {
    tag: "배송 권역 · 방문 매입",
    q: "대전 외에 세종, 청주 등 인근 지역도 배송과 방문 매입이 되나요?",
    a: `네, 가능합니다. 대전 전 지역은 물론 세종, 청주, 천안, 공주, 계룡, 논산 등 충청권 전역에 직영 기사가 직접 배송·설치해 드리며, 이사나 폐업 시 방문 매입도 함께 진행합니다. 그 외 지역도 안전한 화물 택배로 배송을 지원합니다.`,
  },
  {
    tag: "A/S 접수 · 보증 기준",
    q: "사용하다가 고장 나면 A/S는 어떻게 신청하나요?",
    a: `대표전화(${STORE.tel})나 카카오톡으로 증상을 남겨주시면 직영 기사가 확인 후 방문 점검과 수리를 진행합니다. 보증 기간(에어컨 최대 8개월, 일반 가전 최대 4개월) 내 정상 사용 중 발생한 기능 이상은 무상으로 수리해 드리며, 수리가 어려운 경우 동급 제품으로 교환해 드립니다. (※ 출고 확인 기준 적용)`,
  },
  {
    tag: "보상판매 · 기존 가전 수거",
    q: "새로 사면서 기존에 쓰던 가전을 처분하거나 폐가전 수거도 가능한가요?",
    a: "네, 가능합니다. 새 가전을 배송·설치해 드리는 날 기존 가전을 현장에서 바로 수거해 드립니다. 연식과 작동 상태가 양호한 가전은 매입 금액만큼 결제 금액에서 빼드리는 보상판매를 진행하며, 노후 고장 가전도 현장 여건에 따라 함께 수거·철거 상담이 가능합니다.",
  },
  {
    tag: "계단 운반 · 에어컨 설치비",
    q: "엘리베이터가 없는 층이거나 에어컨 설치 시 추가 비용이 나오나요?",
    a: "냉장고·세탁기는 1층 및 엘리베이터가 있는 건물 기준 기본 배송·수평 설치가 무료로 지원됩니다. 엘리베이터가 없는 2층 이상 계단 운반이나 사다리차 진입이 필요한 경우에만 사전 협의 후 최소 실비가 적용됩니다. 에어컨은 배관 길이, 타공 여부, 실외기 앵글 등에 따라 달라지므로, 설치 장소 사진을 보내주시면 현장 추가금 없이 정확한 견적을 먼저 안내해 드립니다.",
  },
];

export function HomeFaqSection({
  onOpenInquiry,
}: {
  onOpenInquiry: (type?: InquiryTypeValue, productTitle?: string) => void;
  onOpenAirconGuide?: () => void;
}) {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <section
      id="faq-section"
      className="hb-section-deferred border-b border-hb-border-warm bg-hb-canvas py-10 sm:py-14"
      aria-labelledby="faq-title"
    >
      <div className="hb-container">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-9 items-start">
          {/* 좌측 4컬럼: 제목 · 빠른 연락 안내 */}
          <div className="lg:col-span-4 lg:sticky lg:top-24">
            <p className="hb-eyebrow">자주 확인하시는 질문</p>
            <h2
              id="faq-title"
              className="mt-1.5 text-hb-xl sm:text-hb-2xl font-extrabold tracking-tight text-hb-ink leading-tight break-keep [text-wrap:balance]"
            >
              자주 묻는 질문
            </h2>
            <p className="mt-1.5 text-hb-sm text-hb-text-secondary leading-relaxed break-keep">
              보증 기준, 배송·설치 비용, 기존 가전 매입까지 구매 전 가장 많이 확인하시는 핵심 5가지만 모았습니다.
            </p>

            {/* 바로 물어보기 안내 박스 */}
            <div className="mt-5 rounded-2xl border border-hb-border-warm bg-white p-4 shadow-2xs">
              <p className="text-hb-xs font-bold text-hb-ink">
                찾으시는 내용이 없으신가요?
              </p>
              <p className="mt-1 text-hb-xs text-hb-text-secondary leading-relaxed break-keep">
                설치 공간 사진이나 모델명을 보내주시면 매장 담당자가 바로 확인해 드립니다.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => onOpenInquiry("구매 문의")}
                  className="hb-btn-primary h-9 px-3.5 text-hb-xs active:scale-[0.97] cursor-pointer [touch-action:manipulation]"
                >
                  <Icon d={ICON.chat} className="h-3.5 w-3.5" />
                  <span>1:1 문의</span>
                </button>
                <a
                  href={telHref(STORE.tel)}
                  className="hb-btn-outline h-9 px-3.5 text-hb-xs tabular-nums [touch-action:manipulation]"
                >
                  <Icon d={ICON.phone} className="h-3.5 w-3.5 text-hb-brand-text" />
                  <span>{STORE.tel}</span>
                </a>
              </div>
            </div>
          </div>

          {/* 우측 8컬럼: 핵심 5개 아코디언 목록 */}
          <div className="lg:col-span-8">
            <div className="divide-y divide-hb-border-warm rounded-2xl border border-hb-border-warm bg-white shadow-2xs overflow-hidden">
              {CORE_FAQS.map((f, i) => {
                const open = openFaq === i;
                return (
                  <div
                    key={f.q}
                    className={`transition-colors ${
                      open ? "bg-hb-surface-muted" : "bg-white hover:bg-hb-canvas"
                    }`}
                  >
                    <h3>
                      <button
                        type="button"
                        id={`faq-q-${i}`}
                        aria-expanded={open}
                        aria-controls={`faq-a-${i}`}
                        onClick={() => setOpenFaq(open ? null : i)}
                        className="flex w-full items-start justify-between gap-4 px-5 py-3.5 sm:px-6 sm:py-4 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-hb-navy [touch-action:manipulation]"
                      >
                        <div className="min-w-0">
                          <span className="block text-hb-xs font-semibold text-hb-text-muted">
                            {f.tag}
                          </span>
                          <span className="mt-1 flex items-start gap-2.5">
                            <span className="font-mono text-hb-xs sm:text-hb-sm font-bold text-hb-brand-text shrink-0 pt-0.5 tabular-nums">
                              Q{String(i + 1).padStart(2, "0")}.
                            </span>
                            <span className="block text-hb-sm sm:text-hb-base font-bold leading-snug text-hb-ink break-keep">
                              {f.q}
                            </span>
                          </span>
                        </div>
                        <span
                          className={`mt-1 grid h-7 w-7 shrink-0 place-items-center rounded-full border transition-transform duration-200 ${
                            open
                              ? "rotate-45 bg-hb-ink text-white border-hb-ink"
                              : "bg-white border-hb-border-strong text-hb-ink"
                          }`}
                        >
                          <Icon d={ICON.plus} className="h-3.5 w-3.5" />
                        </span>
                      </button>
                    </h3>
                    <div
                      id={`faq-a-${i}`}
                      role="region"
                      aria-labelledby={`faq-q-${i}`}
                      aria-hidden={!open}
                      data-open={open ? "true" : "false"}
                      inert={!open}
                      className="hb-faq-panel"
                    >
                      <div className="px-5 pb-4 sm:px-6 sm:pl-14 text-hb-xs sm:text-hb-sm leading-[1.7] text-hb-text-secondary break-keep [text-wrap:pretty]">
                        {f.a.includes(STORE.tel) ? (
                          <>
                            {f.a.split(STORE.tel).map((part, pIdx, arr) => (
                              <React.Fragment key={pIdx}>
                                {part}
                                {pIdx < arr.length - 1 && (
                                  <a
                                    href={telHref(STORE.tel)}
                                    className="rounded font-bold text-hb-brand-text hover:underline underline-offset-2 tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-navy"
                                  >
                                    {STORE.tel}
                                  </a>
                                )}
                              </React.Fragment>
                            ))}
                          </>
                        ) : (
                          f.a
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
