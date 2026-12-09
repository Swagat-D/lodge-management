# Sprint Progress

Do the **first unchecked** sprint only. After `npm run verify` passes (and the UI QA for UI sprints), tick it and add a one-line note.
At the end of a milestone, also do the milestone demo (00-README step 11) and tick the milestone.

## M0 — Foundation · `sprints/M0-foundation/`
- [x] 0.1 Tooling & test infrastructure — `0.1-tooling.md`
- [x] 0.2 Design system & UI primitives — `0.2-design-system.md`
- [x] 0.3 AI docs & rules — `0.3-ai-docs.md` (done during planning)
- [x] **Milestone M0 demo**

## M1 — Auth & app shell · `sprints/M1-auth-and-shell/`
- [x] 1.1 Database connection & models — `1.1-db-models.md`
- [x] 1.2 Auth core, login, proxy, seed — `1.2-auth-core.md`
- [x] 1.3 Responsive app shell (web + mobile app) — `1.3-responsive-app-shell.md`
- [x] 1.4 Visual reset (light, flat, dashboard-01 style) — `1.4-visual-reset.md`
- [x] 1.5 User management — `1.5-user-management.md`
- [x] **Milestone M1 demo**

## M2 — Lodge setup · `sprints/M2-lodge-setup/`
- [x] 2.1 Floor & room services/actions — `2.1-layout-services.md`
- [x] 2.2 Layout manager UI — `2.2-layout-manager-ui.md`
- [x] 2.3 Onboarding checklist & lodge profile — `2.3-onboarding-and-lodge-profile.md`
- [x] **Milestone M2 demo**

## M3 — Stays · `sprints/M3-stays/`
- [x] 3.1 Stay service — `3.1-stay-service.md`
- [x] 3.2 Room sheet & check-in flow — `3.2-room-sheet-and-check-in.md`
- [x] 3.3 Stays list & room detail — `3.3-stays-and-room-detail.md`
- [x] **Milestone M3 demo**

## M4 — Dashboard · `sprints/M4-dashboard/`
- [x] 4.1 Dashboard data — `4.1-dashboard-data.md`
- [x] 4.2 Dashboard (web mode) — `4.2-dashboard-web.md`
- [x] 4.3 Dashboard (app mode) & Today panel — `4.3-dashboard-app-and-today.md`
- [x] **Milestone M4 demo**

## M5 — Sharing · `sprints/M5-sharing/`
- [x] 5.1 Staff restricted view & PII leak tests — `5.1-staff-view-and-pii.md`
- [x] 5.2 Public share links — `5.2-share-links.md`
- [x] **Milestone M5 demo**

## M6 — Reports · `sprints/M6-reports/`
- [x] 6.1 Report engine — `6.1-report-engine.md`
- [x] 6.2 Reports UI — `6.2-reports-ui.md`
- [x] 6.3 Exports (CSV/XLSX) — `6.3-exports.md`
- [x] **Milestone M6 demo**

## M7 — Mobile app (PWA) · `sprints/M7-mobile-app/`
- [x] 7.1 PWA: install, icons, service worker, offline — `7.1-pwa-install-offline.md`
- [x] 7.2 Mobile polish & journey tests — `7.2-mobile-polish-and-journeys.md`
- [x] **Milestone M7 demo**

## M8 — Launch · `sprints/M8-launch/`
- [x] 8.1 Audit log — `8.1-audit-log.md`
- [x] 8.2 Quality pass (a11y, responsive, security) — `8.2-quality-pass.md`
- [x] 8.3 Deployment docs & smoke tests — `8.3-deploy.md`
- [x] **Milestone M8 demo**

## Notes
<!-- One line per sprint: "1.1: <note>". Use "BLOCKED: ..." if stuck. UI sprints add "UI-QA: passed (n fixes)". -->
- 0.1: Bumped `@types/node` to ^24 for Vitest 5 peer; fixed mongo URI db-name insert for replica-set URIs (host was being stripped).
- 0.2: shadcn v4 defaults to base-nova (not new-york); registry `form` is empty so added RHF `form.tsx` + `field`; dark primary uses light indigo + dark label for AA. UI-QA: passed (3 fixes).
- M0 demo: e2e/milestones/m0.spec.ts covers desktop badges/cards, dark+axe, mobile drawer (project-scoped skips).
- 1.1: Cached connectDB + 8 models with one_active_stay_per_room partial unique index; Model.init() in setup-db.
- 1.2: DB sessions + proxy + seed; getSessionUser awaits connection() for Cache Components; smoke.spec updated for /→login redirect; test-reset 404 unit-tested.
- 1.3: Dual shell (sidebar/topbar ≥md, AppHeader/tabs/FAB <md); PageHeader visible by default so /design ThemeToggle works on mobile, hidden via `<Page>` on app routes. UI-QA: passed (1 fix).
- 1.4: Zinc tokens (no indigo); single ThemeToggle + More Switch; Phosphor outside ui/; shell matches dashboard-01 inset; logout e2e restores admin storage. UI-QA: passed (4 fixes).
- 1.5: /users T2 (table ≥768, cards+sheet <768); FAB drops data-primary-action when StickyActionBar has one; E2E seed uses SEED_PASSWORD for superadmin. UI-QA: passed (3 fixes).
- M1 demo: e2e/milestones/m1.spec.ts covers desktop redirect/sidebar + staff create/forbidden, mobile admin tabs/logout + staff tabs/no FAB (project-scoped skips).
- 2.1: Floors/rooms CRUD + bulk generator with transactions; archive blocked by active stays; action-guards cover new layout actions.
- 2.2: /layout-manager T2 (accordion+table ≥md, floor chips+ListCards <md); generateRoomNumbers moved to lib/utils/room-numbers.ts; useAction hook added. UI-QA: passed (2 fixes: conflict chip contrast, accordion remount on new floors).
- 2.3: Settings form + setup checklist on Home; timezone validated via DateTimeFormat (Node lists Asia/Calcutta); empty seed via ?empty=1. UI-QA: passed (2 fixes: progress ring ≤32px, collapse tap target).
- M2 demo: e2e/milestones/m2.spec.ts covers empty→Moonlight+First 101–110+maintenance (desktop) and Second-floor bulk via full-height sheet (mobile); assert 3 of 4 done (seed STAFF) not demo's "2 of 4".
- 3.1: Stay lifecycle + unique-index concurrency; PII-free audits; restricted room DTO lists fields explicitly; concurrency test green ×3.
- 3.2: Temp dashboard grid + RoomSheet/check-in 3-step; checkout default bumps past check-in minute; overlays drop blur (solid bg-black/40). UI-QA: passed (4 fixes: checkout race, a11y contrast/labels, mobile next→submit race, auth e2e for new dashboard).
- 3.3: /stays T2 (table≥md, ListCards+search icon <md) + /rooms/[id] timeline; searchStays escaped regex; staff forbidden stays + restricted room history. UI-QA: passed (2 fixes: filter remount key, page-size aria-label).
- M3 demo: e2e/milestones/m3.spec.ts covers 105 lifecycle+capacity, 106→210 move (desktop), 107 drawer check-in + stays card (mobile), staff 101 status-only.
- 4.1: getDashboard ≤4 queries; restricted stays aggregate guestCount only; temp board now uses getDashboardForViewer.
- 4.2: Web dashboard KPIs/toolbar/grid+list/⌘K/auto-refresh; filter state in local+URL; removed RoomGridInteractive. UI-QA: passed (3 fixes: tap targets, kbd contrast, URL race).
- 4.3: Today counts/rows + mobile home (chips, floor segments, tiles, FAB picker); web and app trees are exclusive after mount. Sidebar stays mounted when the breakpoint resolves so the page is not duplicated. UI-QA: passed (3 fixes: tile fit, dark column contrast, guest name scoped to sheet).
- M4 demo: e2e/milestones/m4.spec.ts covers desktop KPIs/Occupied/vikram+Today 103 checkout ≤3, mobile chips/Today/≥6 tiles+FAB→105 ≤3 taps, staff counts-only.
- 5.1: Read-path audit — getDashboardForViewer: guest:read→full else restricted; room sheet: dashboard DTO mode; getRoomPage: toRestrictedRoomView; searchEverythingAction: guests only if guest:read (STAFF select omits guests); listMoveTargetsAction: stay:write→FORBIDDEN; /stays guest:read; /users user:manage; /layout-manager layout:manage. Hardened stays e2e for transient duplicate DOM. UI-QA: passed (1 fix: restricted-pill contrast).
- 5.2: Share links hash-only tokens; /share/[token] restricted board + TV; settings card create/QR/revoke; proxy Referrer-Policy no-referrer on /share/*. UI-QA: passed (0 fixes).
- M5 demo: e2e/milestones/m5.spec.ts covers desktop Front desk TV create/copy/public board/?tv=1/revoke→expired, mobile staff View only + expectNoPii payloads.
- 6.1: Pure occupancy engine + ranges with golden fixture (Mar 2026 Asia/Kolkata); reports service aggregation for occupancy/register/ledger.
- 6.2: Replaced Coming soon with KPIs/charts/register; UI-QA: chart SVGs exempt, SidebarInset min-w-0, table scroll regions keyboard-focusable. UI-QA: passed (4 fixes).
- 6.3: CSV/XLSX export route; proxy lets /api/* enforce JSON 401 instead of login redirect.
- M6 demo: e2e/milestones/m6.spec.ts covers last-month Excel sheets + room-nights match, mobile this-year + export sheet, staff occupancy 200 / guests 403.
- 7.1: Manifest + hand-written SW (static only) + offline page/banner + install entry; sharp added as devDependency for icon generation.
- 7.2: stickyBottomOffset + keyboard-aware StickyActionBar/drawer footer; J1–J6 journeys; mobile-sweep m-* screenshots. UI-QA: passed (3 fixes: tel tap target, More export copy, layout ready selector).
- M7 demo: e2e/milestones/m7.spec.ts covers manifest+SW ready, offline→online, no private cache, J1–J6 on mobile.
- 8.1: Audit T2 table+timeline; listAudit actions[] filter; nav audit ready. UI-QA: passed (1 fix: empty timeline needs activity).
- 8.2: a11y/responsive/security sweeps; Permissions-Policy+HSTS; zod maxes; global-error. CSP skipped (would break next-themes inline). UI-QA: passed (0 visual fixes).
- 8.3: README/DEPLOYMENT/USER_GUIDE; /api/health; create-superadmin; seed production guard; e2e:smoke (not run against live).
- M8 demo: e2e/milestones/m8.spec.ts covers check-in→audit (no PII), security headers+httpOnly cookie, /api/health.
