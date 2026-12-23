"use client";

import React, { useState } from "react";
import toast from "react-hot-toast";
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
  type InquiryBasketProductItem,
} from "../../lib/site/structured-inquiry";
import { SafeImg } from "../../lib/ui";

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
    label: "매장 방문 안내",
    text: `안녕하세요, ${STORE.name}입니다.\n홈페이지에 남겨주신 견적 문의 내용 잘 확인했습니다.\n품목 수가 많거나 중고 제품은 실제 연식·상태·규격 확인이 중요해 직접 매장에 방문해 실물을 보시고 안내받으시는 편이 더 정확하고 수월합니다.\n\n주소: ${STORE.jibunAddress} (${STORE.naverMap})\n연락처: ${STORE.tel} 또는 ${STORE.mobile}\n방문 가능 시간: ${STORE.hours} (${STORE.closed})\n\n방문 가능하신 일정을 편하게 회신 주시면 미리 맞춰 준비해 두겠습니다. 감사합니다.`,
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

export interface InquiryProductPreview {
  id: string;
  imageUrl: string | null;
  status?: string | null;
  price?: number | null;
}

export interface StructuredInquiryCardProps {
  description: string | null | undefined;
  inquiryType?: string | null;
  isAdmin: boolean;
  conditionHeading?: string;
  plainClassName?: string;
  productPreviewMap?: Record<string, InquiryProductPreview>;
}

function resolveProductPreview(
  item: InquiryBasketProductItem,
  productPreviewMap?: Record<string, InquiryProductPreview>
): InquiryProductPreview | null {
  if (!productPreviewMap) return null;
  if (item.productHref && item.productHref.startsWith("/")) {
    const idFromHref = item.productHref.slice(1).split("?")[0];
    if (productPreviewMap[idFromHref]) {
      return productPreviewMap[idFromHref];
    }
  }
  if (item.productCode) {
    const shortId = item.productCode.replace(/^#/, "");
    if (productPreviewMap[shortId]) {
      return productPreviewMap[shortId];
    }
  }
  return null;
}

async function loadImageSource(
  url: string
): Promise<HTMLImageElement | ImageBitmap | null> {
  try {
    const res = await fetch(url, { mode: "cors", cache: "force-cache" });
    if (res.ok) {
      const blob = await res.blob();
      if (typeof createImageBitmap === "function") {
        return await createImageBitmap(blob);
      }
      const objectUrl = URL.createObjectURL(blob);
      return await new Promise<HTMLImageElement | null>((resolve) => {
        const img = new Image();
        img.onload = () => {
          URL.revokeObjectURL(objectUrl);
          resolve(img);
        };
        img.onerror = () => {
          URL.revokeObjectURL(objectUrl);
          resolve(null);
        };
        img.src = objectUrl;
      });
    }
  } catch {
    // Fallback to CORS image element below
  }

  return await new Promise<HTMLImageElement | null>((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

function getSourceDimensions(source: HTMLImageElement | ImageBitmap): {
  width: number;
  height: number;
} {
  if ("naturalWidth" in source) {
    return {
      width: source.naturalWidth || source.width || 1,
      height: source.naturalHeight || source.height || 1,
    };
  }
  return {
    width: source.width || 1,
    height: source.height || 1,
  };
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const chars = Array.from(text.trim());
  const lines: string[] = [];
  let current = "";

  for (let i = 0; i < chars.length; i += 1) {
    const next = current + chars[i];
    if (ctx.measureText(next).width <= maxWidth) {
      current = next;
    } else {
      if (lines.length === maxLines - 1) {
        let trimmed = current;
        while (
          trimmed.length > 1 &&
          ctx.measureText(`${trimmed}…`).width > maxWidth
        ) {
          trimmed = trimmed.slice(0, -1);
        }
        lines.push(`${trimmed}…`);
        return lines;
      }
      lines.push(current);
      current = chars[i];
    }
  }
  if (current) {
    lines.push(current);
  }
  return lines;
}

async function imageUrlToPngBlob(url: string): Promise<Blob | null> {
  const source = await loadImageSource(url);
  if (!source) return null;
  const { width, height } = getSourceDimensions(source);
  const maxDim = 1200;
  const scale = Math.min(1, maxDim / Math.max(width, height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  if ("close" in source && typeof source.close === "function") {
    source.close();
  }
  return await new Promise<Blob | null>((resolve) =>
    canvas.toBlob((blob) => resolve(blob), "image/png")
  );
}

async function buildBasketSheetPngBlob(
  summaryTitle: string,
  items: InquiryBasketProductItem[],
  productPreviewMap?: Record<string, InquiryProductPreview>
): Promise<Blob | null> {
  const resolved = await Promise.all(
    items.map(async (item) => {
      const preview = resolveProductPreview(item, productPreviewMap);
      const img = preview?.imageUrl
        ? await loadImageSource(preview.imageUrl)
        : null;
      return { item, preview, img };
    })
  );

  const cols = items.length >= 2 ? 2 : 1;
  const rows = Math.ceil(items.length / cols);
  const pad = 28;
  const gap = 18;
  const headerH = 74;
  const footerH = 42;
  const cardW = cols === 2 ? 500 : 680;
  const cardH = 166;
  const canvasW = pad * 2 + cardW * cols + gap * (cols - 1);
  const canvasH = headerH + pad + rows * cardH + (rows - 1) * gap + footerH;
  const dpr = 2;

  const canvas = document.createElement("canvas");
  canvas.width = canvasW * dpr;
  canvas.height = canvasH * dpr;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  ctx.scale(dpr, dpr);
  const fontStack =
    '"Pretendard Variable", "Pretendard", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';

  // Background
  ctx.fillStyle = "#FAF9F6";
  ctx.fillRect(0, 0, canvasW, canvasH);

  // Header bar
  ctx.fillStyle = "#141A23";
  ctx.fillRect(0, 0, canvasW, headerH);
  ctx.fillStyle = "#FFFFFF";
  ctx.font = `700 20px ${fontStack}`;
  ctx.fillText(summaryTitle, pad, 34);
  ctx.fillStyle = "#CBD5E1";
  ctx.font = `500 13px ${fontStack}`;
  ctx.fillText(
    `${STORE.name} · 전화 ${STORE.tel} · ${STORE.url}`,
    pad,
    56
  );

  resolved.forEach(({ item, preview, img }, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const x = pad + col * (cardW + gap);
    const y = headerH + pad / 2 + row * (cardH + gap);

    // Card surface
    drawRoundedRect(ctx, x, y, cardW, cardH, 12);
    ctx.fillStyle = "#FFFFFF";
    ctx.fill();
    ctx.strokeStyle = "#E5DFD3";
    ctx.lineWidth = 1.25;
    ctx.stroke();

    // Photo frame
    const thumbSize = 136;
    const thumbX = x + 15;
    const thumbY = y + 15;
    drawRoundedRect(ctx, thumbX, thumbY, thumbSize, thumbSize, 10);
    ctx.fillStyle = "#F8F6F1";
    ctx.fill();
    ctx.strokeStyle = "#ECE7DC";
    ctx.lineWidth = 1;
    ctx.stroke();

    if (img) {
      const { width: iw, height: ih } = getSourceDimensions(img);
      const innerPad = 6;
      const box = thumbSize - innerPad * 2;
      const scale = Math.min(box / iw, box / ih);
      const dw = iw * scale;
      const dh = ih * scale;
      const dx = thumbX + (thumbSize - dw) / 2;
      const dy = thumbY + (thumbSize - dh) / 2;
      ctx.save();
      drawRoundedRect(ctx, thumbX, thumbY, thumbSize, thumbSize, 10);
      ctx.clip();
      ctx.drawImage(img, dx, dy, dw, dh);
      ctx.restore();
      if ("close" in img && typeof img.close === "function") {
        img.close();
      }
    } else {
      ctx.fillStyle = "#94A3B8";
      ctx.font = `600 12px ${fontStack}`;
      ctx.textAlign = "center";
      ctx.fillText("이미지 없음", thumbX + thumbSize / 2, thumbY + thumbSize / 2 + 4);
      ctx.textAlign = "left";
    }

    // Number badge overlaid at top-left of thumb
    drawRoundedRect(ctx, thumbX + 6, thumbY + 6, 26, 22, 6);
    ctx.fillStyle = "#141A23";
    ctx.fill();
    ctx.fillStyle = "#FFFFFF";
    ctx.font = `700 12px ${fontStack}`;
    ctx.textAlign = "center";
    ctx.fillText(String(item.index), thumbX + 19, thumbY + 21);
    ctx.textAlign = "left";

    // Right text area
    const tx = thumbX + thumbSize + 16;
    const maxTextW = x + cardW - tx - 16;

    // Top meta badges row
    let badgeX = tx;
    const badgeY = y + 18;
    const badges: Array<{ text: string; bg: string; fg: string }> = [];
    if (item.category) {
      badges.push({ text: item.category, bg: "#F4F1EA", fg: "#4B5260" });
    }
    if (item.quantity) {
      badges.push({
        text: `희망 ${item.quantity}`,
        bg: "#FDF3EC",
        fg: "#C84312",
      });
    }
    if (preview?.status) {
      const isSold = preview.status === "판매완료";
      badges.push({
        text: preview.status,
        bg: isSold ? "#F1F5F9" : "#ECFDF5",
        fg: isSold ? "#64748B" : "#047857",
      });
    }

    ctx.font = `700 11px ${fontStack}`;
    for (const b of badges) {
      const bw = ctx.measureText(b.text).width + 14;
      if (badgeX + bw > x + cardW - 14) break;
      drawRoundedRect(ctx, badgeX, badgeY, bw, 22, 5);
      ctx.fillStyle = b.bg;
      ctx.fill();
      ctx.fillStyle = b.fg;
      ctx.fillText(b.text, badgeX + 7, badgeY + 15);
      badgeX += bw + 6;
    }

    // Title (up to 2 lines)
    ctx.fillStyle = "#141A23";
    ctx.font = `700 15px ${fontStack}`;
    const titleLines = wrapCanvasText(ctx, item.title, maxTextW, 2);
    titleLines.forEach((line, li) => {
      ctx.fillText(line, tx, y + 64 + li * 21);
    });

    // Model & Code
    const metaStartY = y + 64 + titleLines.length * 21 + 10;
    if (item.modelName) {
      ctx.fillStyle = "#4B5260";
      ctx.font = `600 12px ${fontStack}`;
      const modelLines = wrapCanvasText(
        ctx,
        `모델명: ${item.modelName}`,
        maxTextW,
        1
      );
      ctx.fillText(modelLines[0] || "", tx, metaStartY);
    }

    const codeText = [item.productCode, item.priceNote]
      .filter(Boolean)
      .join(" · ");
    if (codeText) {
      ctx.fillStyle = "#64748B";
      ctx.font = `500 11.5px ${fontStack}`;
      const bottomLines = wrapCanvasText(ctx, codeText, maxTextW, 1);
      ctx.fillText(
        bottomLines[0] || "",
        tx,
        Math.min(y + cardH - 16, metaStartY + (item.modelName ? 20 : 0))
      );
    }
  });

  // Footer note
  ctx.fillStyle = "#64748B";
  ctx.font = `500 12px ${fontStack}`;
  ctx.fillText(
    "실물 확인 및 설치·배송 상담은 전화 또는 카카오톡으로 편하게 문의해 주세요.",
    pad,
    canvasH - 16
  );

  return await new Promise<Blob | null>((resolve) =>
    canvas.toBlob((blob) => resolve(blob), "image/png")
  );
}

function downloadPngBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

async function copyPngBlobToClipboard(
  blob: Blob,
  fallbackFilename: string
): Promise<"copied" | "downloaded"> {
  if (
    typeof navigator !== "undefined" &&
    navigator.clipboard &&
    typeof navigator.clipboard.write === "function" &&
    typeof ClipboardItem !== "undefined"
  ) {
    try {
      await navigator.clipboard.write([
        new ClipboardItem({ "image/png": blob }),
      ]);
      return "copied";
    } catch {
      // Clipboard image write blocked — fallback to download
    }
  }
  downloadPngBlob(blob, fallbackFilename);
  return "downloaded";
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

function CopyIcon({ className = "h-3.5 w-3.5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect x="5.5" y="5.5" width="8" height="8" rx="1.5" />
      <path d="M3.5 10.5H3a1.5 1.5 0 0 1-1.5-1.5V3A1.5 1.5 0 0 1 3 1.5h6A1.5 1.5 0 0 1 10.5 3v.5" />
    </svg>
  );
}

function DownloadIcon({ className = "h-3.5 w-3.5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M8 2.5v8" />
      <path d="M4.75 7.75 8 11l3.25-3.25" />
      <path d="M2.5 13h11" />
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

function getStockBadgeStyle(status?: string | null): {
  label: string;
  className: string;
} | null {
  if (!status) return null;
  if (status === "판매완료") {
    return {
      label: "판매완료",
      className: "bg-[#F4F1EA] text-[#64748B] border border-[#ECE7DC]",
    };
  }
  if (status === "예약중") {
    return {
      label: "예약중",
      className: "bg-[#FEF7E6] text-[#9A6300] border border-[#F2DEB0]",
    };
  }
  return {
    label: status,
    className: "bg-[#EEF7F1] text-[#17663D] border border-[#CBE7D5]",
  };
}

function InquiryCustomerContentView({
  content,
  plainClassName,
  showSectionLabel,
  productPreviewMap,
}: {
  content: string;
  plainClassName: string;
  showSectionLabel: boolean;
  productPreviewMap?: Record<string, InquiryProductPreview>;
}) {
  const parsedContent = parseInquiryCustomerContent(content);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [lightboxPhoto, setLightboxPhoto] = useState<{
    title: string;
    imageUrl: string;
    productHref: string | null;
  } | null>(null);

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

  const hasAnyPreviewPhoto = parsedContent.basketItems.some(
    (item) => Boolean(resolveProductPreview(item, productPreviewMap)?.imageUrl)
  );

  const handleCopyCompositeSheet = async (mode: "copy" | "download") => {
    const actionId = mode === "copy" ? "sheet-copy" : "sheet-download";
    setBusyKey(actionId);
    try {
      const title =
        parsedContent.basketSummaryTitle ||
        `선택한 관심 매물 목록 (${parsedContent.basketItems.length}종)`;
      const blob = await buildBasketSheetPngBlob(
        title,
        parsedContent.basketItems,
        productPreviewMap
      );
      if (!blob) {
        toast.error("모음 이미지를 생성하지 못했습니다.");
        return;
      }
      const filename = `한밭중고전자_관심매물_${parsedContent.basketItems.length}종.png`;
      if (mode === "download") {
        downloadPngBlob(blob, filename);
        toast.success("매물 모음 이미지(PNG)를 저장했습니다.");
      } else {
        const result = await copyPngBlobToClipboard(blob, filename);
        if (result === "copied") {
          toast.success(
            "전체 매물 모음 이미지가 복사되었습니다. 카톡·문자에 바로 붙여넣기(Ctrl+V) 하세요."
          );
        } else {
          toast.success(
            "브라우저 클립보드 제한으로 모음 이미지 파일로 저장했습니다."
          );
        }
      }
    } catch {
      toast.error("이미지 처리 중 오류가 발생했습니다.");
    } finally {
      setBusyKey(null);
    }
  };

  const handleCopySinglePhoto = async (
    item: InquiryBasketProductItem,
    imageUrl: string
  ) => {
    const actionId = `photo-${item.index}`;
    setBusyKey(actionId);
    try {
      const blob = await imageUrlToPngBlob(imageUrl);
      if (!blob) {
        toast.error("이미지를 불러오지 못했습니다.");
        return;
      }
      const filename = `한밭중고전자_${item.index}_${item.productCode?.replace(/^#/, "") || "product"}.png`;
      const result = await copyPngBlobToClipboard(blob, filename);
      if (result === "copied") {
        toast.success(
          `${item.index}번 제품 사진이 복사되었습니다. 바로 붙여넣기(Ctrl+V) 하세요.`
        );
      } else {
        toast.success("브라우저 제한으로 사진 파일로 저장했습니다.");
      }
    } catch {
      toast.error("사진 복사 중 오류가 발생했습니다.");
    } finally {
      setBusyKey(null);
    }
  };

  const handleCopyTextSummary = async () => {
    const textLines = [
      `[${parsedContent.basketSummaryTitle || "선택한 관심 매물 목록"}]`,
      "",
      ...parsedContent.basketItems.map((item) => {
        const preview = resolveProductPreview(item, productPreviewMap);
        const statusPart = preview?.status ? ` [${preview.status}]` : "";
        const modelPart = item.modelName ? ` / 모델명: ${item.modelName}` : "";
        const qtyPart = item.quantity ? ` / 희망 ${item.quantity}` : "";
        const urlPart = item.rawUrl
          ? `\n   링크: ${item.rawUrl}`
          : item.productHref
          ? `\n   링크: ${STORE.url}${item.productHref}`
          : "";
        return `${item.index}. ${item.title}${statusPart}${modelPart}${qtyPart}${urlPart}`;
      }),
    ].join("\n\n");

    try {
      await navigator.clipboard.writeText(textLines);
      toast.success("정리된 매물 목록 텍스트를 복사했습니다.");
    } catch {
      toast.error("텍스트 복사에 실패했습니다.");
    }
  };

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
          <div className="space-y-0.5">
            <span className="block text-hb-xs font-bold text-[#141A23]">
              {parsedContent.basketSummaryTitle}
            </span>
            <span className="block text-[11px] font-medium text-[#64748B]">
              {hasAnyPreviewPhoto
                ? "썸네일 클릭 시 크게 보기 · 모음 이미지 복사 후 카톡·문자에 바로 Ctrl+V"
                : "제품명 또는 버튼 클릭 시 새 탭에서 바로 확인"}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {hasAnyPreviewPhoto && (
              <>
                <button
                  type="button"
                  disabled={busyKey !== null}
                  onClick={() => void handleCopyCompositeSheet("copy")}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#141A23] px-3 py-1.5 text-hb-xs font-bold text-white hover:bg-[#C84312] disabled:opacity-50 transition-colors cursor-pointer"
                  title="모든 제품 사진과 스펙을 1장 이미지로 합쳐 클립보드에 복사"
                >
                  <CopyIcon className="h-3.5 w-3.5" />
                  <span>
                    {busyKey === "sheet-copy"
                      ? "이미지 합성 중..."
                      : "전체 이미지 복사"}
                  </span>
                </button>
                <button
                  type="button"
                  disabled={busyKey !== null}
                  onClick={() => void handleCopyCompositeSheet("download")}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#ECE7DC] bg-white px-2.5 py-1.5 text-hb-xs font-bold text-[#4B5260] hover:border-[#141A23] hover:text-[#141A23] disabled:opacity-50 transition-colors cursor-pointer"
                  title="모음 이미지를 PNG 파일로 저장"
                >
                  <DownloadIcon className="h-3.5 w-3.5" />
                  <span>{busyKey === "sheet-download" ? "저장 중..." : "PNG 저장"}</span>
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => void handleCopyTextSummary()}
              className="inline-flex items-center gap-1 rounded-lg border border-[#ECE7DC] bg-white px-2.5 py-1.5 text-hb-xs font-bold text-[#4B5260] hover:border-[#141A23] hover:text-[#141A23] transition-colors cursor-pointer"
              title="제품명·모델명·링크 텍스트 한 번에 복사"
            >
              <CopyIcon className="h-3.5 w-3.5" />
              <span>텍스트 복사</span>
            </button>
          </div>
        </div>

        <ol className="space-y-2.5">
          {parsedContent.basketItems.map((item) => {
            const preview = resolveProductPreview(item, productPreviewMap);
            const stockBadge = getStockBadgeStyle(preview?.status);
            const photoBusy = busyKey === `photo-${item.index}`;

            return (
              <li
                key={`${item.index}-${item.productCode ?? item.title}`}
                className="rounded-lg border border-[#ECE7DC] bg-white px-3.5 py-3 shadow-[0_1px_2px_rgba(20,26,35,0.03)]"
              >
                <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                  {preview?.imageUrl && (
                    <button
                      type="button"
                      onClick={() =>
                        setLightboxPhoto({
                          title: `${item.index}. ${item.title}`,
                          imageUrl: preview.imageUrl!,
                          productHref: item.productHref,
                        })
                      }
                      className="relative h-20 w-20 sm:h-[76px] sm:w-[76px] shrink-0 overflow-hidden rounded-lg border border-[#ECE7DC] bg-[#FAF9F6] hover:border-[#C84312] transition-colors cursor-pointer group"
                      title="클릭하여 원본 사진 크게 보기"
                    >
                      <SafeImg
                        src={preview.imageUrl}
                        alt={item.title}
                        className="h-full w-full object-contain p-1 group-hover:scale-105 transition-transform"
                      />
                    </button>
                  )}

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
                      {stockBadge && (
                        <span
                          className={`inline-flex items-center rounded px-2 py-0.5 text-[11px] font-bold ${stockBadge.className}`}
                        >
                          {stockBadge.label}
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

                  <div className="flex flex-wrap sm:flex-col items-stretch sm:items-end shrink-0 gap-1.5">
                    {preview?.imageUrl && (
                      <button
                        type="button"
                        disabled={busyKey !== null}
                        onClick={() =>
                          void handleCopySinglePhoto(item, preview.imageUrl!)
                        }
                        className="inline-flex items-center justify-center gap-1 rounded-lg border border-[#F0D5C6] bg-[#FDF8F4] px-2.5 py-1.5 text-hb-xs font-bold text-[#C84312] hover:bg-[#C84312] hover:text-white disabled:opacity-50 transition-colors cursor-pointer"
                        title="이 제품 사진 1장을 클립보드에 복사"
                      >
                        <CopyIcon className="h-3.5 w-3.5" />
                        <span>{photoBusy ? "복사 중..." : "사진 복사"}</span>
                      </button>
                    )}
                    {item.productHref && (
                      <a
                        href={item.productHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-1 rounded-lg border border-[#141A23]/20 bg-[#FAF9F6] px-2.5 py-1.5 text-hb-xs font-bold text-[#141A23] hover:border-[#C84312] hover:bg-[#C84312] hover:text-white transition-colors"
                      >
                        <span>상품 보기</span>
                        <ExternalArrowIcon className="h-3.5 w-3.5" />
                      </a>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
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

      {lightboxPhoto && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="제품 원본 사진 미리보기"
          onClick={() => setLightboxPhoto(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl rounded-2xl bg-white p-4 shadow-2xl border border-[#ECE7DC] space-y-3"
          >
            <div className="flex items-start justify-between gap-3">
              <p className="text-hb-sm font-bold text-[#141A23] leading-snug">
                {lightboxPhoto.title}
              </p>
              <button
                type="button"
                onClick={() => setLightboxPhoto(null)}
                className="rounded-lg border border-[#ECE7DC] px-2.5 py-1 text-hb-xs font-bold text-[#4B5260] hover:bg-[#FAF9F6] cursor-pointer shrink-0"
              >
                닫기
              </button>
            </div>
            <div className="flex items-center justify-center rounded-xl bg-[#FAF9F6] border border-[#ECE7DC] p-2 max-h-[68vh] overflow-hidden">
              <SafeImg
                src={lightboxPhoto.imageUrl}
                alt={lightboxPhoto.title}
                className="max-h-[62vh] w-auto object-contain rounded-lg"
              />
            </div>
            <div className="flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={() =>
                  void handleCopySinglePhoto(
                    {
                      index: 0,
                      category: "",
                      title: lightboxPhoto.title,
                      modelName: null,
                      quantity: null,
                      priceNote: null,
                      productCode: null,
                      productHref: lightboxPhoto.productHref,
                      rawUrl: null,
                    },
                    lightboxPhoto.imageUrl
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#141A23] px-3 py-1.5 text-hb-xs font-bold text-white hover:bg-[#C84312] cursor-pointer"
              >
                <CopyIcon className="h-3.5 w-3.5" />
                <span>사진 복사</span>
              </button>
              {lightboxPhoto.productHref && (
                <a
                  href={lightboxPhoto.productHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-lg border border-[#ECE7DC] bg-[#FAF9F6] px-3 py-1.5 text-hb-xs font-bold text-[#141A23] hover:border-[#C84312] hover:text-[#C84312]"
                >
                  <span>상품 상세 열기</span>
                  <ExternalArrowIcon className="h-3.5 w-3.5" />
                </a>
              )}
            </div>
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
  productPreviewMap,
}: StructuredInquiryCardProps) {
  const parsed = parseStructuredInquiryDescription(description);

  if (!parsed.isStructured) {
    if (!parsed.customerContent) return null;
    return (
      <InquiryCustomerContentView
        content={parsed.customerContent}
        plainClassName={plainClassName}
        showSectionLabel={false}
        productPreviewMap={productPreviewMap}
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
          productPreviewMap={productPreviewMap}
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

