# Product Spec: how this product should feel

> Written from the viewpoint of a senior product engineer. Every UI sprint must read this. When a sprint is vague, decide using the principles here.

## 1. What we are building, in one sentence
A calm, fast **room board** for a small lodge. You can see at a glance which rooms are free, check a guest in from your phone in under a minute, and get the month-end occupancy report in one click.

## 2. Product principles (in priority order)
1. **Status at a glance.** The room board is the product. Room state must be readable in 2 seconds, from a phone or from across the room on a wall screen.
2. **One primary action per screen.** It is obvious what to do next. Desktop: the top-right button in the PageHeader. Mobile: a sticky bottom action bar or the centre FAB.
3. **Phone is an app, desktop is a workspace.** The same features appear in two native-feeling shapes (see 02-DESIGN §9–§10), not one squeezed layout.
4. **Speed over features.** Fewer fields, smart defaults (check-in = now, check-out = tomorrow at checkout time, ID type remembered), and no confirmation for safe actions.
5. **Privacy by construction.** Guest data never reaches people who shouldn't see it (01-RULES §4).
6. **Forgiving.** Mistakes are reversible: cancel a stay, move a room, edit a guest. Only check-out and archive ask for confirmation.
7. **Quiet visual design.** Light mode by default (a simple dark toggle exists), white surfaces, zinc neutrals, near-black primary buttons, no gradients. Status colours are used only for status. The reference is shadcn `dashboard-01`.

## 3. Personas & jobs
| Persona | Device | Top jobs (in order) |
|---|---|---|
| **Owner / Admin** | Desktop at the counter + phone | Check in walk-ins · check out departures · see today's departures · month-end export · set up rooms · invite staff |
| **Front-desk staff** (STAFF role) | Phone (installed app) | "Is room X free?" · how many rooms are free · when the occupied room frees up |
| **Wall screen** (public share link) | TV / tablet in kiosk mode | Show live availability to whoever looks |

## 4. North-star journeys (each becomes an E2E test with a step count)
| # | Journey | Target | Path (mobile) | Path (desktop) |
|---|---|---|---|---|
| J1 | Walk-in check-in | ≤3 taps to the form, ≤60 s total | Home → FAB ＋ → pick room → form | Dashboard → click available room → "Check in guest" |
| J2 | "Is room 203 free?" | 0 taps, ≤2 s | Visible on Home: status chips + tiles in the first screen | Visible on the dashboard grid |
| J3 | Check out today's departure | ≤3 taps | Home → Today strip "Due out" item → "Check out" → confirm | Dashboard → Today panel row → Check out → confirm |
| J4 | Month-end export | ≤4 clicks from anywhere | Reports tab → "Last month" → Export → Excel | Sidebar Reports → Last month → Export ▾ → Excel |
| J5 | First-time setup | ≤5 min to a usable board | Setup checklist → profile → bulk add rooms → done | same |
| J6 | Share board with staff | ≤4 clicks | More → Settings → Share links → Create → Copy | Settings → Create link → Copy |

## 5. Information architecture
### Web mode (≥1024px): sidebar groups
- **Overview**: Dashboard
- **Front desk**: Stays (ADMIN+)
- **Insights**: Reports
- **Setup**: Layout · Users · Settings · Audit log (ADMIN+)
- Footer: user menu (profile, install app, log out). The theme toggle is an icon button in the topbar.

### App mode (<768px): bottom tab bar
| Role | Tabs |
|---|---|
| SUPER_ADMIN / ADMIN | **Home** · **Stays** · **＋ (Check-in FAB)** · **Reports** · **More** |
| STAFF | **Home** · **Reports** · **More** |

**More** is a full page (`/more`) with grouped list rows: Setup (Layout, Users, Settings, Audit log; ADMIN+), App (Dark mode switch, Install app, Help), Account (name/role card, Log out).

### Routes
`/dashboard` (Home) · `/stays` · `/rooms/[id]` · `/reports` · `/layout-manager` · `/users` · `/settings` · `/audit` · `/more` · `/login` · `/share/[token]` · `/offline`

## 6. Page templates (every page uses exactly one)
| Template | Used by | Web anatomy | App anatomy |
|---|---|---|---|
| **T1 Board** | Dashboard, Share board | PageHeader → KPI row → Today panel → sticky toolbar → floor sections (grid) | AppHeader (large title) → KPI chips (h-scroll) → Today strip → sticky floor segmented control + status chips → 3-col tiles |
| **T2 List + detail** | Stays, Users, Audit, Layout | PageHeader + primary action → toolbar (search, filters) → data table → side Sheet for detail | AppHeader + search icon → filter chips (h-scroll) → card list → bottom-sheet or child page for detail; primary action in the sticky bar or FAB |
| **T3 Form / wizard** | Check-in, onboarding, settings, dialogs | Centered Dialog (max-w-2xl) or Sheet; stepper on top; footer buttons right-aligned | Full-height bottom sheet; stepper as "Step 1 of 3" + progress bar; **sticky footer action bar** with the primary button full-width |
| **T4 Report** | Reports | PageHeader + Export ▾ → range presets → KPI row → chart → 2-col breakdowns → table | AppHeader + export icon → preset chips (h-scroll) → KPI 2×N grid → chart (full-bleed) → stacked sections |
| **T5 Detail page** | Room detail | Breadcrumb → 2 columns (summary + actions / history) | AppHeader with back chevron → summary card → actions in the sticky bar → history list |

## 7. Today panel (front desk's to-do list) — on Home for ADMIN+
Three groups, in order: **Overdue** (expected check-out date before today, red-amber), **Due out today** (amber), **Arrived today** (neutral). Each row: room number, primary guest name, guest count, time, and a one-tap "Check out" button (Overdue/Due out). Collapsed to counts when empty ("No departures today 🎉" is **not** allowed. Use "No departures today", no emoji).
STAFF sees counts only ("2 rooms due out today"), never names.

## 8. First-run experience (Setup checklist)
Shown on Home for ADMIN+ while setup is incomplete (or until dismissed after completion):
1. Lodge profile (name, timezone, checkout time). Done when the settings name ≠ default.
2. Floors & rooms. Done when ≥1 room exists.
3. Invite staff. Done when ≥1 STAFF user exists (skippable).
4. Share a live board. Done when ≥1 share link exists (skippable).
A progress ring with "2 of 4 done", a card per step with a CTA button, and "Skip" for the optional ones. When there are 0 rooms, the board area shows the checklist instead of an empty grid.

## 9. Copy deck (voice: plain, friendly, short; sentence case; no exclamation marks except success toasts)
| Situation | Copy |
|---|---|
| Empty board (no rooms) | "Let's set up your lodge" / "Add floors and rooms to start tracking occupancy." |
| No stays | "No guests in-house right now" |
| Filter no results | "No rooms match your filters" + "Clear filters" |
| Check-in success | "Checked in 2 guests to room 101" |
| Check-out success | "Room 101 is now available" |
| Conflict | "Room 101 was just taken by someone else. Pick another room." |
| Offline | "You're offline" / "Room data needs a connection. We'll reload when you're back." |
| Forbidden | "You don't have access to this page" |
| Generic error | "Something went wrong" / "Please try again. If it keeps happening, refresh the page." |

## 10. Quality bar (what "beautiful" means here, concretely)
- Alignment: everything sits on a **4px grid**; each section has **one left edge**; cards in a row have **equal heights**; numbers are right-aligned in tables and use `tabular-nums`.
- Hierarchy: at most **3 text sizes per card**; one bold element per card (the room number or the KPI value).
- Density: the desktop board shows ≥ 24 room tiles above the fold at 1440×900; the mobile Home shows the KPI chips, the Today strip and ≥ 6 tiles on a 390×844 screen.
- Motion: purposeful and fast (150–250 ms); sheets slide, cards press. Nothing bounces.
- Every screen passes `docs/ai/05-UI-QA.md`.
