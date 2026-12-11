// 파일 경로: components/motion/showroom-motion.tsx
"use client";

import React, { useEffect, useRef, useState } from "react";
import { easeOutCubic } from "../../lib/motion-math";

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export interface ScrollRevealProps {
  children: React.ReactNode;
  className?: string;
  /** 카드 그리드 순차 등장용 지연(ms) */
  delayMs?: number;
  /** 등장 방향: 기본은 아래에서 위로(up), 좌/우/페이드 지원 */
  variant?: "up" | "fade" | "scale";
}

/**
 * GPU 가속(transform/opacity) 기반 스크롤 등장 래퍼
 * - IntersectionObserver 1회 감지 후 고정(재스크롤 깜빡임 방지)
 * - prefers-reduced-motion 환경 또는 이미 뷰포트 안 요소는 즉시 표시
 */
export function ScrollReveal({
  children,
  className = "",
  delayMs = 0,
  variant = "up",
}: ScrollRevealProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [state, setState] = useState<"idle" | "hidden" | "visible">("idle");

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof window === "undefined") return;

    if (prefersReducedMotion() || typeof IntersectionObserver === "undefined") {
      return;
    }

    const rect = el.getBoundingClientRect();
    const alreadyInView = rect.top < window.innerHeight * 0.94;
    if (alreadyInView) {
      return;
    }

    // 아래쪽에 대기 중인 요소만 숨김 상태로 전환 후 뷰포트 진입 시 부드럽게 등장
    const frameId = window.requestAnimationFrame(() => {
      setState((prev) => (prev === "visible" ? prev : "hidden"));
    });

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setState("visible");
            observer.disconnect();
            break;
          }
        }
      },
      {
        rootMargin: "0px 0px -6% 0px",
        threshold: 0.08,
      }
    );

    observer.observe(el);

    return () => {
      window.cancelAnimationFrame(frameId);
      observer.disconnect();
    };
  }, []);

  return (
    <div
      ref={ref}
      data-reveal={state}
      data-reveal-variant={variant}
      style={
        delayMs > 0
          ? ({ "--hb-reveal-delay": `${delayMs}ms` } as React.CSSProperties)
          : undefined
      }
      className={`hb-reveal ${className}`}
    >
      {children}
    </div>
  );
}

export interface CountUpNumberProps {
  value: number;
  suffix?: string;
  durationMs?: number;
  className?: string;
}

/**
 * 뷰포트 진입 시 핵심 수치(보유 실매물 대수 등)를 1회 부드럽게 카운트업
 * - SSR 초기 렌더링에서는 최종 숫자를 그대로 출력하여 SEO 및 레이아웃 시프트 방지
 */
export function CountUpNumber({
  value,
  suffix = "",
  durationMs = 760,
  className = "",
}: CountUpNumberProps) {
  const ref = useRef<HTMLSpanElement | null>(null);
  const hasAnimatedRef = useRef(false);
  const [animatedValue, setAnimatedValue] = useState<number | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || value <= 0 || typeof window === "undefined") return;
    if (prefersReducedMotion() || typeof IntersectionObserver === "undefined") {
      return;
    }

    let rafId = 0;

    const runAnimation = () => {
      if (hasAnimatedRef.current) return;
      hasAnimatedRef.current = true;
      const startTime = performance.now();
      const startVal = Math.max(0, Math.floor(value * 0.28));

      const tick = (now: number) => {
        const progress = Math.min(1, (now - startTime) / durationMs);
        const eased = easeOutCubic(progress);
        const current = Math.round(startVal + (value - startVal) * eased);
        setAnimatedValue(current);
        if (progress < 1) {
          rafId = window.requestAnimationFrame(tick);
        } else {
          setAnimatedValue(null);
        }
      };

      rafId = window.requestAnimationFrame(tick);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            runAnimation();
            observer.disconnect();
            break;
          }
        }
      },
      { threshold: 0.25 }
    );

    observer.observe(el);

    return () => {
      observer.disconnect();
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [value, durationMs]);

  const rendered = animatedValue ?? value;

  return (
    <span ref={ref} className={`tabular-nums ${className}`}>
      {rendered.toLocaleString("ko-KR")}
      {suffix}
    </span>
  );
}
