"use client";

import React from "react";
import {
  getInquiryTypeLabel,
  parseStructuredInquiryDescription,
  STORE,
  STORE_MERCHANT_POLICY,
} from "../../lib/site";
import {
  normalizeSafeInquiryHref,
  parseInquiryCustomerContent,
  splitTextWithLinks,
} from "../../lib/site/structured-inquiry";

export const INQUIRY_REPLY_TEMPLATES = [
  {
    label: "매입 견적 안내",
    text: `안녕하세요, ${STORE.name}입니다.\n남겨주신 매입 문의와 사진을 확인했습니다. 정확한 수거 일정 및 견적 안내를 위해 기재해주신 연락처로 곧 전화드리겠습니다. 감사합니다.`,
  },
  {
    label: "구매·재고 안내",
    text: `안녕하세요, ${STORE.name}입니다.\n문의하신 제품은 현재 매장 실물 확인 및 시운전 후 배송·설치 상담이 가능합니다. 설치 지역과 여건에 맞춰 담당자가 곧 연락드리겠습니다.`,
  },
  {
    label: "방문 일정 조율",
    text: `안녕하세요, ${STORE.name}입니다.\n요청하신 희망 방문 일정을 확인했습니다. 기사님 배차 스케줄을 확인한 뒤 오늘 중으로 유선 연락드리겠습니다.`,
  },
  {
    label: "업소용·창업 상담",
    text: `안녕하세요, ${STORE.name}입니다.\n요청하신 업소용 설비 및 현장 조건을 확인했습니다. 매장 전기(단상/삼상)·배수 조건과 세금계산서 발행에 맞춰 일괄 견적을 정리해 곧 연락드리겠습니다.`,
  },
  {
    label: "A/S·보증 안내",
    text: `안녕하세요, ${STORE.name}입니다.\n남겨주신 점검 문의를 확인했습니다. ${STORE_MERCHANT_POLICY.warrantyAircon} 및 ${STORE_MERCHANT_POLICY.warrantyMajor} 기준과 출고 이력을 확인한 뒤 담당 기사가 연락드리겠습니다.`,
  },
  {
    label: "카톡·실물확인 안내",
    text: `안녕하세요, ${STORE.name}입니다.\n실시간 실물 사진이나 작동 영상을 카카오톡(${STORE.kakaoChat}) 또는 직통번호(${STORE.tel})로 편하게 확인하실 수 있습니다. 담당자 확인 후 곧 안내드리겠습니다.`,
  },
  {
    label: "폐업·대량 방문견적",
    text: `안녕하세요, ${STORE.name}입니다.\n품목이 많거나 업소용 설비는 사진만으로 정확한 견적이 어려워 현장 방문 견적을 권장드립니다. 냉장·냉동기기 가스 충전이나 콤프레샤 교환 이력 유무와 현장 주소·연락처를 확인해 곧 방문 일정을 조율해 드리겠습니다.`,
  },
  {
    label: "보상판매·동시수거",
    text: `안녕하세요, ${STORE.name}입니다.\n기존 가전을 매입(수거)하면서 희망하시는 새 매물을 동시에 배송·설치해 드리는 보상판매가 가능합니다. 기존 제품 상태와 설치 조건 확인 후 차감 견적과 일정을 안내해 드리겠습니다.`,
  },
  {
    label: "하자·노후 매입불가",
    text: `안녕하세요, ${STORE.name}입니다.\n접수해주신 내용 확인 결과 화면 파손·기능 고장이나 연식 경과로 재판매·보증 지원이 어려워 부득이하게 매입 진행이 어려운 점 양해 부탁드립니다. 함께 정리하실 정상 작동 가전이나 사무·업소용 집기가 있다면 추가로 사진 보내주시면 일괄 매입 검토해 드리겠습니다.`,
  },
] as const;

export interface StructuredInquiryCardProps {
  description: string | null | undefined;
  inquiryType?: string | null;
  isAdmin: boolean;
  conditionHeading?: string;
  plainClassName?: string;
}

function ExternalArrowIcon({ className = "h-3.5 w-3.5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M6 3.5h6.5V10" />
      <path d="M12.5 3.5L5.5 10.5" />
    </svg>
  );
}

function LinkifiedText({ text }: { text: string }) {
  const segments = splitTextWithLinks(text);
  return (
    <>
      {segments.map((seg, idx) => {
        if (seg.type === "text") {
          return <React.Fragment key={idx}>{seg.value}</React.Fragment>;
        }
        return (
          <a
            key={idx}
            href={seg.href}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-0.5 font-semibold text-[#C84312] underline decoration-[#C84312]/40 underline-offset-2 hover:text-[#A8360D] break-all"
          >
            <span>{seg.isInternalProduct ? "상품 상세 바로가기" : seg.value}</span>
            <ExternalArrowIcon className="h-3 w-3 shrink-0" />
          </a>
        );
      })}
    </>
  );
}

function StructuredValueCell({ value }: { value: string }) {
  const normalized = normalizeSafeInquiryHref(value);
  if (normalized) {
    return (
      <a
        href={normalized.href}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1 rounded-md border border-[#F0D5C6] bg-[#FDF8F4] px-2 py-0.5 text-hb-xs font-bold text-[#C84312] hover:bg-[#C84312] hover:text-white transition-colors"
      >
        <span>{normalized.isInternalProduct ? "상품 상세 열기" : "링크 열기"}</span>
        <ExternalArrowIcon className="h-3 w-3 shrink-0" />
      </a>
    );
  }
  return <LinkifiedText text={value} />;
}

function InquiryCustomerContentView({
  content,
  plainClassName,
  showSectionLabel,
}: {
  content: string;
  plainClassName: string;
  showSectionLabel: boolean;
}) {
  const parsedContent = parseInquiryCustomerContent(content);

  if (!parsedContent.hasBasketList) {
    if (!showSectionLabel) {
      return (
        <p className={plainClassName}>
          <LinkifiedText text={content} />
        </p>
      );
    }
    return (
      <div className="rounded-xl bg-[#FAF9F6] p-4 text-hb-sm text-[#141A23] whitespace-pre-wrap leading-relaxed border border-[#ECE7DC]">
        <span className="block text-hb-xs font-semibold text-[#64748B] mb-1.5">
          문의 내용
        </span>
        <LinkifiedText text={content} />
      </div>
    );
  }

  return (
    <div className="rounded-xl bg-[#FAF9F6] p-4 border border-[#ECE7DC] space-y-3.5">
      {parsedContent.headerMetaLines.length > 0 && (
        <dl className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pb-2.5 border-b border-[#ECE7DC] text-hb-xs">
          {parsedContent.headerMetaLines.map((row, idx) => (
            <div key={row.label + idx} className="inline-flex items-center gap-1.5">
              <dt className="font-semibold text-[#64748B]">{row.label}</dt>
              <dd className="font-bold text-[#141A23]">{row.value}</dd>
            </div>
          ))}
        </dl>
      )}

      {parsedContent.plainText && (
        <p className="text-hb-sm text-[#141A23] whitespace-pre-wrap leading-relaxed">
          <LinkifiedText text={parsedContent.plainText} />
        </p>
      )}

      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-hb-xs font-bold text-[#141A23]">
            {parsedContent.basketSummaryTitle}
          </span>
          <span className="text-[11px] font-medium text-[#64748B]">
            제품명 또는 버튼 클릭 시 새 탭에서 바로 확인
          </span>
        </div>

        <ol className="space-y-2.5">
          {parsedContent.basketItems.map((item) => (
            <li
              key={`${item.index}-${item.productCode ?? item.title}`}
              className="rounded-lg border border-[#ECE7DC] bg-white px-3.5 py-3 shadow-[0_1px_2px_rgba(20,26,35,0.03)]"
            >
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2.5">
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="inline-flex h-5 min-w-5 items-center justify-center rounded bg-[#141A23] px-1.5 text-[11px] font-bold text-white tabular-nums">
                      {item.index}
                    </span>
                    {item.category && (
                      <span className="inline-flex items-center rounded bg-[#F4F1EA] px-2 py-0.5 text-[11px] font-semibold text-[#4B5260]">
                        {item.category}
                      </span>
                    )}
                    {item.quantity && (
                      <span className="inline-flex items-center rounded bg-[#FDF8F4] border border-[#F0D5C6] px-2 py-0.5 text-[11px] font-bold text-[#C84312]">
                        희망 {item.quantity}
                      </span>
                    )}
                    {item.productCode && (
                      <span className="text-[11px] font-medium text-[#64748B] tabular-nums">
                        {item.productCode}
                      </span>
                    )}
                  </div>

                  {item.productHref ? (
                    <a
                      href={item.productHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block text-hb-sm font-bold text-[#141A23] hover:text-[#C84312] leading-snug break-keep transition-colors"
                    >
                      {item.title}
                    </a>
                  ) : (
                    <p className="text-hb-sm font-bold text-[#141A23] leading-snug break-keep">
                      {item.title}
                    </p>
                  )}

                  {(item.modelName || item.priceNote) && (
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-hb-xs text-[#4B5260]">
                      {item.modelName && (
                        <span>
                          <span className="text-[#64748B] font-medium">모델명 </span>
                          <span className="font-semibold text-[#141A23]">
                            {item.modelName}
                          </span>
                        </span>
                      )}
                      {item.priceNote && (
                        <span className="text-[#64748B]">{item.priceNote}</span>
                      )}
                    </div>
                  )}
                </div>

                {item.productHref && (
                  <a
                    href={item.productHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex shrink-0 items-center justify-center gap-1 self-start rounded-lg border border-[#141A23]/20 bg-[#FAF9F6] px-3 py-1.5 text-hb-xs font-bold text-[#141A23] hover:border-[#C84312] hover:bg-[#C84312] hover:text-white transition-colors"
                  >
                    <span>상품 보기</span>
                    <ExternalArrowIcon className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            </li>
          ))}
        </ol>

        {parsedContent.basketFooterNotes.length > 0 && (
          <div className="space-y-1 pt-1 text-hb-xs text-[#4B5260]">
            {parsedContent.basketFooterNotes.map((note, idx) => (
              <p key={idx} className="leading-relaxed">
                <LinkifiedText text={note} />
              </p>
            ))}
          </div>
        )}
      </div>

      {parsedContent.additionalNoteLines.length > 0 && (
        <div className="rounded-lg border border-[#ECE7DC] bg-white px-3.5 py-3 space-y-1">
          <span className="block text-hb-xs font-bold text-[#64748B]">
            추가 문의 사항
          </span>
          <div className="text-hb-sm text-[#141A23] space-y-1 leading-relaxed">
            {parsedContent.additionalNoteLines.map((line, idx) => (
              <p key={idx}>
                <LinkifiedText text={line} />
              </p>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Render structured inquiry specs, customer body, and admin-only AI summary from an inquiry description string.
 */
export function StructuredInquiryCard({
  description,
  inquiryType,
  isAdmin,
  conditionHeading,
  plainClassName = "text-hb-sm text-[#4B5260] whitespace-pre-wrap leading-relaxed",
}: StructuredInquiryCardProps) {
  const parsed = parseStructuredInquiryDescription(description);

  if (!parsed.isStructured) {
    if (!parsed.customerContent) return null;
    return (
      <InquiryCustomerContentView
        content={parsed.customerContent}
        plainClassName={plainClassName}
        showSectionLabel={false}
      />
    );
  }

  const resolvedHeading =
    conditionHeading ??
    (inquiryType ? `${getInquiryTypeLabel(inquiryType)} 상세 조건` : "접수 상세 조건");

  return (
    <div className="space-y-3 mt-2">
      {(parsed.structuredLines.length > 0 || parsed.bulkItems.length > 0) && (
        <div className="rounded-xl border border-[#ECE7DC] bg-[#FAF9F6] p-4 space-y-2.5">
          <div className="text-hb-xs font-bold text-[#141A23]">
            {resolvedHeading}
          </div>

          {parsed.structuredLines.length > 0 && (
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2 text-hb-xs">
              {parsed.structuredLines.map((row, idx) => (
                <div key={row.label + idx} className="flex items-start gap-2">
                  <dt className="font-semibold text-[#64748B] shrink-0 pt-0.5">
                    {row.label}
                  </dt>
                  <dd className="font-semibold text-[#141A23] min-w-0 break-words">
                    <StructuredValueCell value={row.value} />
                  </dd>
                </div>
              ))}
            </dl>
          )}

          {parsed.bulkItems.length > 0 && (
            <div className="pt-2 border-t border-[#ECE7DC]">
              <span className="text-hb-xs font-bold text-[#C84312] block mb-1.5">
                요청 품목 및 수량
              </span>
              <ul className="space-y-1.5 text-hb-xs font-medium text-[#141A23]">
                {parsed.bulkItems.map((item, idx) => (
                  <li
                    key={idx}
                    className="bg-white px-2.5 py-2 rounded-lg border border-[#ECE7DC]"
                  >
                    <LinkifiedText text={item} />
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {parsed.customerContent && (
        <InquiryCustomerContentView
          content={parsed.customerContent}
          plainClassName={plainClassName}
          showSectionLabel
        />
      )}

      {isAdmin &&
        (parsed.aiSummaryLines.length > 0 ||
          parsed.missingAndQuestions.length > 0) && (
          <div className="rounded-xl border border-[#F0D5C6] bg-[#FDF8F4] p-3.5 text-hb-xs text-[#334155] space-y-1">
            <strong className="block text-[#141A23]">
              사진 판독 참고 요약
            </strong>
            {parsed.aiSummaryLines.map((line, idx) => (
              <p key={idx}>{line}</p>
            ))}
            {parsed.missingAndQuestions.map((question, idx) => (
              <p key={idx} className="font-semibold text-[#C84312]">
                {question}
              </p>
            ))}
          </div>
        )}
    </div>
  );
}

