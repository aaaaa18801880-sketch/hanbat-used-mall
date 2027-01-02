// 파일 경로: components/showroom/showroom-visit-modal.tsx
"use client";

import React, { useRef, useState } from "react";
import toast from "react-hot-toast";
import {
  STORE,
  STORE_NAVIGATION,
  smsHref,
  telHref,
  buildShowroomVisitSmsBody,
  formatProductPrice,
  normalizeProductCategory,
  trackEvent,
} from "../../lib/site";
import {
  VISIT_DAY_OPTIONS,
  VISIT_TIME_SLOT_OPTIONS,
  VISIT_FLEXIBLE_SLOT_OPTION,
  formatVisitScheduleLabel,
  type VisitDayId,
  type VisitTimeSlotId,
} from "../../lib/visit-schedule";
import { Icon, ICON, Modal, SafeImg } from "../../lib/ui";
import { StoreDirectionsMap } from "./store-directions-map";

export interface ShowroomVisitProduct {
  id?: string;
  title: string;
  category?: string;
  price?: number | null;
  modelName?: string | null;
  imageUrl?: string | null;
}

export function ShowroomVisitModal({
  open,
  onClose,
  product,
}: {
  open: boolean;
  onClose: () => void;
  product?: ShowroomVisitProduct;
}) {
  const [selectedDay, setSelectedDay] = useState<VisitDayId>("today");
  const [selectedSlot, setSelectedSlot] =
    useState<VisitTimeSlotId>("afternoon");
  const scheduleSectionRef = useRef<HTMLElement | null>(null);

  const cat = product ? normalizeProductCategory(product.category) : "";
  const priceDisplay = product ? formatProductPrice(product.price, cat) : "";
  const scheduleLabel = formatVisitScheduleLabel(selectedDay, selectedSlot);

  const smsBody = buildShowroomVisitSmsBody({
    product: product
      ? {
          id: product.id,
          title: product.title,
          category: product.category,
          modelName: product.modelName,
          price: product.price,
        }
      : undefined,
    visitTime: scheduleLabel,
  });

  const handleKakaoVisit = async () => {
    trackEvent("send_showroom_visit_kakao", {
      hasProduct: Boolean(product),
    });
    const opened =
      typeof window !== "undefined"
        ? window.open(STORE.kakaoChat, "_blank", "noopener,noreferrer")
        : null;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(smsBody);
      }
      toast.success(
        "방문 예약 내용이 복사되었습니다! 카카오톡 상담창에 붙여넣기(Ctrl+V) 해주세요.",
        { duration: 4000 }
      );
    } catch {
      toast("카카오톡 1:1 상담창을 엽니다.");
    }
    if (!opened && typeof window !== "undefined") {
      window.location.assign(STORE.kakaoChat);
    }
  };

  const handleScrollToSchedule = () => {
    scheduleSectionRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      label="오시는 길 안내 및 매장 방문 예약"
      panelClassName="max-w-4xl"
      closeOnOverlayClick
    >
      <div className="flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-2xl border border-hb-border bg-hb-canvas shadow-floating">
        {/* 상단 헤더 */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-hb-border bg-white px-5 py-3.5 text-hb-ink sm:px-6 sm:py-4">
          <div className="flex min-w-0 items-center gap-3">
            <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-hb-canvas text-hb-brand-text">
              <Icon d={ICON.pin} className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-hb-xs font-medium text-hb-text-muted">
                {STORE.jibunAddress} · 1·2층 직영 전시장
              </p>
              <h2 className="truncate text-hb-base font-semibold tracking-tight text-hb-ink sm:text-hb-lg">
                오시는 길 안내 · 방문 예약
              </h2>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={handleScrollToSchedule}
              className="hidden sm:inline-flex items-center gap-1 rounded-lg border border-hb-border-strong bg-white px-3 py-1.5 text-hb-xs font-semibold text-hb-ink transition-colors hover:border-hb-ink hover:bg-hb-canvas cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation]"
            >
              <span>방문 시간 선택</span>
              <Icon d={ICON.down} className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="오시는 길 및 방문 예약 창 닫기"
              className="grid h-9 w-9 place-items-center rounded-lg text-hb-text-muted transition-colors hover:bg-hb-canvas hover:text-hb-ink cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation]"
            >
              <Icon d={ICON.close} className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* 본문 스크롤 영역 */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
          {/* STEP 01. 1순위: 고시인성 약도 + 즉시 내비게이션 + 실제 골목 진입 사진 */}
          <section aria-label="약도 및 오시는 길 안내" className="space-y-3">
            <div className="overflow-hidden rounded-2xl border border-hb-border bg-white">
              <StoreDirectionsMap variant="modal" />
            </div>

            {/* 전용 주차 및 영업시간 핵심 요약 */}
            <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-hb-border overflow-hidden rounded-2xl border border-hb-border bg-white">
              <div className="flex items-start gap-2.5 px-4 py-3">
                <Icon
                  d={ICON.truck}
                  className="mt-0.5 h-4 w-4 shrink-0 text-hb-brand-text"
                />
                <div className="min-w-0 text-hb-xs leading-snug">
                  <p className="font-semibold text-hb-ink">
                    {STORE_NAVIGATION.parking}
                  </p>
                  <p className="mt-0.5 text-hb-text-muted">
                    전용 8대 무료 주차 · 1톤 화물 상차 가능
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5 px-4 py-3">
                <Icon
                  d={ICON.building}
                  className="mt-0.5 h-4 w-4 shrink-0 text-hb-ink"
                />
                <div className="min-w-0 text-hb-xs leading-snug">
                  <p className="font-semibold text-hb-ink tabular-nums">
                    영업시간 {STORE_NAVIGATION.hours}
                  </p>
                  <p className="mt-0.5 text-hb-text-muted">
                    {STORE_NAVIGATION.closed} · 방문 전 전화 확인 가능
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* STEP 02. 2순위: 방문 날짜 및 시간대 분할 선택 + 예약 */}
          <section
            ref={scheduleSectionRef}
            id="visit-schedule-section"
            aria-labelledby="visit-schedule-heading"
            className="space-y-3.5 scroll-mt-4"
          >
            <div className="space-y-1">
              <h3
                id="visit-schedule-heading"
                className="text-hb-base font-semibold text-hb-ink sm:text-hb-lg"
              >
                언제 방문하시나요?
              </h3>
              <p className="text-hb-xs sm:text-hb-sm text-hb-text-secondary break-keep">
                방문 날짜와 시간대를 선택해 주시면 오시는 동안 실물 확인 및 전원 작동을 미리 준비해 드립니다.
              </p>
            </div>

            <div className="rounded-2xl border border-hb-border bg-white p-4 sm:p-6 space-y-5">
              {/* 실물 찜 대상 상품 요약 (상품 상세에서 연 경우) */}
              {product && (
                <div className="rounded-xl bg-hb-canvas p-3.5 sm:p-4 space-y-3">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-hb-xs">
                    <span className="font-semibold text-hb-ink">
                      실물 확인 예약 대상 매물
                    </span>
                    <span className="text-hb-border-strong" aria-hidden="true">
                      ·
                    </span>
                    <span className="font-medium text-hb-brand-text">
                      방문 전 실물 찜
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    {product.imageUrl && (
                      <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg border border-hb-border bg-white">
                        <SafeImg
                          src={product.imageUrl}
                          alt={product.title}
                          className="h-full w-full object-cover"
                        />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <span className="block truncate text-hb-xs font-medium text-hb-text-muted">
                        [{cat}] {product.modelName ? `모델명 ${product.modelName}` : ""}
                      </span>
                      <p className="truncate text-hb-sm font-semibold text-hb-ink">
                        {product.title}
                      </p>
                      <span className="text-hb-sm font-semibold text-hb-brand-text tabular-nums">
                        {priceDisplay}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* 2-A. 방문 날짜 구분 */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span
                    id="visit-day-group-label"
                    className="text-hb-xs font-semibold text-hb-ink"
                  >
                    1) 방문 날짜 선택
                  </span>
                  <span className="text-hb-xs text-hb-text-muted">
                    {STORE.hours} 기준
                  </span>
                </div>
                <div
                  role="radiogroup"
                  aria-labelledby="visit-day-group-label"
                  className="grid grid-cols-3 gap-2"
                >
                  {VISIT_DAY_OPTIONS.map((day) => {
                    const active = selectedDay === day.id;
                    return (
                      <button
                        key={day.id}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => {
                          setSelectedDay(day.id);
                          if (day.id === "weekend" && selectedSlot === "evening") {
                            setSelectedSlot("flexible");
                          }
                        }}
                        className={`flex flex-col items-start rounded-lg border px-3 py-2.5 text-left transition-[border-color,background-color,color,transform] duration-150 active:scale-[0.98] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink focus-visible:ring-offset-1 [touch-action:manipulation] ${
                          active
                            ? "border-hb-ink bg-hb-ink text-white"
                            : "border-hb-border bg-white text-hb-ink hover:border-hb-border-strong hover:bg-hb-canvas"
                        }`}
                      >
                        <span className="text-hb-xs sm:text-hb-sm font-semibold">
                          {day.label}
                        </span>
                        <span
                          className={`mt-0.5 text-hb-xs ${
                            active ? "text-white/75" : "text-hb-text-muted"
                          }`}
                        >
                          {day.hint}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 2-B. 방문 시간대 선택 */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    id="visit-slot-group-label"
                    className="text-hb-xs font-semibold text-hb-ink"
                  >
                    2) 방문 시간대 선택
                  </span>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={selectedSlot === VISIT_FLEXIBLE_SLOT_OPTION.id}
                    onClick={() =>
                      setSelectedSlot(VISIT_FLEXIBLE_SLOT_OPTION.id)
                    }
                    className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-hb-xs font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink [touch-action:manipulation] ${
                      selectedSlot === VISIT_FLEXIBLE_SLOT_OPTION.id
                        ? "border-hb-ink bg-hb-ink text-white"
                        : "border-hb-border bg-white text-hb-text-secondary hover:border-hb-ink hover:text-hb-ink"
                    }`}
                  >
                    {selectedSlot === VISIT_FLEXIBLE_SLOT_OPTION.id && (
                      <Icon d={ICON.check} className="h-3.5 w-3.5" />
                    )}
                    <span>시간 미정 · 전화/카톡 협의</span>
                  </button>
                </div>

                <div
                  role="radiogroup"
                  aria-labelledby="visit-slot-group-label"
                  className="grid grid-cols-2 gap-2 sm:grid-cols-4"
                >
                  {VISIT_TIME_SLOT_OPTIONS.map((slot) => {
                    const active = selectedSlot === slot.id;
                    return (
                      <button
                        key={slot.id}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => setSelectedSlot(slot.id)}
                        className={`relative flex flex-col justify-between rounded-lg border p-3 text-left transition-[border-color,background-color,color,transform] duration-150 active:scale-[0.98] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink focus-visible:ring-offset-1 [touch-action:manipulation] ${
                          active
                            ? "border-hb-ink bg-hb-ink text-white"
                            : "border-hb-border bg-white text-hb-text-secondary hover:border-hb-border-strong hover:bg-hb-canvas"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span
                            className={`text-hb-sm font-semibold ${
                              active ? "text-white" : "text-hb-ink"
                            }`}
                          >
                            {slot.label}
                          </span>
                          {active && (
                            <Icon
                              d={ICON.check}
                              className="h-4 w-4 shrink-0 text-white"
                            />
                          )}
                        </div>
                        <span
                          className={`mt-1 text-hb-xs font-medium tabular-nums ${
                            active ? "text-white/90" : "text-hb-ink"
                          }`}
                        >
                          {slot.range}
                        </span>
                        <span
                          className={`mt-0.5 text-hb-xs ${
                            active ? "text-white/70" : "text-hb-text-muted"
                          }`}
                        >
                          {slot.note}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 선택한 일정 요약 + 예약 액션 */}
              <div className="space-y-3 border-t border-hb-border pt-4">
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-hb-canvas px-4 py-2.5">
                  <span className="text-hb-xs font-medium text-hb-text-secondary">
                    선택한 방문 예정 시간
                  </span>
                  <span className="text-hb-xs sm:text-hb-sm font-semibold text-hb-ink tabular-nums">
                    {scheduleLabel}
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <a
                    href={smsHref(STORE.mobile, smsBody)}
                    onClick={() => {
                      trackEvent("send_showroom_visit_sms", {
                        hasProduct: Boolean(product),
                      });
                    }}
                    className="hb-btn-accent h-12 px-4 text-hb-sm cursor-pointer [touch-action:manipulation]"
                  >
                    <Icon d={ICON.phone} className="h-4 w-4 text-white" />
                    <span>
                      {product
                        ? "문자로 방문 예약 · 실물 찜"
                        : "문자로 방문 예약 남기기"}
                    </span>
                  </a>
                  <button
                    type="button"
                    onClick={handleKakaoVisit}
                    className="hb-btn-kakao h-12 px-4 text-hb-sm cursor-pointer [touch-action:manipulation]"
                  >
                    <Icon d={ICON.chat} className="h-4 w-4" />
                    <span>카카오톡 방문 예약 상담</span>
                  </button>
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* 하단 연락처 · 닫기 바 */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-hb-border bg-white px-4 py-3 sm:px-6">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-hb-xs text-hb-text-secondary">
            <span>방문 전 문의</span>
            <a
              href={telHref(STORE.tel)}
              onClick={() =>
                trackEvent("click_tel_consult", {
                  location: "showroom_visit_modal",
                })
              }
              className="font-semibold text-hb-ink hover:text-hb-brand-text tabular-nums rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink"
            >
              {STORE.tel}
            </a>
            <span className="text-hb-border-strong">·</span>
            <a
              href={telHref(STORE.mobile)}
              onClick={() =>
                trackEvent("click_tel_consult", {
                  location: "showroom_visit_modal_mobile",
                })
              }
              className="font-semibold text-hb-ink hover:text-hb-brand-text tabular-nums rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hb-ink"
            >
              {STORE.mobile}
            </a>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="hb-btn-outline h-9 px-4 text-hb-xs cursor-pointer [touch-action:manipulation]"
          >
            닫기
          </button>
        </div>
      </div>
    </Modal>
  );
}
