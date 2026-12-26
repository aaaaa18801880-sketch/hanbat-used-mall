// 파일 경로: lib/guides/meta.ts
import {
  INFO_GUIDE_CATEGORY_LIST,
  LEGACY_GUIDE_CATEGORY_ALIASES,
  type InfoGuideCategory,
  type InfoGuideFilterCategory,
  type InfoGuidePriorityRole,
  type InfoGuidePriorityTier,
  type PrioritizedInfoGuideArticle,
} from "./types";

export {
  INFO_GUIDE_CATEGORY_LIST,
  LEGACY_GUIDE_CATEGORY_ALIASES,
  type InfoGuideCategory,
  type InfoGuideFilterCategory,
  type InfoGuidePriorityRole,
  type InfoGuidePriorityTier,
};

import { STORE } from "../site";
import {
  resolveGuideThumbnail,
  type GuideThumbnailKind,
} from "./thumbnails";

function truncateMetaText(text: string, maxLen: number): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= maxLen) return clean;
  const sliced = clean.slice(0, maxLen - 1);
  const lastSpace = sliced.lastIndexOf(" ");
  const cut = lastSpace >= Math.floor(maxLen * 0.7) ? sliced.slice(0, lastSpace) : sliced;
  return `${cut.replace(/[,·/\s]+$/, "")}…`;
}

/**
 * 검색엔진(Bing·Google) 및 AI 인용 스니펫용 가이드 메타 설명 빌더 (120~158자 목표)
 * - 카드용 summary 본문은 그대로 두고, 짧은 요약에만 핵심 포인트(keyPoints)를 보강한다.
 */
export function buildGuideMetaDescription(article: {
  summary: string;
  keyPoints: readonly string[];
}): string {
  const minLen = 120;
  const maxLen = 158;
  let result = article.summary.replace(/\s+/g, " ").trim();

  if (result.length >= minLen) {
    return truncateMetaText(result, maxLen);
  }

  for (const rawPoint of article.keyPoints) {
    const point = rawPoint.replace(/\s+/g, " ").trim();
    if (!point || result.includes(point)) continue;
    const candidate = `${result} ${point}`;
    if (candidate.length <= maxLen) {
      result = candidate;
      if (result.length >= minLen) return result;
    } else if (result.length < minLen) {
      return truncateMetaText(candidate, maxLen);
    }
  }

  if (result.length < minLen) {
    const fallback = `대전 ${STORE.name} 현장 기사가 정리한 실전 가전·설치·매입 체크포인트 가이드입니다.`;
    result = truncateMetaText(`${result} ${fallback}`, maxLen);
  }

  return result;
}

export interface GuideBoardSummaryItem {
  number: number;
  slug: string;
  category: InfoGuideCategory;
  priorityTier: InfoGuidePriorityTier;
  priorityRole: InfoGuidePriorityRole;
  priorityRank: number;
  title: string;
  summary: string;
  readMinutes: number;
  updatedAt: string;
  keywords: string[];
  hasTable: boolean;
  hasDiagram: boolean;
  thumbnailSrc: string;
  thumbnailAlt: string;
  thumbnailKind?: GuideThumbnailKind;
}

export function sortGuidesByPriority<
  T extends {
    priorityTier: InfoGuidePriorityTier;
    priorityRank: number;
    number: number;
  },
>(articles: readonly T[]): T[] {
  return [...articles].sort((a, b) => {
    if (a.priorityTier !== b.priorityTier) {
      return a.priorityTier - b.priorityTier;
    }
    if (a.priorityRank !== b.priorityRank) {
      return a.priorityRank - b.priorityRank;
    }
    return a.number - b.number;
  });
}

export function toGuideBoardSummary(
  article: PrioritizedInfoGuideArticle,
): GuideBoardSummaryItem {
  const thumb = resolveGuideThumbnail(article);
  return {
    number: article.number,
    slug: article.slug,
    category: article.category,
    priorityTier: article.priorityTier,
    priorityRole: article.priorityRole,
    priorityRank: article.priorityRank,
    title: article.title,
    summary: article.summary,
    readMinutes: article.readMinutes,
    updatedAt: article.updatedAt,
    keywords: article.keywords,
    hasTable: article.sections.some((section) => Boolean(section.table)),
    hasDiagram: article.sections.some((section) => Boolean(section.diagram)),
    thumbnailSrc: thumb.src,
    thumbnailAlt: thumb.alt,
    thumbnailKind: thumb.kind,
  };
}

/**
 * NN/g · KRDS 저피로 가독성 기준에 따라 145자 이상 장문 단락(3문장 이상)을
 * 2문장 단위의 호흡하기 좋은 짧은 문단으로 자연스럽게 분리합니다.
 * (괄호 속 숫자·소수점·약어는 분리하지 않으며 원문 내용은 단 한 글자도 생략하지 않습니다.)
 */
export function splitReadableParagraphs(text: string): string[] {
  const clean = text.replace(/\s+/g, " ").trim();
  if (!clean) return [];
  if (clean.length < 145) return [clean];

  // 한국어 문장 종결 어미(다./요./까?/세요./니다.) 뒤 공백 기준으로 안전하게 문장 분리
  const sentences = clean
    .split(/(?<=(?:다|요|까|죠|네)[.?!])\s+(?=[^\s)])/)
    .map((s) => s.trim())
    .filter(Boolean);

  if (sentences.length === 2 && clean.length >= 185) {
    return sentences;
  }

  if (sentences.length < 3) return [clean];

  const chunks: string[] = [];
  let buffer = "";
  let count = 0;

  for (let i = 0; i < sentences.length; i++) {
    const sentence = sentences[i];
    const candidate = buffer ? `${buffer} ${sentence}` : sentence;
    const nextCount = count + 1;

    // 2문장이 모였거나 115자를 넘고 남은 문장이 1개 이상이면 단락 분리
    const remaining = sentences.length - 1 - i;
    if (remaining > 0 && (nextCount >= 2 || candidate.length >= 120)) {
      chunks.push(candidate);
      buffer = "";
      count = 0;
    } else {
      buffer = candidate;
      count = nextCount;
    }
  }

  if (buffer) {
    chunks.push(buffer);
  }

  return chunks.length > 0 ? chunks : [clean];
}
