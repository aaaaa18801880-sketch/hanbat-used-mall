/**
 * 상품 상세 사진 뷰어 · 라이트박스 제스처 및 인덱스 순환 유틸리티
 */

export function wrapGalleryIndex(
  current: number,
  delta: number,
  total: number
): number {
  if (!Number.isFinite(total) || total <= 1) return 0;
  const safeTotal = Math.floor(total);
  const safeCurrent = Number.isFinite(current) ? Math.floor(current) : 0;
  const safeDelta = Number.isFinite(delta) ? Math.floor(delta) : 0;
  return (((safeCurrent + safeDelta) % safeTotal) + safeTotal) % safeTotal;
}

/**
 * 터치 이동량(deltaX, deltaY)에서 가로 스와이프 방향을 판정합니다.
 * - 왼쪽으로 스와이프(deltaX < 0) → +1 (다음 사진)
 * - 오른쪽으로 스와이프(deltaX > 0) → -1 (이전 사진)
 * - 세로 스크롤 의도가 크거나 임계값 미만이면 0 반환
 */
export function resolveSwipeDirection(
  deltaX: number,
  deltaY: number,
  threshold = 42
): -1 | 0 | 1 {
  if (!Number.isFinite(deltaX) || !Number.isFinite(deltaY)) return 0;
  const absX = Math.abs(deltaX);
  const absY = Math.abs(deltaY);
  if (absX < threshold) return 0;
  if (absX <= absY * 1.2) return 0;
  return deltaX < 0 ? 1 : -1;
}
