<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# hanbat-mall

- Do not read giant bundle files (`아르곤_디자인.*`, `한밭중고전자_전체코드.md`, `docs/evolution/CHANGELOG.md`, `AIS/*`) or auto-commit/push.
- Do not weaken existing `scripts/check-*.mjs` or `scripts/verify-*.mjs`.
- Follow `DESIGN.md` for visual tokens, surface rhythm, and component styling when editing UI.
- **Tailwind CSS v3.4 only**: Use registered `hb-*` color and `text-hb-*` typography tokens (`tailwind.config.js`). Never use Tailwind v4-only utilities (`outline-hidden`, `p-4.5`, invalid opacity steps) or raw hex colors/emojis in customer-facing UI; reuse `lib/ui.tsx` primitives and keep explicit `type` on `<button>`.
- **Images (`images: { unoptimized: true }`)**: Keep `unoptimized: true` in `next.config.ts`. Never use deprecated `<Image priority>` (use `loading="eager"` + `fetchPriority="high"`), always provide `sizes` with `<Image fill>`, prefer `.webp` siblings, and pre-size static/AI assets with Sharp (`scripts/optimize-static-images.mjs`). Never AI-replace real inventory, store exterior, directions, or delivery proof photos.
- **Security & API boundaries**: Never expose `SUPABASE_SERVICE_ROLE_KEY` or server secrets in client code. Enforce `verifyAdminRequest` on `/api/admin/*`, `/api/analyze-product`, `/api/analyze-delivery`, and `/api/alimtalk`.
- **Domain SSOT & Anti-Slop**: Source store facts, phones, address, warranty, and refurbish steps exclusively from `lib/site.ts` and `lib/refurbish-process.ts`. Never invent grade labels (`S/A/B/C급`), unperformed processes (스팀·UV 살균, 완전 분해, 24시간 시운전 등), or show manufacture years 5+ years old in AI product drafts. Never stamp repeated `·`-chained store-trust strips (`1997년 · 무상보증 · 고압세척 · 세금계산서 100%`), per-card warranty boilerplate on `ProductCard`, or empty brochure filler (`직관적인`, `실용적인`, `합리적인 가격에 만나보세요`, `세금계산서 100%`, `원스톱`, `30초 무료/간편`) into UI, drafts, or ad copy tips.
- **No Unverified Attribution**: Never fabricate causal explanations for external metrics, ad CTRs, or unseen copy/records. Inspect the primary source first or explicitly mark unread items as `미조회`.
- **Verification**: Run `node scripts/check-design-tokens.mjs`, `npm run typecheck`, `npm run lint`, and `npm test` (including `tests/anti-slop-guard.test.ts`) when code or tokens change. For UI layout/responsive checks, use Playwright CLI on demand instead of keeping heavy MCP servers always connected.

