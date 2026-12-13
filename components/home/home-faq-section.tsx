// 파일 경로: components/home/home-faq-section.tsx
"use client";

import React, { useState } from "react";
import { Icon, ICON } from "../../lib/icons";
import { STORE, telHref, type InquiryTypeValue } from "../../lib/site";
import { ScrollReveal } from "../motion/showroom-motion";

const CORE_FAQS: ReadonlyArray<{
  q: string;
  a: string;
}> = [
  {
    q: "당근 등 개인 직거래 대신 매장에서 구매하면 어떤 점이 더 좋나요?",
    a: `개인 직거래는 용달 섭외와 무거운 가전 운반을 직접 해야 하고, 집에 가져와서 고장 나도 환불이나 수리를 받기 어렵습니다. ${STORE.name}에서는 매장 직영 기사가 집 안까지 직접 배송하고 수평·배관 설치까지 안전하게 마무리해 드립니다. 현장 확인 후 고압세척과 배송 전 작동 점검을 마친 제품만 판매하며, 에어컨 최대 8개월, 일반 가전 최대 4개월간 무상 A/S를 보증해 드리니 안심하고 쓰실 수 있습니다.`,
  },
  {
    q: "대전 외에 세종, 청주 등 인근 지역도 배송과 방문 매입이 되나요?",
    a: "네, 가능합니다. 대전 전 지역은 물론 세종, 청주, 천안, 공주, 계룡, 논산 등 충청권 전역에 직영 기사가 직접 배송·설치해 드리며, 이사나 폐업 시 방문 매입도 함께 진행합니다. 그 외 지역도 안전한 화물 택배로 배송을 지원합니다.",
  },
  {
    q: "사용하다가 고장 나면 A/S는 어떻게 신청하나요?",
    a: `대표전화(${STORE.tel})나 카카오톡으로 증상을 남겨주시면 직영 기사가 확인 후 방문 점검과 수리를 진행합니다. 보증 기간(에어컨 최대 8개월, 일반 가전 최대 4개월) 내 정상 사용 중 발생한 기능 이상은 무상으로 수리해 드리며, 수리가 어려운 경우 동급 제품으로 교환해 드립니다. (※ 출고 확인 기준 적용)`,
  },
  {
    q: "새로 사면서 기존에 쓰던 가전을 처분하거나 폐가전 수거도 가능한가요?",
    a: "네, 가능합니다. 새 가전을 배송·설치해 드리는 날 기존 가전을 현장에서 바로 수거해 드립니다. 연식과 작동 상태가 양호한 가전은 매입 금액만큼 결제 금액에서 빼드리는 보상판매를 진행하며, 노후 고장 가전도 현장 여건에 따라 함께 수거·철거 상담이 가능합니다.",
  },
  {
    q: "엘리베이터가 없는 층이거나 에어컨 설치 시 추가 비용이 나오나요?",
    a: "냉장고·세탁기는 1층 및 엘리베이터가 있는 건물 기준 기본 배송·수평 설치가 무료로 지원됩니다. 엘리베이터가 없는 2층 이상 계단 운반이나 사다리차 진입이 필요한 경우에만 사전 협의 후 최소 실비가 적용됩니다. 에어컨은 배관 길이, 타공 여부, 실외기 앵글 등에 따라 달라지므로, 설치 장소 사진을 보내주시면 현장 추가금 없이 정확한 견적을 먼저 안내해 드립니다.",
  },
  {
    q: "카드 결제나 사업자 세금계산서·현금영수증 발행이 가능한가요?",
    a: "네, 가정용·업소용 구분 없이 신용카드 결제, 계좌이체, 현금영수증 및 사업자 전자세금계산서 정식 발행을 모두 지원합니다. 식당·카페·사무실 묶음 구매 시에도 견적서와 세금계산서를 바로 처리해 드립니다.",
  },
];

export function HomeFaqSection({
  onOpenInquiry,
}: {
  onOpenInquiry: (type?: InquiryTypeValue, productTitle?: string) => void;
  onOpenAirconGuide?: () => void;
}) {
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  return (
    <section
      id="faq-section"
      className="hb-section-deferred border-b border-hb-border bg-white py-14 sm:py-20"
      aria-labelledby="faq-title"
    >
      <div className="hb-container">
        {/* 상단 헤더: 에디토리얼 헤어라인 키커 + 빠른 상담 버튼 */}
        <ScrollReveal>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="min-w-0">
              <p className="hb-eyebrow inline-flex items-center gap-2.5">
                <span className="h-px w-5 bg-hb-brand" aria-hidden="true" />
                <span>자주 확인하시는 질문</span>
              </p>
              <h2
                id="faq-title"
                className="mt-2 text-hb-2xl sm:text-hb-3xl font-extrabold tracking-[-0.032em] text-hb-ink leading-[1.18] break-keep [text-wrap:balance]"
              >
                자주 묻는 질문
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => onOpenInquiry("구매 문의")}
                className="hb-btn-primary h-10 px-4 text-hb-xs sm:text-hb-sm font-bold active:scale-[0.98] cursor-pointer [touch-action:manipulation]"
              >
                <Icon d={ICON.chat} className="h-4 w-4" />
                <span>1:1 문의하기</span>
              </button>
              <a
                href={telHref(STORE.tel)}
                className="hb-btn-outline h-10 px-4 text-hb-xs sm:text-hb-sm font-bold tabular-nums [touch-action:manipulation]"
              >
                <Icon d={ICON.phone} className="h-4 w-4 text-hb-brand-text" />
                <span>{STORE.tel}</span>
              </a>
            </div>
          </div>
        </ScrollReveal>

        {/* 풀와이드 에디토리얼 Q/A 아코디언 리스트 */}
        <ScrollReveal delayMs={80}>
          <div className="mt-8 sm:mt-10 border-t-2 border-hb-ink">
            {CORE_FAQS.map((f, i) => {
              const open = openFaq === i;
              const num = String(i + 1).padStart(2, "0");
              return (
                <div
                  key={f.q}
                  className={`border-b border-hb-border transition-colors ${
                    open ? "bg-hb-canvas/80" : "bg-white hover:bg-hb-canvas/40"
                  }`}
                >
                  <h3>
                    <button
                      type="button"
                      id={`faq-q-${i}`}
                      aria-expanded={open}
                      aria-controls={`faq-a-${i}`}
                      onClick={() => setOpenFaq(open ? null : i)}
                      className="flex w-full items-center justify-between gap-4 sm:gap-6 px-2 py-5 sm:px-4 sm:py-6 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-hb-ink [touch-action:manipulation]"
                    >
                      <span className="flex items-center gap-3.5 sm:gap-5 min-w-0">
                        <span
                          className={`grid h-8 w-8 sm:h-9 sm:w-9 shrink-0 place-items-center rounded-md font-mono text-hb-xs sm:text-hb-sm font-bold tabular-nums transition-colors ${
                            open
                              ? "bg-hb-brand text-white"
                              : "border border-hb-border-strong bg-white text-hb-ink"
                          }`}
                          aria-hidden="true"
                        >
                          {num}
                        </span>
                        <span className="block text-hb-base sm:text-hb-lg font-bold leading-snug tracking-[-0.018em] text-hb-ink break-keep">
                          {f.q}
                        </span>
                      </span>
                      <span
                        className={`grid h-8 w-8 sm:h-9 sm:w-9 shrink-0 place-items-center text-hb-ink transition-transform duration-200 ${
                          open ? "rotate-45 text-hb-brand-text" : ""
                        }`}
                        aria-hidden="true"
                      >
                        <Icon d={ICON.plus} className="h-5 w-5 sm:h-6 sm:w-6" />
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
                    <div className="hb-faq-panel-inner">
                      <div className="px-2 pb-6 sm:px-4 sm:pb-7">
                        <div className="flex items-start gap-3.5 sm:gap-5 sm:pr-12">
                          <span
                            className="grid h-8 w-8 sm:h-9 sm:w-9 shrink-0 place-items-center rounded-md bg-hb-ink text-white font-mono text-hb-xs sm:text-hb-sm font-bold"
                            aria-hidden="true"
                          >
                            A
                          </span>
                          <p className="pt-0.5 text-hb-sm sm:text-hb-base leading-[1.78] text-hb-text-secondary break-keep [text-wrap:pretty]">
                            {f.a.includes(STORE.tel) ? (
                              <>
                                {f.a.split(STORE.tel).map((part, pIdx, arr) => (
                                  <React.Fragment key={pIdx}>
                                    {part}
                                    {pIdx < arr.length - 1 && (
                                      <a
                                        href={telHref(STORE.tel)}
                                        className="rounded font-bold text-hb-brand-text hover:underline underline-offset-2 tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink"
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
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
}
