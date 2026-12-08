# Milestone M2 — Lodge setup

**Goal:** An admin can go from an empty system to a modelled building (floors → rooms) in minutes, guided by a setup checklist, and can set the lodge's name, timezone and checkout time.

| Sprint | Outcome |
|---|---|
| 2.1 Layout services | Floors and rooms CRUD, bulk room generator, archive rules, maintenance |
| 2.2 Layout manager UI | Floor accordion + tables on desktop; floor switcher + cards on the phone; bulk add with live preview |
| 2.3 Onboarding & lodge profile | Setup checklist on Home; Settings → Lodge profile |

## Demo script → `e2e/milestones/m2.spec.ts`
1. Reset to an empty lodge. Home shows "Let's set up your lodge".
2. Edit the profile name to "Moonlight Lodge", add floor "First", and bulk-add 101–110 (the preview shows 10 rooms).
3. Back on Home, 2 of 4 steps are done. Mark room 105 as under maintenance.
4. (mobile) Repeat the bulk add on a "Second" floor using the full-height sheet.

## Exit criteria
- Journey J5 is under 5 minutes, with at most ~15 interactions.
- Archiving is blocked while guests are in-house (service tests).
