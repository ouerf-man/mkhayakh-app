# مخيّخ MVP — design spec

- Date: 2026-10-28
- Status: draft, owner review pending
- Sources: `docs/decisions.md` (D-001 … D-013), `docs/roadmap.md` (MVP list), `identity/`, screen mockups https://claude.ai/artifact/TGQSC2sxg1VjgpNNvt8USz

## 1. Goal

A free iOS app that measures how long the user spends on TikTok and Instagram (plus any apps they add), turns it into a daily **Brain HP** score from 0 to 100, and shows it through the mascot مخيّخ. It nudges the user down to a healthier daily limit with darija notifications and a soft block.

Success for the MVP:
- A new user finishes onboarding in under 2 minutes.
- After the 7-day baseline, the app proposes a limit and enforces it with the soft block.
- Home, stats and notifications always show numbers that match the user's real usage (±5 min, the iOS granularity).

Non-goals for the MVP: Android, widget, voice clips, share cards, accounts, backend, analytics (see `docs/roadmap.md`).

## 2. Architecture

```
app/                       expo-router screens
  (onboarding)/            welcome, permissions, baseline
  (tabs)/                  index (home), stats, settings
src/core/                  pure TypeScript, no React Native imports
  types.ts                 DailyUsage, DayRecord, Settings, UsageSource
  score/                   computeHp, moodFor
  limit/                   baseline + taper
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
- The `UsageSource` is chosen at startup by `createUsageSource()` (`src/platform/index.ts`): `IosUsageSource` on a real device (wave 2), `MockUsageSource` in dev builds only. Release builds without authorization show the onboarding permission screen. In wave 1 there is no real source yet, so `createUsageSource()` throws in release builds instead of silently showing fake data.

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
  extra: number;  // «5 دقايق زادة» taps, max 3
}

export interface DayRecord {
  usage: DailyUsage;
  taps: ShieldTaps;
  limitMinutes: number | null;     // null during the baseline week
  hp: number;                      // 0–100, computed with computeHp
}

export interface Settings {
  onboardedAt: DateKey | null;
  baselineEndsOn: DateKey | null;  // onboardedAt + 7 days
  limitMinutes: number | null;     // current limit; null during baseline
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
  pickApps(): Promise<boolean>;            // opens the platform picker; true if ≥1 app picked
  getUsage(date: DateKey): Promise<DailyUsage>;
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
hp += 2 × taps.back
hp -= 5 × taps.extra
hp = clamp(round(hp), 0, 100)
```

- Today's HP is live: recomputed from the latest usage every time the app opens or comes to the foreground.
- Missing optional fields are skipped, never treated as 0 opens.

`moodFor(hp)`: 80–100 `happy`, 60–79 `ok`, 40–59 `tired`, 20–39 `rotting`, 0–19 `yogurt`.

## 5. Trend and aggregates

- `trend(records, today)`: average HP of the last 7 days (today included) vs the 7 days before. Each window needs ≥3 days with records, else `'none'`. Difference ≥ +3 → `'up'`, ≤ −3 → `'down'`, else `'flat'`. Also returns the rounded difference for the UI («أحسن من الجمعة اللي فاتت بـ 12 HP»).
- `monthAverage(records, 'YYYY-MM')`: mean HP of that month's days with records; `null` if none.
- `overall(records)`: number of days with records and their mean HP.
- `bestDay(records, month)`: the highest-HP day; ties go to the earliest.

## 6. Daily limit (D-011)

- **Baseline:** from `onboardedAt` for 7 days, `limitMinutes = null`. No shield, no 50/80/100% notifications, no +10 bonus. The evening notification still runs.
- **Start limit:** on `baselineEndsOn`, `limit = roundTo5(mean totalMinutes of baseline days with data)`. If there's no data at all, `limit = 60`. A baseline under 30 min stays as is (never raised to 30). Sets `limitSetOn = baselineEndsOn`, `limitIsOverride = false`.
- **Taper:** every 7 days after `limitSetOn`, `limit = max(30, roundTo5(limit × 0.85))`. If the limit is already ≤30, nothing changes. Steps are applied when the app opens (several steps at once if the app was closed for weeks).
- **Override:** in settings, ±5 min per tap, range 5–600. Sets `limitIsOverride = true` and `limitSetOn = today`; the taper continues from the new value a week later.
- **"Next week" preview:** settings shows the value the next taper step will give («الجمعة الجاية 51 د»).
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
| Onboarding 2 | 3 numbered steps, privacy note, button «نعطي الإذن» | Runs `requestAuthorization` → `pickApps` → notification permission, in that order. Denied → explain and offer «نعاود» (retry) or go to iOS Settings. |
| Onboarding 3 | Baseline explainer, 7-day progress | Saves `onboardedAt`, `baselineEndsOn`. |
| Home | Greeting, scene with mascot + speech bubble, HP + mood chip, trend, today's usage bar | Usage bar fills right-to-left; over the limit it turns `pinkDeep` and says «فتّ الحدّ بـ X دقيقة». During baseline it shows «النهار X من 7» instead of a limit. Per-app split only if `minutesByApp` exists. Tap mascot → random `bubble.{mood}` line + bounce. |
| Stats | Tabs اليوم / الشهر / الكل, month card, calendar (week starts Monday), best day, overall | Calendar cells: mood color + HP, today outlined, future days dashed. |
| Settings | Tracked apps (reopens picker), daily limit stepper + next-week preview, extra taps per day, quiet hours, notifications, «تقفيص مخيّخ», privacy note, "fun estimate, not medical" line | |
| Shield (native, wave 2) | Mascot PNG by tap count, title, subtitle, «نرجع», «5 دقايق زادة (باقيلك N)» | Apple fixes the layout: icon, title, subtitle, 2 buttons. |
| Notifications (wave 2) | 50/80/100%, evening summary | See §9. |

Scene background by mood: day sky for `happy`/`ok`, dusk for `tired`, night with moon for `rotting`/`yogurt`, and always night after 23:00.

## 9. iOS integration (wave 2)

Built on `react-native-device-activity`. **Step 0 of wave 2 is a spike on a real device** that confirms each assumption below; anything that fails changes this section before more code is written.

- **Authorization:** FamilyControls `.individual`.
- **Picker:** the library's picker view; the selection is stored in the App Group.
- **Usage schedule:** a daily repeating window 00:00–23:59 with threshold events every 5 min of total usage, up to 600 min. Each event writes `usage.<DateKey>.minutes = N` (keep the max) into App Group storage.
- **Night schedules:** two windows, 23:00–23:59 and 00:00–05:00, with the same 5-min events writing `usage.<DateKey>.night`.
- **Limit events:** at `ceil(limit × 0.5)`, `ceil(limit × 0.8)` and `limit` minutes. 50% and 80% send a notification from the plan's messages; 100% sends one and turns on the shield for the selection.
- **Shield:** custom configuration (mascot PNG by `taps.extra`, plan strings). «نرجع» closes the app and increments `taps.back`. «5 دقايق زادة» increments `taps.extra`, lifts the shield, and schedules a new limit event 5 min later. When `taps.extra == extraTapsPerDay`, the secondary button is hidden.
- **Reset:** nothing to reset — all keys include the date. At 00:00 the shield is lifted.
- **Evening summary:** a 21:00 schedule whose start sends a notification with today's minutes («اليوم: 45 دقيقة. حلّ مخيّخ تشوف كيفاش حالو»). It can't show HP, because the score engine runs only in the app.
- **Quiet hours:** no notification is sent between `quietHours.start` and `end`; the shield still works.
- **Messages:** the app calls `applyPlan` on every launch and every foreground event, with fresh message variants chosen by `pickTone`.
- **Per-app split:** only if the spike shows it fits within event limits (one event set per app). Otherwise `minutesByApp` stays undefined and the home screen shows the total only.
- **Assumptions to verify in the spike:** maximum events per schedule; whether the library can configure "send notification" and "shield" actions from JS; custom shield images and fonts; that two night windows work; behavior of `eventDidReachThreshold` on the current iOS version.

## 10. Edge cases

| Case | Behavior |
|---|---|
| Screen Time permission revoked | On next open: banner «مخيّخ ما عادش يشوف» with a button to re-grant. Days without data aren't recorded (no fake 100 HP). |
| App not opened for days | On open, build records for every missed day from App Group data, then apply taper steps. |
| Time zone or clock change | `DateKey` uses the current local zone; a day may be shorter or longer; accept it. |
| No apps picked | Onboarding 2 can't continue; settings shows a warning. |
| Fresh install, baseline day 1 | Home shows HP from day-1 usage, no trend («مازال بكري على المقارنة»). |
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
