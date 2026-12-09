# Architecture & Shared Contracts

This file is the **single source of truth for names**. When a sprint says "use `RestrictedRoomView`", this is the definition. If you need to change a contract, update this file in the same commit and note it in PROGRESS.md.

---

## 1. Folder map
```
app/
  layout.tsx                       root: fonts, ThemeProvider, Toaster
  page.tsx                         redirects to /dashboard
  forbidden.tsx                    403 UI
  not-found.tsx                    404 UI
  (auth)/login/page.tsx
  (app)/layout.tsx                 authenticated AppShell (web: sidebar + topbar · app: AppHeader + BottomTabBar)
  (app)/dashboard/page.tsx
  (app)/rooms/[roomId]/page.tsx
  (app)/stays/page.tsx
  (app)/layout-manager/page.tsx
  (app)/reports/page.tsx
  (app)/users/page.tsx
  (app)/settings/page.tsx
  (app)/audit/page.tsx
  (app)/more/page.tsx              mobile "More" tab (also reachable on desktop)
  offline/page.tsx                 static offline fallback (cached by the service worker)
  manifest.ts                      PWA web app manifest
  share/[token]/page.tsx           public read-only board (no auth)
  api/export/route.ts              CSV/XLSX download
  api/test-reset/route.ts          E2E-only reseed (404 unless E2E=1)
  design/page.tsx                  dev-only component showcase (404 in production)
proxy.ts
lib/
  env.ts                           lazy env validation
  errors.ts                        AppError
  types.ts                         shared types (Role, RoomStatus, ActionResult, ...)
  db/connect.ts                    connectDB()
  db/models/{user,session,settings,floor,room,stay,share-link,audit-log}.ts
  db/models/index.ts               re-exports all models (importing it registers all)
  auth/password.ts                 hashPassword, verifyPassword
  auth/permissions.ts              PERMISSIONS, can(role, perm)  (pure)
  auth/session.ts                  server-only: createSession, getSessionUser, destroySession
  auth/guards.ts                   server-only: requireUser, requirePermission
  dto/rooms.ts                     toAdminRoomView, toRestrictedRoomView
  dto/stays.ts, dto/users.ts
  services/*.ts                    business logic (no next/react imports)
  queries/*.ts                     server-only read functions used by pages
  actions/_run.ts                  runAction wrapper
  actions/*.ts                     "use server" mutations
  validation/*.ts                  zod schemas
  reports/{occupancy,csv,xlsx,ranges}.ts
  utils/{dates,status,cn}.ts       (cn lives in lib/utils.ts if shadcn creates it there: keep shadcn's location)
public/
  sw.js                            hand-written service worker (static assets + /offline only)
  icons/                           icon-192.png, icon-512.png, icon-maskable-512.png, apple-touch-icon.png
components/
  ui/                              shadcn generated (don't hand-edit except theme and size tweaks)
  shell/                           AppShell, AppSidebar, Topbar, AppHeader, BottomTabBar, FabCheckIn, PageHeader,
                                   PageToolbar, StickyActionBar, ListCard, ResponsiveSheet, ResponsiveDialog, nav-config.ts
  layout/                          UserMenu, ThemeToggle (a single icon button; shell pieces live in components/shell)
  dashboard/                       KpiCards, DashboardToolbar, FloorSection, RoomCard, StatusBadge, AutoRefresh
  rooms/                           RoomSheet, CheckInDialog, GuestFields, CheckOutDialog, MoveRoomDialog
  layout-manager/, stays/, reports/, users/, settings/, share/, common/ (EmptyState, ErrorState, ConfirmDialog)
lib/seed/
  data.ts                          deterministic seed constants (imported by e2e tests!)
  index.ts                         seedDatabase({ now, keepUsers }) — used by script, e2e server, test-reset route
scripts/
  seed.ts                          `npm run seed` → connects to MONGODB_URI and calls seedDatabase
  e2e-server.ts                    starts in-memory Mongo, seeds, runs `next start`
tests/
  global-setup.ts                  starts MongoMemoryReplSet, provide('mongoUri')
  setup-db.ts                      per-file connect / clean / disconnect
  stubs/server-only.ts             empty module (alias for 'server-only' in vitest)
  unit/*.test.ts
  integration/*.test.ts
e2e/
  auth.setup.ts                    logs in each role, saves storageState
  helpers/{a11y,snap,login}.ts
  *.spec.ts
  __screenshots__/                 written by snap(); git-ignored
```

---

## 2. Shared types (`lib/types.ts`)
```ts
export const ROLES = ["SUPER_ADMIN", "ADMIN", "STAFF"] as const;
export type Role = (typeof ROLES)[number];

export const ROOM_STATUSES = ["AVAILABLE", "OCCUPIED", "DUE_OUT", "MAINTENANCE"] as const;
export type RoomStatus = (typeof ROOM_STATUSES)[number];

export const STAY_STATUSES = ["ACTIVE", "CHECKED_OUT", "CANCELLED"] as const;
export type StayStatus = (typeof STAY_STATUSES)[number];

export const ID_TYPES = ["AADHAAR", "PASSPORT", "DRIVING_LICENSE", "VOTER_ID", "PAN", "OTHER"] as const;
export type IdType = (typeof ID_TYPES)[number];

export const GENDERS = ["MALE", "FEMALE", "OTHER"] as const;
export type Gender = (typeof GENDERS)[number];

export const ROOM_TYPES = ["SINGLE", "DOUBLE", "TRIPLE", "FAMILY", "DORM", "SUITE"] as const;
export type RoomType = (typeof ROOM_TYPES)[number];

export type Actor = { id: string; role: Role };
export type SessionUser = { id: string; name: string; email: string; role: Role };

export type AppErrorCode = "NOT_FOUND" | "CONFLICT" | "VALIDATION" | "FORBIDDEN" | "UNAUTHENTICATED" | "RATE_LIMITED";

export type ActionResult<T = void> =
  | { ok: true; data: T }
  | { ok: false; code: AppErrorCode; error: string; fieldErrors?: Record<string, string[]> };
```

## 3. Errors (`lib/errors.ts`)
```ts
export class AppError extends Error {
  constructor(public code: AppErrorCode, message: string, public fieldErrors?: Record<string, string[]>) {
    super(message);
    this.name = "AppError";
  }
}
```
Error messages are human readable, because they are shown in toasts, e.g. `"Room 101 is already occupied."`

## 4. Permissions (`lib/auth/permissions.ts`)
```ts
export const PERMISSIONS = {
  "dashboard:read": ["SUPER_ADMIN", "ADMIN", "STAFF"],
  "report:read":    ["SUPER_ADMIN", "ADMIN", "STAFF"],   // occupancy-only reports
  "report:guests":  ["SUPER_ADMIN", "ADMIN"],            // guest register + guest/stay exports
  "guest:read":     ["SUPER_ADMIN", "ADMIN"],
  "stay:write":     ["SUPER_ADMIN", "ADMIN"],
  "layout:manage":  ["SUPER_ADMIN", "ADMIN"],
  "user:manage":    ["SUPER_ADMIN", "ADMIN"],            // ADMIN may only manage STAFF (enforced in users service)
  "share:manage":   ["SUPER_ADMIN", "ADMIN"],
  "settings:manage":["SUPER_ADMIN", "ADMIN"],
  "audit:read":     ["SUPER_ADMIN", "ADMIN"],
} as const satisfies Record<string, readonly Role[]>;
export type Permission = keyof typeof PERMISSIONS;
export function can(role: Role, perm: Permission): boolean;
```

## 5. Data model (Mongoose). All schemas use `{ timestamps: true }`.
| Model (file) | Fields | Indexes |
|---|---|---|
| `User` (user.ts) | name: string (1–80), email: string (lowercase, trim), passwordHash: string, role: Role, isActive: boolean = true, lastLoginAt?: Date | email unique |
| `Session` (session.ts) | tokenHash: string, userId: ObjectId→User, expiresAt: Date, userAgent?: string | tokenHash unique; expiresAt TTL (`expireAfterSeconds: 0`) |
| `Settings` (settings.ts) | key: "lodge" (singleton), lodgeName = "My Lodge", address?, phone?, timezone = "Asia/Kolkata", checkoutTime = "11:00", setupDismissedAt?: Date (added in 2.3) | key unique |
| `Floor` (floor.ts) | name: string (1–40), level: number (int, -5..200), sortOrder: number, isArchived = false | level unique |
| `Room` (room.ts) | number: string (1–10, trimmed, uppercase), floorId: ObjectId→Floor, type: RoomType, capacity: int 1–20, amenities: string[], isUnderMaintenance = false, maintenanceNote?: string (≤200), isArchived = false, sortOrder: number | number unique; floorId |
| `Stay` (stay.ts) | roomId: ObjectId→Room, status: StayStatus = "ACTIVE", checkInAt: Date, expectedCheckOutAt: Date, checkOutAt?: Date, guests: GuestSubdoc[] (min 1), purpose?: string (≤200), notes?: string (≤1000), createdBy: ObjectId→User, checkedOutBy?: ObjectId→User | **`{roomId:1}` unique, `partialFilterExpression: {status: "ACTIVE"}`**; `{checkInAt:1}`; `{checkOutAt:1}`; `{status:1}`; `{"guests.fullName":"text","guests.phone":"text"}` |
| GuestSubdoc | fullName (1–100), phone (7–15 digits, may start with +), email?, gender?: Gender, age?: int 0–120, idType: IdType, idNumber (1–40), address? (≤300), nationality? = "Indian", isPrimary: boolean | — |
| `ShareLink` (share-link.ts) | tokenHash: string, token?: string (select: false; lets admins copy the link again), label: string (1–60), createdBy: ObjectId→User, expiresAt?: Date, revokedAt?: Date, lastAccessedAt?: Date | tokenHash unique |
| `AuditLog` (audit-log.ts) | actorId?: ObjectId→User, action: AuditAction, entity: "user"\|"floor"\|"room"\|"stay"\|"shareLink"\|"settings"\|"session", entityId?: string, summary: string, meta?: Mixed | `{createdAt:-1}` |

`AuditAction` = `"LOGIN" | "LOGOUT" | "USER_CREATE" | "USER_UPDATE" | "USER_DEACTIVATE" | "USER_PASSWORD_RESET" | "FLOOR_CREATE" | "FLOOR_UPDATE" | "FLOOR_ARCHIVE" | "ROOM_CREATE" | "ROOM_UPDATE" | "ROOM_ARCHIVE" | "ROOM_BULK_CREATE" | "ROOM_MAINTENANCE" | "STAY_CHECK_IN" | "STAY_UPDATE" | "STAY_GUEST_ADD" | "STAY_GUEST_REMOVE" | "STAY_EXTEND" | "STAY_MOVE" | "STAY_CHECK_OUT" | "STAY_CANCEL" | "SHARE_CREATE" | "SHARE_REVOKE" | "SHARE_DELETE" | "SETTINGS_UPDATE" | "EXPORT_GUESTS"`.
**Audit `summary` and `meta` must never contain guest PII.** Use the room number and stay id only, e.g. `"Checked in 2 guests to room 101"`.

Model file pattern (prevents "OverwriteModelError" during hot reload):
```ts
export const Room = (models.Room as Model<RoomDoc>) || model<RoomDoc>("Room", roomSchema);
```

## 6. DTOs (`lib/dto/*`). Dates are ISO strings.
```ts
export type RestrictedRoomView = {
  id: string; number: string; floorId: string; type: RoomType; capacity: number;
  status: RoomStatus; guestCount: number; expectedCheckOutAt: string | null;
  isUnderMaintenance: boolean; maintenanceNote: string | null;
};
export type GuestView = {
  id: string; fullName: string; phone: string; email: string | null; gender: Gender | null; age: number | null;
  idType: IdType; idNumber: string; address: string | null; nationality: string | null; isPrimary: boolean;
};
export type ActiveStayView = {
  id: string; checkInAt: string; expectedCheckOutAt: string; guests: GuestView[];
  primaryGuestName: string; purpose: string | null; notes: string | null;
};
export type AdminRoomView = RestrictedRoomView & { stay: ActiveStayView | null };

export type DashboardKpis = {
  totalRooms: number; available: number; occupied: number; dueOut: number; maintenance: number;
  occupancyPct: number;   // (occupied + dueOut) / (totalRooms - maintenance) * 100, 1 decimal, 0 if denominator 0
  guestsInHouse: number;
};
export type DashboardFloor<R> = { id: string; name: string; level: number; rooms: R[] };
export type DashboardData =
  | { mode: "full"; generatedAt: string; timezone: string; lodgeName: string; kpis: DashboardKpis; floors: DashboardFloor<AdminRoomView>[]; today?: TodayData }
  | { mode: "restricted"; generatedAt: string; timezone: string; lodgeName: string; kpis: DashboardKpis; floors: DashboardFloor<RestrictedRoomView>[]; today?: TodayData };
// `today` is added in Sprint 4.3 (TodayData is defined in lib/dto/today.ts; restricted variant = counts only). The share board omits it.
```
`toRestrictedRoomView` must build a **new object listing each field explicitly**. Never spread (`...room`) a source object into a restricted DTO.

## 7. Room status (`lib/utils/status.ts`)
```ts
deriveRoomStatus(input: { isUnderMaintenance: boolean; activeStay: { expectedCheckOutAt: Date } | null }, now: Date, timezone: string): RoomStatus
```
Priority: `MAINTENANCE` (if isUnderMaintenance, even when occupied) → `DUE_OUT` (active stay and the expected check-out calendar date in the lodge timezone is ≤ today's date in the lodge timezone) → `OCCUPIED` (active stay) → `AVAILABLE`.
Archived rooms are never shown on the dashboard and not counted.

## 8. Environment (`lib/env.ts`). Validate lazily: `getEnv()` validates on first call, so `next build` works without env.
| Var | Required | Default |
|---|---|---|
| `MONGODB_URI` | at runtime | — |
| `SEED_SUPERADMIN_EMAIL` | for seed | `superadmin@lodge.test` |
| `SEED_SUPERADMIN_PASSWORD` | for seed | `Password123!` (dev only) |
| `SESSION_TTL_DAYS` | no | `7` |
| `NODE_ENV` | — | — |

## 9. Seed data (`lib/seed/data.ts` constants, `lib/seed/index.ts` logic). E2E tests import the constants.
- Users (password for all: `Password123!`):
  - `superadmin@lodge.test` (SUPER_ADMIN, "Super Admin")
  - `admin@lodge.test` (ADMIN, "Asha Admin")
  - `staff@lodge.test` (STAFF, "Sam Staff")
- Settings: lodgeName `"Sunrise Lodge"`, timezone `Asia/Kolkata`, checkoutTime `11:00`.
- Floors: `First` (level 1) rooms 101–110; `Second` (level 2) rooms 201–212; `Third` (level 3) rooms 301–308. Total **30** rooms. Types: x01–x02 SINGLE cap 1, x03–x08 DOUBLE cap 2, the rest TRIPLE cap 3.
- Maintenance: room **304** (`maintenanceNote: "AC repair"`).
- Active stays (relative to seed time `now`):
  - **101**: 1 guest "Aarav Sharma" phone "9876500001", check-in now−1d, expected out now+2d → OCCUPIED
  - **103**: 2 guests "Priya Nair" (primary, "9876500002") + "Rahul Nair" ("9876500003"), check-in now−2d, expected out **today 11:00 lodge time** → DUE_OUT
  - **203**: 2 guests "Meera Iyer" ("9876500004", primary) + "Kiran Iyer" ("9876500005"), in now−3h, out now+1d → OCCUPIED
  - **209**: 3 guests "Vikram Rao" ("9876500006", primary), "Anita Rao" ("9876500007"), "Dev Rao" ("9876500008"), in now−1d, out now+4d → OCCUPIED
- Expected dashboard KPIs right after seeding: totalRooms 30, available 25, occupied 3, dueOut 1, maintenance 1, guestsInHouse 8, occupancyPct = 4/29·100 = **13.8**.
- Past stays: 40 CHECKED_OUT stays spread over the previous 90 days, with deterministic names "Past Guest 1"…"Past Guest 40" and phones "90000000NN". Use a seeded pseudo-random generator (mulberry32, seed 42), not `Math.random`.
- `SEED_PII_STRINGS`: an array of every guest name and phone above (active + past). Used by the PII leak tests.
- Seed is **idempotent**: `seedDatabase({ now = new Date(), keepUsers = false })` deletes all documents (except users and sessions when `keepUsers` is true) and then inserts. With `keepUsers`, it still upserts the 3 seed users, so they always exist.
- `lib/seed/*` follows the services rule: no `next/*` imports.

## 10. Test IDs (`data-testid`)
| Element | testid |
|---|---|
| Room card | `room-card-<number>` with attribute `data-status="<RoomStatus>"` |
| KPI card | `kpi-<key>` (key from `DashboardKpis`), value inside `kpi-<key>-value` |
| Floor section | `floor-section-<level>` |
| Status filter chip | `status-filter-<RoomStatus>` and `status-filter-ALL` |
| Dashboard search | `dashboard-search` |
| Room sheet | `room-sheet`; actions `action-check-in`, `action-check-out`, `action-add-guest`, `action-move`, `action-extend`, `action-maintenance`, `action-cancel-stay` |
| Check-in dialog | `check-in-dialog`, `guest-row-<index>`, `add-guest-row`, `check-in-next`, `check-in-back`, `check-in-submit` |
| Sidebar nav link | `nav-<route>` e.g. `nav-dashboard`, `nav-reports` |
| User menu | `user-menu`, `logout-button` |
| Generic forms | `<form-name>-submit`, fields use `name` attributes + labels (use `getByLabel`) |
| Toasts | use sonner defaults; assert with `page.getByText("...")` |
| Last updated | `last-updated` |
| Mobile shell | `app-header`, `bottom-tab-bar`, `bottom-tab-<home\|stays\|reports\|more>`, `fab-check-in`, `sticky-action-bar` |
| Desktop shell | `app-sidebar`, `topbar` |
| Primary action | attribute `data-primary-action` (exactly one visible per screen) |
| Today panel | `today-panel`, `today-overdue`, `today-due-out`, `today-arrived`, rows `today-row-<roomNumber>` |
| Setup checklist | `setup-checklist`, steps `setup-step-<profile\|rooms\|staff\|share>` |
| PWA | `install-app`, `ios-install-sheet`, `offline-page` |

## 11. Test infrastructure conventions
- Vitest: `tests/global-setup.ts` starts **one** `MongoMemoryReplSet({ replSet: { count: 1 } })` and calls `provide("mongoUri", uri)`. `tests/setup-db.ts` (a setupFile) sets `process.env.MONGODB_URI = inject("mongoUri") + db name "test_<VITEST_POOL_ID>"`, connects in `beforeAll`, runs `Model.init()` for all models (once models exist), deletes all documents in `afterEach`, and disconnects in `afterAll`.
- `process.env.TZ = "UTC"` in Vitest so timezone bugs surface.
- Playwright: `timezoneId: "Asia/Kolkata"`, `locale: "en-IN"`, baseURL `http://localhost:3100`. The webServer command is `npx tsx scripts/e2e-server.ts` (in-memory Mongo + seed + `next start -p 3100`).
- Playwright projects: `setup` (auth.setup.ts) → `desktop` (1440×900), `tablet` (768×1024), `mobile` (390×844, `isMobile: true`, `hasTouch: true`, `deviceScaleFactor: 3`). In the mobile project, use `locator.tap()` for primary interactions.
- UI QA helper: `runUiQa(page, { shell?: boolean })` in `e2e/helpers/ui-qa.ts` (see 05-UI-QA §A).
- Journey helper: `countSteps()` in `e2e/helpers/journey.ts` counts clicks/taps between two points, used to assert the 04-PRODUCT §4 targets. Tests that mutate data run on `desktop` only, using `test.skip(({ }, info) => info.project.name !== "desktop")` **in a describe-level fixture**. That's the one allowed use of skip.
- Playwright runs with `workers: 1` and `fullyParallel: false`, so runs are deterministic.
- **Test reset endpoint**: `POST /api/test-reset` (file `app/api/test-reset/route.ts`) re-seeds settings, floors, rooms, stays, share links and audit logs, but **keeps users and sessions** so the saved logins stay valid. With `?empty=1` it seeds an empty lodge (users only, default settings; used by onboarding tests). It returns 404 unless `process.env.E2E === "1"`, which only `scripts/e2e-server.ts` sets. Helper: `resetDb(request, { empty?: boolean })` in `e2e/helpers/db.ts`. **Every spec file calls `await resetDb(request)` in `test.beforeAll`** (or `beforeEach` if its tests mutate data), so specs never depend on each other.
- Mutating tests should prefer rooms 105–108 (stay lifecycle) and 210–212 (move room), so the seeded active stays remain predictable.
- storageState files: `e2e/.auth/superadmin.json`, `admin.json`, `staff.json` (git-ignored).
