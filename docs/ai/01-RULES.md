# Hard Rules (read before every sprint)

Breaking any rule below counts as a failed sprint, even if `verify` passes.

## 1. Stack (fixed: do not add alternatives)
- Next.js **16.5** App Router, React 19, TypeScript strict, Tailwind CSS v4.
- UI: **shadcn/ui** components in `components/ui/`, **Phosphor icons** (`@phosphor-icons/react`; see 02-DESIGN §13). `lucide-react` stays only because shadcn's own `components/ui/*` files use it internally (chevrons, close X); **never import lucide in our code**. Plus `sonner` toasts, `vaul` drawer (through shadcn `drawer`), `next-themes` (default light, no system option; one simple toggle).
- **Icon names in sprint files** may be written as Lucide names (e.g. `Hotel`, `Building2`, `ShieldX`) because they were written first. Always translate them with the table in 02-DESIGN §13. Types: use Phosphor's `Icon` type instead of `LucideIcon`.
- **Visual style:** light mode by default, flat and professional, like shadcn `dashboard-01`. A simple neutral dark mode exists behind one toggle. No gradients, no `backdrop-blur`, no indigo/colour accents (see 02-DESIGN §0).
- Forms: `react-hook-form` + `@hookform/resolvers/zod` + `zod`.
- DB: **MongoDB via `mongoose`**. No Prisma, no Drizzle, no raw `mongodb` driver calls outside `lib/db`.
- Dates: `date-fns` + `@date-fns/tz`. No moment, no dayjs, no luxon.
- Tables: `@tanstack/react-table`. Charts: shadcn `chart` (Recharts).
- Export: `exceljs` for XLSX; CSV is written by hand in `lib/reports/csv.ts`.
- Tests: `vitest` (+ `mongodb-memory-server`), `@playwright/test` (+ `@axe-core/playwright`).
- Auth is **our own small module** (`lib/auth/*`). Do not install next-auth, better-auth, clerk, lucia, iron-session or jose.
- Package manager: **npm**. Never create `yarn.lock` or `pnpm-lock.yaml`.

## 2. This is Next.js 16.5: things that differ from your training data
- **`proxy.ts`, not `middleware.ts`.** The function is `export function proxy(request: NextRequest)`. Docs: `node_modules/next/dist/docs/app/getting-started/proxy.md`.
- **Cache Components is ON** (`cacheComponents: true`). Consequences:
  - Any component that reads `cookies()`, `headers()`, `searchParams`, `connection()`, or the database **must render inside a `<Suspense>` boundary**. Reading `cookies()` outside one is a **build error**.
  - Pattern for every data page: the `page.tsx` default export renders the static heading and layout, plus `<Suspense fallback={<XSkeleton/>}><XContent/></Suspense>`. `XContent` is an `async` Server Component that calls the query function.
  - **Do NOT use `"use cache"`, `"use cache: private"`, `cacheLife` or `cacheTag` anywhere in this project.** All lodge data is live, per-request data.
  - Do **not** use `export const dynamic = ...`, `export const revalidate = ...` or `export const fetchCache = ...` (route segment config that is invalid with Cache Components).
  - Reading the DB without cookies (e.g. the public `/share/[token]` page): call `await connection()` from `next/server` first, inside the Suspense child.
  - Docs: `node_modules/next/dist/docs/app/getting-started/caching.md`, `.../guides/authentication-with-cache-components.md`.
- `params` and `searchParams` are **Promises**: `const { roomId } = await params`. Use the global helper types `PageProps<'/rooms/[roomId]'>` and `LayoutProps<'/'>`.
- `forbidden()` from `next/navigation` is enabled (`experimental.authInterrupts: true`, added in Sprint 1.2). Use it in pages for role denials. Its UI is `app/forbidden.tsx`.
- After a mutation in a Server Action, call `revalidatePath('/dashboard')` (and any other affected path) from `next/cache`.
- When unsure about any Next API, `grep -rl "<apiName>" node_modules/next/dist/docs/` and read the file. Heed deprecation notices.

## 3. Architecture layering (strict)
```
UI (app/, components/)  →  lib/queries/* (reads)  →  lib/services/*  →  lib/db/models/*
                        →  lib/actions/* (writes) →  lib/services/*  →  lib/db/models/*
```
- `lib/services/*`: **all business logic.** Plain TypeScript. They must **NOT** import anything from `next/*`, `react`, or `server-only`. They take plain inputs plus an `actor` (`{ id, role }`) and return plain objects (never Mongoose documents: use `.lean()` and map `_id` → `id: string`). They throw `AppError` (see 03-ARCHITECTURE) for business failures.
- `lib/actions/*`: files start with `"use server"`. **Every exported function** does this, in this order:
  1. `const user = await requirePermission("<perm>")`
  2. Parse its input with a zod schema from `lib/validation/*`.
  3. Call one service.
  4. `revalidatePath(...)`.
  5. Return `ActionResult<T>`.

  Wrap the body in `runAction()` (from `lib/actions/_run.ts`), which converts thrown `AppError`/`ZodError` into `{ ok: false, ... }`. Actions never throw to the client.
- `lib/queries/*`: `import "server-only"`. They call `requireUser()` / `requirePagePermission()` (which redirect or render 403), call services, and return **DTOs** from `lib/dto/*`.
- Guards: pages/queries use `requireUser` / `requirePagePermission`; actions and route handlers use `requirePermission` (which throws `AppError`).
- UI components **never** import from `lib/db`, `lib/services` or `mongoose`.
- Client components (`"use client"`) never import server-only modules. They receive data as props and call Server Actions.

## 4. The PII rule (most important)
- Guest personal data (name, phone, email, ID type/number, address, age, gender, nationality, notes, purpose) is visible **only** to roles that have the `guest:read` permission (SUPER_ADMIN, ADMIN).
- STAFF and the public share page must get data **only** from `toRestrictedRoomView()` / restricted DTOs. Those types do not even contain guest fields.
- Never pass a full stay or guest object to a Client Component and "hide it in the UI". Remove the data on the server.
- Every new read path that STAFF or public users can reach must be added to `e2e/pii-leak.spec.ts` (created in Sprint 5.1).

## 5. Code style
- TypeScript strict. **No `any`** (use `unknown` and narrow). No `@ts-ignore`, no `eslint-disable` (except in generated shadcn files).
- Named exports everywhere except Next.js files that need default exports (`page`, `layout`, `error`, `not-found`, `forbidden`, `loading`, `route`, `proxy`).
- Files: `kebab-case.ts(x)`. Components: `PascalCase`. Functions: `camelCase`. Constants: `SCREAMING_SNAKE_CASE`.
- Import alias `@/` (e.g. `@/lib/services/rooms`).
- Every interactive element and every element that E2E tests use gets a `data-testid` following 03-ARCHITECTURE §Test IDs.
- All user-facing text is in English, sentence case ("Check in guest", not "Check In Guest").
- Dates shown to users are formatted with the helpers in `lib/utils/dates.ts`, always in the lodge timezone.

## 6. Testing rules
- **Never** delete, skip (`.skip`, `.only`, `test.fixme`) or weaken a test to make `verify` pass. Fix the code.
- **Never** add `eslint-disable` or loosen `tsconfig` or the ESLint config to make `verify` pass.
- Service logic: Vitest integration tests in `tests/integration/<service>.test.ts`. They run against the in-memory MongoDB. Don't mock Mongoose.
- Pure functions: Vitest unit tests in `tests/unit/<name>.test.ts`.
- User flows: Playwright in `e2e/<feature>.spec.ts`. Use `data-testid` locators or `getByRole`, never CSS class selectors.
- Never use `page.waitForTimeout`. Use `expect(locator).toBeVisible()` and friends.
- Every new page gets an axe check (`expectNoA11yViolations(page)` from `e2e/helpers/a11y.ts`) and a screenshot at 3 viewports (`snap(page, name)` from `e2e/helpers/snap.ts`).

## 7. UI structure (product rules: see 04-PRODUCT and 02-DESIGN §9–§11)
- **Responsive contract:** `<768px` = **app mode** (AppHeader + BottomTabBar + bottom sheets, no sidebar). `768–1023px` = tablet (icon sidebar). `≥1024px` = **web mode** (sidebar + topbar). Switch layouts with Tailwind breakpoint classes (`md:`, `lg:`), never by user-agent sniffing. Use `useMediaQuery` only to choose between Sheet and Drawer.
- **Every page uses one template** from 04-PRODUCT §6 (Board, List + detail, Form/wizard, Report, Detail page) and implements **both** its web and app anatomy. A sprint is not done if the mobile view is just the desktop layout squeezed.
- **One primary action per screen**, marked with the `data-primary-action` attribute. Desktop: in the PageHeader. Mobile: in the StickyActionBar or the FAB.
- Use the shell primitives from `components/shell/*` (PageHeader, AppHeader, PageToolbar, StickyActionBar, ListCard, ResponsiveSheet, ResponsiveDialog). Don't build one-off headers or footers.
- Use only the scales in 02-DESIGN §11 (type, spacing, radius, elevation). No arbitrary values like `mt-[13px]`.
- Every UI sprint ends with the `docs/ai/05-UI-QA.md` checklist, and its E2E specs call `runUiQa(page)`.
- **Service worker rule:** `public/sw.js` may cache only static assets (`/_next/static/*`, `/icons/*`, fonts) and the `/offline` page. It must **never** cache HTML documents, RSC payloads, `/api/*` or `/share/*` responses (they contain live or private data).

## 8. Scope discipline
- Do only the current sprint. Don't build future sprints' features "while you are there".
- Don't change files from earlier sprints unless the current sprint says so or `verify` requires it. If you change one, note it in PROGRESS.md.
- Don't add new npm packages except those the sprint names. If one is truly needed, note why in PROGRESS.md.
- Never commit `.env`, `.env.local` or secrets. `.env.example` holds placeholders only.
- **CI is manual-only** (`.github/workflows/ci.yml` uses `workflow_dispatch`). Do **not** add `push` or `pull_request` triggers, and don't add other workflows. `npm run verify` run locally is the gate.
- **Git: work and commit directly on `main`.** Never create, switch to, or push other branches.
- Commit messages: `feat(Mx.y): <title>` (or `fix(...)` / `test(...)`) with an optional body and **no `Co-authored-by` trailers**. Never use `git commit --no-verify`, and never edit `.githooks/` or `core.hooksPath`.
