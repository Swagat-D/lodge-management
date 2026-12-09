# Deployment (Vercel + MongoDB Atlas)

This guide assumes a **fresh** GitHub repo and a free-tier Atlas cluster. Do **not** run `npm run seed` against production.

## 1. MongoDB Atlas

1. Sign in at [cloud.mongodb.com](https://cloud.mongodb.com).
2. **Create** → create a project (e.g. `lodge`) → **Build a Database**.
3. Choose **M0 Free** → pick a region close to your users → **Create Deployment**.
4. **Database Access** → **Add New Database User** → Password auth → create a strong password → role **Atlas admin** or **Read and write to any database** → **Add User**. Save the password.
5. **Network Access** → **Add IP Address** → **Allow Access from Anywhere** (`0.0.0.0/0`).  
   Trade-off: any IP can attempt a connection; security relies on the URI password and TLS. Prefer locking to Vercel egress IPs if you have them.
6. **Database** → **Connect** → **Drivers** → copy the URI.  
   Replace `<password>` and set the database name to `lodge`, e.g.  
   `mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/lodge?retryWrites=true&w=majority`.

## 2. Vercel

1. Import the GitHub repository in [vercel.com](https://vercel.com) → **Add New…** → **Project**.
2. Framework preset: **Next.js**. Root directory: repo root.
3. **Environment Variables** (Production + Preview):

   | Name | Value |
   |---|---|
   | `MONGODB_URI` | Atlas URI from step 1 |
   | `SESSION_TTL_DAYS` | `7` (or 1–90) |
   | `SEED_SUPERADMIN_EMAIL` | optional; only for local seeding |
   | `SEED_SUPERADMIN_PASSWORD` | optional; never required on Vercel |

4. Deploy. Open `/api/health` — expect `{ "ok": true, "db": "up" }`. If `db` is `"down"`, check Atlas Network Access and the URI.

## 3. First admin (create-superadmin)

Run **locally** against Atlas (not on the Vercel build):

```bash
MONGODB_URI="mongodb+srv://..." npm run create-superadmin -- --email you@example.com --name "Owner Name"
```

You will be prompted for a password, or set `SEED_SUPERADMIN_PASSWORD` in the environment for a non-interactive run.

**Do not run `npm run seed` in production.** Seed wipes and rebuilds demo data.

## 4. Backups (Atlas M0)

M0 has no automated backups. Weekly dump from a trusted machine:

```bash
mongodump --uri "$MONGODB_URI" --out "backups/$(date +%F)"
```

Restore:

```bash
mongorestore --uri "$MONGODB_URI" --drop "backups/YYYY-MM-DD"
```

## 5. Custom domain and timezone

1. Vercel project → **Settings** → **Domains** → add your domain and follow DNS instructions.
2. After login, open **Settings** in the app and set the lodge **timezone** (IANA, e.g. `Asia/Kolkata`) and checkout time. Reports and “today” use this timezone.

## 6. Troubleshooting

| Symptom | Check |
|---|---|
| `/api/health` → `db: "down"` | `MONGODB_URI` missing/wrong; Atlas IP allowlist; password special characters URL-encoded |
| Redirect loop to `/login` | Cookie blocked (HTTPS required for `secure` cookies in production) |
| Staff can’t see guest names | Expected — only Admin / Super admin have `guest:read` |
| Deploy build fails on env | Ensure `MONGODB_URI` is set for the environment you deployed |

## Smoke tests (optional)

Against a **deployed** URL (never part of `npm run verify`):

```bash
SMOKE_URL=https://your-app.vercel.app npm run e2e:smoke
# optional login check:
SMOKE_URL=... SMOKE_EMAIL=you@example.com SMOKE_PASSWORD='...' npm run e2e:smoke
```

Read-only: health, login page, optional sign-in → dashboard KPIs → log out. No mutations.
