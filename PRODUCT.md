# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

(Responsive web app that installs as a PWA. Below 768px it behaves like a native phone app: app header, bottom tab bar, centre check-in button, bottom sheets. At 1024px and up it is a desktop workspace with a sidebar.)

## Users

- **Owner / admin**: runs a small, single lodge. Works at the front-desk counter on a desktop and walks the building with a phone. Checks walk-ins in and departures out, watches today's departures, exports month-end occupancy, sets up floors and rooms, invites staff.
- **Front-desk staff** (STAFF role): phone-first, often the installed app. Needs to know "is room X free?", how many rooms are free, and when an occupied room frees up. Never sees guest personal data.
- **Wall screen** (public share link): a TV or tablet in kiosk mode that shows live availability to anyone in the lobby. No guest data, readable from across the room.

## Product Purpose

A calm, fast room board for a small lodge: see at a glance which rooms are free, check a guest in from a phone in under a minute, and get the month-end occupancy report in one click. Success = room status readable in 2 seconds, walk-in check-in in at most 3 taps to the form, checkout of a departure in at most 3 taps.

## Positioning

Built for one small lodge, not a hotel chain: occupancy only, no billing, no reservations, so everything is one tap from the room board. Privacy by construction: staff and wall screens get availability only; guest data is removed on the server.

## Operating Context

- A busy counter: a walk-in guest is standing there while the admin works. Interruptions are constant.
- Indian lodge context in the seed data (Asia/Kolkata timezone, ID types, 11:00 AM checkout), but the timezone is configurable.
- Daily rhythm: departures by checkout time (amber "due out"), overdue stays, arrivals through the day; month-end export for accounts.
- Floors → rooms is the mental model (101–110 on First, 201… on Second).

## Capabilities and Constraints

- Roles: SUPER_ADMIN, ADMIN, STAFF; guest PII is visible only with `guest:read`.
- Built so far (M0–M5): auth, responsive shell, user management, floors/rooms layout manager, onboarding checklist, lodge settings, the stay lifecycle (check-in with several guests, check-out, extend, move room, cancel, edit guest), stays list, room detail with timeline, dashboard board plus Today panel, staff restricted view, public share links (board and TV mode).
- Not built yet: Reports (M6), PWA install/offline (M7), Audit log (M8).
- Stack fixed by `docs/ai/01-RULES.md`: Next.js 16.5, Tailwind v4, shadcn/ui on Base UI, Phosphor icons, vaul drawer, next-themes, MongoDB.
- Status vocabulary: Available, Occupied, Due out, Maintenance. Status is never shown by colour alone.

## Brand Commitments

- Lodge name comes from settings (seed: "Sunrise Lodge"); product name "Lodge Manager".
- Voice: plain, friendly, short; sentence case; no emoji; no exclamation marks except success toasts.
- Light mode default with one simple dark toggle.

## Evidence on Hand

Seed data only (`lib/seed/data.ts`): 3 floors, 30 rooms, a handful of in-house stays. No customers, testimonials or metrics exist; don't make any up.

## Product Principles

1. Status at a glance: the room board is the product.
2. One obvious next action per screen.
3. Phone is an app, desktop is a workspace: the same features in two native-feeling shapes.
4. Speed over features: smart defaults, few fields, no confirmation for safe actions.
5. Forgiving: mistakes can be undone; only check-out and archive ask for confirmation.

## Accessibility & Inclusion

WCAG AA contrast, visible labels on every input, keyboard reachable (⌘K, `/`, Esc), 44px touch targets in app mode, `prefers-reduced-motion` respected. Enforced by axe in Playwright.
