<!-- BEGIN:nextjs-agent-rules -->
## This is NOT the Next.js you know
This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

---

# 한밭중고전자(hanbat-mall) 엔지니어링 에이전트 수칙

## 1. 기술 스택 및 아키텍처 불변식
- **고정 스택**: `Next.js 16.4.6` (App Router) · `React 19.2.8` · `TypeScript 5` · **Tailwind CSS v3.4.19** (v4 아님) · `Supabase` (`@supabase/supabase-js`) · `@google/genai ^2.28` · `sharp` · Node 내장 테스트 러너(`npm test`).
- **보안·백엔드 경계**:
  - `next.config.ts`의 HSTS·강화된 CSP 헤더(`frame-ancestors 'self'; base-uri 'self'; object-src 'none'`)를 유지합니다. 클라우드 샌드박스/프리뷰용 설정(`allowedDevOrigins` 등)을 추가하더라도 프로덕션 보안 헤더를 약화시키지 않습니다.
  - 관리자 API는 반드시 `verifyAdminRequest`로 인가하고, 문의 첨부 업로드는 `inquiries/inq_...` 단일 경로와 매직 바이트 검증을 유지합니다.
  - Gemini 상품/배송 분석 API는 `lib/server-gemini.ts` 단일 진입점과 모델 계약(`gemini-3.8-flash` 주력 + `gemini-2.5-flash` 폴백, `scripts/verify-predeploy.mjs` 검증)을 유지합니다.
- **이식성 원칙**: 문서·코드·스크립트에 특정 PC 절대경로(`C:\Users\...`, `/Users/...`)를 하드코딩하지 않습니다.

## 2. 작업 속도 최적화 및 검증 게이트 (Fast Iteration First)
- **일반 수정 시 (기본값)**:
  - 사용자가 명시적으로 요청하지 않는 한 `docs/evolution/CHANGELOG.md`, `BACKLOG.md` 문서 업데이트, `build-codebase-xml.mjs` 실행, `git-checkpoint.mjs` 커밋을 매번 수행하지 마세요.
  - 거대 번들 파일(`아르곤_디자인.xml`, `한밭중고전자_전체코드.md`, `docs/evolution/CHANGELOG.md`, `AIS/*`)은 열람하거나 검색하지 마세요.
  - **빠른 검증 기준**:
    - 순수 스타일·레이아웃 수정: `node scripts/check-design-tokens.mjs` + `npm run typecheck`
    - 로직·API·문구·에셋(`public/images/`) 수정 및 푸시 전: 위 2개 + **`npm test`** (`tests/*.test.ts` 전체 단위·회귀 테스트)
- **최종 배포/마감 요청 시에만**:
  - 사용자가 "전체 검증해줘" 또는 "체크포인트 커밋해줘"라고 요청할 때 `node scripts/run-all-verifications.mjs` (통합 게이트 — `npm test`·`tsc`·`eslint`·`next build` 포함) 및 `node scripts/git-checkpoint.mjs`를 실행하세요.

## 3. 이미지·정적 에셋 및 Vercel 프로덕션 가드레일 (CRITICAL)
- **`next.config.ts`의 `images.unoptimized: true` 유지**: Vercel Hobby 플랜의 `/_next/image` 쿼터 초과 시 사이트 전체 이미지가 `HTTP 402 OPTIMIZED_IMAGE_REQUEST_PAYMENT_REQUIRED`로 깨집니다. `unoptimized: true`를 임의로 제거하지 마세요.
- **유령 에셋 경로 금지**: 코드에 `/images/...` 경로를 적기 전에 `public/images/...` 아래 실제 파일 존재 및 `size > 0`을 반드시 확인하고 동일 커밋에 포함합니다 (`tests/hero-banners.test.ts`로 자동 검증).
- **고해상도 이미지 사전 최적화**: 신규 히어로·전시장 정적 이미지는 `sharp`로 최대 가로 `1920px` WebP(품질 `85~88`, 목표 `50~300 KB`)로 변환해 커밋합니다. 4K/다중 MB 원본 JPEG를 웹 직접 서빙 경로에 넣지 마세요.
- **Next.js 16 `<Image>` 표준**: deprecated된 `priority` 속성을 새로 추가하지 않습니다.
  - 상단 단일 LCP 이미지: `loading="eager"` + `fetchPriority="high"`
  - 초기 비노출 상단 캐러셀 슬라이드: `loading="lazy"` + `fetchPriority="low"`
  - 일반 스크롤 하단 이미지: 기본 `loading="lazy"` (`fetchPriority` 생략)
- **근본 원인 우선 수정**: 이미지·네트워크 오류를 `setTimeout` 재시도 루프로 덮지 않고 실제 HTTP 상태 코드, 파일 존재 여부, 설정 원인을 추적해 해결합니다.

## 4. 도메인 정책 단일 출처(SSOT) & 실운영 문구 가드레일
- 매장명(한밭중고전자), 대표전화(`042-523-8179`), 휴대전화(`010-6631-8179`), 도로명 주소(`대전광역시 중구 대전천서로 691-62 1, 2층`), 보증 정책(에어컨 최대 8개월 / 주요가전 최대 4개월)은 하드코딩하지 말고 반드시 `lib/site.ts`의 `STORE` · `getCategoryWarrantyInfo()`를 참조하세요.
- **실제 운영 사실 외 과장 문구 금지**: `완전 분해`, `고온 스팀/UV 살균`, `24시간 부하 시운전`, `담당 엔지니어` 등 검증되지 않은 과장 표현을 UI·메타데이터·`llms.txt`·JSON-LD에 작성하지 말고 `lib/refurbish-process.ts`·`lib/product-inspection.ts`·`lib/seo-schema.ts` SSOT를 사용합니다. 정확한 금지 패턴의 단일 출처는 `tests/anti-slop-guard.test.ts`입니다.

## 5. 디자인 토큰 및 가드레일
- UI·컴포넌트 추가·수정 전 반드시 [DESIGN.md](./DESIGN.md)(컬러·타이포·Tailwind v3.4·레이아웃·상태 SSOT)를 기준 문서로 먼저 확인하세요.
- 임의 픽셀 폰트 크기(`text-[..px]`) 사용 금지 (`text-hb-xs` ~ `text-hb-3xl` 사용).
- JSX 화면 노출 텍스트 이모지 사용 금지 (`lib/icons.tsx` · `lib/ui.tsx`의 `Icon` SVG 사용).
- 기존 검증 스크립트(`scripts/check-*.mjs`, `scripts/verify-*.mjs`)는 사용자 명시 승인 없이 임의 수정·완화 금지.

## 6. 웹 표준·브라우저 실측 및 Agent Skills 운용 수칙
- **웹 표준(`modern-web-guidance`) & 브라우저 실측(`chrome-devtools` MCP)**:
  - 현재 에이전트 환경에 `modern-web-guidance` 스킬이 연결되어 있으면 웹 UI·HTML·CSS·클라이언트 JS 작업 전 `search` → `retrieve`를 실행하고 응답 끝에 `### Modern Web Guidance` 출처를 남깁니다.
  - `chrome-devtools` MCP가 연결된 환경에서는 실측(LCP/CLS/콘솔·네트워크/접근성)에 우선 활용하며, MCP 미연결 환경(AI Studio 등)에서는 `node_modules/next/dist/docs/` 확인과 CLI 검증(`check-design-tokens`, `typecheck`, `npm test`)으로 대체합니다.
- **프로젝트 스킬 구성 (`skills-lock.json` 기준, `npx skills update -y`로 일괄 최신화)**:
  - SEO · GEO · Schema · 전환율 · 카피: `coreyhaines31/marketingskills` (`seo-audit`, `ai-seo`, `schema`, `cro`, `copywriting`, `copy-editing`)
  - Next.js 성능·번들·접근성: `vercel/next.js` (`next-performance`, `next-bundle-optimizer`, `next-dev-loop`), `vercel-labs/agent-skills` (`web-design-guidelines`)
  - 시각 마감 · AI 슬롭 검수: `pbakaus/impeccable`
  - 프로젝트 자체 리팩토링 프로토콜: `.agents/skills/systematic-refactor/SKILL.md`
  - Antigravity 플러그인 연동: `vercel-plugin`, `supabase`, `gemini-api`, `chrome-devtools-plugin`, `modern-web-guidance-plugin` (중복 방지를 위해 플러그인에 포함된 `supabase`·`react-best-practices` 스킬은 로컬 `.agents/skills/`에 중복 설치하지 않음).
- **외부 생성형 디자인 스킬 제한**: `leonxlnx/taste-skill`, `nutlope/hallmark` 전체 리디자인은 기존 Warm Editorial Stone 팔레트·`text-hb-*` 토큰 통일성을 깨뜨리므로 도입하지 않습니다. 본 프로젝트는 **Tailwind CSS v3.4** 기반이므로 Tailwind v4 전용 스킬도 설치하지 않습니다.
