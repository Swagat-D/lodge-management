# Milestone M3 — Stays

**Goal:** The core job works end to end: check guests in (several per room), edit guests, extend, move rooms, check out and cancel. It is concurrency-safe, and comfortable on both desktop and phone.

| Sprint | Outcome |
|---|---|
| 3.1 Stay service | Full lifecycle; DB-level double-booking protection; PII-free audit |
| 3.2 Room sheet & check-in | Room details sheet; 3-step check-in (dialog on desktop, full-height sheet on the phone) |
| 3.3 Stays & room detail | Searchable stays register (URL-driven filters), room page with a history timeline |

## Demo script → `e2e/milestones/m3.spec.ts`
1. (desktop) Room 105: check in 2 guests for 2 nights, extend by 1 night, add a guest (blocked at capacity), then check out.
2. (desktop) Check in on 106, then move to 210. 106 becomes available and 210 occupied.
3. (mobile) Check in on 107 through the full-height sheet. `/stays` shows it as a card.
4. (staff) Room 101 sheet shows status only.

## Exit criteria
- The concurrency test (5 parallel check-ins → exactly 1 succeeds) is green.
