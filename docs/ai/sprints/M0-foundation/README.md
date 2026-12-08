# Milestone M0 — Foundation

**Goal:** A project where any agent can run one command (`npm run verify`) to check formatting, lint, types, unit and integration tests (against in-memory MongoDB), the build, and browser tests at 3 screen sizes. Includes a locked design system.

| Sprint | Outcome |
|---|---|
| 0.1 Tooling | Dependencies, Prettier, Vitest + in-memory Mongo, Playwright (desktop/tablet/mobile), CI, `verify` |
| 0.2 Design system | shadcn on Tailwind v4, zinc + indigo + status tokens, light/dark, StatusBadge, RoomCard, EmptyState, ErrorState, ResponsiveSheet, `/design` showcase |
| 0.3 AI docs | Done |

## Demo script → `e2e/milestones/m0.spec.ts`
1. Open `/design` on desktop: all 4 status badges and room cards are visible.
2. Switch to dark mode: the `html` element has the class `dark`, and there are no axe violations.
3. On mobile, open the sheet demo: it appears as a bottom drawer.

## Exit criteria
- `npm run verify` is green locally and in CI.
- The `design-light` / `design-dark` screenshots match 02-DESIGN §2–§3.
