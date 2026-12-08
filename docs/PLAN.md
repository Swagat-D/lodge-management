# Lodge Management System — Master Plan

## What we're building
A modern, single-lodge management product. Admins model the building (floors → rooms), check guests in and out (several guests per room) and watch a live room board (green = available, red = occupied, amber = due out, grey = maintenance). They can export occupancy by month, year or custom range, and share a **guest-free** live view with staff (staff logins plus revocable public links).

**One product, two shapes:**
- **Desktop** works like a professional web workspace: sidebar, dense board, data tables, side panels and ⌘K.
- **Phone** works like a native app: installable (PWA), with an app header, a bottom tab bar, a centre check-in button, bottom sheets and thumb-reachable actions. It handles being offline gracefully.

It is built by AI agents in Cursor, one sprint at a time. Each sprint is a precise prompt file, and `npm run verify` is the only definition of done. Start at `docs/ai/00-README.md`.

## Decisions
| Topic | Decision |
|---|---|
| Scope | Single lodge, occupancy only (no billing), no advance reservations (yet) |
| Stack | Next.js 16.5 (App Router, Cache Components, `proxy.ts`), React 19, TypeScript, Tailwind v4, shadcn/ui |
| Look | Light by default (one simple dark-mode toggle); simple, flat and professional like shadcn `dashboard-01`; zinc neutrals with a near-black primary; Phosphor icons; colour used only for room status; no gradients or blur |
| Data | MongoDB (Atlas free tier) via Mongoose; tests use mongodb-memory-server |
| Auth | Small in-house module: bcrypt plus DB-backed httpOnly cookie sessions; roles SUPER_ADMIN / ADMIN / STAFF |
| Sharing | STAFF logins (no guest data) plus revocable, expiring public board links |
| Mobile | Responsive breakpoints: <768px app mode, 768–1023px tablet, ≥1024px web mode; PWA with a hand-written service worker that never caches private data |
| Quality gate | Prettier, ESLint, tsc, Vitest, `next build`, Playwright at 3 viewports with axe, the UI-QA checks and journey tests |

## Product structure (details in `docs/ai/04-PRODUCT.md`)
- **Personas:** Owner/Admin (desktop and phone), front-desk Staff (phone-first), wall screen (public link).
- **North-star journeys:**

  | Journey | Target |
  |---|---|
  | Walk-in check-in | ≤3 taps to the form, ≤60 s total |
  | Room status | visible in 2 s |
  | Check out a departure | ≤3 taps |
  | Month-end export | ≤4 clicks |
  | First-time setup | ≤5 min |
  | Share the board | ≤4 clicks |

- **Navigation:**
  - Desktop sidebar: Overview · Front desk · Insights · Setup.
  - Phone tabs (admin): Home · Stays · ＋ · Reports · More.
  - Phone tabs (staff): Home · Reports · More.
- **Page templates:** Board · List + detail · Form/wizard · Report · Detail page. Each one specifies both the web and the app anatomy.
- **Home:** KPIs, a **Today panel** (overdue / due out / arrived), filters and a floor-wise room board. A **Setup checklist** replaces the board until the lodge is configured.

## Milestones (sprint files in `docs/ai/sprints/M*/`)
| Milestone | Sprints | User-visible outcome |
|---|---|---|
| **M0 Foundation** | 0.1 Tooling · 0.2 Design system · 0.3 AI docs ✓ | Verified toolchain; locked visual language |
| **M1 Auth & app shell** | 1.1 DB & models · 1.2 Auth · 1.3 Responsive app shell · 1.4 Visual reset · 1.5 Users | Sign in; web workspace on desktop and app frame on phone; manage users |
| **M2 Lodge setup** | 2.1 Layout services · 2.2 Layout manager UI · 2.3 Onboarding & lodge profile | Empty → configured lodge in minutes |
| **M3 Stays** | 3.1 Stay service · 3.2 Room sheet & check-in · 3.3 Stays & room detail | Full guest lifecycle, double-booking-proof |
| **M4 Dashboard** | 4.1 Data · 4.2 Web board · 4.3 App home & Today | The showcase live board on both form factors |
| **M5 Sharing** | 5.1 Staff view & PII tests · 5.2 Share links | Staff and wall screens see availability, never guests |
| **M6 Reports** | 6.1 Engine · 6.2 UI · 6.3 Exports | Month/year/custom occupancy, charts, Excel/CSV |
| **M7 Mobile app** | 7.1 PWA install & offline · 7.2 Mobile polish & journeys | Installable, native-feeling phone app |
| **M8 Launch** | 8.1 Audit log · 8.2 Quality pass · 8.3 Deploy | Hardened, documented, deployed |

Each milestone folder has a `README.md` with a demo script. That script becomes `e2e/milestones/mN.spec.ts` when the milestone is finished.

## Invariants with dedicated tests
1. **No double occupancy:** a partial unique index, plus a test of 5 parallel check-ins where exactly one must succeed.
2. **No PII leaks:** staff and public pages, RSC payloads, the ⌘K search, exports and the service-worker cache are all scanned for seeded guest names and phones.
3. **Correct occupancy maths:** a hand-computed golden fixture, including a timezone trap.
4. **Exports match the screen:** exported files are parsed and compared with the UI totals.
5. **UX targets hold:** journey tests count taps for J1–J6, and the UI-QA helper checks overflow, tap targets, app/web anatomy and the one-primary-action rule.

## Out of scope (the model leaves room for these)
Billing and invoices, advance bookings, multiple properties, ID-photo uploads, SMS/email/push notifications.
