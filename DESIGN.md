---
version: 2.0
name: hanbat-mall
description: >
  Architectural Appliance Showroom & Premium Industrial Commerce design system for
  한밭중고전자 (Hanbat Used Electronics), grounded in V-ZUG Swiss architectural calm,
  BALMUDA full-bleed sunlit spatial restraint, and RETIGO professional kitchen clarity.
  Unobstructed full-bleed photography leads the entry stage on warm stone/ivory (#f7f7f5,
  #f2f2ee) and pure white (#ffffff) surfaces, anchored by deep charcoal-navy (#17212d),
  muted slate (#384454), restrained industrial orange (#e8521a / #c24112), and trust teal (#0f766e).
stack: "Next.js 16 (App Router) + Tailwind CSS v3 + Pretendard Variable"
tokens_source:
  css: "app/globals.css"
  tailwind: "tailwind.config.js"
  linter: "scripts/check-design-tokens.mjs"

colors:
  accent: "#e8521a"           # --hb-accent / hb-brand / hb-orange (restrained industrial orange CTA)
  accent-hover: "#cc4512"     # --hb-accent-hover / hb-orange-hover
  accent-text: "#c24112"      # --hb-accent-text / hb-brand-text (AA+ text links & highlights)
  accent-subtle: "#fdf4f0"    # --hb-accent-subtle / hb-orange-subtle
  accent-border: "#f3c8b7"    # --hb-accent-border / hb-orange-border
  accent-on-dark: "#f58458"   # --hb-orange-light (accents on deep navy surfaces)
  trust: "#0f766e"            # --hb-trust (warranty, inspection pass, verified status)
  trust-soft: "#f0fdfa"       # --hb-trust-soft
  kakao: "#fee500"            # --hb-kakao (reserved exclusively for KakaoTalk CTAs)
  kakao-text: "#191600"       # --hb-kakao-text
  ink: "#17212d"              # --hb-ink / --hb-navy / --hb-text-primary (Deep Navy)
  ink-hover: "#243140"        # --hb-navy-hover
  text-secondary: "#384454"   # --hb-text-secondary / --hb-ink-soft (Charcoal body copy)
  text-muted: "#64707d"       # --hb-text-muted (captions, meta, tabular counts)
  surface: "#ffffff"          # --hb-surface (primary gallery & spec surfaces)
  canvas: "#f7f7f5"           # --hb-canvas (alternating warm architectural canvas)
  photo-stage: "#f2f2ee"      # --hb-stone-canvas / .hb-product-photo-stage
  surface-warm: "#ecece7"     # --hb-stone-surface (subtle control wells & tracks)
  border: "#e5e7eb"           # --hb-border / --hb-border-warm (1px architectural hairline)
  border-strong: "#cbd2d9"    # --hb-border-strong (inputs, outline buttons, hover frames)

typography:
  font-display: '"Pretendard Variable", Pretendard, -apple-system, BlinkMacSystemFont, system-ui, "Apple SD Gothic Neo", sans-serif'
  font-sans: '"Pretendard Variable", Pretendard, -apple-system, BlinkMacSystemFont, system-ui, "Apple SD Gothic Neo", sans-serif'
  hb-3xl: { size: 2.375rem, lineHeight: 1.16, letterSpacing: -0.034em }
  hb-2xl: { size: 1.75rem, lineHeight: 1.22, letterSpacing: -0.03em }
  hb-xl: { size: 1.375rem, lineHeight: 1.32, letterSpacing: -0.026em }
  hb-lg: { size: 1.1875rem, lineHeight: 1.42, letterSpacing: -0.022em }
  hb-base: { size: 1rem, lineHeight: 1.64, letterSpacing: -0.014em }
  hb-sm: { size: 0.875rem, lineHeight: 1.56, letterSpacing: -0.012em }
  hb-xs: { size: 0.8125rem, lineHeight: 1.48, letterSpacing: -0.01em }

rounded:
  control: "8px (rounded-lg)"
  card: "12px / 16px (rounded-xl / rounded-2xl)"
  media-frame: "12px / 16px (rounded-xl / rounded-2xl)"
  modal: "12px / 16px (rounded-xl / rounded-2xl)"
  sheet: "16px top (rounded-t-2xl)"
  hero-cta: "9999px (rounded-full, BALMUDA compact capsule)"

spacing:
  container-max: "1440px (.hb-container)"
  header-max: "1440px"
  section-major: "64px / 88px (py-16 sm:py-22)"
  section-compact: "48px / 64px (py-12 sm:py-16)"
  card-pad: "20px / 24px (p-5 sm:p-6)"

components:
  header: "64px sticky search & utility bar + non-sticky 44px category & nav bar on desktop, unified to 1440px axis"
  hero: "Full-bleed 100vw architectural photography slider (시안 B style) aligned to 1440px axis with viewport-height clamp fitting cleanly below the 2-row header on 1280x720, 1440x900, 1920x1080, and mobile"
  button: ".hb-btn-primary (Deep Navy) / .hb-btn-accent (Orange) / .hb-btn-outline at 8px (rounded-lg) radius; .hb-btn-pill at 9999px (rounded-full)"
  product-card: "4:5 honest photo stage (#f2f2ee) on white grid; CSS subgrid 3-track alignment; 12px–16px elevated showroom cards (.hb-card-elevated / .hb-product-card-elevated)"
  dialog-drawer: "Native <dialog> top-layer with 12px–16px modal radius and closedby='any'"
---

# DESIGN.md — 한밭중고전자 (`hanbat-mall`)

> **Architectural Appliance Showroom** — Synthesizing **V-ZUG** Swiss editorial calm, **BALMUDA** sunlit full-bleed spatial restraint, and **RETIGO** industrial kitchen authority for a 1997-established Korean home & commercial appliance distributor.

## 1. Visual Theme & Atmosphere

- **Unobstructed architectural photography first:** The homepage hero lets full-bleed interior and studio appliance photography fill the viewport cleanly without artificial white side-fog washouts, numbered kicker prefixes (`01 —`), floating drop-shadow arrow bubbles, or stat bars stamped over furniture.
- **Quiet luxury over shopping-mall noise:** Use refined Medium/SemiBold (`500`/`600`) architectural titles paired with calm declarative sublines rather than oversized promotional slogans or badge clusters. (Exception: homepage hero slide campaign titles `.hb-banner-h1` / `.hb-banner-h1-accent` use `700`/`800` weight hierarchy per explicit visual direction.)
- **Architectural restraint:** `8px` (`rounded-lg`) controls and `12px–16px` (`rounded-xl` / `rounded-2xl`) elevated showroom cards and modals, 1px hairline dividers (`hb-border`), whisper-quiet elevation, and alternating pure white (`#ffffff`) and warm stone gray (`#f7f7f5`) bands create effortless visual rhythm.
- **Authentic copy & real imagery only:** All store facts, warranty terms, and refurbishment steps follow SSOT in `lib/site.ts` and `lib/refurbish-process.ts` (enforced by `tests/anti-slop-guard.test.ts`). Never fabricate AI staff or fake showroom scenes.

## 2. Color Palette & Roles

| Role | Token (`tailwind.config.js`) | Hex | Functional Usage |
| :--- | :--- | :--- | :--- |
| **Authority Ink** | `hb-ink` / `hb-navy` / `.hb-btn-primary` | `#17212d` | Primary headlines, H-monogram ink, primary dark buttons, active tabs, footer |
| **Charcoal Body** | `hb-text-secondary` / `hb-ink-soft` | `#384454` | Body prose, descriptions, structural secondary text |
| **Muted Metadata** | `hb-text-muted` | `#64707d` | Model codes, timestamps, counts, captions (WCAG AA) |
| **Industrial Accent** | `hb-brand` / `hb-orange` / `.hb-btn-accent` | `#e8521a` | Monogram accent block, primary conversion CTA, active indicators (≤10% budget) |
| **Action Text** | `hb-brand-text` | `#c24112` | High-contrast (AA+) interactive links and emphasized text on light backgrounds |
| **Warranty Trust** | `hb-trust` / `hb-trust-soft` | `#0f766e` | 무상 A/S 보증, 점검 완료, 답변 완료 (always paired with explicit text) |
| **Kakao Channel** | `hb-kakao` / `hb-kakao-text` | `#fee500` | Exclusively for KakaoTalk consultation CTAs |
| **Surface A (White)** | `bg-white` | `#ffffff` | Product catalog grid, spec tables, elevated cards, FAQ |
| **Surface B (Warm Gray)** | `bg-hb-canvas` | `#f7f7f5` | Architectural canvas sections, process section, location/inquiry, guides |
| **Photo Stage** | `.hb-product-photo-stage` | `#f2f2ee` | Neutral 4:5 studio frame behind real appliance photography |
| **Hairline Border** | `hb-border` / `hb-border-strong` | `#e5e7eb` / `#cbd2d9` | 1px Swiss grid rules, input borders, hover frame emphasis |

## 3. Typography & Geometry Rules

- **Typeface:** Unified `Pretendard Variable` across `font-sans`, `font-display`, and `font-mono` (`word-break: keep-all`, `font-size-adjust: from-font` with `1.44` line-height fallback, and `tabular-nums` globally enabled on `body`).
- **Weight discipline:** Calm `600` (SemiBold) architectural headings across page, section, and intent titles paired with calm `400` editorial sublines; body `400`/`500`, key emphasis and tabular figures `600`. Only homepage hero slide campaign titles (`.hb-banner-h1` / `.hb-banner-h1-accent`) use isolated `700`/`800` weights for photographic contrast. Zero arbitrary pixel sizes (`text-hb-xs`–`text-hb-3xl` only).
- **Zero-pill metadata:** Render categories, dates, read times, and statuses as clean unboxed text separated by `·`.
- **Showroom radius scale:** `8px` (`rounded-lg`) for buttons, inputs, and controls (`.hb-btn`, `.hb-input`), `12px–16px` (`rounded-xl` / `rounded-2xl`) for elevated showroom cards, surfaces, and modals (`.hb-surface-card`, `.hb-card-elevated`, `.hb-product-card-elevated`), and `rounded-full` for pill actions (`.hb-btn-pill`) and the hero architectural CTA. Zero `border-l-4` accent bars or decorative status dots.
