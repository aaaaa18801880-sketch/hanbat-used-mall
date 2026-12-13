---
version: 1.0
name: hanbat-mall
description: >
  Precision Appliance Showroom design system for 한밭중고전자 (Hanbat Used Electronics),
  synthesizing Apple gallery restraint and DJI engineering-showroom clarity for a Korean
  offline-backed home & commercial appliance mall. Real product photography takes center
  stage on alternating pure white (#ffffff) and studio canvas (#f7f8fa) bands, anchored
  by deep graphite ink (#191f28), a single precision cobalt action blue (#1b64da), and
  warranty-trust teal (#0f766e).
stack: "Next.js 16 (App Router) + Tailwind CSS v3 + Pretendard Variable"
tokens_source:
  css: "app/globals.css"
  tailwind: "tailwind.config.js"
  linter: "scripts/check-design-tokens.mjs"

colors:
  accent: "#d9381e"           # --hb-accent / hb-brand / hb-orange (industrial signal vermilion CTA)
  accent-hover: "#b52c16"     # --hb-accent-hover / hb-orange-hover
  accent-text: "#b52c16"      # --hb-accent-text / hb-brand-text (AA+ text links & eyebrows)
  accent-subtle: "#fdf2ef"    # --hb-accent-subtle / hb-orange-subtle
  accent-border: "#f4c7bc"    # --hb-accent-border / hb-orange-border
  accent-on-dark: "#fb927a"   # --hb-orange-light (icons & links on dark ink surfaces)
  trust: "#166534"            # --hb-trust (warranty, inspection pass, verified status)
  trust-soft: "#f0fdf4"       # --hb-trust-soft
  kakao: "#fee500"            # --hb-kakao (reserved exclusively for KakaoTalk CTAs)
  kakao-text: "#191600"       # --hb-kakao-text
  ink: "#111111"              # --hb-ink / --hb-navy / --hb-text-primary
  ink-hover: "#262624"        # --hb-navy-hover
  text-secondary: "#4a4a46"   # --hb-text-secondary (body copy, descriptions)
  text-muted: "#6e6e68"       # --hb-text-muted (captions, meta, tabular counts)
  surface: "#ffffff"          # --hb-surface (primary showroom band & cards)
  canvas: "#f4f4f1"           # --hb-canvas (alternating architectural chalk band)
  photo-stage: "#eaeae5"      # --hb-stone-canvas / .hb-product-photo-stage
  surface-warm: "#e4e4de"     # --hb-stone-surface (subtle control wells & tracks)
  border: "#dfdfda"           # --hb-border / --hb-border-warm (hairline 1px)
  border-strong: "#bcbcb4"    # --hb-border-strong (inputs, outline buttons, hover cards)

typography:
  font-sans: '"Pretendard Variable", Pretendard, -apple-system, BlinkMacSystemFont, system-ui, sans-serif'
  hb-3xl: { size: 34px, lineHeight: 1.18, letterSpacing: -0.032em }
  hb-2xl: { size: 27px, lineHeight: 1.24, letterSpacing: -0.028em }
  hb-xl: { size: 21px, lineHeight: 1.36, letterSpacing: -0.018em }
  hb-lg: { size: 18px, lineHeight: 1.46, letterSpacing: -0.016em }
  hb-base: { size: 16px, lineHeight: 1.62, letterSpacing: -0.012em }
  hb-sm: { size: 14px, lineHeight: 1.55, letterSpacing: -0.01em }
  hb-xs: { size: 12px, lineHeight: 1.48, letterSpacing: -0.008em }

rounded:
  control: "12px (rounded-xl)"
  card: "16px (rounded-2xl)"
  intent-card: "22px (rounded-[22px])"
  sheet: "28px (rounded-t-[28px])"
  pill: "9999px (rounded-full)"

spacing:
  container-max: "1200px (.hb-container)"
  header-max: "1360px"
  section-major: "56px / 80px (py-14 sm:py-20)"
  section-compact: "48px / 64px (py-12 sm:py-16)"
  card-pad: "20px / 24px (p-5 sm:p-6)"

components:
  header: "68px desktop frosted glass (.hb-glass); transparent hero-tone overlay at scrollY<=12; pill primary CTA"
  button-pill: ".hb-btn-primary / .hb-btn-accent + rounded-full (hero, header, flagship section CTAs)"
  button-utility: ".hb-btn-primary / .hb-btn-outline / .hb-btn-accent at rounded-xl (forms, toolbars, modals)"
  product-card: "4:5 studio photo stage (#f4f5f7) on pure white (#ffffff) grid; CSS subgrid 3-track alignment"
  process-card: "rounded-2xl bg-white border-hb-border; 4:3 real showroom photo; monospace 01-04 index"
  dialog-drawer: "Native <dialog> top-layer with @starting-style transitions and closedby='any'"
---

# DESIGN.md — 한밭중고전자 (`hanbat-mall`)

> Inspired by **Apple** (photography-first gallery restraint & alternating clean surfaces) and **DJI** (precision engineering showroom & pill action grammar), localized for Korean typography (`Pretendard Variable`) and offline-backed appliance trust.

## 1. Visual Theme & Atmosphere

- **Showroom, not bargain bin:** Used home & commercial appliances earn trust through crisp photography, transparent specs, and physical store proof—never cluttered sale badges, flashy banners, or decorative gradients.
- **UI chrome recedes:** Borders stay 1px hairline (`hb-border`), shadows stay whisper-soft, and every section breathes generously so real appliances and delivery records command attention.
- **Authentic copy only:** All store facts, warranty terms, and refurbishment steps follow SSOT in `lib/site.ts` and `lib/refurbish-process.ts` (enforced by `tests/anti-slop-guard.test.ts`).
- **Redesign-friendly separation:** Treat this document as two layers—**(A) Immutable Core** (truthful real-item proof, SSOT copy, AA contrast, touch/keyboard accessibility, clean image scaling) and **(B) Current Theme Preset** (colors, radii, surface rhythm, studio tone). When the user requests a bold visual overhaul or style pivot, replace Layer B freely and update the tokens (`app/globals.css`, `tailwind.config.js`) and `DESIGN.md` together instead of resisting the redesign.

## 2. Color Palette & Roles

| Role | Token (`tailwind.config.js`) | Hex | Functional Usage |
| :--- | :--- | :--- | :--- |
| **Primary Action** | `hb-brand` / `hb-orange` / `.hb-btn-accent` | `#d9381e` | High-priority conversion CTAs (`간편 견적`, `1:1 문의`, active selection rings) |
| **Action Text** | `hb-brand-text` | `#b52c16` | Eyebrows, interactive links, price consultation label (AA contrast on white) |
| **Authority Ink** | `hb-ink` / `hb-navy` / `.hb-btn-primary` | `#111111` | Primary headlines, dark buttons, active tab controls, footer surface |
| **Warranty Trust** | `hb-trust` / `hb-trust-soft` | `#166534` | 무상 A/S 보증, 점검 완료 체크, 답변 완료 상태 |
| **Kakao Channel** | `hb-kakao` / `hb-kakao-text` | `#fee500` | Exclusively for KakaoTalk consultation buttons |
| **Surface A (White)** | `bg-white` | `#ffffff` | Primary product catalog grid, review gallery, FAQ band, elevated cards |
| **Surface B (Canvas)** | `bg-hb-canvas` | `#f4f4f1` | Alternating architectural showcase bands (4-step process, location/inquiry, guides) |
| **Photo Stage** | `.hb-product-photo-stage` | `#eaeae5` | 4:5 museum plinth behind appliance photos so items pop against `bg-white` |
| **Hairline Border** | `hb-border` / `hb-border-strong` | `#dfdfda` / `#bcbcb4` | Quiet structural separation and interactive hover borders |

## 3. Typography Rules

- **Typeface:** `Pretendard Variable` (`word-break: keep-all`, `tabular-nums` globally enabled on `body`).
- **Heading cadence:** Use `<SectionHeading>` or matching scale `text-hb-xl sm:text-hb-2xl font-extrabold leading-[1.24] tracking-[-0.028em] break-keep [text-wrap:balance]`.
- **Body & descriptions:** `text-hb-sm sm:text-hb-base text-hb-text-secondary leading-[1.6] [text-wrap:pretty]`.
- **Tabular precision:** Prices, model numbers, phone numbers, counts, and step indices (`01`–`04`) always use `tabular-nums` (and `font-mono` where structured).
- **Zero arbitrary pixel sizes:** Always use `text-hb-xs` through `text-hb-3xl` (enforced by `scripts/check-design-tokens.mjs`).

## 4. Component Stylings

- **Two-tier Button Grammar:**
  - **Flagship Conversion Pill (`rounded-full`):** Hero CTA, header `"간편 견적"`, and primary section exit CTAs (`실매물 보기`, `전체 판매 제품 갤러리`, `정보 게시판 전체 보기`).
  - **Utility & Form Button (`rounded-xl`):** Secondary outlines (`.hb-btn-outline`), form submits, modal actions, map links.
  - All buttons use `active:scale-[0.97]` micro-press feedback, `focus-visible:ring-2`, and `:hover:not(:disabled)`.
- **Product Cards (`ProductCard`):** Pure `bg-white` grid canvas + `#f4f5f7` 4:5 `.hb-product-photo-stage` (`rounded-2xl`), CSS `subgrid` 3-track alignment (photo → title/spec → baseline-aligned price & `hb-trust` warranty), zero busy overlay badges on photos.
- **Content Cards (Process, Reviews, Guides, Location):** Uniform `rounded-2xl border border-hb-border bg-white shadow-2xs` with subtle hover elevation (`hover:border-hb-border-strong hover:shadow-card-hover`).
- **Navigation (`SiteHeader`):** Single-row 5-link bar (`68px` desktop). Transparent hero-tone overlay at top of homepage; frosted `.hb-glass` immediately on scroll. Mobile collapses into a bottom-sheet `<dialog>` thumb-zone drawer.

## 5. Layout Principles & Homepage Surface Rhythm

Alternate surface lightness cleanly so the surface change itself marks each chapter without heavy chrome:

1. **Hero Carousel (`S1`)** — Full-bleed 5.5K studio stage (6 synced themes)
2. **Intent Router (`S2`)** — Hero-synced atmospheric bridge (`py-14 sm:py-20`)
3. **Category Rail + Showroom Catalog (`S3`)** — **Pure White (`bg-white`)** so `#f4f5f7` product stages pop
4. **4-Step Refurbish Process (`S4`)** — **Soft Canvas (`bg-hb-canvas`)** with white process cards (`py-14 sm:py-20`)
5. **Delivery & Installation Field Records (`S5`)** — **Pure White (`bg-white`)** (`py-14 sm:py-20`)
6. **Showroom Location + Live Inquiry (`S6`)** — **Soft Canvas (`bg-hb-canvas`)** with white split cards (`py-14 sm:py-20`)
7. **Core FAQ (`S7`)** — **Pure White (`bg-white`)** with sticky left intro + clean accordion (`py-14 sm:py-20`)
8. **Practical Appliance Guides (`S8`)** — **Soft Canvas (`bg-hb-canvas`)** with white 3-column summary cards (`py-14 sm:py-20`)
9. **Footer (`S9`)** — **Deep Graphite (`bg-hb-ink`)**

## 6. Depth & Elevation

- **Flat by default:** Sections rely on `bg-white` ↔ `bg-hb-canvas` alternation and `1px` `hb-border` dividers.
- **Resting cards:** `shadow-2xs` (`0 1px 2px rgba(20,26,35,0.03)`) + `1px` `hb-border`.
- **Interactive hover:** `hover:shadow-card-hover` + `hover:-translate-y-0.5` (disabled under `prefers-reduced-motion: reduce`).
- **Floating overlays & dialogs:** `shadow-floating` + `backdrop-blur` (`.hb-glass`, `dialog::backdrop`).

## 7. Do's and Don'ts

### Do
- Use registered `hb-*` color and `text-hb-*` typography tokens exclusively (`tailwind.config.js`).
- Keep interactive controls keyboard-reachable (`:focus-visible`) and touch-visible (`@media (hover: none)` for hover-revealed arrows/actions).
- Maintain `4.5:1` text contrast, `3:1` UI boundary contrast, and `@media (forced-colors: active)` fallbacks.
- Keep horizontal mobile carousels natively scrollable with `scroll-snap-type: x mandatory` and `[touch-action:manipulation]`.

### Don't
- Never hardcode raw hex colors (such as `#141A23`, `#0F766E`, `#e6e1d6`) in customer-facing JSX/CSS when an `hb-*` token exists.
- Never use `border-l-4` callouts, UI emojis (use `<Icon>` SVGs), or fabricated refurbishment claims.
- Never use Tailwind v4-only classes (`outline-hidden`, `p-4.5`, invalid `/12` opacity steps without bracket syntax).
- Never place gray cards on gray sections when alternating `bg-white` ↔ `bg-hb-canvas` solves the hierarchy cleanly.

## 8. Responsive Behavior

- **Breakpoints:** `xs` `375px` · `sm` `640px` · `md` `768px` · `lg` `1024px` · `xl` `1280px`.
- **Touch targets:** Minimum `40–44px` height on mobile controls; bottom sticky CTA bar + bottom-sheet navigation drawer below `lg`.
- **Product grid:** `2 cols` (mobile) → `3 cols` (`md`) → `4 cols` (`lg`), adapting price/warranty stacking via `@container product-card`.
- **Spec tables:** Sticky table headers `>= 680px`, stacked key-value cards `< 680px` via `.hb-spec-table-wrap` container query.

## 9. Visual & AI Media Judgment

- **Real photos only (never AI-replace):** Live inventory (`ProductCard` via Supabase), real store exterior proof (`/images/store-exterior-front.webp`), real alley directions (`/images/directions/*`), and real delivery/install field proof photos.
- **AI-assisted studio/editorial slots:** Hero promo slides (`public/images/banners/`), S2 intent cards (`public/images/intent/`), S3 category thumbnails (`public/images/showroom/`), `/purchase` comparison/FAQ visuals (`public/images/purchase/`), and S4 4-step process scenes (`lib/refurbish-process.ts`).
- **Current art direction (swappable on redesign):** Spotless Korean appliances with zero garbled logos/text; standing air conditioners use clean smooth front panels (no mottled perforations); technicians wear uniform plain dark-navy polo shirts in bright natural daylight.
- **Scaling rule (`images: { unoptimized: true }`):** Because Next.js runtime image optimization is disabled in `next.config.ts`, always pre-size assets with Lanczos3 (`sharp`) to display-appropriate dimensions (or responsive `srcSet` mipmaps for 8K hero masters) to avoid browser downscale aliasing. Reference generators: `scripts/generate-hero-banners-8k.mjs`, `scripts/generate-site-assets-nb3.mjs`.

## 10. Core UI Primitives Map

Reuse existing primitives before inventing new ad-hoc markup (swap their internals freely during a full redesign):

| Primitive / Pattern | Source Path | Role |
| :--- | :--- | :--- |
| `SiteHeader`, `SiteFooter`, `MobileCtaBar` | `lib/ui.tsx` | Global chrome, sticky mobile CTA, bottom-sheet nav |
| `SectionHeading`, `Modal`, `SafeImg`, `Icon` | `lib/ui.tsx` (`components/layout/ui-primitives.tsx`) | Section headers, native `<dialog>` modals, fallback-safe media, SVG icons |
| `ProductCard` | `components/products/product-card.tsx` | Subgrid 4:5 catalog card for live inventory |
| `HeroPromoCarousel` | `components/home/hero-promo-carousel.tsx` | Full-bleed hero slider with responsive `srcSet` mipmaps |
| `.hb-btn-primary`, `.hb-btn-accent`, `.hb-btn-outline`, `.hb-btn-kakao` | `app/globals.css` | Shared button tokens (`rounded-full` flagship CTA vs `rounded-xl` utility) |
| `STORE`, `REFURBISH_STEPS`, `HERO_BANNERS` | `lib/site.ts`, `lib/refurbish-process.ts`, `lib/hero-banners.ts` | Single-source-of-truth business facts, warranty, and hero metadata |

## 11. Agent Prompt Guide & Verification

When adding or editing UI in `hanbat-mall`:
1. For **incremental edits**, follow the current theme preset (surface alternation, primitives above, and `hb-*` tokens).
2. For **major redesigns**, keep the Immutable Core (real-item honesty, SSOT data, accessibility, sharp image sizing) while boldly updating the theme tokens, component styling, and `DESIGN.md` together.
3. Run `node scripts/check-design-tokens.mjs`, `npm run typecheck`, and `npm test` when code or tokens change.
