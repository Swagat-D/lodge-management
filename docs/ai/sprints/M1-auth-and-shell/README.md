# Milestone M1 — Auth & app shell

**Goal:** People can sign in. The product has its two native-feeling frames: a **web workspace** on desktop (sidebar + topbar) and an **installable-app look** on phones (AppHeader + bottom tab bar + FAB). Admins can manage users.

| Sprint | Outcome |
|---|---|
| 1.1 DB & models | Mongoose connection; 8 models; the one-active-stay-per-room index |
| 1.2 Auth core | Login, DB sessions, roles/permissions, guards, `proxy.ts`, seed data, E2E logins |
| 1.3 Responsive app shell | Web shell + mobile app shell, page templates (`<Page>`, StickyActionBar, ListCard…), More page, UI-QA helpers |
| 1.4 Visual reset | Flat dashboard-01 look applied to everything built so far: light default, neutral dark mode, one simple theme toggle, Phosphor icons, no gradients or indigo, anti-AI checklist |
| 1.5 User management | `/users` as a table on desktop and a card list + bottom sheets on the phone; role rules in the service |

## Demo script → `e2e/milestones/m1.spec.ts`
1. (desktop) Signed out, `/dashboard` redirects to login. Sign in as the super admin: the sidebar shows Overview / Setup groups.
2. (desktop) Create a staff user. Sign out, then sign in as the new staff user: there is no Users link, and `/users` shows the forbidden page.
3. (mobile) Sign in as admin: the bottom tab bar has Home · Stays · ＋ · Reports · More. Tap More, then Log out.
4. (mobile) Sign in as staff: the tab bar has Home · Reports · More, and there is no FAB.

## Exit criteria
- `shell-app` looks like a native app; `shell-web` looks like the shadcn dashboard-01 block (05-UI-QA passed).
- The static guard-coverage test is green.
