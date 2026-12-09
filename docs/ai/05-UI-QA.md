# UI QA Checklist (run after EVERY UI sprint)

You can see images. After `npm run verify`, open the screenshots in `e2e/__screenshots__/{desktop,tablet,mobile}/` that this sprint produced, and check each item. Review the **light** screenshots in full. For dark mode, check only the screenshots the sprint names (usually one per page) for readability and borders. Fix the problems, re-run verify, and look again. In PROGRESS.md notes, write "UI-QA: passed (n fixes)".

## A. Automated (helpers in `e2e/helpers/ui-qa.ts`, created in Sprint 1.3)
Call `await runUiQa(page)` in at least one test per page. It asserts:
1. **No horizontal overflow**: `document.documentElement.scrollWidth <= window.innerWidth + 1`.
2. **Tap targets (mobile project only)**: every visible `button, a[href], [role=button], input, select` is ≥ 40×40 CSS px. Exempt: inline text links inside paragraphs (mark them with `data-qa-inline`), and `[role=checkbox]`, `[role=radio]`, `[role=switch]`. Those must sit inside a clickable `<label>` row at least 44px tall, which is a design rule but not auto-checked. This is why mobile buttons and inputs are `h-11` (see 02-DESIGN §9.6).
3. **App-mode anatomy (mobile project)**: `[data-testid=app-header]` and `[data-testid=bottom-tab-bar]` are visible; the desktop sidebar is not. On pages without the tab bar (login, share, offline) pass `{ shell: false }`.
4. **Web-mode anatomy (desktop project)**: the sidebar is visible; `bottom-tab-bar` is not.
5. **Inputs ≥16px font on mobile** (prevents iOS zoom): computed `font-size` of inputs, selects and textareas ≥ 16px.
6. **One primary action**: at most one visible element with `data-primary-action` (not counting elements inside open dialogs).
7. axe: no serious or critical violations (`expectNoA11yViolations`).
8. **No gradients or blur**: no visible element has a computed `background-image` containing `gradient`, and none has `backdrop-filter` other than `none`.

## B. Visual review (with your eyes, on the screenshots)
**Alignment & spacing**
- [ ] Section edges line up: the page title, toolbar and first card share the same left edge.
- [ ] Spacing uses the scale (4/8/12/16/24/32px); no odd 5/7/13px gaps.
- [ ] Cards in the same row have equal heights; the grid has no ragged gaps.
- [ ] Icons are 16px inline and 20px in nav/tab bar, vertically centred with their text.

**Typography**
- [ ] Only the type scale is used: 12/14/16/20/24/30px. Headings `tracking-tight`.
- [ ] No text is truncated without an ellipsis plus a tooltip or title; no text overlaps.
- [ ] Numbers use `tabular-nums`; room numbers are mono.

**Colour & state**
- [ ] Status colours appear only for status. Everything else is neutral (zinc), and primary buttons are near-black.
- [ ] It looks like the shadcn `dashboard-01` block: plain white cards with thin borders, no gradients, glows or blur, and calm, professional typography.
- [ ] Hover (desktop) and pressed (mobile) states exist for every clickable thing.

**Mobile app feel (390px)**
- [ ] It looks like an app: AppHeader on top, tab bar at the bottom, content in between; no website footer and no sidebar.
- [ ] The primary action is reachable by thumb (bottom third of the screen).
- [ ] Bottom sheets have a grab handle, rounded top corners (`rounded-t-2xl`) and safe-area padding.
- [ ] Content isn't hidden behind the tab bar or sticky action bar (bottom padding = bar height + safe area).

**Desktop website feel (1440px)**
- [ ] Content max width is 1600px and centred; no stretched 3000px lines of text (forms max-w-2xl).
- [ ] Tables have comfortable row height (44–52px) and sticky headers when long.

**Empty / loading / error**
- [ ] Every list has an empty state with the copy from 04-PRODUCT §9.
- [ ] Skeletons match the shape of the real content.


## C. Anti-AI-template checklist (strict: any "yes" is a defect to fix)
A product designer should never be able to say "this looks AI-generated". Check every screenshot:
- [ ] Any gradient, glow, blur, glass effect, or coloured shadow? (Automated A.8 catches CSS; also look at charts and images.)
- [ ] Icons sitting in coloured circles or rounded tiles on cards or KPIs? (Only the logo mark may have a background.)
- [ ] Sparkle, magic-wand, rocket, or "AI" icons, or emoji, anywhere?
- [ ] More than one accent colour, or colour used for decoration rather than status/destructive meaning?
- [ ] Badge overload: more than one badge per card/row, or badges used for plain information?
- [ ] Marketing-style UI inside the app: big centred hero headings, taglines, "Welcome back! 👋", decorative illustrations, blobs, or patterns?
- [ ] Filler or vague copy ("Lorem", "Seamlessly manage…", "Unlock insights", "Supercharge") instead of the copy deck in 04-PRODUCT §9?
- [ ] Inconsistent radii (mixing `rounded-2xl`/`rounded-3xl` cards with `rounded-md`), or radius bigger than 02-DESIGN §11?
- [ ] Mixed icon styles (Lucide and Phosphor side by side, filled and outline mixed outside active nav)?
- [ ] Everything centred? (App screens are left-aligned; only empty states and login are centred.)
- [ ] Card soup: cards inside cards, or every element wrapped in its own bordered box?
- [ ] Heavy font weights everywhere? (Use `font-semibold` only for titles and key numbers; body text uses `font-normal`, labels `font-medium`.)
- [ ] Fake data that looks fake (perfect round numbers, "John Doe")? Use the seed data.

Automate what you can. Add to `runUiQa`:
- **A.9:** no element whose `src` or `href` is an image of type gif/webp/png larger than 200px **inside `/app` routes** (decorative images); exempt the PWA icons and QR codes.
- **A.10:** every `svg` icon inside `main` with a width over 32px fails, unless it sits in an empty state (`[data-empty-state]`) or a chart surface (`[data-slot=chart]`).
