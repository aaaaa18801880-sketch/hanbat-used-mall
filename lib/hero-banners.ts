// 파일 경로: lib/hero-banners.ts
// 메인 페이지 기획전 히어로 배너 슬라이더 순수 데이터 및 내비게이션·스와이프 헬퍼 (SSOT 연동)

import { STORE } from "./site";

export type HeroBannerAction =
  | { kind: "link"; href: string }
  | { kind: "visitModal" };

export type HeroBannerTheme =
  | "glacial-blue"
  | "champagne-gold"
  | "midnight-navy"
  | "sage-mist"
  | "charcoal-bronze"
  | "store-photo";

export type HeroHeaderTone = "light" | "dark";

export const HERO_BANNER_MIPMAP_WIDTHS = [1600, 2560, 3840] as const;
export const HERO_BANNER_MASTER_WIDTH = 10880;

export function buildHeroBannerSrcSet(masterSrc: string): string {
  const base = masterSrc.replace(/\.webp$/i, "");
  const mipmaps = HERO_BANNER_MIPMAP_WIDTHS.map(
    (w) => `${base}-${w}w.webp ${w}w`
  );
  return [...mipmaps, `${masterSrc} ${HERO_BANNER_MASTER_WIDTH}w`].join(", ");
}

export interface HeroBannerSlide {
  id: string;
  /** 하단 글래스 스텝 바용 짧은 단계 라벨 */
  stepLabel: string;
  headlineTop: string;
  headlineBottom: string;
  ctaLabel: string;
  action: HeroBannerAction;
  imageSrc: string;
  /** 8K 마스터(10880w) 포함 Lanczos3 반응형 Mipmap srcSet */
  imageSrcSet: string;
  imageAlt: string;
  /** 배너 바탕 및 좌측 텍스트 보호 그라데이션 톤 */
  theme: HeroBannerTheme;
  /** 상단 투명 오버레이 헤더 연동 대비 톤 (밝은 배너=light, 어두운 배너=dark) */
  headerTone: HeroHeaderTone;
}

export const HERO_BANNER_SLIDES: readonly HeroBannerSlide[] = [
  {
    id: "aircon-special",
    stepLabel: "에어컨",
    headlineTop: "냉방부터 보증까지 확실하게",
    headlineBottom: "중고 에어컨 · 냉난방기",
    ctaLabel: "중고 에어컨 실매물 보기",
    action: {
      kind: "link",
      href: "/gallery?category=%EC%97%90%EC%96%B4%EC%BB%A8%2F%EB%83%89%EB%82%9C%EB%B0%A9%EA%B8%B0",
    },
    imageSrc: "/images/banners/hero-aircon-v8.webp",
    imageSrcSet: buildHeroBannerSrcSet("/images/banners/hero-aircon-v8.webp"),
    imageAlt:
      "아침 햇살이 들어오는 실제 한국 아파트 거실에 스탠드 에어컨, 벽걸이 에어컨, 공기청정기가 자연스럽게 설치된 프로모션 배너",
    theme: "glacial-blue",
    headerTone: "light",
  },
  {
    id: "home-appliances",
    stepLabel: "가정용 가전",
    headlineTop: "이사 · 입주 준비 끝!",
    headlineBottom: "우리 집 중고 가전 모음",
    ctaLabel: "중고 가정용 가전 모음",
    action: {
      kind: "link",
      href: "/gallery",
    },
    imageSrc: "/images/banners/hero-home-v8.webp",
    imageSrcSet: buildHeroBannerSrcSet("/images/banners/hero-home-v8.webp"),
    imageAlt:
      "따뜻한 자연광이 드는 실제 한국 가정 주방 수납장에 4도어 냉장고, 김치냉장고, 전자레인지가 깔끔하게 자리 잡은 생활가전 배너",
    theme: "champagne-gold",
    headerTone: "light",
  },
  {
    id: "commercial-buyback",
    stepLabel: "업소용 · 매입",
    headlineTop: "식당 · 카페 창업부터 폐업까지",
    headlineBottom: "업소용 설비 · 방문 매입",
    ctaLabel: "방문 매입 · 창업 견적 신청",
    action: {
      kind: "link",
      href: "/purchase",
    },
    imageSrc: "/images/banners/hero-commercial-v8.webp",
    imageSrcSet: buildHeroBannerSrcSet("/images/banners/hero-commercial-v8.webp"),
    imageAlt:
      "깨끗하게 정돈된 실제 식당 주방 스테인리스 후드 아래 45박스 4도어 냉장고, 테이블 냉장고, 제빙기가 설치된 업소용 설비 배너",
    theme: "midnight-navy",
    headerTone: "dark",
  },
  {
    id: "cafe-showcase",
    stepLabel: "쇼케이스 · 제빙기",
    headlineTop: "카페 · 호프집 필수 설비",
    headlineBottom: "쇼케이스 · 제빙기 모음",
    ctaLabel: "업소용 설비 실매물 보기",
    action: {
      kind: "link",
      href: "/gallery?category=%EC%97%85%EC%86%8C%EC%9A%A9%EA%B8%B0%EA%B8%B0",
    },
    imageSrc: "/images/banners/hero-cafe-v6.webp",
    imageSrcSet: buildHeroBannerSrcSet("/images/banners/hero-cafe-v6.webp"),
    imageAlt:
      "세이지 미스트 스튜디오 포디움 위에 유리 음료 쇼케이스, 테이블 냉장고, 제빙기가 배치된 카페·업소용 설비 배너",
    theme: "sage-mist",
    headerTone: "light",
  },
  {
    id: "bundle-package",
    stepLabel: "풀세트 견적",
    headlineTop: "원룸 · 신혼 · 입주 한 번에",
    headlineBottom: "가전 풀세트 셀프 견적",
    ctaLabel: "셀프 견적 계산해 보기",
    action: {
      kind: "link",
      href: "/quote",
    },
    imageSrc: "/images/banners/hero-bundle-v8.webp",
    imageSrcSet: buildHeroBannerSrcSet("/images/banners/hero-bundle-v8.webp"),
    imageAlt:
      "햇살이 들어오는 실제 한국 아파트 거실·주방·다용도실에 스탠드 에어컨, 4도어 냉장고, 워시타워가 자연스럽게 배치된 가전 풀세트 프로모션 배너",
    theme: "champagne-gold",
    headerTone: "light",
  },
  {
    id: "direct-showroom",
    stepLabel: "오시는 길",
    headlineTop: "방문해서 직접 보고 고르는",
    headlineBottom: "중촌동 매장 오시는 길",
    ctaLabel: "약도 · 진입 방법 보기",
    action: {
      kind: "visitModal",
    },
    imageSrc: "/images/banners/hero-showroom-v6.webp",
    imageSrcSet: buildHeroBannerSrcSet("/images/banners/hero-showroom-v6.webp"),
    imageAlt: `${STORE.roadAddress}(${STORE.jibunAddress}) ${STORE.name} 1·2층 직영 대형 전시장 및 전용 주차장 전경`,
    theme: "store-photo",
    headerTone: "dark",
  },
] as const;

export const HERO_DRAG_THRESHOLD_PX = 56;
export const HERO_FLICK_MIN_DISTANCE_PX = 24;
export const HERO_FLICK_VELOCITY_PX_PER_MS = 0.35;

export function getWrappedBannerIndex(
  currentIndex: number,
  delta: number,
  total: number
): number {
  if (total <= 0) return 0;
  const normalized = ((currentIndex + delta) % total + total) % total;
  return normalized;
}

/**
 * 포인터 드래그 거리(px)와 소요 시간(ms)을 바탕으로 슬라이드 전환 방향을 판별한다.
 * - 왼쪽으로 끌기(dragOffsetX < 0) -> 다음 슬라이드(+1)
 * - 오른쪽으로 끌기(dragOffsetX > 0) -> 이전 슬라이드(-1)
 * - 임계치 미만 -> 원위치(0)
 */
export function resolveBannerSwipeDelta(
  dragOffsetX: number,
  elapsedMs: number
): -1 | 0 | 1 {
  const distance = Math.abs(dragOffsetX);
  if (distance >= HERO_DRAG_THRESHOLD_PX) {
    return dragOffsetX < 0 ? 1 : -1;
  }
  if (
    distance >= HERO_FLICK_MIN_DISTANCE_PX &&
    elapsedMs > 0 &&
    distance / elapsedMs >= HERO_FLICK_VELOCITY_PX_PER_MS
  ) {
    return dragOffsetX < 0 ? 1 : -1;
  }
  return 0;
}

/**
 * 드래그 중 과도한 이동을 완화하는 부드러운 러버밴드 클램프.
 */
export function clampBannerDragOffset(
  rawOffsetX: number,
  maxDragPx = 180
): number {
  if (maxDragPx <= 0) return 0;
  const sign = rawOffsetX < 0 ? -1 : 1;
  const abs = Math.abs(rawOffsetX);
  const softLimit = maxDragPx * 0.65;
  if (abs <= softLimit) return rawOffsetX;
  const excess = abs - softLimit;
  const damped = softLimit + excess * 0.35;
  return sign * Math.min(damped, maxDragPx);
}
