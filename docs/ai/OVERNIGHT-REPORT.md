# Overnight report — 9 Dec 2026

Autopilot run from sprint **6.1** through **M8 demo**. All PROGRESS boxes for that range are ticked. Commits are local on `main` only (no push, no deploy, no Atlas).

## Final verify

- Result: **pass**
- Vitest: **214** passed (44 files)
- Playwright: **222** passed, **279** skipped (project-scoped), **0** failed
- Duration: ~5.4m

## Sprints

| Item | Status | Commit |
|---|---|---|
| 6.1 Report engine | done | `bdf1b91` |
| 6.2 Reports UI | done | `facd493` |
| 6.3 Exports | done | `4a43e2d` |
| M6 demo | done | `9f75427` |
| 7.1 PWA | done | `1486183` |
| 7.2 Mobile polish & journeys | done | `215e4f7` |
| M7 demo | done | `fa5c7f4` |
| 8.1 Audit log | done | `4e34857` |
| 8.2 Quality pass | done | `80e6979` |
| 8.3 Deploy docs & smoke | done | `a13a65d` |
| M8 demo | done | `e188e34` |
| This report | done | (this commit) |

No `BLOCKED:` items.

## Deviations from the written docs

- **Visual system:** Live UI (“Register × Clean”: paper bg, violet brand, Bricolage) wins over older zinc/dashboard-01 wording in `02-DESIGN.md` where they disagree.
- **CSP:** Skipped in 8.2 — a strict CSP would break `next-themes` / inline boot scripts. Noted in PROGRESS.
- **J5 journey:** Full empty-lodge setup remains in `e2e/onboarding.spec.ts`; `journeys.spec.ts` only asserts a usable seeded board (per sprint “already exists”).
- **Smoke suite:** `npm run e2e:smoke` is wired but **was not executed** against any live URL (per hard limits).

## What you need to do by hand

1. **Deploy** using `docs/DEPLOYMENT.md` (Atlas M0 → Vercel env → `create-superadmin`). Do not run `npm run seed` on production.
2. Optional: `SMOKE_URL=https://… npm run e2e:smoke` (add `SMOKE_EMAIL` / `SMOKE_PASSWORD` for the login path).
3. Optional: `git push` when you want the remote updated (nothing was pushed overnight).
4. Set lodge timezone in Settings after first login.
5. Weekly Atlas M0 backups via `mongodump` as documented.
