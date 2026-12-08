# Milestone M7 — Mobile app (PWA)

**Goal:** On a phone, the product **is** an app: installable to the home screen, opens full-screen with its own icon, survives going offline gracefully, and every screen passes the native-feel checklist.

| Sprint | Outcome |
|---|---|
| 7.1 PWA | Manifest, icons, hand-written service worker (static assets only), offline page, install entry + iOS guide |
| 7.2 Mobile polish & journeys | Full 390px sweep (light/dark), keyboard-aware sticky bars, J1–J6 journey suite on mobile and desktop |

## Demo script → `e2e/milestones/m7.spec.ts`
1. The manifest is valid; the service worker becomes ready on `/dashboard`.
2. Go offline and navigate: the offline screen appears. Back online: it reloads.
3. The cache contains no private pages.
4. Run the J1–J6 journeys on mobile.

## Exit criteria
- All `m-*` screenshots reviewed. Someone looking at them would believe it's a native app.
