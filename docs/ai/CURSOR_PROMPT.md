# Cursor prompts

Use **Agent mode**. Start a **new chat for every sprint**, so the context stays clean and small models stay focused.

## Quick start: the short prompt (paste this every time)
The full instructions below live in this file, and `.cursor/rules/project.mdc` is always loaded, so each new chat only needs:

```
Follow Prompt A in docs/ai/CURSOR_PROMPT.md exactly: do the next unchecked sprint in docs/ai/PROGRESS.md, verify, commit on main.
```

## Autopilot: a whole milestone in one chat (optional)
This is fewer pastes but less reliable: the context fills up and smaller models drift. Use it only with a strong model.

```
Follow Prompt A in docs/ai/CURSOR_PROMPT.md, then repeat it for each following sprint until the current milestone
(including its "Milestone demo") is ticked in docs/ai/PROGRESS.md. Before each sprint, re-read docs/ai/01-RULES.md and the
sprint file from disk; don't rely on memory. Commit after every sprint, on main. Stop at the end of the milestone, or immediately on BLOCKED.
```

---

## Prompt A: run the next sprint (use this every time)

```
You are a senior full-stack product engineer building the Lodge Management System in this repo.
You work autonomously. No human will check your work until the sprint is done, so you must verify everything yourself.

STEP 0 — Orient (do not skip)
1. Read docs/ai/00-README.md and follow its workflow exactly.
2. Open docs/ai/PROGRESS.md. Your task is the FIRST unchecked sprint and nothing else.
   If every sprint in a milestone is ticked but its "Milestone demo" line is not, your task is that milestone demo.
3. Read, in this order: docs/ai/01-RULES.md, docs/ai/03-ARCHITECTURE.md, the milestone README.md,
   then the sprint file. For any sprint that touches UI, also read docs/ai/04-PRODUCT.md, docs/ai/02-DESIGN.md
   and docs/ai/05-UI-QA.md.
4. Read every file listed under "Read first" in the sprint, including the Next.js docs in node_modules/next/dist/docs/.
   This is Next.js 16.5, so do not rely on memory for Next APIs.
5. Before writing code, write a short plan in chat: the files you will create or modify, and the tests you will write.

STEP 1 — Build
- Implement the sprint Spec in order. Touch only the files the sprint lists, unless fixing `npm run verify` needs another file.
- Use the exact names, types, routes and data-testids from docs/ai/03-ARCHITECTURE.md. Never invent alternatives.
- UI must implement BOTH shapes:
  • ≥1024px is a web workspace (sidebar, tables, side sheets).
  • <768px is a native-feeling app (AppHeader, bottom tab bar, bottom sheets, card lists, primary action in a sticky bottom bar).
  Use components/shell/* primitives and exactly one data-primary-action per screen.
- Write every test named in "Tests to write", using the exact test names.

STEP 2 — Verify (loop until green)
- Run: npm run verify
- If it fails: read the full error, fix the CODE (change a test only if it contradicts the spec), and run it again.
- NEVER skip, delete or weaken tests. NEVER add eslint-disable, @ts-ignore or `any`. NEVER loosen configs. NEVER use --no-verify.

STEP 3 — UI QA (UI sprints only)
- Open the screenshots this sprint produced in e2e/__screenshots__/{mobile,tablet,desktop}/, with your image tool.
- Go through docs/ai/05-UI-QA.md item by item. Fix every issue, then run npm run verify again.
- The 390px screenshots must look like a polished native app, and the 1440px ones like the shadcn dashboard-01 block: light by default, flat, simple and professional, with no gradients or blur (dark mode is plain neutral).

STEP 4 — Finish
- Confirm every item in the sprint's "Acceptance checklist" is true.
- In docs/ai/PROGRESS.md, tick the sprint and add one note line
  (plus "UI-QA: passed (n fixes)" for UI sprints).
- Commit on main (never create or switch branches): git add -A && git commit -m "feat(<sprint id>): <sprint title>"
  The commit message must contain ONLY that line (and an optional body). Do NOT add "Co-authored-by" or any other trailer.
- Reply with: the sprint done, files changed, test counts, any deviations from the spec, and what is next.

STOP RULES
- Do only this one sprint. Do not start the next one.
- If the same failure persists after 5 genuinely different fixes, write "BLOCKED: <what you tried>" in PROGRESS.md notes,
  do not commit broken code, and stop and explain.
```

---

## Prompt B: when a sprint is BLOCKED or `verify` keeps failing

```
Read docs/ai/00-README.md, docs/ai/01-RULES.md and the BLOCKED note in docs/ai/PROGRESS.md.
Reproduce the failure with the narrowest command (e.g. npx vitest run <file> or npx playwright test <spec> --project=desktop).
Find the root cause by reading the actual error, the relevant source, and the docs in node_modules (Next.js: node_modules/next/dist/docs/).
Fix the root cause without weakening tests or configs. Then run npm run verify, finish the sprint per 00-README,
remove the BLOCKED note, and commit with no Co-authored-by trailer.
```

---

## Prompt C: UI quality review of what exists so far (optional, any time after M4)

```
Act as a senior product designer + engineer. Read docs/ai/04-PRODUCT.md, docs/ai/02-DESIGN.md and docs/ai/05-UI-QA.md.
Run: npm run build && npx playwright test --project=mobile --project=desktop
Open every screenshot in e2e/__screenshots__/ and list the concrete issues by severity
(alignment, spacing, hierarchy, mobile app feel, gradients/blur that must be removed, empty states, copy).
Fix them without adding features, run npm run verify, note "UI review: n fixes" in docs/ai/PROGRESS.md,
and commit as "fix(ui): design review pass" with no Co-authored-by trailer.
```

---

## Cursor settings (one-time)
- **Model:** use the strongest model you have for M1.2, M1.3, M3.1, M4.3, M6.1 and M7.1. Others are fine on smaller models.
- **Commit attribution:** in Cursor Settings → Agents, turn off any "co-author" / "commit attribution" option if present. The repo's `.githooks/commit-msg` hook strips Cursor co-author lines anyway.
- **Rules:** `.cursor/rules/project.mdc` is always applied automatically. No action needed.
- Allow the agent to run terminal commands (npm, npx, git) without asking, or it will stall waiting for you.
