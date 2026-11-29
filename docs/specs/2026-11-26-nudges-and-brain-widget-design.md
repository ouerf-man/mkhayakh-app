# Nudges and the rotting brain widget — design

Date: 2026-11-26 · Status: approved by the owner in chat 2026-11-26 (D-059, D-060), with the puzzle nudge moved to low HP and the evening notification kept · Asked by the owner: "Analyze duolingo notifications, we need something pushy like that to make people check their brain health and reduce social media and play some games, also a way to change icon on the outside when the brain rots".

## Goal

1. **Nudges:** Duolingo-style reminders that bring people back to Mkhayakh every day for a short visit: check the brain, repair it with today's «مخاخ الحومة» when HP is low, see the streak. Pushy and funny, never spam.
2. **Brain on the outside:** the user sees the brain rot without opening the app: a home-screen and lock-screen widget, plus an opt-in app icon that follows the brain.

Everything runs on the phone. No backend, no analytics that leave the device (D-001).

## What we take from Duolingo

| Duolingo pattern | What it does | Mkhayakh version |
|---|---|---|
| Reminder ~23.5 h after the last lesson | Hits the hour the user already has free | `checkin` at the hour of the user's first app open, learned on the device |
| Streak loss aversion, streak freeze | Losing feels worse than winning feels good | `streakRisk` line on the 80 % alert when the streak (D-052) is ≥ 3. No freeze for now (see Later) |
| Duo's guilt-trip voice | Messages from a character, not from "the app"; people screenshot them | مخيّخ speaks in the first person, in darija, with the D-007 tone rule |
| Bandit over many templates, novelty bonus | The best text wins, nothing repeats too soon | Phase C: on-device Thompson sampling per group, no template twice in 3 days |
| "These reminders don't seem to be working, we'll stop" | Back-off; often the line that brings people back | `lastCall` on day 4 without an open, then silence |
| Widget where Duo gets more frantic | The pressure lives on the home screen | Brain widget (5 moods) on the home and lock screens |

What we do **not** take: endless pings, fake urgency at night, paid streak repair, leaderboards (need a backend).

## Principles

- A nudge pulls the user **into Mkhayakh for under a minute**, never back into a feed. Each one deep-links to home or to the puzzle.
- **At most 2 nudges a day** (`checkin` + `puzzle`). The limit alerts (50/80/100 %, D-017) and the 21:00 evening notification do not count: they stay as they are.
- **Nudge window 09:00–22:00** for `checkin`, `comeback` and `lastCall`: they are scheduled ahead and can fire anywhere, so they get the quiet hours that D-017 item 8 dropped. `puzzle` and the limit alerts only fire while the user is inside a tracked app, so they need no window.
- **Back off.** After 4 days without an open: one `lastCall`, then nothing until the next open.
- **D-007 tone rule:** an improving user is never roasted; roast lines only when «تقفيص مخيّخ» is on.
- All copy in the i18n files, ≥ 3 variants per tone per group, reviewed by the owner (D-025).

## Nudge types

| id | Fires when | Time | Deep link | Mechanism |
|---|---|---|---|---|
| `checkin` | The app was not opened today | Usual first-open time (median of the last 7 first opens, clamped to the window; 19:00 until we have 3 days) | home | Local notification scheduled by the app |
| `puzzle` | HP drops below 40 (mood «rotting»), today's puzzle is not solved and games can still heal | When the tracked minutes reach the HP-40 point | app | iOS: a notification action on the existing 5-minute event `m<minutes>` (actions change without restarting the monitors); old `m` actions are cleared on every plan. Android: a `puzzle` slot in `GuardService` |
| `comeback` | Day 2 and 3 without an open | Same as `checkin` | home | Replaces `checkin` on those days, stronger voice |
| `lastCall` | Day 4 without an open | Same as `checkin` | home | Then no more nudges until the next open |
| `streakRisk` | The 80 % alert fires and the streak is ≥ 3 | When `l80` fires | home | Variant of the existing `at80` text, chosen when the monitors are configured (the streak count is known then) |
| `over30`, `over60` | 30 / 60 min past the limit after extra time («دقايق أخرين») | When the threshold fires | — | New `mkday` threshold events, same as `l50`/`l80` |

The evening notification (`mkeve`, 21:00, D-017 item 7) **stays as it is** (owner, 2026-11-26).

`puzzle` placement: when the app configures the monitors (every open, every heal, every puzzle solve), `lowHpMinute` finds the smallest 5-minute step where today's HP (with today's taps and heals so far) would be below 40, and the notification goes on that step's `m` event. If HP is already below 40 when the app opens, no event is placed: the mascot already asks for help on home (D-020).

### Text with numbers

Scheduled nudges are written when the app schedules them, so they can carry what is known at the last open: yesterday's HP, the streak, today's puzzle number. Example intents (darija is written in the i18n pass):

- `checkin`: "I haven't seen you today. Come check if I'm still alive." / with yesterday's HP: "Yesterday I ended at {hp} HP. Today?"
- `puzzle`: "I'm rotting. Puzzle #{n} repairs me, two minutes, I promise."
- `comeback`: "{days} days without checking on me. Are you OK? Am I OK?"
- `lastCall`: "These reminders don't work, I'll stop. I'll be here, slowly turning into yogurt."
- `streakRisk`: "80 % already. Don't break our {n} days."
- `over60`: "One more hour. I'm officially yogurt."

## How it works

### Scheduling (both platforms)

- New pure module `src/core/nudges/plan.ts`: `planNudges(state, now) → Nudge[]` with `{ id, group, fireAt, deepLink, templateKey, vars }`. Inputs: last opens, first-open times, today's puzzle state, streak, yesterday's HP, settings, tone. No platform code; fully unit-tested.
- `src/platform/nudgeScheduler.ts` wraps `expo-notifications`: on every app start and foreground, cancel every pending nudge (ids prefixed `nudge.`) and schedule the plan with date triggers. The plan covers the next 5 days (today's `checkin`/`puzzle`, the `comeback` ladder and `lastCall`): about 7 pending notifications, far below the iOS limit of 64.
- Opening the app reschedules `checkin`/`comeback`/`lastCall`; solving the puzzle reconfigures the monitors without `lowhp`, so a done task never pings.
- Taps: `addNotificationResponseReceivedListener` opens the deep link and records `{ templateKey, opened: true }` (used in phase C).
- Android: same `expo-notifications` path for the scheduled nudges, in a new «تذكير» channel separate from the ongoing «Mkhayakh يراقب» channel. Inexact alarms are fine, so no exact-alarm permission is needed.
- New storage keys (MMKV): `nudge.opens` (last 14 first-open times), `nudge.stats` (phase C counts).

### Settings

- New row «تذكير مخيّخ» (on by default when notifications are allowed): turns `checkin`/`puzzle`/`comeback`/`lastCall` on or off. The limit alerts keep the existing notifications switch.
- `notificationsOn = false` turns off everything, as today.

### Phase C: picking the best text

Per group, keep on the device `sent` (a scheduled nudge whose time passed before the next open) and `opened` (tapped). Pick the template by Thompson sampling on Beta(1 + opened, 1 + sent − opened), skipping templates used in the last 3 days. Nothing leaves the phone.

## Brain widget

### What it shows

- **Home screen, small:** مخيّخ in today's mood (happy, ok, tired, rotting, yogurt; the same art as the app, D-036 terrace scenes optional), HP, and a short line («باقيلك 20 د»). Tap → home.
- **Lock screen (iOS 16+), circular and rectangular:** HP ring with the mascot face, so the rot is visible every time the phone wakes.
- **Android:** a 2×2 home-screen widget with the same content.

### Data without copying the score

The HP formula lives in TypeScript (`src/core/score`). The widget must not have its own copy. When the app opens or reconfigures the monitors, it writes to the App Group (iOS) or SharedPreferences (Android) a **lookup table for today and tomorrow**: for each tracked-minutes step the counters use (the `mkday` ladder), the HP and mood the score would give. The widget reads today's minutes (`mk.min.<date>`, already written by `MkCounters`) and looks up the row. Healing (games, breaks) is applied when the app writes the table, so the widget is right after every app visit and close enough between visits.

### Refresh

- **iOS:** new WidgetKit target `targets/BrainWidget`. `MkCounters` in the monitor extension calls `WidgetCenter.shared.reloadTimelines(ofKind:)` **only when the mood band changes** (at most ~5 times a day, well inside WidgetKit's reload budget). The timeline has an entry at midnight for the new day. The app reloads on every foreground (free).
- **Android:** an `AppWidgetProvider` in `modules/usage-android`; `GuardService` updates it when the mood band changes and at midnight.
- The widget extension needs no Family Controls approval (it only reads the App Group).

### Platform layer

`UsageSource` (D-004) gets no new method. A small `BrainSurface` interface in `src/platform` (`publish(table)`, `reload()`) has iOS, Android and mock versions; core code only calls the interface.

## Alternate app icon (opt-in, phase C)

- **iOS:** 3 icons (happy, tired, rotting), exported from new master SVGs in `identity/logo/` (D-027; the owner approves the art). Settings row «الأيقونة تتبدّل مع مخّك», on by default since D-070 (was off). When the app becomes active and yesterday's final mood band differs from the current icon, call `setAlternateIconName`. iOS shows its own "you changed the icon" alert each time and only allows the change while the app is open; the settings row says so. At most one change a day.
- **Android:** not planned. Switching an `activity-alias` kills the app process (and with it our blocking service) and some launchers drop the icon from the home screen. The widget covers Android.

## Phases

| Phase | Content | Checks |
|---|---|---|
| A | Nudge planner + scheduler, settings row, copy, `lowhp` event, `over30`/`over60` events, `streakRisk` variant | Unit tests for `planNudges` and the HP-40 placement; simulator: schedule list after open, puzzle solved removes `lowhp`; real iPhone + Android phone: nudges arrive inside the window, `puzzle` fires in TikTok at HP < 40 |
| B | Brain widget, iOS (home + lock screen) and Android | Real iPhone: widget changes mood while TikTok is open, reload count stays low; Android emulator + phone |
| C | On-device template picking, alternate app icon (iOS) | Unit tests for the sampler; real iPhone: icon change and its alert |

## Built (2026-11-26, branch `claude/nudges-widget-icon`)

- Reminders: `src/core/nudges/`, `src/platform/nudgeScheduler.ts`, hooks in `src/platform/appHooks.ts` run after each `AppProvider` refresh.
- Widget: lock-screen widgets show the HP number and gauge only (images render poorly there). The widget gallery name and description live in native strings files (`targets/BrainWidget/*.lproj`, Android `values*/mk_brain_widget` strings) because the widget can't read the JS copy. iOS reloads on a band change and after each app refresh, so the number can lag inside a band; Android redraws when the shown HP or line changes.
- Mood icon: `expo-alternate-app-icons` through `plugins/withMoodIcons.js` (iOS half only).

## Owner answers (2026-11-26)

1. One puzzle nudge a day despite D-048's «no nag notifications»: yes.
2. 09:00–22:00 and at most 2 nudges a day: yes.
3. Keep the 21:00 evening notification. The puzzle nudge comes when HP is low and the brain needs repair, not at a fixed hour.
4. `lastCall` on day 4, then silence: yes.
5. Alternate icon: worth it (iOS, opt-in, new art from the `identity/logo/` masters).

## Later (roadmap)

- Streak freeze earned by a solved puzzle.
- ~~Live Activity on the lock screen while a tracked app is open past 80 %.~~ Designed and built as the camera bar: D-064, `docs/specs/2026-11-27-mood-live-activity-design.md`.
- Name your مخيّخ (already in Later), used in nudges.
