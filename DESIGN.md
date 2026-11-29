# hanbat-mall 디자인 시스템 명세 (`DESIGN.md`)

> 본 문서는 한밭중고전자(`hanbat-mall`) 코드베이스의 실제 구현과 검증 가드레일을 1장으로 정리한 디자인 SSOT입니다.
> 새 UI 추가·수정을 시작할 때 [AGENTS.md](file:///c:/Users/ABC/Desktop/%ED%95%9C%EB%B0%AD%EC%A4%91%EA%B3%A0%EC%A0%84%EC%9E%90/hanbat-mall/AGENTS.md), [app/globals.css](file:///c:/Users/ABC/Desktop/%ED%95%9C%EB%B0%AD%EC%A4%91%EA%B3%A0%EC%A0%84%EC%9E%90/hanbat-mall/app/globals.css), [tailwind.config.js](file:///c:/Users/ABC/Desktop/%ED%95%9C%EB%B0%AD%EC%A4%91%EA%B3%A0%EC%A0%84%EC%9E%90/hanbat-mall/tailwind.config.js)와 함께 기준 문서로 참조합니다.

---

## 1. 디자인 정체성 (Warm Editorial Stone × 직영 쇼룸)

- **핵심 톤**: 따뜻한 스톤/페이퍼 바탕(`#FFFFFF` / `#F8F6F2` / `#F2EEE7`) 위에 신뢰감 있는 딥 네이비(`#132238`)와 시그니처 브릭 오렌지(`#C84312`)로 행동을 유도하는 **에디토리얼 실매물 쇼룸** 스타일을 유지합니다.
- **차단 패턴 (AI-Slop 금지)**:
  - 차가운 쿨그레이 바탕(`#FAFBFD`, `#E2E6EC`) 혼입 금지.
  - 좌측 굵은 테두리 콜아웃(`border-l-4`) 금지 (`tests/anti-slop-guard.test.ts`로 자동 검사).
  - 장식용 펄스 애니메이션 점, 과장 문구, JSX 화면 노출 이모지 금지 (`lib/icons.tsx` · `lib/ui.tsx`의 SVG `Icon` 사용).
  - 외부 생성형 디자인 스킬(`taste-skill`, `hallmark redesign` 등)의 임의 팔레트·폰트 직복사 금지.

---

## 2. 컬러 및 표면 토큰

### 브랜드 · 시맨틱 컬러 (`app/globals.css` / `tailwind.config.js`)

| 역할 | CSS 변수 | Tailwind 토큰 | Hex 값 | 주요 용도 |
|---|---|---|---|---|
| **Primary Navy** | `--hb-navy` | `hb-navy` | `#132238` | 주요 버튼(`hb-btn-primary`), 제목 강조, 신뢰 배너 |
| **Brand Accent** | `--hb-accent` | `hb-orange` / `hb-brand` | `#C84312` | 핵심 CTA(`hb-btn-accent`), 활성 링, 매입 강조 |
| **Brand Text** | `--hb-accent-text` | `hb-brand-text` | `#B83B0E` | 흰 바탕 위 명도 대비를 확보한 오렌지 텍스트/eyebrow |
| **Teal / Cyan** | `--hb-teal` / `--hb-cyan` | `hb-teal` / `hb-cyan` | `#0D9488` / `#0284C7` | 무상 A/S 보증 안내, 냉각·작동 점검 체크 표시 |
| **Kakao CTA** | — | `.hb-btn-kakao` | `#FEE500` / `#191600` | 카카오톡 채널 상담 버튼 고정 조합 |
| **Warm Canvas** | `--hb-stone-canvas` | `hb-surface-muted` | `#F8F6F2` | 연한 스톤 섹션 바탕, 입력·보조 표면 |
| **Warm Surface** | `--hb-stone-surface` | `hb-warm` | `#F2EEE7` | 세그먼트 컨트롤 배경, 뱃지 바탕 |
| **Hairline Border** | `--hb-stone-border` | `hb-border` | `#E4DED4` | 카드·섹션 구분선 (`#CFC7BA`: `border-strong`) |
| **Text Ink** | `--hb-text-primary` | `hb-text-primary` | `#131C2B` | 본문 주 텍스트 (`#334155` secondary, `#4B5563` muted, `#64748B` subtle) |

### 그림자 토큰 (`tailwind.config.js`)
- `shadow-2xs`, `shadow-xs`, `shadow-card`, `shadow-card-hover`, `shadow-floating`, `shadow-glass-sm` 6단계만 사용합니다.

---

## 3. 타이포그래피 & Tailwind v3.4 가드레일

- **서체**: `Pretendard Variable` (`font-variant-numeric: tabular-nums`, `word-break: keep-all`). 숫자 정렬에는 `font-mono tabular-nums`를 함께 적용합니다.
- **폰트 크기 토큰 (`text-[..px]` 사용 엄금)**:
  - `text-hb-xs` (12px / 1.48) · `text-hb-sm` (14px / 1.55) · `text-hb-base` (16px / 1.62)
  - `text-hb-lg` (18px / 1.46) · `text-hb-xl` (21px / 1.36) · `text-hb-2xl` (26px / 1.28) · `text-hb-3xl` (32px / 1.22)
- **전용 디스플레이·카드 클래스 (`app/globals.css`)**:
  - `.hb-fluid-h1`: 서브·일반 페이지 유체 H1 (`clamp(1.65rem, 2.1vw + 1rem, 2.38rem)`)
  - `.hb-banner-h1`: 히어로 전용 대형 H1 (`clamp(1.85rem, 2.55vw + 0.85rem, 3.35rem)`, `font-weight: 800`, `-0.035em`)
  - `.hb-intent-display` · `.hb-intent-card-title` (`20px -> 22px Bold`, `-0.03em`) · `.hb-intent-card-desc` (`13px -> 13.5px Regular`, `-0.02em`)
  - `.hb-trim`: 배지·버튼 라벨 상하 여백 보정 (`text-box: trim-both cap alphabetic`)
- **Tailwind CSS v3.4 문법 제약 (`scripts/check-design-tokens.mjs` 강제 검사)**:
  - `text-[15px]` 등 임의 픽셀 폰트 클래스 금지 (`text-hb-*`만 사용).
  - Tailwind v4 전용 `outline-hidden` 금지 (`focus:outline-none` 또는 `focus-visible:outline-none` 사용).
  - `4.5`, `5.5` 등 `4` 이상 `.5` 간격 스케일(`p-4.5`, `gap-4.5` 등) 금지 (`0.5`, `1.5`, `2.5`, `3.5` 또는 정수 스케일만 사용).
  - 불투명도 슬래시(`/10`, `/15` 등)는 `0~100` 중 **5단위**만 사용 (미세 투명도는 `/[0.05]`, `/[0.12]`처럼 대괄호 표기).

---

## 4. 핵심 레이아웃 및 컴포넌트 규격

### ① 컨테이너 & 상단 헤더 (`SiteHeader`)
- **본문 컨테이너**: `.hb-container` — `max-w-[1200px]`, 좌우 패딩 `px-4 sm:px-6 lg:px-8` (모바일~와이드 데스크톱 일관 정렬).
- **상단 헤더**: 전체 폭(`h-[64px] sm:h-[68px] lg:h-[74px]`), 홈 최상단(`overlayHero`)에서는 활성 배너의 `headerTone`(`"light" | "dark"`)에 맞춰 투명 오버레이로 표시되고 스크롤 `12px` 초과 시 `bg-white/95`로 고정됩니다.
- **내비게이션**: 5대 메뉴(`판매 제품`, `셀프견적`, `가전 매입`, `문의 게시판`, `정보 게시판`) + 우측 `전화 상담` · `카톡 상담` · `간편 견적`.

### ② 풀블리드 히어로 캐러셀 (`HeroPromoCarousel`)
- **크기**: `.hb-hero-stage` (`88svh`~`100svh`, 최소 `620px`~`800px`, 최대 `780px`~`980px`).
- **배경/이미지 구성**: 화면 가로 `100vw`는 테마 그라데이션(`--banner-bg-image`)과 전폭 스크림으로 채우고, 비주얼은 `.hb-hero-media-frame` 안에서 `object-cover object-right`(`store-photo` 테마는 `object-cover object-center`) + 좌우 마스크 페이드로 배치해 와이드 해상도(`1920px+`)에서도 자연스러운 구도를 유지합니다.
- **6종 테마 (`lib/hero-banners.ts`)**: `glacial-blue`, `champagne-gold`, `midnight-navy`, `sage-mist`, `charcoal-bronze`, `store-photo`.

### ③ 목적 분기 3열 쇼케이스 (`HomeIntentRouter`, `#buyback-summary-section`)
- **테마 연동**: 히어로 배너의 현재 슬라이드 `data-theme`과 `.hb-intent-theme` 변수가 실시간 연동됩니다.
- **카드 인터랙션**: `max-w-[1000px]` 중앙 3열 세로형 카드(`min-h-[340px] md:min-h-[404px]`, `rounded-[22px]`). 중첩 버튼·링크 없이 **카드 전체를 단일 `<Link><article>`로 래핑**하며, 중앙 카드(`hb-intent-card-center`)만 은은한 그라데이션 틴트를 적용합니다.
- **비주얼 에셋**: `public/images/intent/`의 3D 소프트 젤리·클레이 WebP(`buyback-3d.webp`, `showroom-3d.webp`, `commercial-3d.webp`)에 `.hb-jelly-blend` / `.hb-jelly-blend-soft` 마스크를 적용해 카드 배경과 자연스럽게 어우러지게 합니다.

### ④ 원형 카테고리 레일 (`CategoryPictogramBar`, `#category-section`)
- **품목 레일**: `84px` → `104px` → `124px` 정원 썸네일 8종 (`lg+` 1행 균등 배치, 모바일 가로 스와이프).
- **활성 강조**: `border-width`/`padding` 변화로 인한 레이아웃 점프를 막기 위해 **`ring-2 ring-[#C84312] ring-offset-2`**만 사용합니다.
- **도크**: 가정용·업소용 탭 + 둥근 검색 입력창 + 인기 검색어 칩.

### ⑤ 4열 제품 그리드 & 카드 (`ProductCard`, `#featured-products-section`, `/gallery`)
- **그리드**: 홈 추천 섹션(`#featured-products-section`)은 `grid-cols-2 md:grid-cols-3 lg:grid-cols-4`, 갤러리(`/gallery`)는 `grid-cols-2 sm:grid-cols-3 xl:grid-cols-4` (`gap-3.5 sm:gap-5`).
- **상품 썸네일**: `1:1` 화이트 갤러리 매트 캔버스(`bg-white border-b border-[#F1EEE8]`, 내부 `inset-2.5 sm:inset-3` + `object-contain`)로 세로형·가로형 가전 사진 비율 편차를 정돈합니다.
- **정보 계층**: ① 상단 1줄 메타(제조사 · 모델코드) → ② 2줄 고정 슬롯 제목(`min-h-[2.85em]`) + 1줄 핵심 규격 요약 → ③ 가격/가격상담 · 무상 A/S 기간 + 하단 셀프견적(`/quote`) 담기/이동/취소 버튼.

### ⑥ 오버레이 & 플로팅 UI (`components/layout/ui-primitives.tsx`, `components/layout/quote-basket-floating.tsx`)
- **모달·드로어**: Native Top-Layer `<dialog>` 기반 `.hb-dialog` / `.hb-drawer` (`@starting-style`, `overscroll-behavior: contain`, `prefers-reduced-motion` 존중).
- **데스크톱 우측 플로팅 (`FloatingQuickWing`)**: `lg+` 우측 하단 2버튼 원형 플로팅(카톡 + 맨 위로). 스크롤 `220px` 초과 시에만 노출되며 숨김 시 `inert` 및 포커스 보호를 적용합니다.

---

## 5. 도메인 SSOT 및 변경 후 필수 확인

- 매장 정보·연락처·보증 기간(에어컨 최대 8개월 / 주요가전 최대 4개월)은 하드코딩하지 않고 `lib/site.ts`의 `STORE` · `getCategoryWarrantyInfo()`를 참조합니다.
- 디자인·UI 수정 후 빠른 검증:
  ```bash
  node scripts/check-design-tokens.mjs
  npm run typecheck
  npm test
  ```
