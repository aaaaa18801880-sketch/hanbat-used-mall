---
name: hanbat-verify
description: >-
  Fast tiered verification workflow for hanbat-mall changes. Use before finishing
  any code, API, prompt, or styling task to run the right checks in the fastest order.
---

# hanbat-mall Tiered Verification Skill

Run checks from fastest to slowest so failures are caught immediately without wasting time.

## 1. Non-Negotiable Guardrails
- Never read giant bundle files (`아르곤_디자인.*`, `한밭중고전자_전체코드.md`, `docs/evolution/CHANGELOG.md`, `AIS/*`).
- Never weaken `scripts/check-*.mjs` or `scripts/verify-*.mjs`.
- Never expose `SUPABASE_SERVICE_ROLE_KEY` or server secrets in client code.
- Keep `verifyAdminRequest` on `/api/admin/*`, `/api/analyze-product`, `/api/analyze-delivery`, and `/api/alimtalk`.

## 2. Tiered Verification Order
1. **UI / CSS / Token edit (~0.5s)**:
   ```bash
   node scripts/check-design-tokens.mjs
   ```
2. **Any TypeScript / logic / API edit (~4s)**:
   ```bash
   npm run typecheck
   ```
3. **Lint check (~3s)**:
   ```bash
   npm run lint
   ```
4. **Targeted unit test (1-3s)** — run the matching file first (e.g., `tests/repo-invariants.test.ts`, `tests/product-ai-prompt.test.ts`, `tests/api-routes-contract.test.ts`):
   ```bash
   node --import ./tests/register-ts.mjs --test tests/<target>.test.ts
   ```
5. **Final check before finishing (~8s)**:
   ```bash
   npm test
   ```
6. **Pre-deploy / major release (only when requested)**:
   ```bash
   node scripts/run-all-verifications.mjs
   ```
