# Nudges, brain widget and mood icon — implementation plan

Spec: `docs/specs/2026-11-26-nudges-and-brain-widget-design.md` · Decisions: D-059, D-060 · Branch: `claude/nudges-widget-icon`

Rules: AGENTS.md. One commit per task. `npm test`, `npm run typecheck`, `npm run lint` pass before a task counts as done. Darija drafts go in `src/core/copy/ar-TN.ts` (with fr/en), flagged for owner review (D-025).

## Phase A — nudges

- [x] **A1 Core: low-HP minute.** `src/core/nudges/lowHp.ts` `lowHpMinute({ usage, taps, limitMinutes, heal, freeExtras, step = 5, max = 600, below = 40 })`: smallest step above today's minutes where `computeHp` (night minutes held) is < 40; null if HP is already < 40. Tests in `__tests__/core/nudges.test.ts`. Commit `feat(nudges): find the minute HP drops below 40 (D-059)`.
- [x] **A2 Core: nudge schedule.** (committed with A1: one test file) `src/core/nudges/plan.ts` `usualMinute(opens)` (median minute-of-day of the last 7 first opens, 19:00 with < 3, clamped 09:00–21:30) and `planNudges({ now, opens, on, copy })` → `{ id, fireAt, body, url }[]`: day +1 `checkin`, +2/+3 `comeback` ({days}), +4 `lastCall`; none when `notificationsOn` or `nudgesOn` is false. Variants picked by `pickVariant` seeded by date. Tests. Commit `feat(nudges): plan check-in, comeback and last-call reminders (D-059)`.
- [x] **A3 Copy + settings.** (also adds `moodIcon` for C2 and `widget` copy for B1) Copy groups `nudges.checkin|comeback|lastCall|puzzle` (≥3 each; puzzle per tone), `messages.streakRisk`, `messages.over` in ar/fr/en; `Settings.nudgesOn` (default true, repo migration); settings row «تذكير مخيّخ». Commit `feat(nudges): copy and settings switch (D-059)`.
- [x] **A4 Plan → monitors.** (iOS: actions ride on the existing `m<minutes>` events, no `lowhp` event and no restart; `IosUsageSource` clears old `m` actions first) `InterventionPlan` gains `lowHpMinutes`, `messages.puzzle`, `messages.over`, and `at80` becomes the streak line when streak ≥ 3. `buildInterventionPlan` takes `todayRecord`, `heal`, `puzzleSolved`, `streak`. iOS `setup.ts`: `lowhp` event + action, `lo30`/`lo60` events. Android `plan.ts` + `GuardPlan.kt` (optional fields, v stays 1) + `GuardService` slots. Tests (`__tests__/platform`). Commit `feat(nudges): low-HP puzzle and over-limit alerts in the monitors (D-059)`.
- [x] **A5 Scheduler + opens.** (hooks passed to `AppProvider` via `src/platform/appHooks.ts`; nudges open home, so no tap router yet) `src/platform/nudgeScheduler.ts` (expo-notifications: cancel `nudge.*`, schedule date triggers, Android channel `mk.nudges`), first-open log in `HistoryRepo` (`nudge.opens`), call from `AppProvider.refresh`, re-apply the plan after a puzzle solve; tap opens `data.url`. Commit `feat(nudges): schedule reminders on every open (D-059)`.

## Phase B — brain widget

- [x] **B1 Widget table.** `src/core/widget/table.ts` `widgetTable(...)` → `{ date, rows: [minutes, hp][] }` for today and tomorrow from `computeHp`; `BrainSurface` interface in `src/platform` (iOS: App Group key `mk.widget`; Android: module `setWidget`; mock: no-op). Commit `feat(widget): HP table for the widget (D-060)`.
- [x] **B2 iOS widget.** `targets/BrainWidget` (WidgetKit: small home, lock-screen circular + rectangular), mood art PNGs, reads `mk.widget` + `mk.min.<date>`; `MkCounters` reloads timelines when the mood band changes. Commit `feat(ios): brain widget (D-060)`.
- [x] **B3 Android widget.** `AppWidgetProvider` + layout in `modules/usage-android`, updated by `GuardService` on band change and midnight. Commit `feat(android): brain widget (D-060)`.

## Phase C — mood icon (iOS)

- [x] **C1 Art.** (committed; owner approval of the art still pending) `identity/logo/app-icon-tired.svg`, `app-icon-rotting.svg` from the D-044 master (same composition, face and colour only); export PNGs (`npm run store:logo`). Owner approves the art. Commit `feat(identity): tired and rotting app icon masters (D-060)`.
- [x] **C2 Switch.** (`expo-alternate-app-icons`, iOS half only via `plugins/withMoodIcons.js`; `moodIconFor` in `src/core/widget/table.ts`) Alternate icons in the iOS build, `Settings.moodIcon` (default false) row, switch once a day on foreground to yesterday's final mood band. Commit `feat(ios): opt-in mood app icon (D-060)`.

## Checks

- [ ] Simulator: schedule list after open, puzzle solve removes `lowhp`, widget gallery shows the widget, icon switch alert.
- [ ] Real iPhone / Android phone (owner): nudges arrive in the window, `puzzle` fires in TikTok at HP < 40, widget moves while scrolling.
