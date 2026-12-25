// 파일 경로: components/guide/guide-reading-progress.tsx
"use client";

import React, { useEffect, useRef } from "react";

/**
 * 아티클 상단 2px 읽기 진행률 바 (GPU scaleX 전용, 리렌더 없음).
 */
export function GuideReadingProgress() {
  const barRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let rafId = 0;

    const update = () => {
      rafId = 0;
      const bar = barRef.current;
      if (!bar) return;
      const doc = document.documentElement;
      const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
      const ratio = Math.min(1, Math.max(0, window.scrollY / maxScroll));
      bar.style.transform = `scaleX(${ratio})`;
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(update);
      }
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-14 sm:top-16 z-30 h-[2px] bg-hb-border/50"
    >
      <div
        ref={barRef}
        className="h-full w-full origin-left bg-hb-orange will-change-transform"
        style={{ transform: "scaleX(0)" }}
      />
    </div>
  );
}
