# Milestone M4 — Dashboard

**Goal:** The showcase screen. A live room board readable in 2 seconds: a dense, filterable workspace on desktop; a native-feeling home screen on the phone with a Today panel and a one-tap check-in FAB.

| Sprint | Outcome |
|---|---|
| 4.1 Dashboard data | One role-aware service (≤4 queries), KPIs, status derivation |
| 4.2 Dashboard (web) | KPI row, sticky toolbar, floor grids, list view, auto-refresh, ⌘K |
| 4.3 Dashboard (app) & Today | Mobile home (chips, Today strip, floor segments, tiles), FAB → pick room → check-in; Today panel on web too |

## Demo script → `e2e/milestones/m4.spec.ts`
1. (desktop) KPIs show 30 / 25 / 3 / 1 / 1 / 13.8% / 8 guests. Filter "Occupied" shows 3 cards; search "vikram" finds 209.
2. (desktop) The Today panel shows room 103 due out. Check it out in ≤3 clicks.
3. (mobile) Home's first screen shows chips, the Today strip and at least 6 tiles. FAB → room 105 → check-in form in ≤3 taps.
4. (mobile, staff) Counts only, no names.

## Exit criteria
- Journeys J1–J3 pass. `home-app` and `dashboard` screenshots pass 05-UI-QA (light, flat, dashboard-01 style).
