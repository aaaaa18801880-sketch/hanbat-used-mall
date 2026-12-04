# 한밭중고전자 (`hanbat-mall`)

대전 중구 중촌동 1·2층 직영 쇼룸 기반 중고가전·업소용 주방설비 매물 조회, 셀프견적, 방문매입 및 1:1 문의 웹 플랫폼입니다.

## 기술 스택
- **Framework**: Next.js 16 (App Router, Turbopack) · React 19 · TypeScript 5 (`strict: true`)
- **Styling**: Tailwind CSS v3.4 (`Warm Editorial Stone` 토큰 체계, `tailwind.config.js` · `app/globals.css`)
- **Backend / AI**: Supabase PostgreSQL (RLS) · Google `@google/genai` · `sharp`

## 로컬 실행 및 검증
```bash
npm install
cp .env.example .env.local   # Supabase / Gemini 키 설정
npm run dev                  # http://localhost:3000
```

주요 검증 명령:
```bash
node scripts/check-design-tokens.mjs   # 디자인 토큰 · Tailwind v3.4 규칙 검사
npm run typecheck                      # tsc --noEmit
npm test                               # tests/*.test.ts 전체 단위·불변식 테스트
npm run lint                           # ESLint
npm run build                          # 프로덕션 빌드
```

## 핵심 디렉터리
- `app/`: 페이지 라우트(`/`, `/gallery`, `/[id]`, `/quote`, `/purchase`, `/inquiry`, `/guide`, `/admin`, `/llms.txt`) 및 `app/api/`
- `components/`: 홈·상품·견적·문의·쇼룸·공통 레이아웃 UI 컴포넌트
- `lib/`: 도메인 SSOT(`lib/site.ts`, `lib/refurbish-process.ts`, `lib/product-inspection.ts`, `lib/seo-schema.ts`), 보안(`lib/server-security.ts`), AI(`lib/server-gemini.ts`)
- `tests/`: 단위·보안·회귀·저장소 불변식 테스트 (`node --test`)
- `scripts/`: 디자인 토큰 검사 및 통합 검증 러너 (`scripts/run-all-verifications.mjs`)

Copyright © 1997-2026 한밭중고전자. All rights reserved.
