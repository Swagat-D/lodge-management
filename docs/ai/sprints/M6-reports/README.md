# Milestone M6 — Reports

**Goal:** Trustworthy occupancy numbers for any period (month, year, custom), visual on screen and exportable to Excel/CSV, with guest registers for admins only.

| Sprint | Outcome |
|---|---|
| 6.1 Report engine | Timezone-safe occupancy maths proven by a golden fixture |
| 6.2 Reports UI | Presets, KPIs, charts, breakdowns, guest register (admin) |
| 6.3 Exports | CSV/XLSX route with role checks; parsed and verified in tests |

## Demo script → `e2e/milestones/m6.spec.ts`
1. (desktop, admin) Reports → Last month → Export → Excel (≤4 clicks). The file has Summary, Daily, By floor and By room sheets.
2. On-screen room-nights equal the Summary sheet value.
3. (mobile) Reports tab → "This year" chip; the chart aggregates by week; export via the header icon.
4. (staff) Can export occupancy; the guest export returns 403.

## Exit criteria
- Golden-fixture numbers are unchanged. Journey J4 passes.
