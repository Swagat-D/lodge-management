# AI Build Guide — Lodge Management System

You are an AI coding agent building this project **one sprint at a time**. A human will not check your work between sprints. Your work counts only when `npm run verify` passes.

## Files you must know
| File | Purpose |
|---|---|
| `docs/PLAN.md` | The product plan (what we build and why). Read once. |
| `docs/ai/01-RULES.md` | Hard rules. **Read before EVERY sprint.** |
| `docs/ai/02-DESIGN.md` | UI/UX system. Read before any sprint that touches UI. |
| `docs/ai/03-ARCHITECTURE.md` | Shared types, folder map, data model, test conventions. The single source of truth for names. |
| `docs/ai/04-PRODUCT.md` | Product spec: personas, journeys, information architecture, page templates, copy. Read before any UI sprint. |
| `docs/ai/05-UI-QA.md` | UI quality checklist to run on screenshots after every UI sprint. |
| `docs/ai/PROGRESS.md` | Sprint checklist. Tells you which sprint is next. |
| `docs/ai/sprints/M<n>-<name>/README.md` | Milestone overview: goal, demo script, exit criteria. |
| `docs/ai/sprints/M<n>-<name>/<n>.<m>-<name>.md` | One file per sprint. Your task instructions. |

## How to run a sprint (follow exactly)
1. Open `docs/ai/PROGRESS.md` and find the **first unchecked** sprint. Do only that sprint.
2. Read `01-RULES.md`, `03-ARCHITECTURE.md`, the milestone's `README.md` and the sprint file. If the sprint touches UI, also read `02-DESIGN.md` and `04-PRODUCT.md`.
3. Read every file listed under **"Read first"** in the sprint.
4. Implement the **Spec** in order. Create or modify only the files listed in it, unless a fix for `verify` needs another file.
5. Write every test listed under **"Tests to write"**. Use the exact test names.
6. Run `npm run verify`. If it fails, read the error, fix the **code** (not the test, unless the test contradicts the spec), and run it again. Repeat until it exits 0.
7. For UI sprints: run the `05-UI-QA.md` checklist. Open the screenshots in `e2e/__screenshots__/` (390px app mode, 768px, 1440px web mode; light first, plus the dark snapshots the sprint lists) and fix everything that fails. The phone view must look and behave like a native app, not a shrunken website.
8. Go through the sprint's **Acceptance checklist**. Every item must be true.
9. In `PROGRESS.md`, tick the sprint (`- [x]`) and add one line of notes: anything surprising or any deviation from the spec, with the reason.
10. Commit **on `main`** (never create branches): `git add -A && git commit -m "feat(Mx.y): <sprint title>"`. The message is **only** the conventional-commit line plus an optional body. **Never add `Co-authored-by:` or any other trailer.** The `.githooks/commit-msg` hook strips Cursor trailers anyway; do not bypass it with `--no-verify`.
11. **If this was the last sprint of a milestone:** turn the milestone README's "Demo script" into `e2e/milestones/m<n>.spec.ts`, run `npm run verify`, tick the milestone line in PROGRESS.md, and commit `test(M<n>): milestone demo`.

## If you are stuck
- If an error mentions a Next.js API, search `node_modules/next/dist/docs/` for that API name (`grep -rl "<name>" node_modules/next/dist/docs/`) and read the matching file. This Next.js version (16.5) differs from your training data.
- If a library API doesn't match what you expected, read `node_modules/<pkg>/README.md` or its `.d.ts` types.
- If after 5 serious attempts something still can't pass, write a `BLOCKED:` note in `PROGRESS.md` explaining what you tried, and stop. Do **not** delete or skip tests to get green.

## Starting prompt to paste into Cursor for each sprint
Use **Prompt A** from `docs/ai/CURSOR_PROMPT.md`, in a new Agent chat for each sprint.
