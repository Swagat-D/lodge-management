# Milestone M5 — Sharing

**Goal:** Staff (by login) and wall screens (by public link) see live availability, and are **provably** never sent guest data.

| Sprint | Outcome |
|---|---|
| 5.1 Staff view & PII | Restricted mode polish; network-payload PII leak tests |
| 5.2 Share links | Create, copy, QR and revoke links; kiosk `/share/[token]` board with TV mode |

## Demo script → `e2e/milestones/m5.spec.ts`
1. (desktop, admin) Settings → create link "Front desk TV" → copy the URL.
2. Open it in a signed-out context: the board is visible and auto-refreshes; `?tv=1` gives big tiles.
3. Revoke the link: the page says "This link is invalid or has expired."
4. (mobile, staff) Home shows "View only"; scanning the payloads finds no PII.

## Exit criteria
- `e2e/pii-leak.spec.ts` covers every staff and public route and is green.
