# hanbat-mall 디자인 시스템 명세 (`DESIGN.md`)

> 본 문서는 한밭중고전자(`hanbat-mall`) 코드베이스의 시각·레이아웃·인터랙션 SSOT입니다.
> 새 UI 추가·수정을 시작할 때 [AGENTS.md](./AGENTS.md), [app/globals.css](./app/globals.css), [tailwind.config.js](./tailwind.config.js)와 함께 기준 문서로 참조합니다.
> *(세부 픽셀·`clamp()` 수치는 드리프트 방지를 위해 `app/globals.css`를 단일 출처로 위임합니다.)*

---

## 1. 디자인 정체성 (Warm Editorial Stone × 직영 쇼룸)

- **핵심 톤**: 따뜻한 페이퍼·스톤 바탕(`#FFFFFF` / `#FAF9F6` / `#F8F6F2` / `#F2EEE7`) 위에 다크 잉크(`#141A23`), 신뢰감 있는 딥 네이비(`#132238`), 시그니처 브릭 오렌지(`#C84312`)로 행동을 유도하는 **에디토리얼 실매물 쇼룸** 스타일을 유지합니다.
- **차단 패턴 (AI-Slop 금지)**:
  - 고객향 UI에 차가운 쿨그레이 표면·테두리(`#FAFBFD`, `#E2E6EC`) 혼입 금지 *(단, SVG 가전 도면의 금속/외판 표현 및 `/admin` 레거시 테이블 제외 — 신규 코드에서는 전 영역 금지)*.
  - 좌측 굵은 테두리 콜아웃(`border-l-4`) 금지 (`tests/anti-slop-guard.test.ts` 자동 검사).
  - 장식용 펄스 애니메이션 점, 과장 문구, JSX 화면 노출 이모지 금지 (`lib/icons.tsx` · `lib/ui.tsx`의 SVG `Icon` 사용).
  - 외부 생성형 디자인 스킬(`taste-skill`, `hallmark redesign` 등)의 임의 팔레트·폰트 직복사 금지.

---

## 2. 컬러 및 표면 토큰

### 브랜드 · 시맨틱 컬러 (`app/globals.css` / `tailwind.config.js`)

| 역할 | CSS 변수 | Tailwind 토큰 | Hex 값 | 주요 용도 |
| :--- | :--- | :--- | :--- | :--- |
| **UI Ink (주 다크)** | `--hb-ink` / `--hb-ink-soft` | `hb-ink` / `hb-ink-soft` | `#141A23` / `#242D3B` | 본문 제목, 다크 활성 탭·버튼(`hb-ink-soft`: 호버), 기본 포커스 링 |
| **Primary Navy** | `--hb-navy` | `hb-navy` | `#132238` | 브랜드 버튼(`.hb-btn-primary`), 신뢰 배너, 강조 헤더 |
| **Brand Accent** | `--hb-orange` / `--hb-accent` | `hb-orange` / `hb-brand` | `#C84312` | 핵심 CTA(`.hb-btn-accent`), 활성 링, 매입 강조 (`hb-orange-hover`: `#A9360D`) |
| **Brand Text / Soft / Light** | `--hb-brand-text` / `--hb-orange-soft` / `--hb-orange-border` / `--hb-orange-light` | `hb-brand-text` / `hb-orange-soft` / `hb-orange-border` / `hb-orange-light` | `#B83B0E` / `#FFF4EE` / `#F3CCB8` / `#FFB085` | 흰 바탕 위 WCAG AA 오렌지 텍스트, 연한 강조 틴트·보더, 다크 밴드 위 밝은 오렌지 포인트 |
| **Trust / Warranty** | `--hb-trust` / `--hb-trust-soft` | `hb-trust` / `hb-trust-soft` | `#0F766E` / `#F0FDFA` | 무상 A/S 보증·점검 완료 텍스트(WCAG AA), 동의 체크·신뢰 배지 표면 |
| **Teal / Cyan / Info / Warning** | `--hb-teal` / `--hb-cyan` / `--hb-info` / `--hb-warning` | `hb-teal` / `hb-cyan` / `hb-info` / `hb-warning` | `#0D9488` / `#0284C7` / `#0369A1` / `#B45309` | 보조 아이콘·정보(`hb-info`)·주의(`hb-warning`) 시맨틱 표시 |
| **Kakao CTA** | `--hb-kakao` / `--hb-kakao-hover` / `--hb-kakao-text` | `hb-kakao` / `hb-kakao-hover` / `hb-kakao-text` (`.hb-btn-kakao`) | `#FEE500` / `#F2D900` / `#191600` | 카카오톡 채널 상담 버튼 고정 조합 |
| **Paper Canvas (주 바탕)** | `--hb-canvas` | `hb-canvas` | `#FAF9F6` | 홈·주요 섹션 기본 따뜻한 페이퍼 바탕 |
| **Stone Canvas (보조)** | `--hb-stone-canvas` | `hb-surface-muted` | `#F8F6F2` | 연한 스톤 입력·보조 카드 표면 |
| **Warm Surface** | `--hb-stone-surface` | `hb-warm` | `#F2EEE7` | 세그먼트 컨트롤 배경, 뱃지 바탕 |
| **Warm Border** | `--hb-border-warm` / `--hb-stone-border` | `hb-border-warm` / `hb-border` | `#E2DDD3` / `#E4DED4` | 섹션·카드 주 구분선 (`#CFC7BA`: `hb-border-strong`) |
| **Text Ink** | `--hb-text-primary` | `hb-text-primary` | `#131C2B` | 본문 주 텍스트 (`#334155` `hb-text-secondary`, `#4B5563` `hb-text-muted`) |

- **토큰 우선 및 RGB 알파 채널 원칙**: 모든 `hb-*` 컬러는 `app/globals.css`의 `--hb-*-rgb` 채널 변수와 `tailwind.config.js`의 `rgb(var(--hb-*-rgb) / <alpha-value>)`로 등록되어 `/5`~`/95` 불투명도 수식어를 지원합니다. 미등록 `hb-*` 토큰 및 `<alpha-value>` 누락은 `scripts/check-design-tokens.mjs`가 자동 차단합니다.

### 그림자 토큰 (`tailwind.config.js`)
- `shadow-2xs`, `shadow-xs`, `shadow-card`, `shadow-card-hover`, `shadow-floating`, `shadow-glass-sm` 6단계만 사용합니다.

---

## 3. 타이포그래피, 브레이크포인트 & Tailwind v3.4 가드레일

- **서체**: `Pretendard Variable` (`font-variant-numeric: tabular-nums`, `word-break: keep-all`). 가격·연식·전화번호·건수 등 숫자 정렬에는 `font-mono tabular-nums`를 함께 적용합니다.
- **폰트 크기 토큰 (`text-[..px]` 사용 엄금)**:
  - `text-hb-xs` (12px / 1.48) · `text-hb-sm` (14px / 1.55) · `text-hb-base` (16px / 1.62)
  - `text-hb-lg` (18px / 1.46) · `text-hb-xl` (21px / 1.36) · `text-hb-2xl` (26px / 1.28) · `text-hb-3xl` (32px / 1.22)
- **전용 디스플레이·카드 클래스 (`app/globals.css` 참조)**:
  - `.hb-fluid-h1`: 서브·일반 페이지 유체 H1
  - `.hb-banner-h1`: 히어로 전용 대형 H1
  - `.hb-intent-display` · `.hb-intent-card-title` · `.hb-intent-card-desc`: 목적 분기 3열 쇼케이스 타이포
  - `.hb-trim`: 배지·버튼 라벨 상하 여백 보정
- **브레이크포인트 (`tailwind.config.js`)**: `xs: 375px` (소형 모바일 보정) · `sm: 640px` · `md: 768px` · `lg: 1024px` · `xl: 1280px`.
- **Tailwind CSS v3.4 문법 제약 (`scripts/check-design-tokens.mjs` 강제 검사)**:
  - `text-[15px]` 등 임의 픽셀 폰트 클래스 금지 (`text-hb-*`만 사용).
  - Tailwind v4 전용 `outline-hidden` 금지 (`focus:outline-none` 또는 `focus-visible:outline-none` 사용).
  - `4.5`, `5.5` 등 `4` 이상 `.5` 간격 스케일(`p-4.5`, `gap-4.5` 등) 금지 (`0.5`, `1.5`, `2.5`, `3.5` 또는 정수 스케일만 사용).
  - 불투명도 슬래시(`/10`, `/15` 등)는 `0~100` 중 **5단위**만 사용 (미세 투명도는 `/[0.05]`, `/[0.12]`처럼 대괄호 표기).

---

## 4. 핵심 레이아웃 및 컴포넌트 규격

### ① 컨테이너 & 상단 헤더 (`SiteHeader`)
- **본문 컨테이너**: `.hb-container` — `max-w-[1200px]`, 좌우 패딩 `px-4 sm:px-6 lg:px-8`.
- **상단 헤더**: 전체 폭(`h-[64px] sm:h-[68px] lg:h-[74px]`), 홈 최상단(`overlayHero`)에서는 활성 배너의 `headerTone`(`"light" | "dark"`)에 맞춰 투명 오버레이로 표시되고 스크롤 `12px` 초과 시 `bg-white/95`로 고정됩니다.
- **내비게이션**: 5대 메뉴(`판매 제품`, `셀프견적`, `가전 매입`, `문의 게시판`, `정보 게시판`) + 우측 `전화 상담` · `카톡 상담` · `간편 견적`.

### ② 풀블리드 히어로 캐러셀 (`HeroPromoCarousel`)
- **스테이지·미디어**: `.hb-hero-stage` + `.hb-hero-media-frame` (`app/globals.css` 참조). 화면 가로 `100vw`는 테마 그라데이션과 좌측 스크림으로 채우고, 비주얼은 `object-cover object-right`(`store-photo` 테마는 `object-cover object-center`) + 좌우 마스크 페이드로 배치합니다.
- **6종 테마 (`lib/hero-banners.ts`)**: `glacial-blue`, `champagne-gold`, `midnight-navy`, `sage-mist`, `charcoal-bronze`, `store-photo`.
- **에셋·로딩 규격**: 1920px 경량 WebP(`/images/banners/hero-*-v5.webp`, `/images/store-exterior-front.webp`) 직접 서빙. 첫 번째 LCP 슬라이드만 `loading="eager"` + `fetchPriority="high"`, 나머지 초기 비노출 슬라이드는 `loading="lazy"` + `fetchPriority="low"`.

### ③ 목적 분기 3열 쇼케이스 (`HomeIntentRouter`, `#buyback-summary-section`)
- **테마 연동**: 히어로 배너의 현재 슬라이드 `data-theme`과 `.hb-intent-theme` 변수가 실시간 연동됩니다.
- **카드 인터랙션**: `max-w-[1000px]` 중앙 3열 세로형 카드(`min-h-[360px] md:min-h-[416px]`, `rounded-[22px]`). 중첩 버튼·링크 없이 **카드 전체를 단일 `<Link><article>`로 래핑**하며, 중앙 카드(`hb-intent-card-center`)만 은은한 틴트를 적용합니다.
- **비주얼 에셋**: `public/images/intent/*.webp` 4:3(`800×600`) **웜 스톤 3D 스튜디오 실사** 플레이트 (`rounded-2xl bg-hb-canvas ring-1 ring-hb-border-warm`). 하단 원형 카테고리 레일·매입 안내 실사와 동일한 매트 베이지/브러시드 메탈 조명 톤을 유지합니다.

### ④ 원형 카테고리 레일 (`CategoryPictogramBar`, `#category-section`)
- **품목 레일**: `84px` → `104px` → `124px` 정원 썸네일 8종 (`lg+` 1행 균등 배치, 모바일 가로 스와이프 + 관성 드래그).
- **활성 강조**: 레이아웃 점프를 막기 위해 **`ring-2 ring-hb-orange ring-offset-2`**만 사용합니다.

### ⑤ 4열 제품 그리드 & 카드 (`ProductCard`, `#featured-products-section`, `/gallery`)
- **그리드**: 홈 추천 섹션(`#featured-products-section`)은 `grid-cols-2 md:grid-cols-3 lg:grid-cols-4`, 갤러리(`/gallery`)는 `grid-cols-2 sm:grid-cols-3 xl:grid-cols-4` (`hb-product-grid`).
- **상품 썸네일**: `4:5` 스튜디오 갤러리 포토 프레임(`.hb-product-photo-stage aspect-[4/5]`, `object-cover object-center mix-blend-multiply`, 데스크톱 호버 시 2번째 사진 크로스페이드).
- **정보 계층**: ① 상단 메타(제조사 · 모델코드) → ② 고정 2줄 제목 + 핵심 규격 요약 → ③ 가격/가격상담 · 무상 A/S 기간 + 하단 셀프견적(`/quote`) 담기/취소 버튼(삭제 시 `showUndoToast` 되돌리기 지원).

### ⑥ 매장 안내 · 방문 모달 · 셀프견적 · 상품 상세 갤러리
- **매장 안내 & 1:1 문의 (`HomeLocationInquirySection`)**: 좌측 7열은 `전시장 외관`(`/images/store-exterior-front.webp`) · `오시는 길 약도`(`StoreDirectionsMap`) **2탭 전환** 카드, 우측 5열은 최근 문의 피드 + 즉시 접수 버튼.
- **방문 예약 모달 (`ShowroomVisitModal`)**: `lib/visit-schedule.ts` 기반 날짜/시간대 선택 및 문자 예약 연동.
- **셀프견적 (`SelfQuoteClient`, `/quote`) & 플로팅 장바구니 (`QuoteBasketFloating`)**: `lib/product-subcategories.ts` 기반 세부 품목 필터 + 장바구니 Undo 토스트.
- **상품 상세 갤러리 (`ProductDetailGallery`)**: `lib/gallery-gesture.ts` 기반 가로 스와이프(세로 스크롤 보존 `touch-pan-y`) + 전체화면 라이트박스.
- **오버레이 & 플로팅 (`ui-primitives.tsx`, `quote-basket-floating.tsx`)**: Native Top-Layer `<dialog>` 기반 `.hb-dialog` / `.hb-drawer` (`@starting-style`, `overscroll-behavior: contain`), 데스크톱 우측 플로팅(`FloatingQuickWing`)은 스크롤 `220px` 초과 시 노출 및 숨김 시 `inert` 처리.

---

## 5. 상태(State) · 접근성 · 미디어 표준

- **UI 상태 패턴**:
  - **Loading**: 버튼 비활성화 + 진행 문구 또는 비율 고정 스켈레톤(CLS 방지).
  - **Empty**: 원인 1줄 설명 + 필터 초기화 또는 대안 행동 CTA 제공.
  - **Error**: 재시도/대체 연락(전화·카톡) 안내, 콘솔 침묵 금지.
  - **Duplicate Submit Guard**: 폼·문의 제출 중 `disabled`로 중복 전송 차단.
- **접근성 & 모바일 조작**:
  - 주요 터치 버튼·탭은 모바일 기준 `min-h-[40px]`~`44px` 확보 (`[touch-action:manipulation]`).
  - 키보드 포커스는 반드시 `:focus-visible` 링(`focus-visible:outline-none focus-visible:ring-2`) 제공.
  - 모든 전환/슬라이드 애니메이션은 `prefers-reduced-motion: reduce`를 존중합니다.
- **미디어 규격 및 비주얼 톤 통일 원칙**:
  - **2계층 이미지 원칙**: 브랜드 연출 영역(히어로 · 3열 목적 카드 · 원형 카테고리 레일 · 매입 안내)은 **웜 스톤 3D 스튜디오 실사**로 통일하고, 신뢰 증명 영역(실매물 카드 · 리퍼 4단계 · 배송 현장 · 오시는 길)은 **고해상도 실제 현장/제품 사진**을 사용합니다.
  - **금지 비주얼**: 파스텔 3D 젤리/클레이 토이 일러스트, 형광/네온 글로우, 반짝이 별·물방울 장식, 만화풍 아이콘을 신규 도입하지 않습니다.
  - 정적 이미지는 `next.config.ts`의 `images.unoptimized: true` 전제로 사전 최적화(WebP, 최대 가로 1920px)된 파일만 커밋합니다.
  - Supabase 상품 이미지는 업로드 시 `lib/server-image-sharp.ts` 단일 패스 Sharp WebP(1440px)로 변환됩니다.

---

## 6. 도메인 SSOT 및 변경 후 필수 확인

- 매장 정보·연락처·보증 기간(에어컨 최대 8개월 / 주요가전 최대 4개월)은 하드코딩하지 않고 `lib/site.ts`의 `STORE` · `getCategoryWarrantyInfo()`를 참조합니다.
- 디자인·UI 수정 후 검증:
  ```bash
  node scripts/check-design-tokens.mjs
  npm run typecheck
  npm test
  ```
