# Design System & UX Rules

Goal: **simple, calm, professional**, in the style of Linear and the Vercel dashboard, crossed with a hotel PMS room board. A front-desk person should understand the screen in 2 seconds.

## 1. Foundations
- **Font:** Geist Sans for UI, Geist Mono for room numbers and figures (`font-mono tabular-nums`). Already loaded in `app/layout.tsx`. Set `--font-sans` and use it on `body`; remove the Arial fallback.
- **Base palette:** shadcn `zinc` neutrals. **Accent / primary:** indigo (`--primary` ≈ `oklch(0.51 0.23 277)` light, `oklch(0.62 0.2 277)` dark).
- **Radius:** `--radius: 0.75rem`. Cards `rounded-xl`, inputs and buttons `rounded-lg`, pills `rounded-full`.
- **Borders over shadows:** cards use `border bg-card` with at most `shadow-xs`. Popovers and dialogs use `shadow-lg`.
- **Spacing:** page padding `p-4 md:p-6 lg:p-8`; section gap `gap-6`; card padding `p-4`/`p-5`. Content max width `max-w-[1600px] mx-auto`.
- **Dark mode:** supported everywhere via `next-themes` (`attribute="class"`, default `system`). Every colour must come from tokens; never hard-code `bg-white` or `text-black`.
- **Motion:** 150–200 ms `ease-out` for hover and press; dialogs and sheets use shadcn defaults. Wrap custom animation in `motion-safe:`.

## 2. Status tokens (add to `app/globals.css` in Sprint 0.2)
| Status | Label | Token | Light | Dark | Icon (lucide) |
|---|---|---|---|---|---|
| AVAILABLE | Available | `--status-available` | emerald-500 `oklch(0.70 0.17 162)` | `oklch(0.70 0.15 162)` | `CircleCheck` |
| OCCUPIED | Occupied | `--status-occupied` | rose-500 `oklch(0.65 0.22 16)` | `oklch(0.68 0.19 16)` | `BedDouble` |
| DUE_OUT | Due out | `--status-due` | amber-500 `oklch(0.77 0.16 70)` | `oklch(0.80 0.15 75)` | `Clock` |
| MAINTENANCE | Maintenance | `--status-maintenance` | slate-400 `oklch(0.70 0.02 257)` | `oklch(0.55 0.02 257)` | `Wrench` |

Expose them as Tailwind colours through `@theme inline { --color-status-available: var(--status-available); ... }`, so classes like `bg-status-available/10 text-status-available border-status-available/30` work.
**Rule:** status is never shown by colour alone. It always appears with the icon **and** the text label (or an `aria-label` / `sr-only` label on compact cards).
The single source for label, icon and token per status is `STATUS_META` in `components/dashboard/status-meta.ts`. Every component reads from it.

## 3. Key components
### RoomCard (dashboard grid)
```
┌────────────────────────┐   ← 4px left border in the status colour; bg-status-x/5 tint
│ 101           ● Occupied│   ← room number: text-xl font-semibold font-mono; StatusBadge (sm)
│ Double · 2/2 👤         │   ← type · guestCount/capacity, text-muted-foreground text-sm
│ Aarav S. · out 12 Dec   │   ← ADMIN only: primary guest first name + last initial, expected out date
└────────────────────────┘
```
- The whole card is a `<button>` with `aria-label="Room 101, Occupied, 2 of 2 guests"`. Hover: `-translate-y-0.5` + border darkens. Focus: `ring-2 ring-ring ring-offset-2`.
- Minimum touch target 44px. Card min height 96px.
- Restricted mode (STAFF/public): line 3 shows `Until 12 Dec` only (no names), or nothing when available.

### StatusBadge
`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-xs font-medium` + status tint + icon `size-3.5`.

### KPI cards (dashboard top row)
6 cards: Total rooms · Available · Occupied · Due out today · Occupancy % · Guests in-house. Layout `grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3`. Each card has a label (`text-sm text-muted-foreground`), a value (`text-3xl font-semibold tabular-nums`) and a small status icon in a tinted circle. Occupancy % has a thin progress bar underneath.

### Floor section
Header row: floor name (`text-lg font-semibold`), a `Level N` muted badge and a mini summary on the right ("8 available · 3 occupied"). Grid: `grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 2xl:grid-cols-8 gap-3`.

### Room detail: Sheet (≥768px) / Drawer (<768px)
Use one `ResponsiveSheet` component (`components/shell/responsive-sheet.tsx`) that switches between them with a `useMediaQuery("(min-width: 768px)")` hook.
Content order: header (room number, type, floor, StatusBadge) → stay card (dates, nights, guests list with primary star) → actions (primary button full width + secondary buttons) → small "View history" link.

### Check-in dialog (3 steps with a stepper on top: Guests → Stay dates → Review)
- Guests: repeatable `GuestFields` card. The first guest is primary by default; a radio chooses the primary guest. "+ Add guest" is disabled at capacity, with a tooltip "Room capacity is N".
- Dates: check-in defaults to now (editable); expected check-out uses a date picker plus the lodge checkout time, with quick chips "1 night", "2 nights", "3 nights", "1 week".
- Review: summary list → "Confirm check-in" primary button.
- On mobile the dialog becomes a full-height drawer.

### Page header (every page)
`PageHeader({ title, description?, actions? })`: title `text-2xl font-semibold tracking-tight`, description muted, actions aligned right (stacked under the title on mobile).

### Empty / loading / error states
- `EmptyState({ icon, title, description, action? })`: centered, dashed border card.
- Loading: shadcn `Skeleton` shaped like the real content (KPI skeleton row, room-card skeleton grid). No bare spinners for page loads.
- `ErrorState` plus `error.tsx` files: a friendly message and a "Try again" button that calls `reset()`.

## 4. Layout shell
Two shells, chosen by CSS breakpoint: **web mode** (§10) and **app mode** (§9). Nav groups and tabs are defined in 04-PRODUCT §5. Icons: Dashboard/Home `LayoutDashboard`, Stays `Users`, Reports `ChartColumn`, Layout `Building2`, Users `UserCog`, Audit `ScrollText`, Settings `Settings`, More `Ellipsis`, Check-in FAB `Plus`.
Nav items the user has no permission for are **not rendered** (and the pages still deny access on the server).

## 5. Copy & formatting
- Dates: `12 Dec 2026`; date-time: `12 Dec 2026, 11:00 AM`; relative times for "Last updated 20s ago". All in the lodge timezone.
- Numbers: `tabular-nums`; percentages with 1 decimal (`13.8%`).
- Toasts: success = past tense ("Checked in 2 guests to room 101"); error = the AppError message.
- Destructive confirmations: title "Check out room 101?", description of the consequence, buttons "Cancel" / "Check out".

## 6. Accessibility checklist (enforced by axe in E2E)
- Every input has a visible `<Label>`. Errors are linked with `aria-describedby` (shadcn `FormMessage` does this).
- Colour contrast ≥ 4.5:1 for text. Status text on a tinted background uses the darker shade (e.g. `text-emerald-700 dark:text-emerald-400`) if the token fails contrast. Adjust the tokens, not the rule.
- Keyboard: every action is reachable with Tab; dialogs trap focus; Esc closes them; ⌘K/Ctrl+K opens the command palette.
- `prefers-reduced-motion` is respected.

## 7. Public share board (`/share/[token]`)
Kiosk style: lodge name plus a live clock in the header; big KPI numbers; floors as large room tiles (number + status only). `?tv=1` hides the header chrome, uses bigger type (`text-2xl` room numbers) and auto-scrolls floors if they overflow. Includes `noindex`. Refreshes every 30 s.

## 8. Inspiration references (for the agent's mental model; do not copy)
Linear (density, typography), Vercel dashboard (cards, borders, empty states), shadcn "dashboard-01" block (shell), the Cloudbeds/Mews housekeeping room grid (status tiles).


## 9. App mode (<768px): the phone must feel like a native app
### 9.1 Frame
```
┌──────────── 390 ────────────┐
│░░░░ safe-area-inset-top ░░░░│
│ Sunrise Lodge          (AV) │ ← AppHeader 56px, sticky, bg-background/80 backdrop-blur, border-b on scroll
│ Home                        │ ← large title (text-[30px] font-semibold) on root tabs only; collapses into the header on scroll
├─────────────────────────────┤
│ [30 rooms][25 free][4 occ]→ │ ← horizontal-scroll chips (snap-x, no scrollbar)
│ ┌ Today ──────────────────┐ │
│ │ ● Due out  103 · Priya N│ │
│ └─────────────────────────┘ │
│ [All][1st][2nd][3rd]        │ ← sticky segmented control (top = header height)
│ ┌───┐┌───┐┌───┐             │
│ │101││102││103│  3-col tiles│
│ └───┘└───┘└───┘             │
│            …                │ ← content padding-bottom = 64px + safe-area + 16px
├─────────────────────────────┤
│ ⌂Home  👥Stays (＋) 📊Reports ⋯More │ ← BottomTabBar 64px + safe-area-inset-bottom
│░░░░ safe-area-inset-bottom ░│
└─────────────────────────────┘
```
### 9.2 AppHeader (`components/shell/app-header.tsx`, `data-testid="app-header"`)
- Props: `{ title: string; largeTitle?: boolean; back?: { href: string; label?: string }; actions?: ReactNode }`.
- Left: a back chevron (`ChevronLeft`, 44×44 hit area, `aria-label="Back"`) **or** the lodge name in small muted text above the large title. Right: up to 2 icon buttons (44×44), e.g. search, export, avatar.
- `padding-top: env(safe-area-inset-top)`. Height 56px + inset. Becomes opaque with `border-b` after 8px of scroll (IntersectionObserver sentinel).

### 9.3 BottomTabBar (`components/shell/bottom-tab-bar.tsx`, `data-testid="bottom-tab-bar"`)
- `fixed inset-x-0 bottom-0 z-40 md:hidden`, `bg-background/90 backdrop-blur-lg border-t`, `padding-bottom: env(safe-area-inset-bottom)`.
- Tabs: icon (20px) above the label (`text-[11px] font-medium`). Active tab: primary colour with a pill `bg-primary/10` behind the icon (h-7 w-14 rounded-full). Each tab is ≥ 48px tall, full width / N. `data-testid="bottom-tab-<name>"`; `aria-current="page"` when active.
- **Centre FAB** (ADMIN+ only): a 56px circle, `bg-primary text-primary-foreground shadow-lg`, raised 16px above the bar (`-translate-y-4`), `Plus` icon 24px, `aria-label="Check in guest"`, `data-testid="fab-check-in"`. It opens the "Pick a room" sheet (built in 4.3; until then it links to `/dashboard?status=AVAILABLE`).
- Hidden when the on-screen keyboard is open (`visualViewport.height < window.innerHeight * 0.75`), so it never covers inputs.

### 9.4 StickyActionBar (`components/shell/sticky-action-bar.tsx`)
For forms and detail pages: `fixed inset-x-0 bottom-0` (above the tab bar if it is present, i.e. `bottom: calc(64px + env(safe-area-inset-bottom))`, otherwise just the safe area), `bg-background/95 backdrop-blur border-t p-3`. The primary button is full width (`h-12 text-base`); a secondary button (if any) sits to its left at 1/3 width. On ≥768px it renders inline (a normal footer, right-aligned).

### 9.5 Bottom sheets
All overlays in app mode use the shadcn Drawer: `rounded-t-2xl`, a grab handle, `max-h-[92dvh]`, scrollable body, footer = StickyActionBar style, `padding-bottom: env(safe-area-inset-bottom)`. Multi-step forms use a full-height drawer (`h-[96dvh]`) with "Step 1 of 3" and a thin progress bar in the header.

### 9.6 Touch & input rules
- Buttons in app mode: `h-11` (44px) minimum; icon buttons `size-11`. Inputs and selects: `h-11 text-base` (16px, which prevents iOS zoom). Implement this once in the shadcn `button` and `input` variants with responsive classes (`h-11 md:h-9`, `text-base md:text-sm`).
- Press feedback: `active:scale-[0.98] active:opacity-90 transition-transform`. No hover-only affordances (anything revealed on hover must also be visible or reachable on touch).
- `touch-action: manipulation` on `body`; `overscroll-behavior-y: contain` on scroll containers inside sheets.
- Lists are **cards**, not tables: `ListCard` (`components/shell/list-card.tsx`): rounded-xl border p-4, a title row (primary text + right meta), a secondary row (muted), and an optional trailing chevron when it navigates.
- Horizontal chip rows: `flex gap-2 overflow-x-auto snap-x no-scrollbar -mx-4 px-4`.
- Use the native pickers on mobile: `type="date"`, `type="time"`, `inputMode="tel"` for phone, `inputMode="numeric"` for age, and `autoComplete` attributes (`name`, `tel`, `email`, `street-address`).

### 9.7 Mobile room tile (Home board)
A 3-column grid (`grid-cols-3 gap-2`), each tile `aspect-[4/3] rounded-xl border-l-4 p-2`: the room number (`text-lg font-semibold font-mono`) top-left, a status dot + short label (`Free` / `Occupied` / `Due out` / `Repair`) bottom-left, and the guest count (`2/3`) top-right. The whole tile is a button that opens the room bottom sheet.

### 9.8 Motion
Sheets: 250 ms `cubic-bezier(0.32,0.72,0,1)` (vaul default). Tab switch: no page animation (instant). Large-title collapse: 150 ms. Reduced motion: none.

## 10. Web mode (≥1024px; tablet 768–1023 = sidebar collapsed to icons)
```
┌──────────── 1440 ──────────────────────────────────────────────┐
│ ▣ Sunrise Lodge │ Dashboard                [⌘K Search] Updated 12s ⟳ │ ← Topbar 56px
│ Overview        ├──────────────────────────────────────────────┤
│  ▸ Dashboard    │ Dashboard                       [+ Check in] │ ← PageHeader: title + ONE primary action
│ Front desk      │ Sunrise Lodge · Tuesday, 8 Dec 2026          │
│  ▸ Stays        │ [Total][Avail][Occ][Due][Occ %][Guests]      │ ← KPI row, 6 equal cards
│ Insights        │ ┌Today──────────────┐                        │
│  ▸ Reports      │ │Overdue · Due · In │                        │
│ Setup           │ └───────────────────┘                        │
│  ▸ Layout …     │ [Search…][All|Avail|Occ|Due|Maint][Floor ▾][▦|☰] │ ← sticky toolbar
│                 │ First · Level 1           8 available · 2 occ │
│ (AV) Asha Admin │ [101][102][103][104][105][106][107][108]     │ ← 8-col grid at 1440
└─────────────────┴──────────────────────────────────────────────┘
```
- Sidebar 256px (icon-collapsed 56px), Topbar 56px sticky, content `max-w-[1600px] mx-auto px-8 py-6`.
- Overlays: Sheet from the right (`sm:max-w-lg`) for room details; centred Dialog (`max-w-2xl`) for forms/wizards.
- Tables: shadcn Table, row height 48px, sticky header, right-aligned numbers, a row hover `bg-muted/50`, and row actions in a `⋯` menu at the end.
- Keyboard: ⌘K palette, `/` focuses search, Esc closes overlays.

## 11. Scales (use only these)
- **Type:** 12 (`text-xs`), 14 (`text-sm`), 16 (`text-base`), 20 (`text-xl`), 24 (`text-2xl`), 30 (`text-3xl`). Body 14 on desktop, 16 on mobile.
- **Spacing:** 4, 8, 12, 16, 24, 32, 48px (`1,2,3,4,6,8,12`).
- **Radius:** 8 (inputs/buttons `rounded-lg`), 12 (cards `rounded-xl`), 16 (sheets `rounded-2xl`), full (pills).
- **Elevation:** 0 (cards: border only) · 1 `shadow-xs` (sticky bars) · 2 `shadow-lg` (popovers, dialogs, FAB).
- **Z-index:** content 0 · sticky toolbar 10 · header 30 · tab bar 40 · overlays 50 (shadcn default).

## 12. PWA visual identity
App icon: a white `Hotel`-style glyph on an indigo rounded square (maskable safe zone 80%). `theme_color` light `#ffffff` / dark `#09090b`; `background_color` `#ffffff`. Splash = background colour + icon (the browser generates it from the manifest).
