# Lodge Management

Front-desk software for small lodges and PGs: a live room board, check-in / check-out, stays history, reports with Excel/CSV export, public share links (no guest PII), and a phone-first PWA.

![Dashboard](docs/images/dashboard.png)

![Reports](docs/images/reports.png)

## Features

- Live room board (web sidebar + phone app shell with FAB check-in)
- Stays lifecycle: check-in, guests, extend, move, check-out, cancel
- Staff restricted view (status only) and public share / TV board
- Occupancy reports and exports (CSV / XLSX)
- Audit log, users, layout manager, lodge settings
- Installable PWA with offline fallback page

## Tech stack

Next.js 16.5 (App Router, Cache Components), React 19, TypeScript, Tailwind CSS v4, shadcn/ui, Phosphor icons, MongoDB via Mongoose, Playwright + Vitest.

## Local setup

Requirements: **Node 22+**, npm, and either local MongoDB or a MongoDB Atlas URI.

```bash
cp .env.example .env.local
# edit MONGODB_URI and seed passwords if needed
npm install
npm run seed
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Demo logins (after seed)

Password for seeded users is `Password123!` unless you changed `SEED_SUPERADMIN_PASSWORD`.

| Role | Email |
|---|---|
| Super admin | value of `SEED_SUPERADMIN_EMAIL` (default `superadmin@lodge.test`) |
| Admin | `admin@lodge.test` |
| Staff | `staff@lodge.test` |

## Scripts

| Script | Purpose |
|---|---|
| `npm run dev` | Dev server (port 3000) |
| `npm run build` / `npm start` | Production build / serve |
| `npm run seed` | Seed demo lodge (**blocked in production** unless `--force`) |
| `npm run create-superadmin -- --email a@b.com --name "Name"` | Create the first SUPER_ADMIN |
| `npm run verify` | format + lint + typecheck + unit/integration + build + e2e |
| `npm run e2e` | Playwright against the in-memory e2e server (port **3100**) |
| `npm run e2e:smoke` | Read-only checks against `SMOKE_URL` (not part of verify) |

## Testing

```bash
npm run verify
```

E2E uses port **3100** and an in-memory MongoDB. Do not point tests at production Atlas.

## Project structure

```
app/                 Next.js routes (app shell, share, API)
components/          UI (shell, dashboard, stays, reports, …)
lib/                 auth, db models, services, queries, actions, validation
e2e/                 Playwright product tests
docs/                DEPLOYMENT.md, USER_GUIDE.md, ai/* for agents
```

## Deploy

See **[docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)** (Atlas + Vercel, create-superadmin, backups, smoke tests).

Day-to-day product help: **[docs/USER_GUIDE.md](docs/USER_GUIDE.md)**.

## AI contributors

Start at [`docs/ai/00-README.md`](docs/ai/00-README.md) and follow the sprint workflow. Progress lives in `docs/ai/PROGRESS.md`.
