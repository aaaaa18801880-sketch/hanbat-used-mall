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
  /** 하단 탭 인디케이터용 짧은 라벨 */
  stepLabel: string;
  /** 2줄 Light(300) 에디토리얼 헤드라인 (호환 유지) */
  headlineLeadLines: readonly [string, string];
  headlineTop: string;
  headlineBottom: string;
  /** 메인 타이틀 내 브랜드 컬러 강조 키워드 */
  headlineHighlight: string;
  /** BALMUDA·V-ZUG 스타일 타이틀 하단 단문 서브카피 */
  subtitle: string;
  /** 서브카피 내 브랜드 강조 구문 */
  subtitleHighlight: string;
  ctaLabel: string;
  action: HeroBannerAction;
  imageSrc: string;
  /** 8K 마스터(10880w) 포함 Lanczos3 반응형 Mipmap srcSet */
  imageSrcSet: string;
  imageAlt: string;
  /** 배너 바탕 및 좌측 텍스트 보호 톤 */
  theme: HeroBannerTheme;
  /** 상단 투명 오버레이 헤더 연동 대비 톤 (밝은 배너=light, 어두운 배너=dark) */
  headerTone: HeroHeaderTone;
}

export function splitHeroHighlight(
  text: string,
  highlight?: string
): { before: string; match: string; after: string } | null {
  if (!highlight) return null;
  const idx = text.indexOf(highlight);
  if (idx < 0) return null;
  return {
    before: text.slice(0, idx),
    match: highlight,
    after: text.slice(idx + highlight.length),
  };
}

export const HERO_BANNER_SLIDES: readonly HeroBannerSlide[] = [
  {
    id: "aircon-special",
    stepLabel: "에어컨",
    headlineLeadLines: ["냉방부터 보증까지", "확실하게 준비한"],
    headlineTop: "냉방부터 보증까지 확실하게 준비한",
    headlineBottom: "중고 에어컨 · 냉난방기",
    headlineHighlight: "에어컨",
    subtitle: "고압세척과 작동 점검을 마친 실매물, 최대 8개월 무상보증.",
    subtitleHighlight: "최대 8개월 무상보증",
    ctaLabel: "자세히 보기",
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
    headlineLeadLines: ["이사 · 입주 준비를", "합리적으로 끝내는"],
    headlineTop: "이사 · 입주 준비를 합리적으로 끝내는",
    headlineBottom: "우리 집 중고가전",
    headlineHighlight: "중고가전",
    subtitle: "냉장고부터 세탁기까지, 전시장에서 직접 확인하는 생활가전.",
    subtitleHighlight: "전시장에서 직접 확인",
    ctaLabel: "가전 모음 보기",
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
    headlineLeadLines: ["직영 납품과 정산을", "한 번에 해결하는"],
    headlineTop: "직영 납품과 정산을 한 번에 해결하는",
    headlineBottom: "업소용 설비 · 매입",
    headlineHighlight: "업소용 설비",
    subtitle: "식당·주방 설비 일괄 납품과 방문 수거·현장 정산.",
    subtitleHighlight: "방문 수거·현장 정산",
    ctaLabel: "매입 · 창업 견적",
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
    headlineLeadLines: ["카페 · 호프집 매장에", "바로 투입하는"],
    headlineTop: "카페 · 호프집 매장에 바로 투입하는",
    headlineBottom: "쇼케이스 · 제빙기",
    headlineHighlight: "쇼케이스",
    subtitle: "카페·호프집 매장에 바로 설치하는 점검 완료 업소용 기기.",
    subtitleHighlight: "점검 완료 업소용 기기",
    ctaLabel: "업소용 설비 보기",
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
    headlineLeadLines: ["필요한 가전만 골라", "바로 확인하는"],
    headlineTop: "필요한 가전만 골라 바로 확인하는",
    headlineBottom: "가전 풀세트 견적",
    headlineHighlight: "풀세트 견적",
    subtitle: "필요한 품목만 담아 바로 확인하는 투명한 셀프 견적서.",
    subtitleHighlight: "투명한 셀프 견적서",
    ctaLabel: "셀프 견적 보기",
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
    headlineLeadLines: ["직접 보고 확인하며", "안심하고 고르는"],
    headlineTop: "직접 보고 확인하며 안심하고 고르는",
    headlineBottom: "중촌동 직영 전시장",
    headlineHighlight: "직영 전시장",
    subtitle: "1997년부터 대전 중촌동 1·2층에서 직접 확인하는 실매물.",
    subtitleHighlight: "1997년부터",
    ctaLabel: "오시는 길 보기",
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
