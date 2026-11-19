# Limit from day 1 — implementation plan

> Follow AGENTS.md and D-038. Work in order. See each new regression test fail before implementing. Run `npm test`, `npm run typecheck` and `npm run lint` for every task, then tick its steps and commit. The MVP spec §6 defines the limit rules. Use D-036 for the native layouts and D-025 for darija. Keep the existing Wave 2 spike and unrelated workspace edits.

**Goal:** Start with a daily limit, measure usage for seven days, and offer an optional lower limit from day 8. Preserve the history and settings of existing installs.

### Task 0 — Plan

- [x] Read the applicable decisions and spec sections, inspect the existing paths, and link this plan from AGENTS.md.

Commit: `docs: plan the day-one limit and day-eight review`

### Task 1 — Limit rules, history and scoring

- [x] Add failing core tests for day-one initialization, settings recovery, review eligibility and formula, accept/keep/skip, override and taper catch-up, and day-one records and HP.
- [x] Implement the limit rules in `src/core/limit/limit.ts` and the settings changes in the shared model and repository. Handle fresh onboarding and legacy installs with and without a limit.
- [x] Update history sync to use the limit immediately, preserve recorded past limits, and evaluate the review after the measuring days are available. Keep legacy no-limit records readable and distinguish missing usage through `UsageSource`.
- [x] Run the three checks and commit.

Spec clarifications: keep an existing taper during upgrade, retain historical limits, distinguish unavailable days from measured zero, and correct the 60-minute taper preview to 50. An override during the measuring week still follows the D-038 review timing.

Commit: `feat(core): start daily limits before the measuring-week review`

### Task 2 — Platform scheduling and usage

- [x] Add failing tests that connect day-one onboarding to the `mkday` limit events and actions, including notifications off and minimum/maximum limits. Cover missing historical iOS usage.
- [x] Schedule the day-one limit through the existing plan and keep the exact activity/event/shield names. Distinguish unavailable historical usage from current-day zero usage inside the existing iOS adapter. Keep platform details behind `UsageSource` and leave generated `ios/` alone.
- [x] Run the three checks and commit.

The existing event builder already registers every threshold once it receives a limit. Removed the measuring-week gate in the upstream plan, kept native names and Swift unchanged, and serialized monitor updates for overlapping limit changes. Spec §9 now explains absent historical counters.

Commit: `feat(ios): activate Screen Time limits from day one`

### Task 3 — Onboarding, home, settings and localized copy

- [x] Add failing screen and provider tests for limit picking, migration, the measuring-week tag and limit, accept/keep/no card, and the settings preview and stepper from day one. Verify stats still show usage and score.
- [x] Wire onboarding and review actions through `AppProvider`. Replace the baseline explainer with a picker, reuse accessible stepper controls, show the review in the home mascot bubble, and localize the flow in darija, French and English.
- [x] Run the three checks and commit.

Kept the existing `/baseline` route for onboarding, migration and existing links. Existing marketing fixtures are marked as reviewed so they retain their intended states.

Commit: `feat(ui): pick a daily limit and review it with the mascot`

### Task 4 — Simulator verification

- [x] Add failing tests for isolated day-eight and migration simulator fixtures, then implement the fixtures behind the existing dev-only mock gate.
- [x] Run a clean iOS simulator build with the dev-only mock source. Verify fresh onboarding, the day-one limit and over-limit UI, and the day-one plan's native action definitions.
- [x] Simulate day 8 with usage and verify accept and keep independently. Simulate day 8 without data, check migration and the settings preview, and compare the changed screens to the v3/v2 visuals. Verify RTL and Reduce Motion.
- [x] Record results and the remaining real-iPhone shield and notification gates in the simulator checklist and in this plan.
- [x] Run the three checks and commit.

Results: [simulator checklist](../qa/limit-day-1-checklist.md). Fixtures `limit-review`, `limit-review-empty` and `limit-migration` added to the dev-only capture source. QA found the review buttons too small (56 pt CTA shrinking to a circle in the bubble row); `Button` gained a `compact` size and the review buttons share the row equally. Two per-spec behaviors flagged for the owner in the checklist. Shield and notifications on a real iPhone remain Wave 2 device gates.

Commit: `docs: verify the day-one limit flow in the simulator`

### Task 5 — Accepted limit starts the next day (D-040)

- [x] Add failing core, repo, sync, provider, home and settings tests: accept schedules `pendingLimit` for tomorrow, today's record and plan keep the old limit, the next sync applies it, the taper counts from it, invalid stored values are dropped, and a manual change while it waits starts from it.
- [x] Implement `pendingLimit` in the shared model, repository, limit rules and stale-card guard. Show the waiting limit in the home bubble and Settings in darija, French and English.
- [x] Update the spec §3/§6 and add D-040.
- [x] Run the three checks, verify accept on the simulator, and commit.

Commit: `feat(limit): start an accepted day-8 limit the next day`
