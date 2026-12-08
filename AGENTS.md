<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Lodge Management System — project instructions

This project is built sprint by sprint by AI agents. **Start every task by reading `docs/ai/00-README.md`** and follow it exactly.

- Product plan: `docs/PLAN.md`
- Hard rules: `docs/ai/01-RULES.md` (read every sprint)
- Product spec (journeys, IA, page templates): `docs/ai/04-PRODUCT.md`
- Design system (web mode + mobile app mode): `docs/ai/02-DESIGN.md`
- UI QA checklist: `docs/ai/05-UI-QA.md`
- Contracts (types, data model, seed, test IDs): `docs/ai/03-ARCHITECTURE.md`
- Next sprint to do: first unchecked item in `docs/ai/PROGRESS.md` (sprint files live in `docs/ai/sprints/M<n>-<name>/`)
- Definition of done: `npm run verify` exits 0
