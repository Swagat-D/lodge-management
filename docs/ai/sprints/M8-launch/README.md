# Milestone M8 — Launch

**Goal:** Finished, hardened and deployable: audit log, a full accessibility/responsive/security pass, and step-by-step deployment to Vercel + MongoDB Atlas.

| Sprint | Outcome |
|---|---|
| 8.1 Audit log | Filterable log: table on desktop, timeline on the phone |
| 8.2 Quality pass | a11y + responsive sweeps, error boundaries, security headers and tests |
| 8.3 Deploy | README, DEPLOYMENT and USER_GUIDE docs, create-superadmin script, health endpoint, smoke tests |

## Demo script → `e2e/milestones/m8.spec.ts`
1. Check in on room 105; the audit log shows "Check-in … room 105" with no PII.
2. Security headers are present; the session cookie is httpOnly.
3. `/api/health` returns `{ ok: true, db: "up" }`.

## Exit criteria
- Every box in PROGRESS.md is ticked. `npm run verify` is green. Following the README from a fresh clone works.
