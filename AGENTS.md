<!-- BEGIN:nextjs-agent-rules -->
## This is NOT the Next.js you know
Read `node_modules/next/dist/docs/` before writing Next.js-specific code; heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# hanbat-mall

- Do not read giant bundle files (`아르곤_디자인.*`, `한밭중고전자_전체코드.md`, `docs/evolution/CHANGELOG.md`, `AIS/*`) or auto-commit/push.
- Do not weaken existing `scripts/check-*.mjs` or `scripts/verify-*.mjs`.
- Follow `DESIGN.md` for visual tokens, surface rhythm, and component styling when editing UI.
- Verify changes with `node scripts/check-design-tokens.mjs`, `npm run typecheck`, and `npm test`.
