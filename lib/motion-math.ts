// 파일 경로: lib/motion-math.ts

/**
 * Apple/DJI 감성의 부드러운 감속 이징 곡선 (easeOutCubic)
 */
export function easeOutCubic(progress: number): number {
  const t = Math.min(1, Math.max(0, progress));
  return 1 - (1 - t) ** 3;
}

/**
 * 히어로 섹션 스크롤 패럴랙스 오프셋(px) 계산
 * - 뷰포트 상단에서 내려갈수록 배경 레이어가 미세하게 느리게 이동해 깊이감 형성
 * - 섹션 높이 밖에서는 maxOffsetPx로 고정하여 불필요한 연산/오버슈트 방지
 */
export function computeScrollParallaxOffset(
  scrollY: number,
  sectionHeight: number,
  maxOffsetPx = 52
): number {
  if (!Number.isFinite(scrollY) || !Number.isFinite(sectionHeight) || sectionHeight <= 0) {
    return 0;
  }
  const clampedScroll = Math.max(0, Math.min(scrollY, sectionHeight));
  const ratio = clampedScroll / sectionHeight;
  return Math.round(ratio * maxOffsetPx * 10) / 10;
}

/**
 * 4단계 스티키 스크롤 스토리텔링에서 뷰포트 기준선(focusY)에 가장 가까운 단계 인덱스 계산
 */
export function computeActiveStickyStep(
  stepCenters: readonly number[],
  focusY: number
): number {
  if (stepCenters.length === 0) return 0;

  let bestIndex = 0;
  let bestDistance = Number.POSITIVE_INFINITY;

  for (let i = 0; i < stepCenters.length; i += 1) {
    const distance = Math.abs(stepCenters[i] - focusY);
    if (distance < bestDistance) {
      bestDistance = distance;
      bestIndex = i;
    }
  }

  return bestIndex;
}

/**
 * 전체 화면 고정(pinned) 스크롤 런웨이 진행률(0~1) 계산
 * - sticky 컨테이너가 상단 오프셋(stickyTopPx)에 닿은 순간 0, 하단 해제 직전 1
 */
export function computePinnedRunwayProgress(
  runwayTop: number,
  runwayHeight: number,
  stickyHeight: number,
  stickyTopPx = 76
): number {
  const travel = runwayHeight - stickyHeight;
  if (!Number.isFinite(travel) || travel <= 1) return 0;
  const scrolled = stickyTopPx - runwayTop;
  return Math.max(0, Math.min(1, scrolled / travel));
}

/**
 * 진행률(0~1)을 0 ~ (stepCount - 1) 단계 인덱스로 매핑
 */
export function computePinnedRunwayStep(
  progress: number,
  stepCount: number
): number {
  if (stepCount <= 1) return 0;
  const clamped = Math.max(0, Math.min(1, progress));
  return Math.min(stepCount - 1, Math.floor(clamped * stepCount));
}

/**
 * 전체 너비 컨테이너(viewportWidth) 안에서 4:3 무잘림 슬라이드 트랙의 수평 이동 거리(px) 계산
 * - progress=0: 첫 슬라이드가 좌측에 딱 맞게 정렬, 다음 슬라이드가 우측에 자연스럽게 노출
 * - progress=1: 마지막 슬라이드가 우측에 딱 맞게 정렬, 이전 슬라이드가 좌측에 노출
 */
export function computeHorizontalSlideOffset(
  progress: number,
  viewportWidth: number,
  slideWidth: number,
  stepCount: number,
  gapPx = 20
): number {
  if (
    stepCount <= 1 ||
    !Number.isFinite(viewportWidth) ||
    !Number.isFinite(slideWidth) ||
    viewportWidth <= 0 ||
    slideWidth <= 0
  ) {
    return 0;
  }
  const totalTrackWidth = stepCount * slideWidth + (stepCount - 1) * gapPx;
  const maxTravel = Math.max(0, totalTrackWidth - viewportWidth);
  const clamped = Math.max(0, Math.min(1, progress));
  return Math.round(clamped * maxTravel * 10) / 10;
}

/**
 * 고정 뷰포트 안에서 위아래(수직) 슬라이드 트랙의 이동 거리(px) 계산
 * - progress=0: 1번 슬라이드 정위치
 * - progress=1: 마지막 슬라이드 정위치
 */
export function computeVerticalSlideOffset(
  progress: number,
  slideHeight: number,
  stepCount: number,
  gapPx = 20
): number {
  if (stepCount <= 1 || !Number.isFinite(slideHeight) || slideHeight <= 0) {
    return 0;
  }
  const maxTravel = (stepCount - 1) * (slideHeight + gapPx);
  const clamped = Math.max(0, Math.min(1, progress));
  return Math.round(clamped * maxTravel * 10) / 10;
}



