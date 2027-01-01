---
name: hanbat-ui-edit
description: >-
  Guide for editing customer-facing UI, layout, CSS, or Tailwind styles in hanbat-mall.
  Use when modifying app/**, components/**, lib/ui.tsx, app/globals.css, or tailwind.config.js.
---

# hanbat-mall UI Edit Skill

## 1. Before Editing
- Read `DESIGN.md` for color tokens, surface rhythm (`bg-white` <-> `bg-hb-canvas`), and component rules.
- Check `lib/ui.tsx` and `components/layout/ui-primitives.tsx` to reuse existing primitives (`SiteHeader`, `SectionHeading`, `Modal`, `SafeImg`, `Icon`, `.hb-btn-*`) before writing new markup.

## 2. Hard Rules (Tailwind CSS v3.4)
- Use registered `hb-*` colors and `text-hb-*` font sizes from `tailwind.config.js` only.
- Never use Tailwind v4-only utilities (`outline-hidden`, `p-4.5`, invalid opacity steps like `/12` without bracket syntax).
- Never use raw hex colors (`#141A23`, `#0F766E`, `#FAFBFD`, `#E2E6EC`, etc.) or UI emojis in customer-facing JSX (use `<Icon>` SVGs).
- Always declare an explicit `type` (`"button" | "submit" | "reset"`) on `<button>`.
- Keep Korean typography rules: `word-break: keep-all` and `tabular-nums` for prices, specs, model numbers, and phone numbers.
- **Anti-Slop UI & Copy**: Never add repeated `·`-chained store-trust badge strips (`무상보증 · 고압세척 · 세금계산서 100%`), per-card warranty boilerplate on `ProductCard`, or brochure filler (`합리적인 가격에 만나보세요`, `원스톱`, `30초 무료/간편`, `세금계산서 100%`). Put real products and specs first.
- Turbopack + Tailwind v3.4 dev CSS cache can serve stale styles when adding new utility classes; restart `npm run dev` or verify the compiled `app_globals_*.css` output if a newly added class does not apply during dev.

## 3. Images (`images: { unoptimized: true }`)
- Never use deprecated `<Image priority>`; use `loading="eager"` + `fetchPriority="high"` for a single above-the-fold LCP image.
- Always pair `<Image fill>` with a responsive `sizes` attribute.
- Use `.webp` siblings when they exist under `public/images/`; pre-size new static assets with Sharp (`scripts/optimize-static-images.mjs`).
- Never AI-replace real inventory, store exterior, directions, or delivery proof photos.

## 4. Verify Immediately
1. Run `node scripts/check-design-tokens.mjs` (~0.5s).
2. Run `node --import ./tests/register-ts.mjs --test tests/anti-slop-guard.test.ts` (~1s).
3. Run `npm run typecheck` (~4s).
4. If layout or responsive behavior changed, verify desktop and mobile (`375px`) in the browser.
