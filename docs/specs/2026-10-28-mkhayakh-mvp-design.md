# مخيّخ MVP — design spec

- Date: 2026-10-28
- Status: draft, owner review pending
- Sources: `docs/decisions.md` (D-001 … D-013), `docs/roadmap.md` (MVP list), `identity/`, screen mockups https://claude.ai/artifact/TGQSC2sxg1VjgpNNvt8USz

## 1. Goal

A free iOS app that measures how long the user spends on TikTok and Instagram (plus any apps they add), turns it into a daily **Brain HP** score from 0 to 100, and shows it through the mascot مخيّخ. It nudges the user down to a healthier daily limit with darija notifications and a soft block.

Success for the MVP:
- A new user finishes onboarding in under 2 minutes.
- The user sets a limit in onboarding and the soft block enforces it from day 1; on day 8 the app suggests a lower limit from the measured week (D-038).
- Home, stats and notifications always show numbers that match the user's real usage (±5 min, the iOS granularity).

Non-goals for the MVP: Android, widget, voice clips, share cards, accounts, backend, analytics (see `docs/roadmap.md`).

## 2. Architecture

```
app/                       expo-router screens
  (onboarding)/            welcome, permissions, limit pick
  (tabs)/                  index (home), stats, settings
src/core/                  pure TypeScript, no React Native imports
  types.ts                 DailyUsage, DayRecord, Settings, UsageSource
  score/                   computeHp, moodFor
  limit/                   day-8 suggestion + taper
  trend/                   trend, aggregates (month, overall)
  copy/                    ar-TN strings + message picker
  history/                 HistoryRepo (MMKV)
src/platform/
  mock/                    MockUsageSource (simulator, tests, demo)
  ios/                     IosUsageSource (react-native-device-activity) — wave 2
src/ui/
  theme/                   tokens from identity/colors.md + typography.md
  mascot/                  Mascot component, 5 moods, animations
  components/              HpBadge, UsageBar, Calendar, etc.
src/state/                 AppProvider: loads history, settings, today's usage
assets/fonts, assets/shield/
```

Rules:
- `src/core` never imports from `react-native`, `expo-*` or `src/platform`. It's unit-tested with Jest in Node.
- Screens get data only through `src/state`, which talks to one `UsageSource`.
- The `UsageSource` is chosen at startup by `createUsageSource()` (`src/platform/index.ts`): `IosUsageSource` on a real device (wave 2), `MockUsageSource` in dev builds only. Release builds without authorization show the onboarding permission screen. On a real iPhone it returns `IosUsageSource` in dev and release builds; in the simulator, dev builds get `MockUsageSource`; anything else throws instead of silently showing fake data (D-017).

## 3. Data model

```ts
// src/core/types.ts
export type DateKey = string; // 'YYYY-MM-DD' in the device's local time zone

export interface DailyUsage {
  date: DateKey;
  totalMinutes: number;            // all tracked apps together
  minutesByApp?: Record<string, number>; // only when the platform can split it
  nightMinutes: number;            // minutes between 23:00 and 05:00, part of totalMinutes
  longestSessionMin?: number;      // Android only
  opens?: number;                  // Android only
}

export interface ShieldTaps {
  back: number;   // «نرجع» taps
  extra: number;  // «5 دقايق زادة» taps; the first extraTapsPerDay cost −5, later ones −10 (D-043)
}

export interface DayRecord {
  usage: DailyUsage;
  taps: ShieldTaps;
  limitMinutes: number | null;     // null only for days before D-038 (old baseline)
  hp: number;                      // 0–100, computed with computeHp
}

export interface Settings {
  onboardedAt: DateKey | null;
  baselineEndsOn: DateKey | null;  // onboardedAt + 7 days: end of the measuring week, day-8 suggestion date
  limitMinutes: number | null;     // current limit; set in onboarding (null only on pre-D-038 installs)
  limitReviewDone: boolean;        // day-8 suggestion answered or skipped
  pendingLimit: { minutes: number; from: DateKey } | null; // accepted suggestion, starts `from` (D-040)
  limitSetOn: DateKey | null;      // date of the last taper step or user override
  limitIsOverride: boolean;
  extraTapsPerDay: number;         // default 3
  quietHours: { start: string; end: string }; // default '23:00'–'07:00'
  notificationsOn: boolean;        // default true
  roastOn: boolean;                // default true («تقفيص مخيّخ»)
}

export interface UsageSource {
  requestAuthorization(): Promise<'granted' | 'denied'>;
  authorizationStatus(): Promise<'granted' | 'denied' | 'notDetermined'>;
  hasPickedApps(): Promise<boolean>;       // true once ≥1 app is picked; picking is a screen (app/pick-apps.tsx) rendering the platform picker
  getUsage(date: DateKey): Promise<DailyUsage | null>; // null if unavailable; a measured zero-minute day is still data
  getShieldTaps(date: DateKey): Promise<ShieldTaps>;
  applyPlan(plan: InterventionPlan): Promise<void>; // schedules, thresholds, messages
}

export interface InterventionPlan {
  limitMinutes: number | null;
  extraTapsPerDay: number;
  messages: {
    at50: string[]; at80: string[]; at100: string[]; evening: string[];
  };                                       // variants; the platform picks one at random
  shield: { title: string; subtitle: string; back: string; extra: string; noExtra: string };
  quietHours: { start: string; end: string };
  notificationsOn: boolean;
}
```

## 4. Brain HP (D-010)

`computeHp(usage, taps, limitMinutes)`:

```
hp = 100
hp -= 0.25 × totalMinutes
hp -= 0.25 × nightMinutes                  // night counts double in total
hp -= 5    if longestSessionMin > 30         // only if known (Android); one binge penalty max,
                                           // since only the longest session is reported
hp -= 0.5 × max(0, opens − 10)             // only if opens is known
hp += 10   if limitMinutes != null and totalMinutes ≤ limitMinutes
hp += 2 × min(taps.back, taps.extra + 1)   // one paid «نرجع» per block (D-043)
hp -= 5 × min(taps.extra, extraTapsPerDay) + 10 × max(0, taps.extra − extraTapsPerDay)   // D-043
hp = clamp(round(hp), 0, 100)
```

Healing (D-020, D-061) is added after this clamp and clamped again: `hp = clamp(round(clamp(hp, 0, 100) + healPoints(heal)), 0, 100)`, so a game still shows on a day that went far below 0. See `docs/specs/2026-11-03-healing-design.md` §4.

- Today's HP is live: recomputed from the latest usage every time the app opens or comes to the foreground.
- Missing optional fields are skipped, never treated as 0 opens.

`moodFor(hp)`: 80–100 `happy`, 60–79 `ok`, 40–59 `tired`, 20–39 `rotting`, 0–19 `yogurt`.

## 5. Trend and aggregates

- `trend(records, today)`: average HP of the last 7 days (today included) vs the 7 days before. Each window needs ≥3 days with records, else `'none'`. Difference ≥ +3 → `'up'`, ≤ −3 → `'down'`, else `'flat'`. Also returns the rounded difference for the UI («أحسن من الجمعة اللي فاتت بـ 12 HP»).
- `monthAverage(records, 'YYYY-MM')`: mean HP of that month's days with records; `null` if none.
- `overall(records)`: number of days with records and their mean HP.
- `bestDay(records, month)`: the highest-HP day; ties go to the earliest.

## 6. Daily limit (D-038, supersedes D-011)

- **Day 1:** onboarding ends with a limit pick: stepper ±5 min, range 5–600, prefilled at 60, quick picks 30 / 45 / 60 / 90. Saves `limitMinutes`, `limitSetOn = onboardedAt`, `limitIsOverride = false`, `limitReviewDone = false`. Shield, 50/80/100% notifications and the +10 bonus work from day 1.
- **Measuring week:** days 1–7 (`onboardedAt` until `baselineEndsOn`). No taper step in this week. Home shows the limit as usual plus a small «النهار X من 7» tag.
- **Day-8 suggestion:** on the first open on or after `baselineEndsOn`, if ≥3 measuring-week days have data: `suggested = max(30, roundTo5(min(limit, mean totalMinutes) × 0.85))`. If `suggested < limit`, the home mascot offers it with accept / keep buttons; accept sets `pendingLimit = { minutes: suggested, from: tomorrow }` and `limitSetOn = tomorrow`; today keeps its limit everywhere (D-040). Keep sets `limitSetOn = today`. Either answer sets `limitReviewDone = true`. On the first sync on or after `from`, `limitMinutes = pendingLimit.minutes`, `limitIsOverride = false`, `pendingLimit = null`. While it waits, the home bubble says so (`home.limitFromTomorrow`) and Settings shows `settings.fromTomorrow` instead of the next-week preview. No data, too little data, or no lower value → `limitReviewDone = true`, `limitSetOn = baselineEndsOn`, no card.
- **Taper:** every 7 days after `limitSetOn` (only once `limitReviewDone`), `limit = max(30, roundTo5(limit × 0.85))`. If the limit is already ≤30, nothing changes. Steps are applied when the app opens (several steps at once if the app was closed for weeks).
- **Override:** in settings, ±5 min per tap, range 5–600. Sets `limitIsOverride = true` and `limitSetOn = today`. With a `pendingLimit`, the step starts from its value, applies today and clears it. If the review is pending, the rule above still determines when tapering starts. Accepting a suggested limit clears the override; keeping the current limit preserves it.
- **"Next week" preview:** settings shows the value the next taper step will give («الجمعة الجاية 50 د» for a 60-minute limit).
- **Upgrading:** an older install that already has a limit keeps its existing taper and counts as reviewed. An older install without a limit keeps its original measuring-week dates and starts using the chosen limit on the day it picks. Past records keep their original limit and scoring.
- `roundTo5(x) = 5 × round(x / 5)`, minimum 5.

## 7. Copy and tone (D-005, D-007)

- All strings live in `src/core/copy/ar-TN.ts` as a typed object. No user-facing string anywhere else (lint rule: no Arabic literals outside `copy/`).
- Groups with ≥3 variants each: notifications `at50`, `at80`, `at100`, `evening` (one list per tone); mascot bubbles `bubble.{mood}`, `bubbleImproving`, `bubbleGentle`; shield `title` and `subtitle` (one list per tone). Shield **button labels** are single fixed strings, so the buttons stay predictable.
- Mascot bubbles follow the same tone rule, via `pickBubbles({ mood, trend, roastOn })`:
  - `happy` / `ok` → `bubble.{mood}`
  - otherwise, `trend === 'up'` → `bubbleImproving` (a bad day inside a good week gets encouragement, never a roast)
  - otherwise, `roastOn === false` → `bubbleGentle`
  - otherwise → `bubble.{mood}` (the roast lines)
- `pickTone({ trend, pctOfLimit, roastOn })`:
  - `trend === 'up'` → `'praise'` (never roast someone who is improving)
  - else if `roastOn` and `pctOfLimit ≥ 80` → `'roast'`
  - else → `'neutral'`
- `pickVariant(list, seed)` — deterministic for a given seed (date + slot), so a message doesn't change every time the screen re-renders.
- Roast rules: about the habit, never the person; no looks, family, religion. The owner reviews every string before release.
- Numbers use Western digits.

## 8. Screens

Match the canvas boards. Notes per screen:

| Screen | Content | Notes |
|---|---|---|
| Onboarding 1 | Mascot (happy), «أهلا، أنا مخيّخ», button «يلّا نبداو», «مجّاني 100%» | |
| Onboarding 2 | 3 numbered steps, privacy note, button «نعطي الإذن» | Runs Family Controls `requestAuthorization` → the in-app picker → notification permission via `expo-notifications`, in that order (D-019). Notification denial does not block onboarding. Denied → explain and offer «نعاود» (retry) or go to iOS Settings. |
| Onboarding 3 | Limit pick: stepper + quick picks, short note that مخيّخ will suggest a better limit after a week | Saves `onboardedAt`, `baselineEndsOn`, `limitMinutes` (§6). |
| Home | Greeting, scene with mascot + speech bubble, HP + mood chip, trend, today's usage bar | Usage bar fills right-to-left; over the limit it turns `pinkDeep` and says «فتّ الحدّ بـ X دقيقة». During the measuring week a small «النهار X من 7» tag sits next to the limit; on day 8 the suggestion card appears (§6). Per-app split only if `minutesByApp` exists. Tap mascot → random `bubble.{mood}` line + bounce. |
| Stats | Tabs اليوم / الشهر / الكل, month card, calendar (week starts Monday), best day, overall | Calendar cells: mood color + HP, today outlined, future days dashed. |
| Settings | Tracked apps (opens `app/pick-apps.tsx`), daily limit stepper + next-week preview, extra taps per day, notifications, «تقفيص مخيّخ», privacy note, "fun estimate, not medical" line | |
| Shield (native, wave 2) | Mascot PNG by tap count, title, subtitle, «نرجع», «5 دقايق زادة (باقيلك N)» | Apple fixes the layout: icon, title, subtitle, 2 buttons. |
| Notifications (wave 2) | 50/80/100%, evening summary | See §9. |

Scene background by mood: day sky for `happy`/`ok`, dusk for `tired`, night with moon for `rotting`/`yogurt`, and always night after 23:00.

## 9. iOS integration (wave 2)

Revised 2026-10-28 after reading `react-native-device-activity` v0.6.1 (D-017). Plan: `docs/plans/2026-10-28-wave-2-ios-screen-time.md`. Wave 2 starts with a device spike that proves each point below.

- **Library:** `react-native-device-activity` provides the 3 extensions (activity monitor, shield configuration, shield action) and the JS API. Its Swift is copied once into `targets/` and owned by us from then on (`copyToTargetFolder: false`).
- **Deployment target:** iOS 18.0 for the app and extensions.
- **Authorization:** FamilyControls `.individual`. The status can read "not determined" for a moment after the user answers, so the app polls briefly.
- **Picker:** Apple's picker view inside our own screen `app/pick-apps.tsx`, used by onboarding and settings. The selection is saved in the App Group under the id `tracked`.
- **Monitors** (7 of Apple's max 20; names without `_`):
  - `mkday` 00:00–23:59, repeating: events `m5`…`m600` every 5 min of total use, plus `l50`, `l80`, `l100` at 50/80/100% of the limit (`l*` events from day 1).
  - `mknighta` 23:00–23:59 and `mknightb` 00:00–04:59: events every 5 min for night minutes.
  - `mkeve` 21:00–21:15: the evening notification.
  - `mkx2`, `mkx1`, `mkx0`: short delayed monitors started by «5 دقايق زادة» (see shield).
- **Per-day counters (our Swift patch):** the library only remembers the last time each event fired, so `MkCounters.swift` in the extensions writes `mk.min.<date>`, `mk.nighta.<date>`, `mk.nightb.<date>` (max minutes reached) and `mk.back.<date>`, `mk.extra.<date>` (shield taps). `IosUsageSource` reads them. Usage is known in 5-minute steps.
- With permission and a valid selection, the app can record today's usage as zero before the first 5-minute threshold. For past dates with no total counter, keep any saved record. If there is no record either, the date is unavailable: an absent counter cannot distinguish an unmonitored day from use below the first threshold.
- **Background actions** (configured from the app, run by the extension with the app closed): `l50`/`l80` send a notification; `l100` sends one and blocks the apps with shield `s3`; `mkday` start (midnight) unblocks; `mkeve` start sends the evening notification. Notification text is fixed when configured (one variant per day, chosen by `pickTone`), so it can't contain live numbers.
- **Shield:** 4 prepared shields `s3`→`s0`, each with the mascot PNG from the App Group (`shield-tired.png`, `shield-rotting.png`, `shield-yogurt.png`), our colors, the day's title, and «نرجع (+2 HP)». `s3`–`s1` add «5 دقايق زادة (… باقيلك N)»: it unblocks now and starts the next `mkx` monitor 5 minutes later, whose start re-blocks with the next shield. `s0` has no extra button and shows «كمّلت الـ 5 دقايق…». Shield text uses the iOS system font.
- **Restarts:** the app re-sends shields and actions on every launch, but restarts the monitors only when the limit or the picked apps change (a restart resets Apple's counting window; events use `includesPastActivity` so the day's earlier use still counts).
- **Evening summary:** static darija text inviting the user to open the app; no minutes or HP in it.
- **Not on iOS for now:** per-app minutes (the library has no report extension); quiet hours (limit notifications only fire while the user is inside a tracked app).
- **Known edge:** a «5 دقايق زادة» tapped just before midnight re-blocks a few minutes into the new day. Accepted for the MVP.

## 10. Edge cases

| Case | Behavior |
|---|---|
| Screen Time permission revoked | On next open: banner «مخيّخ ما عادش يشوف» with a button to re-grant. Days without data aren't recorded (no fake 100 HP). |
| App not opened for days | On open, build records for every missed day from App Group data, then apply taper steps. |
| Time zone or clock change | `DateKey` uses the current local zone; a day may be shorter or longer; accept it. |
| No apps picked | Onboarding 2 can't continue; settings shows a warning. |
| Fresh install, day 1 | Home shows HP from day-1 usage, no trend («مازال بكري على المقارنة»). |
| Install from before D-038, still in the old baseline (`limitMinutes` null) | Home shows the limit pick once; then normal day-8 rules from `baselineEndsOn`. |
| Reduce Motion on | Per `identity/motion.md`. |

## 11. Testing

- **Unit (Jest, Node):** everything in `src/core` — score, mood, trend, aggregates, limit/taper, copy picker, history repo (with an in-memory storage adapter). Target: every branch in §4–§7.
- **Component (React Native Testing Library):** mascot renders each mood; home shows over-limit state; onboarding step order; RTL layout snapshot.
- **Device checklist (wave 2, manual):** a written checklist in `docs/qa/ios-device-checklist.md` covering each §9 item on a real iPhone.
- `npm test` and `npm run typecheck` must pass before any task is marked done.

## 12. Waves

| Wave | Content | Needs |
|---|---|---|
| **1 — app shell + core** | Expo project, theme, RTL, fonts, `src/core` (TDD), mascot, all screens on `MockUsageSource` | Nothing external; runs in the iOS simulator |
| **2 — iOS Screen Time** | Spike, `IosUsageSource`, schedules, shield, notifications, device checklist | Family Controls entitlement, real iPhone, Apple Developer account |
| **3 — release** | Copy review, app icon export, App Store listing «مخيّخ – Brain Rot», TestFlight, privacy labels | Owner review |

Owner action now: request the Family Controls distribution entitlement (main app + extensions) so it's approved by the time wave 2 starts.
