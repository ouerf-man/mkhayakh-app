# Android parity Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The Android app tracks the picked apps on real data, scores Brain HP, sends the 50/80/100 % and evening notifications and blocks at the limit with the iOS block screen, «نرجع» and extra time; then it is ready for Google Play review.

**Architecture:** An Android-only local Expo module `modules/usage-android` (Kotlin) reads usage events, stores the picked apps and the plan, and runs a light foreground service (`GuardService`) that opens a native `BlockActivity`. TypeScript in `src/platform/android/` implements `UsageSource`, builds the plan JSON the service runs, and draws the picker, the permission checklist and the home per-app card. iOS code is not touched.

**Tech Stack:** Expo SDK 58, React Native 0.88, TypeScript, Jest + Testing Library, Kotlin (classic Expo `ModuleDefinition` API), Android `UsageStatsManager`, JUnit 4.

**Spec:** `docs/specs/2026-11-21-android-parity-design.md` (D-050). Read it first.

## Global Constraints

- No edits in `src/platform/ios/`, `targets/`, `modules/activity-report/`, `plugins/withExtensionBuildNumbers.js` or the `ios` block of `app.json` (spec "No iOS regression").
- `modules/usage-android/expo-module.config.json` has `"platforms": ["android"]`.
- Shared files change only additively; the iOS code path must behave exactly as before.
- `npm test`, `npm run typecheck`, `npm run lint` pass before every commit (AGENTS.md).
- Never hardcode user-facing strings: all text lives in `src/core/copy/{ar-TN,fr,en}.ts` with the same keys in the three files (`__tests__/core/copyParity.test.ts`). Darija follows D-025; new darija is a draft the owner approves before release.
- No backend, no accounts, no analytics, no internet use (AGENTS.md).
- Night windows match iOS: 23:00–24:00 and 00:00–05:00 of the same date.
- Service cadence: screen off → no checks; under the limit → every 30 s; within 2 min of the limit, past it, or within 2 min of an extra ending → every 2 s.
- Notifications stay optional, as on iOS (D-019): only Usage access and Display over other apps are required. *(Refines the spec's 3-step checklist: notifications are asked after picking apps, like iOS; Task 11 updates the spec.)*
- `android/` and `ios/` are generated: never edit them; Android build settings go through `app.json` or `plugins/`.
- One commit per task with the message given; tick the boxes in this file as you go.
- Build env for Android commands: `export JAVA_HOME="/Applications/Android Studio.app/Contents/jbr/Contents/Home" ANDROID_HOME=~/Library/Android/sdk`. Emulator: AVD `Pixel_9` (API 36).

## File map

| File | Responsibility |
|---|---|
| `scripts/ios-fingerprint.mjs` | Writes / checks a JSON fingerprint of the iOS config output and iOS-linked native modules |
| `docs/qa/android/ios-fingerprint.json` | Baseline taken before any Android change |
| `src/platform/android/usageMath.ts` | Pure: usage events → sessions → `DailyUsage` |
| `src/platform/android/plan.ts` | Pure: `InterventionPlan` → `GuardPlan` JSON for the service |
| `modules/usage-android/index.ts` | JS types + lazy `requireNativeModule('MkUsage')` |
| `src/platform/android/AndroidUsageSource.ts` | `UsageSource` for Android |
| `src/platform/android/AndroidAppPicker.tsx` | Launcher-app checklist |
| `src/platform/android/AndroidPermissions.tsx` | Usage access + overlay checklist screen body |
| `src/platform/android/AndroidAppUsageView.tsx` | Home per-app card |
| `src/platform/android/BatteryTip.tsx` | Settings tip for aggressive battery savers |
| `modules/usage-android/android/...` | Kotlin: module, tracker, store, service, block screen, boot receiver |
| `plugins/withAndroidSigning.js` | Release signing from the owner's `~/.gradle/gradle.properties` |
| `store/google-play/<lang>/listing.md`, `store/google-play/*.md` | Play listing, data safety, declaration texts |
| `scripts/play-screenshots.mjs` | 1080 × 2160 Play screenshots from the App Store images |
| `docs/qa/android-checklist.md` | Emulator QA |

---

### Task 1: iOS fingerprint baseline

**Files:**
- Create: `scripts/ios-fingerprint.mjs`
- Create: `docs/qa/android/ios-fingerprint.json` (generated)
- Modify: `package.json` (script `ios:fingerprint`)

**Interfaces:**
- Produces: `npm run ios:fingerprint -- --write` (baseline) and `npm run ios:fingerprint -- --check` (exit 1 on any difference). Used again in Task 15.

- [x] **Step 1: Write the script**

```js
// iOS must not change while Android is built (D-050). This captures what the iOS build is made of:
// the resolved ios config (Info.plist, entitlements) and the native modules linked on Apple.
// Version fields are ignored: release sessions bump them, not Android work.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

const FILE = 'docs/qa/android/ios-fingerprint.json';
const run = (args) => JSON.parse(execFileSync('npx', args, { encoding: 'utf8', maxBuffer: 256 * 1024 * 1024, stdio: ['ignore', 'pipe', 'ignore'] }));

const cfg = run(['expo', 'config', '--type', 'introspect', '--json']);
const linked = run(['expo-modules-autolinking', 'resolve', '--platform', 'apple', '--json']);
const ios = { ...cfg.ios };
delete ios.buildNumber; // bumped by release sessions, not by Android work
if (ios.infoPlist) {
  ios.infoPlist = { ...ios.infoPlist };
  delete ios.infoPlist.CFBundleVersion; // derived from ios.buildNumber
  delete ios.infoPlist.CFBundleShortVersionString; // app version
}
const fingerprint = {
  ios,
  appleModules: linked.modules
    .map((m) => ({ name: m.packageName, pods: (m.pods ?? []).map((p) => p.podName).sort() }))
    .sort((a, b) => a.name.localeCompare(b.name)),
};
const text = JSON.stringify(fingerprint, null, 2) + '\n';

if (process.argv.includes('--write')) {
  mkdirSync(dirname(FILE), { recursive: true });
  writeFileSync(FILE, text);
  console.log(`iOS fingerprint written to ${FILE}`);
} else {
  if (!existsSync(FILE)) {
    console.error(`No baseline at ${FILE}. Run: npm run ios:fingerprint -- --write`);
    process.exit(1);
  }
  const base = readFileSync(FILE, 'utf8');
  if (base !== text) {
    const now = join(tmpdir(), 'ios-fingerprint.now.json');
    writeFileSync(now, text);
    console.error(`iOS fingerprint changed. Compare: diff ${FILE} ${now}`);
    process.exitCode = 1;
  } else console.log('iOS fingerprint unchanged');
}
```

- [x] **Step 2: Add the npm script**

In `package.json` `"scripts"`, after `"ui:art"`, add:

```json
    "ios:fingerprint": "node scripts/ios-fingerprint.mjs"
```

- [x] **Step 3: Write the baseline and check it**

Run: `npm run ios:fingerprint -- --write && npm run ios:fingerprint -- --check`
Expected: `iOS fingerprint written…` then `iOS fingerprint unchanged`. Open the JSON: `appleModules` must list `activity-report` (or its pod `MkActivityReport`) and `react-native-device-activity`, and `ios.infoPlist` / `ios.entitlements` must be present.

- [x] **Step 4: Gate and commit**

Run: `npm test && npm run typecheck && npm run lint`

```bash
git add scripts/ios-fingerprint.mjs docs/qa/android/ios-fingerprint.json package.json
git commit -m "chore(android): iOS fingerprint baseline before Android work (D-050)"
```

---

### Task 2: Usage math (events → DailyUsage)

**Files:**
- Create: `src/platform/android/usageMath.ts`
- Test: `__tests__/platform/androidUsageMath.test.ts`

**Interfaces:**
- Produces:
  - `type EventKind = 'fg' | 'bg' | 'off'`
  - `interface UsageEvent { pkg: string; cls: string; kind: EventKind; t: number }`
  - `interface Session { pkg: string; start: number; end: number }`
  - `const MERGE_GAP_MS = 30_000`
  - `sessionsFrom(events: UsageEvent[], picked: ReadonlySet<string>, from: number, to: number): Session[]`
  - `summarize(date: DateKey, sessions: Session[]): DailyUsage` (`minutesByApp` keyed by package name)

- [x] **Step 1: Write the failing tests**

```ts
// __tests__/platform/androidUsageMath.test.ts
import { MERGE_GAP_MS, sessionsFrom, summarize, type UsageEvent } from '@/src/platform/android/usageMath';

const D = '2026-11-21';
const at = (h: number, m = 0, s = 0) => new Date(2026, 10, 21, h, m, s).getTime();
const TT = 'com.zhiliaoapp.musically';
const IG = 'com.instagram.android';
const picked = new Set([TT, IG]);
const fg = (pkg: string, t: number, cls = 'Main'): UsageEvent => ({ pkg, cls, kind: 'fg', t });
const bg = (pkg: string, t: number, cls = 'Main'): UsageEvent => ({ pkg, cls, kind: 'bg', t });
const off = (t: number): UsageEvent => ({ pkg: 'android', cls: '', kind: 'off', t });

test('one foreground span of a picked app', () => {
  const s = sessionsFrom([fg(TT, at(10)), bg(TT, at(10, 20))], picked, at(0), at(24));
  expect(s).toEqual([{ pkg: TT, start: at(10), end: at(10, 20) }]);
});

test('apps that are not picked are ignored, but they end a picked session', () => {
  const s = sessionsFrom([fg(TT, at(10)), fg('com.whatsapp', at(10, 5)), bg(TT, at(10, 6))], picked, at(0), at(24));
  expect(s).toEqual([{ pkg: TT, start: at(10), end: at(10, 5) }]);
});

test('moving between two activities of the same app keeps one session', () => {
  const ev = [fg(TT, at(10), 'A'), fg(TT, at(10, 1), 'B'), bg(TT, at(10, 1, 1), 'A'), bg(TT, at(10, 9), 'B')];
  expect(sessionsFrom(ev, picked, at(0), at(24))).toEqual([{ pkg: TT, start: at(10), end: at(10, 9) }]);
});

test('screen off ends the session; a span still open ends at `to`', () => {
  expect(sessionsFrom([fg(TT, at(10)), off(at(10, 3))], picked, at(0), at(24))).toEqual([{ pkg: TT, start: at(10), end: at(10, 3) }]);
  expect(sessionsFrom([fg(IG, at(23, 50))], picked, at(0), at(23, 55))).toEqual([{ pkg: IG, start: at(23, 50), end: at(23, 55) }]);
});

test('spans are clipped to [from, to)', () => {
  const s = sessionsFrom([fg(TT, at(9)), bg(TT, at(11))], picked, at(10), at(24));
  expect(s).toEqual([{ pkg: TT, start: at(10), end: at(11) }]);
});

test('re-opening the same app within 30 s merges into one session', () => {
  const ev = [fg(TT, at(10)), bg(TT, at(10, 5)), fg(TT, at(10, 5) + MERGE_GAP_MS), bg(TT, at(10, 10))];
  expect(sessionsFrom(ev, picked, at(0), at(24))).toEqual([{ pkg: TT, start: at(10), end: at(10, 10) }]);
});

test('re-opening after more than 30 s is a new session', () => {
  const ev = [fg(TT, at(10)), bg(TT, at(10, 5)), fg(TT, at(10, 6)), bg(TT, at(10, 10))];
  expect(sessionsFrom(ev, picked, at(0), at(24))).toHaveLength(2);
});

test('events arrive out of order: sorted first', () => {
  const s = sessionsFrom([bg(TT, at(10, 20)), fg(TT, at(10))], picked, at(0), at(24));
  expect(s).toEqual([{ pkg: TT, start: at(10), end: at(10, 20) }]);
});

test('summary: total, per app, longest, opens', () => {
  const u = summarize(D, [
    { pkg: TT, start: at(10), end: at(10, 40) },
    { pkg: IG, start: at(12), end: at(12, 10) },
    { pkg: TT, start: at(15), end: at(15, 5) },
  ]);
  expect(u).toEqual({ date: D, totalMinutes: 55, minutesByApp: { [TT]: 45, [IG]: 10 }, nightMinutes: 0, longestSessionMin: 40, opens: 3 });
});

test('night minutes: 00:00–05:00 and 23:00–24:00 of the same date', () => {
  const u = summarize(D, [
    { pkg: TT, start: at(4, 50), end: at(5, 10) },   // 10 night
    { pkg: IG, start: at(22, 45), end: at(23, 15) }, // 15 night
  ]);
  expect(u.nightMinutes).toBe(25);
  expect(u.totalMinutes).toBe(50);
});

test('a day with no sessions is zero, not missing', () => {
  expect(summarize(D, [])).toEqual({ date: D, totalMinutes: 0, minutesByApp: {}, nightMinutes: 0, longestSessionMin: 0, opens: 0 });
});

test('per-app minutes never exceed the total (history validation)', () => {
  const u = summarize(D, [{ pkg: TT, start: at(10), end: at(10, 0, 40) }, { pkg: IG, start: at(11), end: at(11, 0, 40) }]);
  for (const n of Object.values(u.minutesByApp!)) expect(n).toBeLessThanOrEqual(u.totalMinutes);
});
```

- [x] **Step 2: Run them to see them fail**

Run: `npx jest __tests__/platform/androidUsageMath.test.ts`
Expected: FAIL, "Cannot find module '@/src/platform/android/usageMath'".

- [x] **Step 3: Implement**

```ts
// src/platform/android/usageMath.ts
import { fromDateKey } from '../../core/dates';
import type { DailyUsage, DateKey } from '../../core/types';

/** fg = an activity resumed, bg = it paused, off = screen off or shutdown (modules/usage-android Events.kt). */
export type EventKind = 'fg' | 'bg' | 'off';
export interface UsageEvent { pkg: string; cls: string; kind: EventKind; t: number }
export interface Session { pkg: string; start: number; end: number }

/** Leaving an app and coming back within this gap counts as the same session (one open). */
export const MERGE_GAP_MS = 30_000;

/**
 * Foreground spans of the picked apps, clipped to [from, to). An app is in front from its first resumed
 * activity until all its activities paused, another app came to the front, or the screen went off.
 * Kotlin's Tracker (GuardService) follows the same rules for today's total.
 */
export function sessionsFrom(events: UsageEvent[], picked: ReadonlySet<string>, from: number, to: number): Session[] {
  const raw: Session[] = [];
  let front: string | null = null;
  let start = 0;
  const open = new Set<string>();
  const end = (t: number) => {
    if (front !== null && picked.has(front)) {
      const s = Math.max(start, from);
      const e = Math.min(t, to);
      if (e > s) raw.push({ pkg: front, start: s, end: e });
    }
    front = null;
    open.clear();
  };
  for (const ev of [...events].sort((a, b) => a.t - b.t)) {
    if (ev.kind === 'fg') {
      if (front !== ev.pkg) { end(ev.t); front = ev.pkg; start = ev.t; }
      open.add(ev.cls);
    } else if (ev.kind === 'bg') {
      if (front === ev.pkg) { open.delete(ev.cls); if (open.size === 0) end(ev.t); }
    } else end(ev.t);
  }
  end(to);

  const merged: Session[] = [];
  for (const s of raw) {
    const last = merged[merged.length - 1];
    if (last && last.pkg === s.pkg && s.start - last.end <= MERGE_GAP_MS) last.end = s.end;
    else merged.push({ ...s });
  }
  return merged;
}

const overlap = (s: Session, a: number, b: number) => Math.max(0, Math.min(s.end, b) - Math.max(s.start, a));
const minutes = (ms: number) => Math.round(ms / 60_000);

/** One day's usage from that day's sessions. `minutesByApp` is keyed by package name. */
export function summarize(date: DateKey, sessions: Session[]): DailyUsage {
  const hour = (h: number) => { const d = fromDateKey(date); d.setHours(h); return d.getTime(); };
  const [h0, h5, h23, h24] = [hour(0), hour(5), hour(23), hour(24)];
  let total = 0, night = 0, longest = 0;
  const byApp: Record<string, number> = {};
  for (const s of sessions) {
    const len = s.end - s.start;
    total += len;
    longest = Math.max(longest, len);
    byApp[s.pkg] = (byApp[s.pkg] ?? 0) + len;
    night += overlap(s, h0, h5) + overlap(s, h23, h24);
  }
  const totalMinutes = minutes(total);
  return {
    date, totalMinutes,
    minutesByApp: Object.fromEntries(Object.entries(byApp).map(([k, v]) => [k, minutes(v)])),
    nightMinutes: Math.min(minutes(night), totalMinutes),
    longestSessionMin: minutes(longest),
    opens: sessions.length,
  };
}
```

- [x] **Step 4: Run the tests**

Run: `npx jest __tests__/platform/androidUsageMath.test.ts`
Expected: PASS (12 tests).

- [x] **Step 5: Gate and commit**

Run: `npm test && npm run typecheck && npm run lint`

```bash
git add src/platform/android/usageMath.ts __tests__/platform/androidUsageMath.test.ts
git commit -m "feat(android): usage events to sessions and daily usage (D-050)"
```

---

### Task 3: Guard plan builder (matches the iOS shields)

**Files:**
- Create: `src/platform/android/plan.ts`
- Test: `__tests__/platform/androidPlan.test.ts`

**Interfaces:**
- Consumes: `InterventionPlan` (`src/core/types.ts`), `extraMinutes`, `LATE_EXTRA_MINUTES` (`src/core/limit/extra.ts`), `copy`, `formatHp` (`src/core/copy`).
- Produces:
  - `interface GuardShield { id: string; title: string; subtitle: string; mood: 'tired' | 'rotting' | 'yogurt'; back: string; extra: string; extraMinutes: number; nextId: string; backTwin: string | null }`
  - `interface GuardPlan { v: 1; rtl: boolean; appName: string; limitMinutes: number; at50: number; at80: number; messages: { at50: string[]; at80: string[]; at100: string[]; evening: string[] }; firstShieldId: string; shields: GuardShield[]; ongoing: { title: string; body: string } }`
  - `buildGuardPlan(plan: InterventionPlan, rtl: boolean): GuardPlan | null` (null when `limitMinutes` is null)
  - Uses `copy.android.ongoingTitle` / `copy.android.ongoingBody` from Task 5. **Run Task 5 before this task** (see "Execution order" at the end: 1, 2, 5, 3, 4, 6…).

- [x] **Step 1: Write the failing tests**

```ts
// __tests__/platform/androidPlan.test.ts
import { buildInterventionPlan } from '@/src/core/copy/plan';
import { defaultSettings } from '@/src/core/history/repo';
import { buildGuardPlan } from '@/src/platform/android/plan';
import { buildMonitoringSetup } from '@/src/platform/ios/setup';

const today = '2026-11-21';
const planFor = (limitMinutes: number | null, notificationsOn = true) => buildInterventionPlan({
  settings: { ...defaultSettings(), onboardedAt: '2026-11-01', limitMinutes, notificationsOn },
  trend: { direction: 'flat', diff: 0 }, today,
});

test('no limit → no guard plan', () => {
  expect(buildGuardPlan(planFor(null), true)).toBeNull();
});

test('thresholds at 50 %, 80 % and the limit', () => {
  const g = buildGuardPlan(planFor(45), true)!;
  expect([g.at50, g.at80, g.limitMinutes]).toEqual([23, 36, 45]);
});

test('every shield has the same texts as the iOS shield with the same id', () => {
  const plan = planFor(60);
  const g = buildGuardPlan(plan, true)!;
  const ios = buildMonitoringSetup({ plan, selection: 'SEL', today });
  expect(g.shields.map((s) => s.id).sort()).toEqual(ios.shields.map((s) => s.id).sort());
  for (const s of ios.shields) {
    const a = g.shields.find((x) => x.id === s.id)!;
    expect([a.title, a.subtitle, a.back, a.extra]).toEqual([s.config.title, s.config.subtitle, s.config.primaryButtonLabel, s.config.secondaryButtonLabel]);
    expect(`shield-${a.mood}.png`).toBe(s.config.iconAppGroupRelativePath);
  }
});

test('first block is the full-allowance shield; extras chain down to s0, «نرجع» swaps to its twin', () => {
  const g = buildGuardPlan(planFor(60), true)!;
  const total = defaultSettings().extraTapsPerDay;
  expect(g.firstShieldId).toBe(`s${total}`);
  const first = g.shields.find((s) => s.id === `s${total}`)!;
  expect(first.nextId).toBe(`s${total - 1}`);
  expect(first.backTwin).toBe(`s${total}b`);
  expect(g.shields.find((s) => s.id === `s${total}b`)!.backTwin).toBeNull();
  expect(g.shields.find((s) => s.id === 's0')!.nextId).toBe('s0');
});

test('extra minutes follow D-046: shrinking with use, the last one is 5', () => {
  const g = buildGuardPlan(planFor(60), true)!;
  const total = defaultSettings().extraTapsPerDay;
  expect(g.shields.find((s) => s.id === `s${total}`)!.extraMinutes).toBe(15);
  expect(g.shields.find((s) => s.id === 's0')!.extraMinutes).toBe(5);
});

test('notifications off → no message texts, blocking still on', () => {
  const g = buildGuardPlan(planFor(30, false), false)!;
  expect(g.messages).toEqual({ at50: [], at80: [], at100: [], evening: [] });
  expect(g.shields.length).toBeGreaterThan(0);
});

test('the JSON survives a round trip (it is what the service reads)', () => {
  const g = buildGuardPlan(planFor(30), true)!;
  expect(JSON.parse(JSON.stringify(g))).toEqual(g);
  expect(g.v).toBe(1);
  expect(g.ongoing.title.length).toBeGreaterThan(0);
});
```

- [x] **Step 2: Run them to see them fail**

Run: `npx jest __tests__/platform/androidPlan.test.ts`
Expected: FAIL, "Cannot find module '@/src/platform/android/plan'". (If `defaultSettings` is not exported from `src/core/history/repo`, import it from where `__tests__/screens/onboarding.test.tsx` imports it — it is imported from `@/src/core/history/repo` there.)

- [x] **Step 3: Implement**

```ts
// src/platform/android/plan.ts
import { copy } from '../../core/copy';
import { formatHp } from '../../core/copy/copy';
import { extraMinutes, LATE_EXTRA_MINUTES } from '../../core/limit/extra';
import type { InterventionPlan } from '../../core/types';

export interface GuardShield {
  id: string; title: string; subtitle: string; mood: 'tired' | 'rotting' | 'yogurt';
  back: string; extra: string; extraMinutes: number; nextId: string; backTwin: string | null;
}
export interface GuardPlan {
  v: 1; rtl: boolean; appName: string; limitMinutes: number; at50: number; at80: number;
  messages: { at50: string[]; at80: string[]; at100: string[]; evening: string[] };
  firstShieldId: string; shields: GuardShield[]; ongoing: { title: string; body: string };
}

// Same ids and texts as src/platform/ios/setup.ts (kept separate so iOS code is never edited for Android, D-050).
const shieldId = (left: number, backPaid = false) => `s${left}${backPaid ? 'b' : ''}`;
const moodFor = (left: number, total: number): GuardShield['mood'] => (left === 0 ? 'yogurt' : left === total ? 'tired' : 'rotting');

/** The plan GuardService runs (modules/usage-android GuardPlan.kt). Null without a limit: nothing to guard. */
export function buildGuardPlan(plan: InterventionPlan, rtl: boolean): GuardPlan | null {
  const limit = plan.limitMinutes;
  if (limit === null) return null;
  const total = plan.extraTapsPerDay;
  const texts = (list: string[]) => (plan.notificationsOn ? [...list] : []);
  const minutesAt = (left: number) => (left > 0 ? extraMinutes(limit, total - left + 1) : LATE_EXTRA_MINUTES);
  const shields: GuardShield[] = [];
  for (let left = total; left >= 0; left--) for (const backPaid of [false, true]) {
    shields.push({
      id: shieldId(left, backPaid),
      title: plan.shield.title,
      subtitle: left === 0 ? plan.shield.noExtra : left === total ? plan.shield.fact : plan.shield.subtitle,
      mood: moodFor(left, total),
      back: backPaid ? plan.shield.backPaid : formatHp(plan.shield.back),
      extra: left > 0 ? formatHp(copy.shield.extra, { left, dur: copy.shield.duration[minutesAt(left)] }) : plan.shield.extraLate,
      extraMinutes: minutesAt(left),
      nextId: shieldId(Math.max(0, left - 1)),
      backTwin: backPaid ? null : shieldId(left, true),
    });
  }
  return {
    v: 1, rtl, appName: copy.appName, limitMinutes: limit,
    at50: Math.max(1, Math.ceil(limit * 0.5)), at80: Math.max(1, Math.ceil(limit * 0.8)),
    messages: { at50: texts(plan.messages.at50), at80: texts(plan.messages.at80), at100: texts(plan.messages.at100), evening: texts(plan.messages.evening) },
    firstShieldId: shieldId(total), shields,
    ongoing: { title: copy.android.ongoingTitle, body: copy.android.ongoingBody },
  };
}
```

- [x] **Step 4: Run the tests**

Run: `npx jest __tests__/platform/androidPlan.test.ts`
Expected: PASS (7 tests). If the texts test fails on `back`, compare with `setup.ts` line `primaryButtonLabel: backPaid ? plan.shield.backPaid : formatHp(plan.shield.back)` — the expressions must stay identical.

- [x] **Step 5: Gate and commit**

Run: `npm test && npm run typecheck && npm run lint`

```bash
git add src/platform/android/plan.ts __tests__/platform/androidPlan.test.ts
git commit -m "feat(android): guard plan with the same shields as iOS (D-050)"
```

---

### Task 4: Native module JS surface + AndroidUsageSource

**Files:**
- Create: `modules/usage-android/expo-module.config.json`
- Create: `modules/usage-android/index.ts`
- Create: `src/platform/android/AndroidUsageSource.ts`
- Modify: `jest.setup.ts` (one mock line)
- Test: `__tests__/platform/androidUsageSource.test.ts`

**Interfaces:**
- Consumes: `sessionsFrom`, `summarize` (Task 2); `buildGuardPlan` (Task 3).
- Produces (`modules/usage-android/index.ts`):
  - `interface AppInfo { packageName: string; label: string; icon?: string }` (`icon` = `data:image/png;base64,…`)
  - `interface NativeEvent { pkg: string; cls: string; kind: 'fg' | 'bg' | 'off'; t: number }`
  - `interface MkUsageNative { hasUsageAccess(): boolean; canDrawOverlays(): boolean; openUsageAccessSettings(): void; openOverlaySettings(): void; openBatterySettings(): void; wasAsked(): boolean; markAsked(): void; listLauncherApps(): Promise<AppInfo[]>; getApps(pkgs: string[]): Promise<AppInfo[]>; getPickedApps(): AppInfo[]; setPickedApps(apps: AppInfo[], today: string): void; monitoringSince(): string | null; queryEvents(from: number, to: number): NativeEvent[]; setPlan(json: string): void; getTaps(date: string): { back: number; extra: number } }`
  - `mkUsage(): MkUsageNative` (lazy; never called on iOS)
- Produces (`AndroidUsageSource`): `new AndroidUsageSource({ native?: () => MkUsageNative; now?: () => Date })`, implements `UsageSource`.

- [x] **Step 1: Module config and JS surface**

```json
// modules/usage-android/expo-module.config.json
{
  "platforms": ["android"],
  "android": { "modules": ["expo.modules.mkusage.MkUsageModule"] }
}
```

```ts
// modules/usage-android/index.ts
import { requireNativeModule } from 'expo';

/** Android-only (D-050). Loaded lazily so iOS and tests never look for the native module. */
export interface AppInfo { packageName: string; label: string; icon?: string }
export interface NativeEvent { pkg: string; cls: string; kind: 'fg' | 'bg' | 'off'; t: number }
export interface MkUsageNative {
  hasUsageAccess(): boolean;
  canDrawOverlays(): boolean;
  openUsageAccessSettings(): void;
  openOverlaySettings(): void;
  openBatterySettings(): void;
  wasAsked(): boolean;
  markAsked(): void;
  listLauncherApps(): Promise<AppInfo[]>;
  getApps(pkgs: string[]): Promise<AppInfo[]>;
  /** Picked apps still installed (uninstalled ones are dropped natively). */
  getPickedApps(): AppInfo[];
  /** Saves the picked apps; the first call also saves `today` as the first monitored day. Starts the guard. */
  setPickedApps(apps: AppInfo[], today: string): void;
  monitoringSince(): string | null;
  queryEvents(from: number, to: number): NativeEvent[];
  /** Stores the GuardPlan JSON and (re)starts the guard service. */
  setPlan(json: string): void;
  getTaps(date: string): { back: number; extra: number };
}

let native: MkUsageNative | null = null;
export function mkUsage(): MkUsageNative {
  native ??= requireNativeModule<MkUsageNative>('MkUsage');
  return native;
}
```

- [x] **Step 2: Write the failing tests**

```ts
// __tests__/platform/androidUsageSource.test.ts
import type { AppInfo, MkUsageNative, NativeEvent } from '@/modules/usage-android';
import { buildInterventionPlan } from '@/src/core/copy/plan';
import { defaultSettings } from '@/src/core/history/repo';
import { AndroidUsageSource } from '@/src/platform/android/AndroidUsageSource';

const TT = 'com.zhiliaoapp.musically';
const at = (d: number, h: number, m = 0) => new Date(2026, 10, d, h, m).getTime();

function fake(over: Partial<MkUsageNative> = {}): MkUsageNative & { plans: string[] } {
  const plans: string[] = [];
  let asked = false;
  const picked: AppInfo[] = [{ packageName: TT, label: 'TikTok' }];
  const events: NativeEvent[] = [
    { pkg: TT, cls: 'M', kind: 'fg', t: at(20, 23, 50) }, { pkg: TT, cls: 'M', kind: 'bg', t: at(21, 0, 20) },
    { pkg: TT, cls: 'M', kind: 'fg', t: at(21, 10) }, { pkg: TT, cls: 'M', kind: 'bg', t: at(21, 10, 30) },
  ];
  return {
    plans,
    hasUsageAccess: () => true, canDrawOverlays: () => true,
    openUsageAccessSettings: jest.fn(), openOverlaySettings: jest.fn(), openBatterySettings: jest.fn(),
    wasAsked: () => asked, markAsked: () => { asked = true; },
    listLauncherApps: async () => picked, getApps: async () => picked,
    getPickedApps: () => picked, setPickedApps: jest.fn(), monitoringSince: () => '2026-11-15',
    queryEvents: (from, to) => events.filter((e) => e.t >= from && e.t < to),
    setPlan: (json) => { plans.push(json); },
    getTaps: () => ({ back: 1, extra: 2 }),
    ...over,
  };
}
const source = (n: MkUsageNative, now = new Date(2026, 10, 21, 12)) => new AndroidUsageSource({ native: () => n, now: () => now });

test('granted only with usage access and overlay', async () => {
  expect(await source(fake()).authorizationStatus()).toBe('granted');
  expect(await source(fake({ canDrawOverlays: () => false })).authorizationStatus()).toBe('notDetermined');
});

test('asked once and still missing → denied; requestAuthorization never opens Settings', async () => {
  const n = fake({ hasUsageAccess: () => false });
  expect(await source(n).requestAuthorization()).toBe('denied');
  expect(n.openUsageAccessSettings).not.toHaveBeenCalled();
  expect(await source(n).authorizationStatus()).toBe('denied');
});

test('picked apps', async () => {
  expect(await source(fake()).hasPickedApps()).toBe(true);
  expect(await source(fake({ getPickedApps: () => [] })).hasPickedApps()).toBe(false);
});

test('a session that crosses midnight counts on each day; today stops at now', async () => {
  const s = source(fake());
  expect((await s.getUsage('2026-11-21'))!.totalMinutes).toBe(50); // 00:00–00:20 + 10:00–10:30
  expect((await s.getUsage('2026-11-21'))!.nightMinutes).toBe(20);
  expect((await s.getUsage('2026-11-21'))!.minutesByApp).toEqual({ [TT]: 50 });
  expect((await s.getUsage('2026-11-20'))!.totalMinutes).toBe(10);
});

test('no data before monitoring started, in the future, or past the event history', async () => {
  const s = source(fake());
  expect(await s.getUsage('2026-11-14')).toBeNull();
  expect(await s.getUsage('2026-11-22')).toBeNull();
  expect(await source(fake({ monitoringSince: () => '2026-11-01' })).getUsage('2026-11-10')).toBeNull();
  expect(await source(fake({ monitoringSince: () => null })).getUsage('2026-11-21')).toBeNull();
});

test('a monitored day without use is zero', async () => {
  expect((await source(fake()).getUsage('2026-11-18'))!.totalMinutes).toBe(0);
});

test('shield taps come from the native store', async () => {
  expect(await source(fake()).getShieldTaps('2026-11-21')).toEqual({ back: 1, extra: 2 });
});

test('applyPlan stores the guard plan JSON; no limit → nothing stored', async () => {
  const n = fake();
  const plan = (limitMinutes: number | null) => buildInterventionPlan({
    settings: { ...defaultSettings(), onboardedAt: '2026-11-15', limitMinutes }, trend: { direction: 'flat', diff: 0 }, today: '2026-11-21',
  });
  await source(n).applyPlan(plan(null));
  expect(n.plans).toHaveLength(0);
  await source(n).applyPlan(plan(45));
  expect(JSON.parse(n.plans[0]!).limitMinutes).toBe(45);
});
```

- [x] **Step 3: Run them to see them fail**

Run: `npx jest __tests__/platform/androidUsageSource.test.ts`
Expected: FAIL, "Cannot find module '@/src/platform/android/AndroidUsageSource'".

- [x] **Step 4: Implement**

```ts
// src/platform/android/AndroidUsageSource.ts
import { mkUsage, type MkUsageNative } from '../../../modules/usage-android';
import { getLanguage, isRtl } from '../../core/copy';
import { addDays, daysBetween, fromDateKey, toDateKey } from '../../core/dates';
import type { AuthStatus, DailyUsage, DateKey, InterventionPlan, ShieldTaps, UsageSource } from '../../core/types';
import { buildGuardPlan } from './plan';
import { sessionsFrom, summarize } from './usageMath';

/** Android keeps detailed usage events for about a week; older days keep their stored record (sync). */
const HISTORY_DAYS = 6;
/** Reads a little before midnight so a session already open at 00:00 is seen. */
const LOOKBACK_MS = 3 * 60 * 60_000;

export class AndroidUsageSource implements UsageSource {
  private native: () => MkUsageNative;
  private now: () => Date;

  constructor(o: { native?: () => MkUsageNative; now?: () => Date } = {}) {
    this.native = o.native ?? mkUsage;
    this.now = o.now ?? (() => new Date());
  }

  private granted(): boolean {
    const n = this.native();
    return n.hasUsageAccess() && n.canDrawOverlays();
  }

  /** The two grants live in Settings pages opened by the permissions screen; this never navigates (it also runs from refresh). */
  async requestAuthorization(): Promise<'granted' | 'denied'> {
    this.native().markAsked();
    return this.granted() ? 'granted' : 'denied';
  }

  async authorizationStatus(): Promise<AuthStatus> {
    if (this.granted()) return 'granted';
    return this.native().wasAsked() ? 'denied' : 'notDetermined';
  }

  async hasPickedApps(): Promise<boolean> {
    return this.native().getPickedApps().length > 0;
  }

  async getUsage(date: DateKey): Promise<DailyUsage | null> {
    const n = this.native();
    const now = this.now();
    const today = toDateKey(now);
    const since = n.monitoringSince();
    if (!since || date < since || date > today || daysBetween(date, today) > HISTORY_DAYS) return null;
    const from = fromDateKey(date).getTime();
    const to = date === today ? now.getTime() : fromDateKey(addDays(date, 1)).getTime();
    const picked = new Set(n.getPickedApps().map((a) => a.packageName));
    return summarize(date, sessionsFrom(n.queryEvents(from - LOOKBACK_MS, to), picked, from, to));
  }

  async getShieldTaps(date: DateKey): Promise<ShieldTaps> {
    return this.native().getTaps(date);
  }

  async applyPlan(plan: InterventionPlan): Promise<void> {
    const guard = buildGuardPlan(plan, isRtl(getLanguage()));
    if (guard) this.native().setPlan(JSON.stringify(guard));
  }
}
```

- [x] **Step 5: Keep tests away from the native module**

Append to `jest.setup.ts`:

```ts
jest.mock('@/modules/usage-android', () => ({ mkUsage: () => { throw new Error('MkUsage native module is not available in tests; pass a fake'); } }));
```

- [x] **Step 6: Run the tests**

Run: `npx jest __tests__/platform/androidUsageSource.test.ts`
Expected: PASS (8 tests). The fake is passed explicitly, so the throwing global mock is never hit.

- [x] **Step 7: Gate and commit**

Run: `npm test && npm run typecheck && npm run lint`

```bash
git add modules/usage-android/expo-module.config.json modules/usage-android/index.ts src/platform/android/AndroidUsageSource.ts jest.setup.ts __tests__/platform/androidUsageSource.test.ts
git commit -m "feat(android): usage source over the MkUsage native module (D-050)"
```

---

### Task 5: Android copy and platform overrides

**Files:**
- Modify: `src/core/copy/ar-TN.ts`, `src/core/copy/fr.ts`, `src/core/copy/en.ts` (new `android` block, inserted right before `onboarding: {`)
- Modify: `src/core/copy/index.ts` (add `setPlatformCopy`)
- Modify: `src/platform/language.ts` (call it on Android in `bootLanguage`)
- Test: `__tests__/core/platformCopy.test.ts`

**Interfaces:**
- Produces: `copy.android.{permBody, usageTitle, usageBody, overlayTitle, overlayBody, done, openNext, continue, pickerHint, noApps, ongoingTitle, ongoingBody, batteryTitle, batteryBody, batteryCta, recovery.{sync, settings, notification}}`; `setPlatformCopy(p: 'ios' | 'android'): void` — on Android, `copy.recovery.{sync,settings,notification}` and `copy.picker.hint` read the Android texts. iOS never calls it.

- [x] **Step 1: Write the failing test**

```ts
// __tests__/core/platformCopy.test.ts
import { copy, setLanguage, setPlatformCopy } from '@/src/core/copy';
import { ar } from '@/src/core/copy/ar-TN';
import { fr } from '@/src/core/copy/fr';

afterEach(() => { setPlatformCopy('ios'); setLanguage('ar'); });

test('iOS copy is untouched by default', () => {
  setLanguage('ar');
  expect(copy).toBe(ar);
});

test('Android swaps the iOS-specific recovery lines and the picker hint', () => {
  setPlatformCopy('android');
  expect(copy.recovery.settings).toBe(ar.android.recovery.settings);
  expect(copy.recovery.sync).toBe(ar.android.recovery.sync);
  expect(copy.recovery.notification).toBe(ar.android.recovery.notification);
  expect(copy.picker.hint).toBe(ar.android.pickerHint);
  expect(copy.recovery.retry).toBe(ar.recovery.retry);
});

test('a language change keeps the Android overrides', () => {
  setPlatformCopy('android');
  setLanguage('fr');
  expect(copy.recovery.settings).toBe(fr.android.recovery.settings);
});

test('no Android text mentions iOS or Apple', () => {
  for (const s of JSON.stringify([ar.android, fr.android]).match(/iOS|Apple|آبل/g) ?? []) throw new Error(`found ${s}`);
});
```

- [x] **Step 2: Run it to see it fail**

Run: `npx jest __tests__/core/platformCopy.test.ts`
Expected: FAIL, `setPlatformCopy` is not exported / `android` missing.

- [x] **Step 3: Add the copy (drafts; owner approves darija before release)**

In `src/core/copy/ar-TN.ts`, insert before `  onboarding: {`:

```ts
  // Android only (D-050). Draft words: the owner approves them before the Play release.
  android: {
    permBody: 'باش نحسب الوقت و نسكّر التطبيقات كي يكمل الحدّ، نستحقّ زوز أذونات من إعدادات التليفون:',
    usageTitle: 'الوصول للاستعمال',
    usageBody: 'في الصفحة اللي تتحلّ، اختار مخيّخ و فعّل الإذن.',
    overlayTitle: 'الظهور فوق التطبيقات',
    overlayBody: 'في القائمة اللي تتحلّ، اختار مخيّخ و فعّل الإذن. باش نجّم نوريك شاشة الوقفة فوق تيك توك.',
    done: 'تمّ',
    openNext: 'نحلّ الإعدادات',
    continue: 'يلّا نكمّلو',
    pickerHint: 'اختار تيك توك و إنستغرام. تنجم تزيد يوتيوب ولا سناب.',
    noApps: 'ما لقيناش تطبيقات. عاود جرّب.',
    ongoingTitle: 'مخيّخ يراقب',
    ongoingBody: 'نحسب الوقت متاع التطبيقات اللي اخترتهم.',
    batteryTitle: 'باش مخيّخ ما يوقفش',
    batteryBody: 'التليفون متاعك ينجم يسكّر مخيّخ في الخلفية. في «معلومات التطبيق» ← «البطارية»، اختار «بلا تقييد».',
    batteryCta: 'معلومات التطبيق',
    recovery: {
      sync: 'ما نجّمناش نحدّثو المعطيات. عاود جرّب، و ثبت الأذونات كان يلزم.',
      settings: 'ما نجّمناش نحلّو الإعدادات. افتح إعدادات التليفون وحدك و ارجع لمخيّخ.',
      notification: 'الإشعارات مسكّرة في التليفون. تنجم تحلّهم من الإعدادات. المراقبة تخدم بلاش إشعارات.',
    },
  },
```

In `src/core/copy/fr.ts`, insert before `  onboarding: {`:

```ts
  android: {
    permBody: 'Pour compter le temps et bloquer les apps à la limite, j’ai besoin de deux autorisations dans les réglages du téléphone :',
    usageTitle: 'Accès aux données d’utilisation',
    usageBody: 'Sur la page qui s’ouvre, choisis Mkhayakh et active l’autorisation.',
    overlayTitle: 'Affichage par-dessus les autres apps',
    overlayBody: 'Dans la liste qui s’ouvre, choisis Mkhayakh et active l’autorisation. Pour afficher l’écran de pause par-dessus TikTok.',
    done: 'Fait',
    openNext: 'Ouvrir les réglages',
    continue: 'Continuer',
    pickerHint: 'Choisis TikTok et Instagram. Tu peux ajouter YouTube ou Snapchat.',
    noApps: 'Aucune app trouvée. Réessaie.',
    ongoingTitle: 'Mkhayakh veille',
    ongoingBody: 'Je compte le temps des apps que tu as choisies.',
    batteryTitle: 'Pour que Mkhayakh ne s’arrête pas',
    batteryBody: 'Ton téléphone peut fermer Mkhayakh en arrière-plan. Dans « Infos sur l’appli » → « Batterie », choisis « Non restreinte ».',
    batteryCta: 'Infos sur l’appli',
    recovery: {
      sync: 'Impossible de mettre à jour tes données. Réessaie et vérifie les autorisations si besoin.',
      settings: 'Impossible d’ouvrir les réglages. Ouvre les réglages du téléphone puis reviens dans Mkhayakh.',
      notification: 'Les notifications sont désactivées sur le téléphone. Tu peux les autoriser dans les réglages. Le suivi fonctionne sans notifications.',
    },
  },
```

In `src/core/copy/en.ts`, insert before `  onboarding: {`:

```ts
  android: {
    permBody: 'To count the time and block the apps at your limit, I need two permissions from your phone’s settings:',
    usageTitle: 'Usage access',
    usageBody: 'On the page that opens, pick Mkhayakh and turn the permission on.',
    overlayTitle: 'Display over other apps',
    overlayBody: 'In the list that opens, pick Mkhayakh and turn it on. So I can show the break screen over TikTok.',
    done: 'Done',
    openNext: 'Open settings',
    continue: 'Continue',
    pickerHint: 'Pick TikTok and Instagram. You can add YouTube or Snapchat.',
    noApps: 'No apps found. Try again.',
    ongoingTitle: 'Mkhayakh is watching',
    ongoingBody: 'Counting the time on the apps you picked.',
    batteryTitle: 'Keep Mkhayakh running',
    batteryBody: 'Your phone may close Mkhayakh in the background. In “App info” → “Battery”, choose “Unrestricted”.',
    batteryCta: 'App info',
    recovery: {
      sync: 'Couldn’t update your data. Try again and check the permissions if needed.',
      settings: 'Couldn’t open Settings. Open your phone’s settings yourself, then return to Mkhayakh.',
      notification: 'Notifications are off on your phone. You can allow them in Settings. Tracking works without notifications.',
    },
  },
```

- [x] **Step 4: Add the override switch**

In `src/core/copy/index.ts`, replace

```ts
export function setLanguage(lang: Lang): void {
  current = lang;
  copy = COPIES[lang];
}
```

with

```ts
let platform: 'ios' | 'android' = 'ios';

/** iOS copy is the base; Android swaps the few lines that name iOS (D-050). */
function build(lang: Lang): Copy {
  const c = COPIES[lang];
  if (platform !== 'android') return c;
  return { ...c, recovery: { ...c.recovery, ...c.android.recovery }, picker: { ...c.picker, hint: c.android.pickerHint } };
}

export function setLanguage(lang: Lang): void {
  current = lang;
  copy = build(lang);
}

/** Called once at boot on Android only (src/platform/language.ts). */
export function setPlatformCopy(p: 'ios' | 'android'): void {
  platform = p;
  copy = build(current);
}
```

- [x] **Step 5: Call it at boot on Android**

In `src/platform/language.ts`: change the import `import { Alert, I18nManager } from 'react-native';` to `import { Alert, I18nManager, Platform } from 'react-native';`, add `setPlatformCopy` to the `../core/copy` import, and make the first two lines of `bootLanguage()`:

```ts
  const lang = savedLanguage() ?? deviceLanguage();
  if (Platform.OS === 'android') setPlatformCopy('android');
  setLanguage(lang);
```

- [x] **Step 6: Run the tests**

Run: `npx jest __tests__/core/platformCopy.test.ts __tests__/core/copyParity.test.ts __tests__/platform/language.test.ts`
Expected: PASS.

- [x] **Step 7: Gate and commit**

Run: `npm test && npm run typecheck && npm run lint`

```bash
git add src/core/copy src/platform/language.ts __tests__/core/platformCopy.test.ts
git commit -m "copy(android): permission, service, battery and recovery texts (draft, D-050)"
```

---

### Task 6: Pick the Android source, picker and card at startup

**Files:**
- Modify: `src/platform/env.ts`
- Modify: `src/platform/index.ts`
- Modify: `src/platform/notificationPermission.ts`
- Test: `__tests__/platform/createUsageSource.test.ts` (add tests), `__tests__/platform/notificationPermission.test.ts` (add a test)

**Interfaces:**
- Consumes: `AndroidUsageSource` (Task 4). `AndroidAppPicker` and `AndroidAppUsageView` are created in Tasks 10 and 12; **this task adds temporary one-line stubs** for them so the factory compiles, and those tasks replace the stubs.
- Produces: `platformEnv(): { isDev: boolean; isIosDevice: boolean; isAndroid?: boolean }`; factories return Android implementations when `isAndroid`.

- [x] **Step 1: Stubs (replaced in Tasks 10 and 12)**

```tsx
// src/platform/android/AndroidAppPicker.tsx
import type { AppPickerProps } from '../AppPicker';
export function AndroidAppPicker(_: AppPickerProps) { return null; }
```

```tsx
// src/platform/android/AndroidAppUsageView.tsx
import type { AppUsageViewProps } from '../AppUsageView';
export function AndroidAppUsageView(_: AppUsageViewProps) { return null; }
```

- [x] **Step 2: Write the failing tests**

Append to `__tests__/platform/createUsageSource.test.ts`:

```ts
import { createAppUsageView } from '@/src/platform';
import { AndroidAppPicker } from '@/src/platform/android/AndroidAppPicker';
import { AndroidAppUsageView } from '@/src/platform/android/AndroidAppUsageView';
import { AndroidUsageSource } from '@/src/platform/android/AndroidUsageSource';

test('Android (emulator or phone, dev or release) → real Android source, picker and card', () => {
  for (const isDev of [true, false]) {
    const env = { isDev, isIosDevice: false, isAndroid: true };
    expect(createUsageSource(env)).toBeInstanceOf(AndroidUsageSource);
    expect(createAppPicker(env)).toBe(AndroidAppPicker);
    expect(createAppUsageView(env)).toBe(AndroidAppUsageView);
  }
});
```

Append to `__tests__/platform/notificationPermission.test.ts` (uses the file's existing `expo-notifications` mock and top-level imports):

```ts
test('Android asks too (POST_NOTIFICATIONS on Android 13+)', async () => {
  await expect(requestNotificationPermission({ isIosDevice: false, isAndroid: true })).resolves.toBe(true);
  expect(Notifications.requestPermissionsAsync).toHaveBeenCalledTimes(1);
});
test('Android status read does not prompt', async () => {
  await expect(notificationPermissionStatus({ isIosDevice: false, isAndroid: true })).resolves.toBe(true);
  expect(Notifications.requestPermissionsAsync).not.toHaveBeenCalled();
});
```

- [x] **Step 3: Run them to see them fail**

Run: `npx jest __tests__/platform/createUsageSource.test.ts __tests__/platform/notificationPermission.test.ts`
Expected: FAIL (Android env still gets the mock / throws; notification returns undefined).

- [x] **Step 4: Implement**

`src/platform/env.ts`:

```ts
import * as Device from 'expo-device';
import { Platform } from 'react-native';

export function platformEnv(): { isDev: boolean; isIosDevice: boolean; isAndroid?: boolean } {
  return { isDev: __DEV__, isIosDevice: Platform.OS === 'ios' && Device.isDevice, isAndroid: Platform.OS === 'android' };
}
```

`src/platform/index.ts` — add imports and one Android line in each factory, after the iOS line:

```ts
import { AndroidAppPicker } from './android/AndroidAppPicker';
import { AndroidAppUsageView } from './android/AndroidAppUsageView';
import { AndroidUsageSource } from './android/AndroidUsageSource';
```

```ts
export function createUsageSource(env: Env = platformEnv()): UsageSource {
  if (env.isIosDevice) return new IosUsageSource();
  if (env.isAndroid) return new AndroidUsageSource();
  if (env.isDev) return new MockUsageSource({ scenario: 'random', auth: 'notDetermined' });
  throw new Error('No usage source for this platform yet (Android comes later).');
}

export function createAppPicker(env: Env = platformEnv()): ComponentType<AppPickerProps> {
  if (env.isIosDevice) return IosAppPicker;
  if (env.isAndroid) return AndroidAppPicker;
  if (env.isDev) return MockAppPicker;
  throw new Error('No app picker for this platform yet.');
}

export function createAppUsageView(env: Env = platformEnv()): ComponentType<AppUsageViewProps> | null {
  if (env.isIosDevice) return IosAppUsageView;
  return env.isAndroid ? AndroidAppUsageView : null;
}
```

Also update the doc comment on `createUsageSource` to: `/** Picks the usage source at startup (spec §2, D-017, D-050). */`

`src/platform/notificationPermission.ts` — widen the env type and the guard in both functions:

```ts
export async function requestNotificationPermission(env: { isIosDevice: boolean; isAndroid?: boolean } = platformEnv()): Promise<boolean | undefined> {
  if (!env.isIosDevice && !env.isAndroid) return;
```

```ts
export async function notificationPermissionStatus(env: { isIosDevice: boolean; isAndroid?: boolean } = platformEnv()): Promise<boolean | undefined> {
  if (!env.isIosDevice && !env.isAndroid) return;
```

(`requestPermissionsAsync({ ios: … })` is safe on Android: the `ios` options are ignored there.)

- [x] **Step 5: Run the tests**

Run: `npx jest __tests__/platform`
Expected: PASS, including all existing iOS factory tests unchanged.

- [x] **Step 6: Gate and commit**

Run: `npm test && npm run typecheck && npm run lint`

```bash
git add src/platform/env.ts src/platform/index.ts src/platform/notificationPermission.ts src/platform/android/AndroidAppPicker.tsx src/platform/android/AndroidAppUsageView.tsx __tests__/platform/createUsageSource.test.ts __tests__/platform/notificationPermission.test.ts
git commit -m "feat(android): use the Android source on Android, iOS unchanged (D-050)"
```

---

### Task 7: Kotlin module — data side (permissions, apps, events, store, tracker)

**Files:**
- Create: `modules/usage-android/android/build.gradle`
- Create: `modules/usage-android/android/src/main/AndroidManifest.xml`
- Create: `modules/usage-android/android/src/main/java/expo/modules/mkusage/{Tracker.kt, Events.kt, Perms.kt, Day.kt, Store.kt, Apps.kt, MkUsageModule.kt}`
- Test: `modules/usage-android/android/src/test/java/expo/modules/mkusage/TrackerTest.kt`

**Interfaces:**
- Produces the `MkUsage` native module with exactly the functions of `MkUsageNative` (Task 4). `setPickedApps` and `setPlan` call `GuardService.start(ctx)` — `GuardService` arrives in Task 8, so **in this task those two calls are added in Task 8, not here**.
- Produces Kotlin: `enum class Kind { FG, BG, OFF }`, `data class Ev(pkg, cls, kind, t)`, `class Tracker(picked: Set<String>, from: Long)` with `feed(events)`, `totalMs(now)`, `pickedInFront()`, `lastT`; `object Events { fun read(ctx, from, to): List<Ev> }`; `object Perms { usage(ctx), overlay(ctx) }`; `object Day { key(ms), start(ms) }`; `class Store(ctx)`.

- [x] **Step 1: Gradle and manifest**

```gradle
// modules/usage-android/android/build.gradle
plugins {
  id 'com.android.library'
  id 'expo-module-gradle-plugin'
}

group = 'com.raedouerfelli.mkhayakh'
version = '1.0.0'

android {
  namespace "expo.modules.mkusage"
  defaultConfig {
    versionCode 1
    versionName '1.0.0'
  }
}

dependencies {
  testImplementation 'junit:junit:4.13.2'
}
```

```xml
<!-- modules/usage-android/android/src/main/AndroidManifest.xml -->
<manifest xmlns:android="http://schemas.android.com/apk/res/android"
    xmlns:tools="http://schemas.android.com/tools">
  <uses-permission android:name="android.permission.PACKAGE_USAGE_STATS" tools:ignore="ProtectedPermissions" />
  <uses-permission android:name="android.permission.SYSTEM_ALERT_WINDOW" />
  <uses-permission android:name="android.permission.POST_NOTIFICATIONS" />
  <uses-permission android:name="android.permission.FOREGROUND_SERVICE" />
  <uses-permission android:name="android.permission.FOREGROUND_SERVICE_SPECIAL_USE" />
  <uses-permission android:name="android.permission.RECEIVE_BOOT_COMPLETED" />

  <!-- The picker lists launcher apps only; no QUERY_ALL_PACKAGES. -->
  <queries>
    <intent>
      <action android:name="android.intent.action.MAIN" />
      <category android:name="android.intent.category.LAUNCHER" />
    </intent>
  </queries>
</manifest>
```

(The `<application>` entries for the service, block screen and receiver are added in Tasks 8 and 9.)

- [x] **Step 2: Write the failing Kotlin test**

```kotlin
// modules/usage-android/android/src/test/java/expo/modules/mkusage/TrackerTest.kt
package expo.modules.mkusage

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class TrackerTest {
  private val tt = "com.zhiliaoapp.musically"
  private val min = 60_000L
  private fun fg(p: String, t: Long, c: String = "M") = Ev(p, c, Kind.FG, t)
  private fun bg(p: String, t: Long, c: String = "M") = Ev(p, c, Kind.BG, t)

  @Test fun countsPickedTimeAndOpenSpan() {
    val t = Tracker(setOf(tt), 0)
    t.feed(listOf(fg(tt, 10 * min), bg(tt, 20 * min), fg(tt, 30 * min)))
    assertEquals(15 * min, t.totalMs(35 * min))
    assertEquals(tt, t.pickedInFront())
  }

  @Test fun otherAppEndsSessionAndIsNotCounted() {
    val t = Tracker(setOf(tt), 0)
    t.feed(listOf(fg(tt, 0), fg("com.whatsapp", 5 * min)))
    assertEquals(5 * min, t.totalMs(60 * min))
    assertNull(t.pickedInFront())
  }

  @Test fun twoActivitiesOfOneAppStayOneSession() {
    val t = Tracker(setOf(tt), 0)
    t.feed(listOf(fg(tt, 0, "A"), fg(tt, min, "B"), bg(tt, min + 1, "A"), bg(tt, 9 * min, "B")))
    assertEquals(9 * min, t.totalMs(60 * min))
  }

  @Test fun screenOffEnds() {
    val t = Tracker(setOf(tt), 0)
    t.feed(listOf(fg(tt, 0), Ev("android", "", Kind.OFF, 3 * min)))
    assertEquals(3 * min, t.totalMs(60 * min))
  }

  @Test fun clipsBeforeFromAndFeedsIncrementally() {
    val t = Tracker(setOf(tt), 10 * min)
    t.feed(listOf(fg(tt, 5 * min)))
    t.feed(listOf(bg(tt, 12 * min)))
    assertEquals(2 * min, t.totalMs(60 * min))
    assertEquals(12 * min, t.lastT)
  }
}
```

- [x] **Step 3: Implement the pure tracker**

```kotlin
// modules/usage-android/android/src/main/java/expo/modules/mkusage/Tracker.kt
package expo.modules.mkusage

enum class Kind { FG, BG, OFF }
data class Ev(val pkg: String, val cls: String, val kind: Kind, val t: Long)

/** Today's foreground time of the picked apps, fed with usage events. Same rules as src/platform/android/usageMath.ts. */
class Tracker(private val picked: Set<String>, private val from: Long) {
  private var doneMs = 0L
  private var front: String? = null
  private var start = 0L
  private val open = mutableSetOf<String>()
  var lastT = from
    private set

  fun feed(events: List<Ev>) {
    for (e in events.sortedBy { it.t }) {
      step(e)
      if (e.t > lastT) lastT = e.t
    }
  }

  private fun step(e: Ev) {
    when (e.kind) {
      Kind.FG -> {
        if (front != e.pkg) { end(e.t); front = e.pkg; start = e.t }
        open.add(e.cls)
      }
      Kind.BG -> if (front == e.pkg) { open.remove(e.cls); if (open.isEmpty()) end(e.t) }
      Kind.OFF -> end(e.t)
    }
  }

  private fun end(t: Long) {
    val p = front
    if (p != null && p in picked) doneMs += maxOf(0L, t - maxOf(start, from))
    front = null
    open.clear()
  }

  fun pickedInFront(): String? = front?.takeIf { it in picked }

  fun totalMs(now: Long): Long =
    doneMs + if (pickedInFront() != null) maxOf(0L, now - maxOf(start, from)) else 0L
}
```

- [x] **Step 4: Platform helpers**

```kotlin
// modules/usage-android/android/src/main/java/expo/modules/mkusage/Events.kt
package expo.modules.mkusage

import android.app.usage.UsageEvents
import android.app.usage.UsageStatsManager
import android.content.Context

object Events {
  // ACTIVITY_RESUMED (1) / ACTIVITY_PAUSED (2) keep the old MOVE_TO_* values; 16 = SCREEN_NON_INTERACTIVE, 26 = DEVICE_SHUTDOWN.
  fun read(ctx: Context, from: Long, to: Long): List<Ev> {
    if (to <= from) return emptyList()
    val usm = ctx.getSystemService(UsageStatsManager::class.java) ?: return emptyList()
    val q = usm.queryEvents(from, to) ?: return emptyList()
    val e = UsageEvents.Event()
    val out = ArrayList<Ev>()
    while (q.hasNextEvent()) {
      q.getNextEvent(e)
      val kind = when (e.eventType) { 1 -> Kind.FG; 2 -> Kind.BG; 16, 26 -> Kind.OFF; else -> null } ?: continue
      out.add(Ev(e.packageName ?: "", e.className ?: "", kind, e.timeStamp))
    }
    return out
  }
}
```

```kotlin
// modules/usage-android/android/src/main/java/expo/modules/mkusage/Perms.kt
package expo.modules.mkusage

import android.Manifest
import android.app.AppOpsManager
import android.content.Context
import android.content.pm.PackageManager
import android.os.Build
import android.os.Process
import android.provider.Settings

object Perms {
  fun usage(ctx: Context): Boolean {
    val ops = ctx.getSystemService(AppOpsManager::class.java) ?: return false
    val mode = if (Build.VERSION.SDK_INT >= 29) {
      ops.unsafeCheckOpNoThrow(AppOpsManager.OPSTR_GET_USAGE_STATS, Process.myUid(), ctx.packageName)
    } else {
      @Suppress("DEPRECATION")
      ops.checkOpNoThrow(AppOpsManager.OPSTR_GET_USAGE_STATS, Process.myUid(), ctx.packageName)
    }
    return mode == AppOpsManager.MODE_ALLOWED ||
      (mode == AppOpsManager.MODE_DEFAULT && ctx.checkCallingOrSelfPermission(Manifest.permission.PACKAGE_USAGE_STATS) == PackageManager.PERMISSION_GRANTED)
  }

  fun overlay(ctx: Context): Boolean = Settings.canDrawOverlays(ctx)
}
```

```kotlin
// modules/usage-android/android/src/main/java/expo/modules/mkusage/Day.kt
package expo.modules.mkusage

import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Date
import java.util.Locale

/** Device-local days, same 'YYYY-MM-DD' keys as src/core/dates.ts. */
object Day {
  fun key(ms: Long): String = SimpleDateFormat("yyyy-MM-dd", Locale.US).format(Date(ms))
  fun start(ms: Long): Long = Calendar.getInstance().apply {
    timeInMillis = ms
    set(Calendar.HOUR_OF_DAY, 0); set(Calendar.MINUTE, 0); set(Calendar.SECOND, 0); set(Calendar.MILLISECOND, 0)
  }.timeInMillis
  fun hour(ms: Long): Int = Calendar.getInstance().apply { timeInMillis = ms }.get(Calendar.HOUR_OF_DAY)
}
```

```kotlin
// modules/usage-android/android/src/main/java/expo/modules/mkusage/Store.kt
package expo.modules.mkusage

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject

/** Everything the service needs while JS sleeps, like the iOS App Group defaults. */
class Store(ctx: Context) {
  private val p = ctx.applicationContext.getSharedPreferences("mk.usage", Context.MODE_PRIVATE)

  var asked: Boolean
    get() = p.getBoolean("asked", false)
    set(v) { p.edit().putBoolean("asked", v).apply() }

  var since: String?
    get() = p.getString("since", null)
    set(v) { p.edit().putString("since", v).apply() }

  var planJson: String?
    get() = p.getString("plan", null)
    set(v) { p.edit().putString("plan", v).apply() }

  fun picked(): List<Pair<String, String>> {
    val arr = JSONArray(p.getString("picked", "[]"))
    return (0 until arr.length()).map { arr.getJSONObject(it).let { o -> o.getString("packageName") to o.optString("label") } }
  }

  fun setPicked(apps: List<Pair<String, String>>) {
    val arr = JSONArray()
    apps.forEach { (pkg, label) -> arr.put(JSONObject().put("packageName", pkg).put("label", label)) }
    p.edit().putString("picked", arr.toString()).apply()
  }

  fun pickedPackages(): Set<String> = picked().map { it.first }.toSet()

  fun taps(date: String): Pair<Int, Int> = p.getInt("back.$date", 0) to p.getInt("extra.$date", 0)
  fun addTap(kind: String, date: String) { p.edit().putInt("$kind.$date", p.getInt("$kind.$date", 0) + 1).apply() }

  // Guard state for the current day (GuardService, BlockActivity).
  val day: String? get() = p.getString("g.day", null)
  var shieldId: String?
    get() = p.getString("g.shield", null)
    set(v) { p.edit().putString("g.shield", v).apply() }
  var extraUntil: Long
    get() = p.getLong("g.extraUntil", 0L)
    set(v) { p.edit().putLong("g.extraUntil", v).apply() }

  fun resetDay(day: String, firstShieldId: String) {
    p.edit().putString("g.day", day).putString("g.shield", firstShieldId).putLong("g.extraUntil", 0L)
      .putStringSet("g.sent", emptySet()).apply()
  }

  /** True the first time `slot` is marked today. */
  fun markSent(slot: String): Boolean {
    val sent = p.getStringSet("g.sent", emptySet()) ?: emptySet()
    if (slot in sent) return false
    p.edit().putStringSet("g.sent", sent + slot).apply()
    return true
  }
}
```

```kotlin
// modules/usage-android/android/src/main/java/expo/modules/mkusage/Apps.kt
package expo.modules.mkusage

import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.drawable.Drawable
import android.util.Base64
import java.io.ByteArrayOutputStream

object Apps {
  private const val ICON_PX = 96

  fun launcher(ctx: Context): List<Map<String, String>> {
    val pm = ctx.packageManager
    val intent = Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER)
    return pm.queryIntentActivities(intent, 0)
      .map { it.activityInfo.packageName }
      .distinct()
      .filter { it != ctx.packageName }
      .mapNotNull { info(ctx, it) }
      .sortedBy { it["label"]?.lowercase() }
  }

  fun info(ctx: Context, pkg: String): Map<String, String>? = try {
    val pm = ctx.packageManager
    val ai = pm.getApplicationInfo(pkg, 0)
    mapOf("packageName" to pkg, "label" to pm.getApplicationLabel(ai).toString(), "icon" to dataUri(pm.getApplicationIcon(ai)))
  } catch (e: PackageManager.NameNotFoundException) { null }

  fun installed(ctx: Context, pkg: String): Boolean = try {
    ctx.packageManager.getApplicationInfo(pkg, 0); true
  } catch (e: PackageManager.NameNotFoundException) { false }

  private fun dataUri(d: Drawable): String {
    val bmp = Bitmap.createBitmap(ICON_PX, ICON_PX, Bitmap.Config.ARGB_8888)
    val c = Canvas(bmp)
    d.setBounds(0, 0, ICON_PX, ICON_PX)
    d.draw(c)
    val out = ByteArrayOutputStream()
    bmp.compress(Bitmap.CompressFormat.PNG, 100, out)
    return "data:image/png;base64," + Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP)
  }
}
```

- [x] **Step 5: The Expo module**

```kotlin
// modules/usage-android/android/src/main/java/expo/modules/mkusage/MkUsageModule.kt
package expo.modules.mkusage

import android.content.ActivityNotFoundException
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.provider.Settings
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class MkUsageModule : Module() {
  private val ctx: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  /** Opens a settings page for this app, or the generic page when the phone has no per-app one. */
  private fun open(action: String, withPackage: Boolean = true) {
    val base = Intent(action).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    try {
      ctx.startActivity(if (withPackage) Intent(base).setData(Uri.parse("package:${ctx.packageName}")) else base)
    } catch (e: ActivityNotFoundException) {
      ctx.startActivity(base)
    }
  }

  override fun definition() = ModuleDefinition {
    Name("MkUsage")

    Function("hasUsageAccess") { Perms.usage(ctx) }
    Function("canDrawOverlays") { Perms.overlay(ctx) }
    Function("openUsageAccessSettings") { open(Settings.ACTION_USAGE_ACCESS_SETTINGS) }
    Function("openOverlaySettings") { open(Settings.ACTION_MANAGE_OVERLAY_PERMISSION) }
    Function("openBatterySettings") { open(Settings.ACTION_APPLICATION_DETAILS_SETTINGS) }
    Function("wasAsked") { Store(ctx).asked }
    Function("markAsked") { Store(ctx).asked = true }

    AsyncFunction("listLauncherApps") { Apps.launcher(ctx) }
    AsyncFunction("getApps") { pkgs: List<String> -> pkgs.mapNotNull { Apps.info(ctx, it) } }

    Function("getPickedApps") {
      val store = Store(ctx)
      val kept = store.picked().filter { Apps.installed(ctx, it.first) }
      if (kept.size != store.picked().size) store.setPicked(kept)
      kept.map { mapOf("packageName" to it.first, "label" to it.second) }
    }
    Function("setPickedApps") { apps: List<Map<String, String>>, today: String ->
      val store = Store(ctx)
      store.setPicked(apps.mapNotNull { a -> a["packageName"]?.let { it to (a["label"] ?: it) } })
      if (store.since == null) store.since = today
    }
    Function("monitoringSince") { Store(ctx).since }

    Function("queryEvents") { from: Double, to: Double ->
      Events.read(ctx, from.toLong(), to.toLong()).map {
        mapOf("pkg" to it.pkg, "cls" to it.cls, "kind" to it.kind.name.lowercase(), "t" to it.t.toDouble())
      }
    }

    Function("setPlan") { json: String -> Store(ctx).planJson = json }
    Function("getTaps") { date: String ->
      val (back, extra) = Store(ctx).taps(date)
      mapOf("back" to back, "extra" to extra)
    }
  }
}
```

- [x] **Step 6: Build the app and run the Kotlin test**

Run (build env from Global Constraints):

```bash
npx expo prebuild --platform android --no-install
cd android && ./gradlew projects | grep -i usage
```

Expected: a project like `:usage-android`. Then (use the name printed):

```bash
./gradlew :usage-android:testDebugUnitTest && ./gradlew app:assembleDebug -PreactNativeArchitectures=arm64-v8a
```

Expected: `BUILD SUCCESSFUL` for both; `TrackerTest` 5 tests pass.

- [x] **Step 7: Check iOS does not link the module**

Run: `npx expo-modules-autolinking resolve --platform apple --json | grep -c usage-android`
Expected: `0`.

- [x] **Step 8: Gate and commit**

Run: `npm test && npm run typecheck && npm run lint`

```bash
git add modules/usage-android
git commit -m "feat(android): MkUsage native module, usage events and tracker (D-050)"
```

---

### Task 8: Kotlin — guard service, notifications, boot receiver

**Files:**
- Create: `modules/usage-android/android/src/main/java/expo/modules/mkusage/{GuardPlan.kt, Notifier.kt, GuardService.kt, BootReceiver.kt}`
- Create: `modules/usage-android/android/src/main/res/drawable-nodpi/mk_notify.png` (copy of `assets/android-icon-monochrome.png`)
- Modify: `modules/usage-android/android/src/main/AndroidManifest.xml` (add `<application>` with service + receiver)
- Modify: `modules/usage-android/android/src/main/java/expo/modules/mkusage/MkUsageModule.kt` (start the service from `setPickedApps` and `setPlan`)

**Interfaces:**
- Consumes: `Tracker`, `Events`, `Perms`, `Day`, `Store` (Task 7); plan JSON shape `GuardPlan` (Task 3).
- Produces: `GuardService.start(ctx)`; `GuardPlan.parse(json): GuardPlan?`; `BlockActivity.show(ctx)` and `BlockActivity.visible` are referenced here and created in Task 9 — **Task 9 must land before the next build**, so build only at the end of Task 9 (this task's Step 6 builds with a temporary `BlockActivity` stub).

- [x] **Step 1: Plan parsing**

```kotlin
// modules/usage-android/android/src/main/java/expo/modules/mkusage/GuardPlan.kt
package expo.modules.mkusage

import org.json.JSONArray
import org.json.JSONObject

data class Shield(
  val id: String, val title: String, val subtitle: String, val mood: String,
  val back: String, val extra: String, val extraMinutes: Int, val nextId: String, val backTwin: String?,
)

/** Mirror of GuardPlan in src/platform/android/plan.ts (v1). */
data class GuardPlan(
  val rtl: Boolean, val appName: String, val limitMinutes: Int, val at50: Int, val at80: Int,
  val at50Texts: List<String>, val at80Texts: List<String>, val at100Texts: List<String>, val eveningTexts: List<String>,
  val firstShieldId: String, val shields: Map<String, Shield>, val ongoingTitle: String, val ongoingBody: String,
) {
  fun shield(id: String?): Shield = shields[id] ?: shields.getValue(firstShieldId)

  /** One variant per day and slot, like pickVariant on iOS. */
  fun pick(list: List<String>, day: String, slot: String): String? =
    if (list.isEmpty()) null else list[Math.floorMod("$day:$slot".hashCode(), list.size)]

  companion object {
    private fun strings(a: JSONArray) = (0 until a.length()).map { a.getString(it) }

    fun parse(json: String?): GuardPlan? = try {
      val o = JSONObject(json ?: return null)
      if (o.getInt("v") != 1) null else {
        val m = o.getJSONObject("messages")
        val arr = o.getJSONArray("shields")
        val shields = (0 until arr.length()).map { arr.getJSONObject(it) }.associate { s ->
          s.getString("id") to Shield(
            s.getString("id"), s.getString("title"), s.getString("subtitle"), s.getString("mood"),
            s.getString("back"), s.getString("extra"), s.getInt("extraMinutes"), s.getString("nextId"),
            if (s.isNull("backTwin")) null else s.getString("backTwin"),
          )
        }
        val ongoing = o.getJSONObject("ongoing")
        GuardPlan(
          o.getBoolean("rtl"), o.getString("appName"), o.getInt("limitMinutes"), o.getInt("at50"), o.getInt("at80"),
          strings(m.getJSONArray("at50")), strings(m.getJSONArray("at80")), strings(m.getJSONArray("at100")), strings(m.getJSONArray("evening")),
          o.getString("firstShieldId"), shields, ongoing.getString("title"), ongoing.getString("body"),
        )
      }
    } catch (e: Exception) { null }
  }
}
```

- [x] **Step 2: Notifications**

Copy the icon: `mkdir -p modules/usage-android/android/src/main/res/drawable-nodpi && cp assets/android-icon-monochrome.png modules/usage-android/android/src/main/res/drawable-nodpi/mk_notify.png`

```kotlin
// modules/usage-android/android/src/main/java/expo/modules/mkusage/Notifier.kt
// modules/usage-android/android/src/main/java/expo/modules/mkusage/Notifier.kt
package expo.modules.mkusage

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.os.Build

object Notifier {
  const val ONGOING_ID = 4201
  private const val GUARD = "mk.guard"
  private const val ALERTS = "mk.alerts"

  fun channels(ctx: Context, plan: GuardPlan) {
    if (Build.VERSION.SDK_INT < 26) return
    val nm = ctx.getSystemService(NotificationManager::class.java)
    nm.createNotificationChannel(NotificationChannel(GUARD, plan.ongoingTitle, NotificationManager.IMPORTANCE_LOW).apply { setShowBadge(false) })
    nm.createNotificationChannel(NotificationChannel(ALERTS, plan.appName, NotificationManager.IMPORTANCE_DEFAULT))
  }

  private fun builder(ctx: Context, channel: String): Notification.Builder =
    if (Build.VERSION.SDK_INT >= 26) Notification.Builder(ctx, channel) else @Suppress("DEPRECATION") Notification.Builder(ctx)

  private fun openApp(ctx: Context): PendingIntent? =
    ctx.packageManager.getLaunchIntentForPackage(ctx.packageName)?.let {
      PendingIntent.getActivity(ctx, 0, it, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
    }

  fun ongoing(ctx: Context, plan: GuardPlan): Notification = builder(ctx, GUARD)
    .setSmallIcon(R.drawable.mk_notify)
    .setContentTitle(plan.ongoingTitle)
    .setContentText(plan.ongoingBody)
    .setOngoing(true)
    .setContentIntent(openApp(ctx))
    .build()

  /** Minimal notification for a start without a plan: startForeground must still be called in time. */
  fun fallback(ctx: Context, title: String): Notification {
    if (Build.VERSION.SDK_INT >= 26) ctx.getSystemService(NotificationManager::class.java)
      .createNotificationChannel(NotificationChannel(GUARD, title, NotificationManager.IMPORTANCE_LOW).apply { setShowBadge(false) })
    return builder(ctx, GUARD).setSmallIcon(R.drawable.mk_notify).setContentTitle(title).setOngoing(true).build()
  }

  fun alert(ctx: Context, title: String, body: String, id: Int) {
    val n = builder(ctx, ALERTS).setSmallIcon(R.drawable.mk_notify).setContentTitle(title).setContentText(body)
      .setStyle(Notification.BigTextStyle().bigText(body)).setAutoCancel(true).setContentIntent(openApp(ctx)).build()
    try { ctx.getSystemService(NotificationManager::class.java).notify(id, n) } catch (e: SecurityException) { /* notifications are optional (D-019) */ }
  }
}
```

- [x] **Step 3: The service**

```kotlin
// modules/usage-android/android/src/main/java/expo/modules/mkusage/GuardService.kt
// modules/usage-android/android/src/main/java/expo/modules/mkusage/GuardService.kt
package expo.modules.mkusage

import android.app.Service
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.ServiceInfo
import android.os.Build
import android.os.Handler
import android.os.HandlerThread
import android.os.IBinder
import android.os.Looper
import android.os.PowerManager
import android.util.Log

/**
 * Light guard (D-050): sleeps with the screen off, checks every 30 s under the limit and every 2 s
 * near or past it. Counts today's time, sends the 50/80/100 % and evening messages and opens the block screen.
 */
class GuardService : Service() {
  companion object {
    private const val SLOW_MS = 30_000L
    private const val FAST_MS = 2_000L
    private const val NEAR_MS = 2 * 60_000L
    private const val LOOKBACK_MS = 3 * 60 * 60_000L

    fun start(ctx: Context) {
      val store = Store(ctx)
      val i = Intent(ctx, GuardService::class.java)
      if (GuardPlan.parse(store.planJson) == null || store.pickedPackages().isEmpty()) {
        try { ctx.stopService(i) } catch (e: Exception) { }
        return
      }
      try {
        if (Build.VERSION.SDK_INT >= 26) ctx.startForegroundService(i) else ctx.startService(i)
      } catch (e: Exception) { /* not allowed right now (background start); the next app open retries */ }
    }
  }

  private lateinit var thread: HandlerThread
  private lateinit var handler: Handler
  private lateinit var store: Store
  private var tracker: Tracker? = null
  private var trackerDay: String? = null
  private var trackerPicked: Set<String> = emptySet()
  private var catchUp = false
  private var screenOn = true
  private val tick = Runnable { runTick() }
  private val screen = object : BroadcastReceiver() {
    override fun onReceive(c: Context, i: Intent) {
      screenOn = i.action == Intent.ACTION_SCREEN_ON
      handler.removeCallbacks(tick)
      if (screenOn) handler.post(tick)
    }
  }

  override fun onCreate() {
    super.onCreate()
    store = Store(this)
    thread = HandlerThread("mk-guard").also { it.start() }
    handler = Handler(thread.looper)
    screenOn = getSystemService(PowerManager::class.java)?.isInteractive ?: true
    val filter = IntentFilter().apply { addAction(Intent.ACTION_SCREEN_ON); addAction(Intent.ACTION_SCREEN_OFF) }
    if (Build.VERSION.SDK_INT >= 33) registerReceiver(screen, filter, Context.RECEIVER_NOT_EXPORTED) else registerReceiver(screen, filter)
  }

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    val plan = GuardPlan.parse(store.planJson)
    try {
      val n = if (plan != null) {
        Notifier.channels(this, plan)
        Notifier.ongoing(this, plan)
      } else {
        val label = applicationInfo.loadLabel(packageManager).toString()
        Notifier.fallback(this, label)
      }
      if (Build.VERSION.SDK_INT >= 34) startForeground(Notifier.ONGOING_ID, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE)
      else startForeground(Notifier.ONGOING_ID, n)
    } catch (e: Exception) { // e.g. Android 15 refuses a foreground start from the background: do not crash-loop
      stopSelf(); return START_NOT_STICKY
    }
    if (plan == null || store.pickedPackages().isEmpty()) { stopSelf(); return START_NOT_STICKY }
    handler.removeCallbacks(tick)
    handler.post(tick)
    return START_STICKY
  }

  override fun onDestroy() {
    handler.removeCallbacks(tick)
    thread.quitSafely()
    try { unregisterReceiver(screen) } catch (e: IllegalArgumentException) { }
    super.onDestroy()
  }

  override fun onBind(intent: Intent?): IBinder? = null

  private fun runTick() {
    if (!screenOn) return
    var delay = SLOW_MS
    try { delay = check(); if (delay == Long.MAX_VALUE) return } catch (e: Exception) { Log.w("MkGuard", "tick failed", e) }
    handler.postDelayed(tick, delay)
  }

  /** One check; returns the wait before the next one (0 = stopped, do not repost). */
  private fun check(): Long {
    val plan = GuardPlan.parse(store.planJson)
    if (plan == null || store.pickedPackages().isEmpty()) { stopSelf(); return Long.MAX_VALUE }
    if (!Perms.usage(this)) return SLOW_MS // access revoked: no counting, no blocking
    val now = System.currentTimeMillis()
    val day = Day.key(now)
    if (store.day != day) { store.resetDay(day, plan.firstShieldId); tracker = null }
    val t = trackerFor(day, now)
    t.feed(Events.read(this, t.lastT + 1, now))
    val minutes = (t.totalMs(now) / 60_000L).toInt()

    thresholds(plan, day, minutes)
    catchUp = false
    if (Day.hour(now) in 21..22 && store.markSent("evening")) plan.pick(plan.eveningTexts, day, "evening")?.let { Notifier.alert(this, plan.appName, it, 4210) }

    val blocked = minutes >= plan.limitMinutes && now >= store.extraUntil
    if (blocked && t.pickedInFront() != null && Perms.overlay(this) && !BlockActivity.visible) BlockActivity.show(this)

    val extraLeft = store.extraUntil - now
    val near = (minutes >= plan.limitMinutes - 2 && now >= store.extraUntil) || extraLeft in 1..NEAR_MS
    return if (near) FAST_MS else SLOW_MS
  }

  private fun trackerFor(day: String, now: Long): Tracker {
    val picked = store.pickedPackages()
    tracker?.let { if (trackerDay == day && trackerPicked == picked) return it }
    val from = Day.start(now)
    val t = Tracker(picked, from)
    t.feed(Events.read(this, from - LOOKBACK_MS, now))
    tracker = t
    trackerDay = day
    trackerPicked = picked
    catchUp = true
    return t
  }

  /** After a fresh count, 50 % and 80 % already passed stay silent; 100 % still speaks (iOS quietUntil). */
  private fun thresholds(plan: GuardPlan, day: String, minutes: Int) {
    val slots = listOf(Triple("at50", plan.at50, plan.at50Texts), Triple("at80", plan.at80, plan.at80Texts), Triple("at100", plan.limitMinutes, plan.at100Texts))
    for ((slot, at, texts) in slots) {
      if (minutes < at || !store.markSent(slot)) continue
      if (catchUp && slot != "at100") continue
      val id = when (slot) { "at50" -> 4202; "at80" -> 4203; else -> 4204 }
      plan.pick(texts, day, slot)?.let { Notifier.alert(this, plan.appName, it, id) }
    }
  }
}
```

- [x] **Step 4: Boot receiver**

```kotlin
// modules/usage-android/android/src/main/java/expo/modules/mkusage/BootReceiver.kt
package expo.modules.mkusage

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

/** Starts the guard again after a reboot or an app update. */
class BootReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    if (intent.action == Intent.ACTION_BOOT_COMPLETED || intent.action == Intent.ACTION_MY_PACKAGE_REPLACED) GuardService.start(context)
  }
}
```

- [x] **Step 5: Manifest entries and service start from the module**

In `AndroidManifest.xml`, add before `</manifest>`:

```xml
  <application>
    <service
        android:name="expo.modules.mkusage.GuardService"
        android:exported="false"
        android:foregroundServiceType="specialUse">
      <property
          android:name="android.app.PROPERTY_SPECIAL_USE_FGS_SUBTYPE"
          android:value="Digital wellbeing: checks which app the user picked is in front to enforce the user's own daily limit" />
    </service>
    <receiver android:name="expo.modules.mkusage.BootReceiver" android:exported="true">
      <intent-filter>
        <action android:name="android.intent.action.BOOT_COMPLETED" />
        <action android:name="android.intent.action.MY_PACKAGE_REPLACED" />
      </intent-filter>
    </receiver>
  </application>
```

In `MkUsageModule.kt`, end `setPickedApps` and `setPlan` with a start:

```kotlin
    Function("setPickedApps") { apps: List<Map<String, String>>, today: String ->
      val store = Store(ctx)
      store.setPicked(apps.mapNotNull { a -> a["packageName"]?.let { it to (a["label"] ?: it) } })
      if (store.since == null) store.since = today
      GuardService.start(ctx)
    }
```

```kotlin
    Function("setPlan") { json: String ->
      Store(ctx).planJson = json
      GuardService.start(ctx)
    }
```

- [x] **Step 6: Temporary BlockActivity stub so this task builds (replaced in Task 9)**

```kotlin
// modules/usage-android/android/src/main/java/expo/modules/mkusage/BlockActivity.kt
package expo.modules.mkusage

import android.app.Activity
import android.content.Context

class BlockActivity : Activity() {
  companion object {
    @Volatile var visible = false
    fun show(ctx: Context) { }
  }
}
```

Run: `cd android && ./gradlew app:assembleDebug -PreactNativeArchitectures=arm64-v8a`
Expected: `BUILD SUCCESSFUL`.

- [x] **Step 7: Gate and commit**

Run: `npm test && npm run typecheck && npm run lint`

```bash
git add modules/usage-android
git commit -m "feat(android): light guard service with notifications and boot restart (D-050)"
```

---

### Task 9: Kotlin — block screen

**Files:**
- Modify (replace stub): `modules/usage-android/android/src/main/java/expo/modules/mkusage/BlockActivity.kt`
- Create: `modules/usage-android/android/src/main/res/drawable-nodpi/mk_shield_{tired,rotting,yogurt}.png` (copies of `assets/shield/*.png`)
- Modify: `modules/usage-android/android/src/main/AndroidManifest.xml` (activity entry)
- Test: `__tests__/platform/androidShieldArt.test.ts`

**Interfaces:**
- Consumes: `Store`, `GuardPlan`, `Day`, `GuardService.start` (Tasks 7–8).
- Produces: `BlockActivity.show(ctx: Context)`, `BlockActivity.visible`. Taps: «نرجع» → `back` +1 (every tap, like `ShieldActionExtension.swift`), swaps to `backTwin` when there is one, goes to the home screen. Extra → `extra` +1, `extraUntil = now + extraMinutes`, shield becomes `nextId`, closes.

- [x] **Step 1: Write the failing art test**

```ts
// __tests__/platform/androidShieldArt.test.ts
import { readFileSync } from 'node:fs';

test.each(['tired', 'rotting', 'yogurt'])('the Android block screen uses the same %s art as the iOS shield', (mood) => {
  const ios = readFileSync(`assets/shield/${mood}.png`);
  const android = readFileSync(`modules/usage-android/android/src/main/res/drawable-nodpi/mk_shield_${mood}.png`);
  expect(android.equals(ios)).toBe(true);
});
```

Run: `npx jest __tests__/platform/androidShieldArt.test.ts` — Expected: FAIL (files missing).

- [x] **Step 2: Copy the art**

```bash
for m in tired rotting yogurt; do cp assets/shield/$m.png modules/usage-android/android/src/main/res/drawable-nodpi/mk_shield_$m.png; done
```

Run: `npx jest __tests__/platform/androidShieldArt.test.ts` — Expected: PASS.

- [x] **Step 3: The block screen**

```kotlin
// modules/usage-android/android/src/main/java/expo/modules/mkusage/BlockActivity.kt
package expo.modules.mkusage

import android.app.Activity
import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.os.Build
import android.os.Bundle
import android.util.TypedValue
import android.view.Gravity
import android.view.View
import android.view.ViewGroup
import android.view.WindowInsets
import android.view.WindowInsetsController
import android.window.OnBackInvokedDispatcher
import android.widget.ScrollView
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.TextView

/** Our shield (D-050): same texts, art and buttons as the iOS shield, drawn from the stored plan. Colors: identity/colors.md. */
class BlockActivity : Activity() {
  companion object {
    @Volatile var visible = false
    private val BG = Color.rgb(251, 246, 238)
    private val INK = Color.rgb(36, 22, 29)
    private val INK2 = Color.rgb(107, 90, 98)
    private val BLUE = Color.rgb(29, 92, 158)

    fun show(ctx: Context) {
      ctx.startActivity(Intent(ctx, BlockActivity::class.java)
        .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_NO_ANIMATION))
    }
  }

  private fun dp(v: Int) = TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_DIP, v.toFloat(), resources.displayMetrics).toInt()

  private var acted = false

  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    if (Build.VERSION.SDK_INT >= 33) {
      onBackInvokedDispatcher.registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT) { goHome() }
    }
    render()
  }
  override fun onNewIntent(intent: Intent) { super.onNewIntent(intent); setIntent(intent); render() }

  override fun onResume() {
    super.onResume()
    // The block no longer applies (new day, or an extra is running): close without counting a tap.
    val store = Store(this)
    val now = System.currentTimeMillis()
    if (store.day != Day.key(now) || now < store.extraUntil) { finish(); return }
    visible = true
  }

  override fun onPause() { super.onPause(); visible = false }

  @Deprecated("Back leaves the blocked app like «نرجع», without a tap")
  override fun onBackPressed() { goHome() }

  private fun render() {
    acted = false
    val store = Store(this)
    val plan = GuardPlan.parse(store.planJson) ?: run { finish(); return }
    val s = plan.shield(store.shieldId)
    val art = when (s.mood) { "yogurt" -> R.drawable.mk_shield_yogurt; "rotting" -> R.drawable.mk_shield_rotting; else -> R.drawable.mk_shield_tired }

    val root = LinearLayout(this).apply {
      orientation = LinearLayout.VERTICAL
      gravity = Gravity.CENTER
      setBackgroundColor(BG)
      setPadding(dp(28), dp(48), dp(28), dp(40))
      layoutDirection = if (plan.rtl) View.LAYOUT_DIRECTION_RTL else View.LAYOUT_DIRECTION_LTR
    }
    // Mascot, title and subtitle sit centered in the space above the buttons, like the iOS shield.
    root.addView(space(), LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, 0, 1f))
    root.addView(ImageView(this).apply { setImageResource(art); importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_NO }, LinearLayout.LayoutParams(dp(160), dp(160)))
    root.addView(text(s.title, 24f, INK, bold = true), wrap(top = 24))
    root.addView(text(s.subtitle, 16f, INK2), wrap(top = 10))
    root.addView(space(), LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, 0, 1f))
    root.addView(text(s.back, 17f, Color.WHITE, bold = true).apply {
      background = GradientDrawable().apply { setColor(BLUE); cornerRadius = dp(28).toFloat() }
      setPadding(dp(20), dp(16), dp(20), dp(16))
      minHeight = dp(48)
      asButton()
      setOnClickListener { onBack(store, s) }
    }, LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT))
    root.addView(text(s.extra, 16f, BLUE, bold = true).apply {
      setPadding(dp(20), dp(16), dp(20), dp(8))
      minHeight = dp(48)
      asButton()
      setOnClickListener { onExtra(store, s) }
    }, LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT))
    val scroll = ScrollView(this).apply {
      isFillViewport = true
      setBackgroundColor(BG)
      addView(root, ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT))
    }
    // The window's decor view exists only after setContentView: set it first, then the bar appearance (else NPE).
    setContentView(scroll)
    // Edge-to-edge (API 35+): keep content clear of the system bars and cutout; dark bar icons on the light background.
    val base = intArrayOf(dp(28), dp(48), dp(28), dp(40))
    if (Build.VERSION.SDK_INT >= 30) {
      scroll.setOnApplyWindowInsetsListener { _, insets ->
        val i = insets.getInsets(WindowInsets.Type.systemBars() or WindowInsets.Type.displayCutout())
        root.setPadding(base[0] + i.left, base[1] + i.top, base[2] + i.right, base[3] + i.bottom)
        insets
      }
      window.insetsController?.setSystemBarsAppearance(
        WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS or WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS,
        WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS or WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS,
      )
      scroll.requestApplyInsets()
    }
  }

  private fun TextView.asButton() {
    accessibilityDelegate = object : View.AccessibilityDelegate() {
      override fun onInitializeAccessibilityNodeInfo(host: View, info: android.view.accessibility.AccessibilityNodeInfo) {
        super.onInitializeAccessibilityNodeInfo(host, info)
        info.className = android.widget.Button::class.java.name
      }
    }
  }

  private fun text(value: String, sp: Float, color: Int, bold: Boolean = false) = TextView(this).apply {
    text = value
    setTextSize(TypedValue.COMPLEX_UNIT_SP, sp)
    setTextColor(color)
    gravity = Gravity.CENTER // horizontal for the texts, vertical inside the buttons
    textAlignment = View.TEXT_ALIGNMENT_CENTER // every wrapped line centered, also in RTL
    if (bold) typeface = Typeface.DEFAULT_BOLD
  }

  private fun space() = View(this)
  private fun wrap(top: Int) = LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT).apply { topMargin = dp(top) }

  private fun onBack(store: Store, s: Shield) {
    if (acted) return; acted = true
    store.addTap("back", Day.key(System.currentTimeMillis()))
    s.backTwin?.let { store.shieldId = it }
    goHome()
  }

  private fun onExtra(store: Store, s: Shield) {
    if (acted) return; acted = true
    store.addTap("extra", Day.key(System.currentTimeMillis()))
    store.extraUntil = System.currentTimeMillis() + s.extraMinutes * 60_000L
    store.shieldId = s.nextId
    GuardService.start(this)
    finish()
  }

  private fun goHome() {
    startActivity(Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
    finish()
  }
}
```

- [x] **Step 4: Manifest entry**

Inside `<application>` in the module manifest, add:

```xml
    <activity
        android:name="expo.modules.mkusage.BlockActivity"
        android:exported="false"
        android:enableOnBackInvokedCallback="false"
        android:excludeFromRecents="true"
        android:launchMode="singleTask"
        android:taskAffinity="com.raedouerfelli.mkhayakh.block"
        android:theme="@android:style/Theme.Material.Light.NoActionBar" />
```

- [x] **Step 5: Build and install on the emulator**

```bash
cd android && ./gradlew app:assembleDebug -PreactNativeArchitectures=arm64-v8a && cd ..
~/Library/Android/sdk/platform-tools/adb install -r android/app/build/outputs/apk/debug/app-debug.apk
```

Expected: `BUILD SUCCESSFUL`, `Success`.

- [x] **Step 6: Gate and commit**

Run: `npm test && npm run typecheck && npm run lint`

```bash
git add modules/usage-android __tests__/platform/androidShieldArt.test.ts
git commit -m "feat(android): block screen with the iOS shield texts and art (D-050)"
```

---

### Task 10: Android app picker

**Files:**
- Modify (replace stub): `src/platform/android/AndroidAppPicker.tsx`
- Test: `__tests__/platform/androidAppPicker.test.tsx`

**Interfaces:**
- Consumes: `MkUsageNative`, `AppInfo` (Task 4), `AppPickerProps` (`src/platform/AppPicker.ts`), `copy.android.noApps` (Task 5).
- Produces: `AndroidAppPicker({ onDone, native? })`; `DEFAULT_PACKAGES = ['com.zhiliaoapp.musically', 'com.ss.android.ugc.trill', 'com.instagram.android']`.

- [x] **Step 1: Write the failing tests**

```tsx
// __tests__/platform/androidAppPicker.test.tsx
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import type { AppInfo, MkUsageNative } from '@/modules/usage-android';
import { ar } from '@/src/core/copy/ar-TN';
import { AndroidAppPicker } from '@/src/platform/android/AndroidAppPicker';

const apps: AppInfo[] = [
  { packageName: 'com.whatsapp', label: 'WhatsApp' },
  { packageName: 'com.instagram.android', label: 'Instagram' },
  { packageName: 'com.zhiliaoapp.musically', label: 'TikTok' },
];
const fake = (o: Partial<MkUsageNative> = {}) => ({
  listLauncherApps: jest.fn(async () => apps), getPickedApps: jest.fn(() => [] as AppInfo[]), setPickedApps: jest.fn(), ...o,
}) as unknown as MkUsageNative;

test('TikTok and Instagram come first and are pre-checked on first pick', async () => {
  const n = fake();
  await render(<AndroidAppPicker onDone={jest.fn()} native={() => n} />);
  await waitFor(() => expect(screen.getAllByRole('checkbox')).toHaveLength(3));
  const boxes = screen.getAllByRole('checkbox');
  expect(boxes[0]).toBeChecked();
  expect(boxes[1]).toBeChecked();
  expect(screen.getByRole('checkbox', { name: 'WhatsApp' })).not.toBeChecked();
});

test('saved picks win over the defaults; done saves labels without icons', async () => {
  const n = fake({ getPickedApps: jest.fn(() => [{ packageName: 'com.whatsapp', label: 'WhatsApp' }]) });
  const onDone = jest.fn();
  await render(<AndroidAppPicker onDone={onDone} native={() => n} />);
  await waitFor(() => expect(screen.getByRole('checkbox', { name: 'WhatsApp' })).toBeChecked());
  await fireEvent.press(screen.getByText(ar.picker.done));
  expect(n.setPickedApps).toHaveBeenCalledWith([{ packageName: 'com.whatsapp', label: 'WhatsApp' }], expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/));
  expect(onDone).toHaveBeenCalledWith(true);
});

test('nothing picked → onDone(false)', async () => {
  const n = fake({ listLauncherApps: jest.fn(async () => [apps[0]!]) });
  const onDone = jest.fn();
  await render(<AndroidAppPicker onDone={onDone} native={() => n} />);
  await waitFor(() => expect(screen.getAllByRole('checkbox')).toHaveLength(1));
  await fireEvent.press(screen.getByText(ar.picker.done));
  expect(onDone).toHaveBeenCalledWith(false);
});

test('a failed list shows the Android error', async () => {
  const n = fake({ listLauncherApps: jest.fn(async () => { throw new Error('x'); }) });
  await render(<AndroidAppPicker onDone={jest.fn()} native={() => n} />);
  await waitFor(() => expect(screen.getByText(ar.android.noApps)).toBeTruthy());
});
```

Run: `npx jest __tests__/platform/androidAppPicker.test.tsx` — Expected: FAIL (stub renders nothing).

- [x] **Step 2: Implement**

```tsx
// src/platform/android/AndroidAppPicker.tsx
import { useEffect, useMemo, useState } from 'react';
import { FlatList, Image, Pressable, Text, View } from 'react-native';
import { mkUsage, type AppInfo, type MkUsageNative } from '../../../modules/usage-android';
import { copy } from '../../core/copy';
import { toDateKey } from '../../core/dates';
import { Button } from '../../ui/components/Button';
import { colors, radius, type } from '../../ui/theme';
import type { AppPickerProps } from '../AppPicker';

export const DEFAULT_PACKAGES = ['com.zhiliaoapp.musically', 'com.ss.android.ugc.trill', 'com.instagram.android'];
const rank = (a: AppInfo) => (DEFAULT_PACKAGES.includes(a.packageName) ? 0 : 1);

export function AndroidAppPicker({ onDone, native = mkUsage }: AppPickerProps & { native?: () => MkUsageNative }) {
  const [apps, setApps] = useState<AppInfo[] | null>(null);
  const [picked, setPicked] = useState<ReadonlySet<string>>(new Set());
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    native().listLauncherApps().then((list) => {
      if (!alive) return;
      const sorted = [...list].sort((a, b) => rank(a) - rank(b) || a.label.localeCompare(b.label));
      const saved = native().getPickedApps().map((a) => a.packageName);
      setApps(sorted);
      setPicked(new Set(saved.length ? saved : sorted.filter((a) => rank(a) === 0).map((a) => a.packageName)));
    }).catch(() => { if (alive) setError(copy.android.noApps); });
    return () => { alive = false; };
  }, [native]);

  const toggle = (pkg: string) => setPicked((prev) => {
    const next = new Set(prev);
    if (next.has(pkg)) next.delete(pkg); else next.add(pkg);
    return next;
  });
  const chosen = useMemo(() => (apps ?? []).filter((a) => picked.has(a.packageName)), [apps, picked]);

  const done = () => {
    if (chosen.length === 0) { onDone(false); return; }
    try {
      native().setPickedApps(chosen.map(({ packageName, label }) => ({ packageName, label })), toDateKey(new Date()));
      onDone(true);
    } catch { setError(copy.recovery.sync); }
  };

  return (
    <View style={{ flex: 1, gap: 16 }}>
      {error && <Text style={[type.body, { color: colors.pinkDeep }]}>{error}</Text>}
      <FlatList
        style={{ flex: 1, borderRadius: radius.lg, backgroundColor: colors.card }}
        data={apps ?? []}
        keyExtractor={(a) => a.packageName}
        renderItem={({ item }) => {
          const on = picked.has(item.packageName);
          return (
            <Pressable accessibilityRole="checkbox" accessibilityLabel={item.label} accessibilityState={{ checked: on }}
              onPress={() => toggle(item.packageName)}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 10, minHeight: 56 }}>
              {item.icon ? <Image source={{ uri: item.icon }} style={{ width: 36, height: 36, borderRadius: 8 }} /> : <View style={{ width: 36, height: 36 }} />}
              <Text style={[type.body, { flex: 1, color: colors.ink }]}>{item.label}</Text>
              <View style={{ width: 26, height: 26, borderRadius: 13, borderWidth: 2, borderColor: colors.blue,
                backgroundColor: on ? colors.blue : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
                {on && <Text style={{ color: 'white', fontWeight: '700' }}>✓</Text>}
              </View>
            </Pressable>
          );
        }}
      />
      <Button label={copy.picker.done} onPress={done} />
    </View>
  );
}
```

(If `colors.card` / `colors.blue` / `colors.pinkDeep` / `colors.ink` names differ, use the ones `src/platform/ios/IosAppPicker.tsx` and `app/(onboarding)/permissions.tsx` use — those are the names listed here.)

- [x] **Step 3: Run the tests**

Run: `npx jest __tests__/platform/androidAppPicker.test.tsx __tests__/screens/pickApps.test.tsx`
Expected: PASS.

- [x] **Step 4: Gate and commit**

Run: `npm test && npm run typecheck && npm run lint`

```bash
git add src/platform/android/AndroidAppPicker.tsx __tests__/platform/androidAppPicker.test.tsx
git commit -m "feat(android): launcher app picker with TikTok and Instagram first (D-050)"
```

---

### Task 11: Android permission checklist

**Files:**
- Create: `src/platform/android/AndroidPermissions.tsx`
- Modify: `app/(onboarding)/permissions.tsx` (split: `IosPermissions` keeps the current body unchanged; default export chooses by platform)
- Modify: `docs/specs/2026-11-21-android-parity-design.md` (Flows §1: notifications asked after picking, like iOS)
- Test: `__tests__/platform/androidPermissions.test.tsx`

**Interfaces:**
- Consumes: `MkUsageNative` (Task 4), `copy.android.*` (Task 5), `useApp()` (`src/state/AppProvider`).
- Produces: `AndroidPermissions({ native? })` screen body; routes to `/pick-apps?next=/baseline` (onboarding) or `/pick-apps?next=/(tabs)` (re-grant) when both grants are on.

- [x] **Step 1: Write the failing tests**

```tsx
// __tests__/platform/androidPermissions.test.tsx
import { fireEvent, render, screen } from '@testing-library/react-native';
import { AppState } from 'react-native';
import type { MkUsageNative } from '@/modules/usage-android';
import { ar } from '@/src/core/copy/ar-TN';
import { createMemoryStore } from '@/src/core/history/store';
import { AndroidPermissions } from '@/src/platform/android/AndroidPermissions';
import { MockUsageSource } from '@/src/platform/mock/MockUsageSource';
import { AppProvider } from '@/src/state/AppProvider';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush, replace: mockPush, back: jest.fn() }) }));
beforeEach(() => mockPush.mockClear());

function fake(usage: boolean, overlay: boolean) {
  const state = { usage, overlay };
  const n = {
    hasUsageAccess: () => state.usage, canDrawOverlays: () => state.overlay,
    openUsageAccessSettings: jest.fn(), openOverlaySettings: jest.fn(), markAsked: jest.fn(),
  } as unknown as MkUsageNative;
  return { n, state };
}
const wrap = (n: MkUsageNative) => render(
  <AppProvider source={new MockUsageSource({ auth: 'notDetermined' })} store={createMemoryStore()}><AndroidPermissions native={() => n} /></AppProvider>,
);

test('the main button opens the first missing grant, in order', async () => {
  const { n, state } = fake(false, false);
  await wrap(n);
  await fireEvent.press(screen.getByRole('button', { name: ar.android.openNext }));
  expect(n.openUsageAccessSettings).toHaveBeenCalledTimes(1);
  state.usage = true; // granted in Settings; the tap re-reads it
  await fireEvent.press(screen.getByRole('button', { name: ar.android.openNext }));
  expect(n.openOverlaySettings).toHaveBeenCalledTimes(1);
  expect(n.openUsageAccessSettings).toHaveBeenCalledTimes(1);
});

test('coming back to the app re-reads the grants; both on → continue to the picker', async () => {
  const { n, state } = fake(false, false);
  const listeners: ((s: string) => void)[] = [];
  const spy = jest.spyOn(AppState, 'addEventListener').mockImplementation((_, cb) => { listeners.push(cb as (s: string) => void); return { remove: jest.fn() } as never; });
  try {
    await wrap(n);
    state.usage = true; state.overlay = true;
    for (const cb of listeners) cb('active');
    await fireEvent.press(await screen.findByRole('button', { name: ar.android.continue }));
    expect(mockPush).toHaveBeenCalledWith('/pick-apps?next=/baseline');
  } finally { spy.mockImplementation(() => ({ remove: jest.fn() }) as never); } // RN's jest setup already mocks AppState; mockRestore would blank it for later tests
});

test('each row says when it is done', async () => {
  const { n } = fake(true, false);
  await wrap(n);
  expect(screen.getByText(ar.android.usageTitle)).toBeTruthy();
  expect(screen.getAllByLabelText(ar.android.done)).toHaveLength(1);
});
```

Run: `npx jest __tests__/platform/androidPermissions.test.tsx` — Expected: FAIL (module missing).

- [x] **Step 2: Implement the Android screen body**

```tsx
// src/platform/android/AndroidPermissions.tsx
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, AppState, Pressable, Text, View } from 'react-native';
import { mkUsage, type MkUsageNative } from '../../../modules/usage-android';
import { copy } from '../../core/copy';
import { useApp } from '../../state/AppProvider';
import { Sticker } from '../../ui/art';
import { Button } from '../../ui/components/Button';
import { CloseButton } from '../../ui/components/CloseButton';
import { Scene, sheetStyle } from '../../ui/components/Scene';
import { Screen, ScreenHeading } from '../../ui/components/Screen';
import { Mascot } from '../../ui/mascot/Mascot';
import { colors, radius, type } from '../../ui/theme';

const read = (n: MkUsageNative) => ({ usage: n.hasUsageAccess(), overlay: n.canDrawOverlays() });

/** Android grants live in two Settings pages; the list re-reads them each time the user comes back (D-050). */
export function AndroidPermissions({ native = mkUsage }: { native?: () => MkUsageNative }) {
  const router = useRouter();
  const { onboarded } = useApp();
  const [st, setSt] = useState(() => read(native()));

  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') setSt(read(native())); });
    return () => sub.remove();
  }, [native]);

  const rowsFor = (s: { usage: boolean; overlay: boolean }) => [
    { key: 'usage', icon: 'hourglass' as const, title: copy.android.usageTitle, body: copy.android.usageBody, done: s.usage, open: () => native().openUsageAccessSettings() },
    { key: 'overlay', icon: 'apps' as const, title: copy.android.overlayTitle, body: copy.android.overlayBody, done: s.overlay, open: () => native().openOverlaySettings() },
  ];
  const rows = rowsFor(st);
  const next = rows.find((r) => !r.done);

  const go = (open: () => void) => {
    native().markAsked();
    try { open(); } catch { Alert.alert(copy.recovery.title, copy.recovery.settings); }
  };
  // Reads the grants again on tap: a Settings page may have changed them without an AppState change.
  const cta = () => {
    const fresh = read(native());
    setSt(fresh);
    const missing = rowsFor(fresh).find((r) => !r.done);
    if (missing) go(missing.open);
    else router.push(onboarded ? '/pick-apps?next=/(tabs)' : '/pick-apps?next=/baseline');
  };

  return (
    <Screen bleed bottom paddingBottom={8}>
      <Scene mood="ok" variant="strip" header={onboarded && (
        <View style={{ alignItems: 'flex-end', paddingHorizontal: 16 }}><CloseButton onPress={() => router.back()} /></View>
      )}>
        <Mascot mood="ok" size={124} accessibilityLabel={copy.appName} />
      </Scene>
      <View style={[sheetStyle, { flexGrow: 1, paddingHorizontal: 20, paddingTop: 18, gap: 10 }]}>
        <ScreenHeading style={type.heading}>{copy.onboarding.permTitle}</ScreenHeading>
        <Text style={[type.body, { color: colors.ink2 }]}>{copy.android.permBody}</Text>
        {rows.map((r) => (
          <Pressable key={r.key} accessibilityRole="button" accessibilityLabel={r.title} onPress={() => go(r.open)}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10, borderRadius: radius.lg, backgroundColor: colors.card }}>
            <Sticker name={r.icon} size={44} />
            <View style={{ flex: 1, gap: 1 }}>
              <Text style={type.cardTitle}>{r.title}</Text>
              <Text style={[type.caption, { color: colors.ink2 }]}>{r.body}</Text>
            </View>
            {r.done && <Text accessibilityLabel={copy.android.done} style={[type.cardTitle, { color: colors.blue }]}>✓</Text>}
          </Pressable>
        ))}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 4 }}>
          <Sticker name="lock" size={30} />
          <Text style={[type.label, { color: colors.ink2, flex: 1 }]}>{copy.onboarding.privacy}</Text>
        </View>
        <View style={{ flexGrow: 1 }} />
        <Button label={next ? copy.android.openNext : copy.android.continue} onPress={cta} />
      </View>
    </Screen>
  );
}
```

- [x] **Step 3: Route to it on Android only**

In `app/(onboarding)/permissions.tsx`:
1. Add `Platform` to the `react-native` import and `import { AndroidPermissions } from '@/src/platform/android/AndroidPermissions';`.
2. Rename `export default function Permissions() {` to `function IosPermissions() {` — the body stays byte-for-byte the same.
3. Add at the end of the file:

```tsx
/** iOS asks once in a system dialog; Android needs two Settings pages (D-050). */
export default function Permissions() {
  return Platform.OS === 'android' ? <AndroidPermissions /> : <IosPermissions />;
}
```

- [x] **Step 4: Spec correction (notifications stay optional)**

In `docs/specs/2026-11-21-android-parity-design.md`, Flows §1, replace the sentence starting "On Android the permissions screen shows a 3-step checklist" through "`notDetermined` from the three." with:

```markdown
On Android the permissions screen shows a 2-step checklist instead of iOS's one system dialog: Usage access and Display over other apps (each opens its system page). Status is read again when the app comes back to the front; each done row shows a check, and the main button opens the next missing one. Notifications stay optional like on iOS (D-019): they are asked right after picking apps, with the normal Android 13+ dialog. `requestAuthorization()` resolves `granted` only when both grants are on; it never opens Settings (refresh also calls it). `authorizationStatus()` is `granted`, `denied` once asked, else `notDetermined`.
```

- [x] **Step 5: Run the tests**

Run: `npx jest __tests__/platform/androidPermissions.test.tsx __tests__/screens/onboarding.test.tsx`
Expected: PASS — the onboarding tests run on the iOS path (`Platform.OS` is `ios` in jest-expo) and must pass unchanged.

- [x] **Step 6: Gate and commit**

Run: `npm test && npm run typecheck && npm run lint`

```bash
git add src/platform/android/AndroidPermissions.tsx "app/(onboarding)/permissions.tsx" docs/specs/2026-11-21-android-parity-design.md __tests__/platform/androidPermissions.test.tsx
git commit -m "feat(android): two-step permission checklist; notifications stay optional (D-050)

Spec corrected: notifications are asked after picking apps, like iOS (D-019)."
```

---

### Task 12: Home per-app card and battery tip

**Files:**
- Modify (replace stub): `src/platform/android/AndroidAppUsageView.tsx`
- Create: `src/platform/android/BatteryTip.tsx`
- Modify: `app/(tabs)/index.tsx` (the text breakdown only when there is no platform card)
- Modify: `app/(tabs)/settings.tsx` (render `BatteryTip` on Android)
- Test: `__tests__/platform/androidAppUsageView.test.tsx`, `__tests__/platform/batteryTip.test.tsx`

**Interfaces:**
- Consumes: `useApp().todayRecord.usage.minutesByApp` (package → minutes), `MkUsageNative.getPickedApps/getApps/openBatterySettings`, `copy.home.appUsage` (`'{n} د · {app}'`), `copy.heal.byApp`, `copy.android.battery*`.
- Produces: `AndroidAppUsageView({ dark, native? })`, `BatteryTip({ manufacturer?, native? })`, `AGGRESSIVE = ['xiaomi','redmi','poco','oppo','realme','vivo','huawei','honor','samsung','oneplus']`.

- [x] **Step 1: Write the failing tests**

```tsx
// __tests__/platform/androidAppUsageView.test.tsx
import { render, screen, waitFor } from '@testing-library/react-native';
import type { MkUsageNative } from '@/modules/usage-android';
import { fill } from '@/src/core/copy/copy';
import { ar } from '@/src/core/copy/ar-TN';
import { AndroidAppUsageView } from '@/src/platform/android/AndroidAppUsageView';

const mockToday = { usage: { minutesByApp: { 'com.instagram.android': 12, 'com.zhiliaoapp.musically': 40 } } };
jest.mock('@/src/state/AppProvider', () => ({ useApp: () => ({ todayRecord: mockToday }) }));

const n = {
  getPickedApps: () => [{ packageName: 'com.zhiliaoapp.musically', label: 'TikTok' }, { packageName: 'com.instagram.android', label: 'Instagram' }],
  getApps: async () => [],
} as unknown as MkUsageNative;

test('lists picked apps by minutes, most first, with their labels', async () => {
  await render(<AndroidAppUsageView dark={false} native={() => n} />);
  await waitFor(() => expect(screen.getByText(fill(ar.home.appUsage, { n: 40, app: 'TikTok' }))).toBeTruthy());
  const rows = screen.getAllByText(/د ·/).map((t) => t.props.children);
  expect(rows).toEqual([fill(ar.home.appUsage, { n: 40, app: 'TikTok' }), fill(ar.home.appUsage, { n: 12, app: 'Instagram' })]);
});
```

```tsx
// __tests__/platform/batteryTip.test.tsx
import { fireEvent, render, screen } from '@testing-library/react-native';
import type { MkUsageNative } from '@/modules/usage-android';
import { ar } from '@/src/core/copy/ar-TN';
import { BatteryTip } from '@/src/platform/android/BatteryTip';

const n = { openBatterySettings: jest.fn() } as unknown as MkUsageNative;

test('shown on phone makers that kill background apps, opens battery settings', async () => {
  await render(<BatteryTip manufacturer="Xiaomi" native={() => n} />);
  await fireEvent.press(screen.getByRole('button', { name: ar.android.batteryCta }));
  expect(n.openBatterySettings).toHaveBeenCalled();
});

test('hidden on Google Pixel', async () => {
  await render(<BatteryTip manufacturer="Google" native={() => n} />);
  expect(screen.queryByText(ar.android.batteryTitle)).toBeNull();
});
```

Run: `npx jest __tests__/platform/androidAppUsageView.test.tsx __tests__/platform/batteryTip.test.tsx` — Expected: FAIL.

- [x] **Step 2: Implement the card**

```tsx
// src/platform/android/AndroidAppUsageView.tsx
import { useEffect, useState } from 'react';
import { Image, Text, View } from 'react-native';
import { mkUsage, type MkUsageNative } from '../../../modules/usage-android';
import { copy } from '../../core/copy';
import { fill } from '../../core/copy/copy';
import { useApp } from '../../state/AppProvider';
import { colors, night, type } from '../../ui/theme';
import type { AppUsageViewProps } from '../AppUsageView';

const MAX_ROWS = 5;

/** Android gives real per-app minutes to JS, so the card is drawn here (iOS uses the Screen Time report). */
export function AndroidAppUsageView({ dark, native = mkUsage }: AppUsageViewProps & { native?: () => MkUsageNative }) {
  const byApp = useApp().todayRecord?.usage.minutesByApp ?? {};
  const [icons, setIcons] = useState<Record<string, string>>({});
  const labels = Object.fromEntries(native().getPickedApps().map((a) => [a.packageName, a.label]));
  const rows = Object.entries(byApp).filter(([pkg]) => pkg in labels).sort((a, b) => b[1] - a[1]).slice(0, MAX_ROWS);
  const key = rows.map(([p]) => p).join(',');

  useEffect(() => {
    let alive = true;
    if (key) native().getApps(key.split(',')).then((list) => {
      if (alive) setIcons(Object.fromEntries(list.filter((a) => a.icon).map((a) => [a.packageName, a.icon!])));
    }).catch(() => {});
    return () => { alive = false; };
  }, [key, native]);

  if (rows.length === 0) return null;
  const palette = dark ? night : colors;
  const max = Math.max(1, ...rows.map(([, m]) => m));
  return (
    <View style={{ gap: 8 }}>
      {rows.map(([pkg, minutes]) => (
        <View key={pkg} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 32 }}>
          {icons[pkg] ? <Image source={{ uri: icons[pkg] }} style={{ width: 24, height: 24, borderRadius: 6 }} /> : <View style={{ width: 24 }} />}
          <View style={{ flex: 1, gap: 3 }}>
            <Text style={[type.label, { color: palette.ink }]}>{fill(copy.home.appUsage, { n: minutes, app: labels[pkg]! })}</Text>
            <View style={{ height: 4, borderRadius: 2, backgroundColor: palette.blue, width: `${Math.round((minutes / max) * 100)}%` }} />
          </View>
        </View>
      ))}
    </View>
  );
}
```

(`night` and `colors` come from `src/ui/theme` — `app/(tabs)/index.tsx` uses both. If `night.blue` does not exist, use `colors.blue` for the bar in both themes.)

- [x] **Step 3: Implement the battery tip**

```tsx
// src/platform/android/BatteryTip.tsx
import * as Device from 'expo-device';
import { Text, View } from 'react-native';
import { mkUsage, type MkUsageNative } from '../../../modules/usage-android';
import { copy } from '../../core/copy';
import { Button } from '../../ui/components/Button';
import { colors, radius, type } from '../../ui/theme';

export const AGGRESSIVE = ['xiaomi', 'redmi', 'poco', 'oppo', 'realme', 'vivo', 'huawei', 'honor', 'samsung', 'oneplus'];

/** Phone makers whose battery savers stop background services (D-050, spec Errors). */
export function BatteryTip({ manufacturer = Device.manufacturer ?? '', native = mkUsage }: { manufacturer?: string; native?: () => MkUsageNative }) {
  if (!AGGRESSIVE.includes(manufacturer.toLowerCase())) return null;
  return (
    <View style={{ padding: 14, borderRadius: radius.lg, backgroundColor: colors.blueSoft, gap: 8 }}>
      <Text style={[type.cardTitle, { color: colors.blue }]}>{copy.android.batteryTitle}</Text>
      <Text style={[type.caption, { color: colors.ink }]}>{copy.android.batteryBody}</Text>
      <Button variant="ghost" size="compact" label={copy.android.batteryCta} onPress={() => native().openBatterySettings()} />
    </View>
  );
}
```

- [x] **Step 4: Home and Settings hooks**

In `app/(tabs)/index.tsx`, change

```ts
  const breakdown = byApp
```

to

```ts
  const breakdown = byApp && !AppUsageView
```

(iOS device: `AppUsageView` exists and `byApp` is undefined → no change; iOS simulator mock: `AppUsageView` is null → no change; Android: the card replaces the text.)

In `app/(tabs)/settings.tsx`: add `Platform` to the `react-native` import, `import { BatteryTip } from '@/src/platform/android/BatteryTip';`, and right after the line `<ScreenHeading style={[type.display, { paddingHorizontal: 4 }]}>{copy.settings.title}</ScreenHeading>` add:

```tsx
        {Platform.OS === 'android' && <BatteryTip />}
```

- [x] **Step 5: Run the tests**

Run: `npx jest __tests__/platform/androidAppUsageView.test.tsx __tests__/platform/batteryTip.test.tsx __tests__/screens/home.test.tsx __tests__/screens/settings.test.tsx`
Expected: PASS (home and settings tests unchanged).

- [x] **Step 6: Gate and commit**

Run: `npm test && npm run typecheck && npm run lint`

```bash
git add src/platform/android "app/(tabs)/index.tsx" "app/(tabs)/settings.tsx" __tests__/platform/androidAppUsageView.test.tsx __tests__/platform/batteryTip.test.tsx
git commit -m "feat(android): per-app card on home and battery tip in settings (D-050)"
```

---

### Task 13: Emulator QA

**Files:**
- Create: `docs/qa/android-checklist.md`

- [x] **Step 1: Build, install, start Metro**

```bash
npx expo run:android --device emulator-5554
```

Expected: app opens on the Pixel 9 emulator. Install TikTok or Instagram from the Play Store on the emulator (sign in with a test Google account), or use any two installed apps (e.g. Chrome, YouTube) as picked apps for the checks.

- [x] **Step 2: Write the checklist and run every line**

Create `docs/qa/android-checklist.md` with this table and fill the Result column (✓ / ✗ + note). To fast-forward time, set a small limit (the smallest the limit picker allows) and use the app for real; do not change the device clock (usage events depend on it).

```markdown
# Android emulator checklist (D-050)

Date · device (Pixel 9 emulator, API 36) · build (debug)

| # | Check | How | Result |
|---|---|---|---|
| 1 | Language → welcome → permissions shows 2 rows | fresh install | |
| 2 | «نحلّ الإعدادات» opens Usage access; back in app the row shows ✓ | grant it | |
| 3 | Second tap opens Display over other apps; ✓ after granting | grant it | |
| 4 | Continue → picker lists launcher apps, TikTok/Instagram first and checked | | |
| 5 | Done → notification dialog (Android 13+) → limit pick → home | | |
| 6 | Ongoing notification «مخيّخ يراقب» is shown, low priority | pull shade | |
| 7 | Use a picked app 3 min → home minutes and per-app card match Settings → Digital Wellbeing (±1 min) | | |
| 8 | 50 % and 80 % notifications arrive once each | | |
| 9 | At the limit the block screen covers the picked app with the iOS texts and mascot | | |
| 10 | «نرجع» → home screen; reopening the app shows the twin shield without +2 HP | | |
| 11 | Extra time → app usable for the extra length, then blocked again with one extra less | | |
| 12 | After the last extra, only the dearer 5-minute extra is offered | | |
| 13 | HP on home reflects back/extra taps (score rules D-043) | | |
| 14 | Back gesture on the block screen goes home | | |
| 15 | Screen off 1 min, on → guard resumes (block still shown in the picked app) | | |
| 16 | `adb reboot` → guard notification returns without opening the app | | |
| 17 | Revoke Usage access → home shows the access-lost card, no block, no crash | | |
| 18 | Uninstall a picked app → it disappears from the card, no crash | | |
| 19 | Arabic layout is RTL on the block screen; French/English LTR | switch language | |
| 20 | Evening message at 21:00 (set emulator time zone so 21:00 is near, or check next evening) | | |
| 21 | Battery tip hidden on the emulator (manufacturer Google) | Settings tab | |
```

- [x] **Step 3: Fix what fails**

For each ✗, fix it in the task's code (TDD where it is TS), re-run the line, and note the fix in the Result column.

- [x] **Step 4: Commit**

```bash
git add docs/qa/android-checklist.md
git commit -m "docs(qa): Android emulator checklist (D-050)"
```

(Include any fix files in the commit that fixed them, one commit per fix with a `fix(android): …` message.)

---

### Task 14: Play release plumbing and listing

**Files:**
- Create: `plugins/withAndroidSigning.js`
- Modify: `app.json` (`android.versionCode`, plugin entry)
- Create: `store/google-play/{ar,fr,en}/listing.md`, `store/google-play/data-safety.md`, `store/google-play/fgs-declaration.md`, `store/google-play/README.md`
- Create: `scripts/compose-play-images.mjs` (real emulator captures framed, replaces the planned `scripts/play-screenshots.mjs`), `scripts/export-android-icons.mjs`, `store/source/captures-android/<lang>/01–06.png` + README; Modify: `package.json` (scripts `store:play`, `android:icons`)
- Modify (added in the session, see corrections): `assets/android-icon-*.png`, `modules/usage-android/.../drawable-nodpi/mk_notify.png`, `src/platform/index.ts` + `src/platform/mock/storeCapture.ts` (`isStoreCapture`), `src/core/copy/{ar-TN,fr,en}.ts` (`marketing.playBlockScreenshot`), `site/{,fr/,en/}privacy/index.html` (Android section)
- Modify: `scripts/check-store.mjs` (Play listing limits and screenshots)
- Test: `__tests__/scripts/withAndroidSigning.test.ts`, `__tests__/scripts/checkStore.test.ts` (add cases)

**Interfaces:**
- Produces: release `.aab` signed with the owner's upload key when `MKHAYAKH_UPLOAD_*` Gradle properties exist (debug-signed otherwise — Play rejects those, by design).

- [x] **Step 1: Write the failing plugin test**

```ts
// __tests__/scripts/withAndroidSigning.test.ts
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { patchBuildGradle } = require('../../plugins/withAndroidSigning');

const gradle = `android {
    signingConfigs {
        debug {
            storeFile file('debug.keystore')
        }
    }
    buildTypes {
        debug {
            signingConfig signingConfigs.debug
        }
        release {
            // Caution! In production, you need to generate your own keystore file.
            signingConfig signingConfigs.debug
            minifyEnabled false
        }
    }
}`;

test('adds an upload config and uses it for release only', () => {
  const out = patchBuildGradle(gradle);
  expect(out).toContain('upload {');
  expect(out).toContain("storeFile file(MKHAYAKH_UPLOAD_STORE_FILE)");
  expect(out.match(/signingConfig signingConfigs\.debug/g)).toHaveLength(1); // debug build type keeps debug
  expect(out).toContain("signingConfig project.hasProperty('MKHAYAKH_UPLOAD_STORE_FILE') ? signingConfigs.upload : signingConfigs.debug");
});

test('idempotent', () => {
  expect(patchBuildGradle(patchBuildGradle(gradle))).toBe(patchBuildGradle(gradle));
});
```

Run: `npx jest __tests__/scripts/withAndroidSigning.test.ts` — Expected: FAIL.

- [x] **Step 2: Implement the plugin**

```js
// plugins/withAndroidSigning.js
const { withAppBuildGradle } = require('@expo/config-plugins');

/**
 * Release builds are signed with the owner's upload key (Play App Signing) read from
 * ~/.gradle/gradle.properties: MKHAYAKH_UPLOAD_STORE_FILE, _STORE_PASSWORD, _KEY_ALIAS, _KEY_PASSWORD.
 * No secret lives in the repo. Without them the release stays debug-signed and Play refuses it.
 */
function patchBuildGradle(g) {
  if (g.includes('MKHAYAKH_UPLOAD_STORE_FILE')) return g;
  const upload = `signingConfigs {
        upload {
            if (project.hasProperty('MKHAYAKH_UPLOAD_STORE_FILE')) {
                storeFile file(MKHAYAKH_UPLOAD_STORE_FILE)
                storePassword MKHAYAKH_UPLOAD_STORE_PASSWORD
                keyAlias MKHAYAKH_UPLOAD_KEY_ALIAS
                keyPassword MKHAYAKH_UPLOAD_KEY_PASSWORD
            }
        }`;
  return g
    .replace(/signingConfigs \{/, upload)
    .replace(/(release \{[\s\S]*?)signingConfig signingConfigs\.debug/,
      "$1signingConfig project.hasProperty('MKHAYAKH_UPLOAD_STORE_FILE') ? signingConfigs.upload : signingConfigs.debug");
}

module.exports = function withAndroidSigning(config) {
  return withAppBuildGradle(config, (cfg) => {
    cfg.modResults.contents = patchBuildGradle(cfg.modResults.contents);
    return cfg;
  });
};
module.exports.patchBuildGradle = patchBuildGradle;
```

Run: `npx jest __tests__/scripts/withAndroidSigning.test.ts` — Expected: PASS.

- [x] **Step 3: app.json**

In `app.json`: inside `"android"`, after `"package"`, add `"versionCode": 1,`. In `"plugins"`, after `"./plugins/withExtensionBuildNumbers"`, add `"./plugins/withAndroidSigning"`. Do not touch the `ios` block.

- [x] **Step 4: Play listing files**

Create `store/google-play/ar/listing.md`, `fr/listing.md`, `en/listing.md` with the sections `## Title` (≤ 30), `## Short description` (≤ 80), `## Full description` (≤ 4000). Source the words from `store/app-store/<lang>/listing.md` (Name → Title, Subtitle/Promotional text → Short description, Description → Full description), replacing iPhone/Screen Time wording with phone/usage access, and replacing any "math" game mention with the daily puzzle «مخاخ الحومة» (D-048). Add to each Full description one paragraph (in that language) explaining that the app needs Usage access and Display over other apps to count time and show the break screen, and that nothing leaves the phone.

Create `store/google-play/data-safety.md`:

```markdown
# Play data safety answers (D-050)

- Does the app collect or share any of the required user data types? **No.**
- Usage data (app interactions) is read on the device to compute the daily score and is never sent off the device. No account, no analytics, no ads, no network calls for user data (AGENTS.md).
- Is all user data encrypted in transit? Not applicable (no data transmitted).
- Can users request deletion? Uninstalling the app deletes all data.
```

Create `store/google-play/fgs-declaration.md`:

```markdown
# Foreground service declaration — special use (D-050)

**Use case:** Digital wellbeing. The user picks apps (usually TikTok and Instagram) and sets a daily limit. The service checks which picked app is in front (every 30 seconds, every 2 seconds near the limit, paused while the screen is off) so the app can count the user's time and show the user's own break screen when the limit is reached.

**Why a foreground service:** Android has no event for "the user switched apps"; the limit must be enforced while the user is inside another app, so the check must keep running. WorkManager runs at most every 15 minutes, which would let the user pass the limit by up to 15 minutes.

**User-visible:** a low-priority ongoing notification ("Mkhayakh is watching") that opens the app. The user stops it by removing their picked apps or uninstalling.

**Video (owner records):** 30–60 s screen recording on a phone: open Mkhayakh → picked apps and limit → open TikTok → limit reached → break screen with «نرجع» and extra time.
```

Create `store/google-play/README.md` listing the owner-only steps:

```markdown
# Google Play release — owner steps (D-050)

1. Upload key (once): `keytool -genkeypair -v -storetype PKCS12 -keystore ~/keys/mkhayakh-upload.p12 -alias upload -keyalg RSA -keysize 2048 -validity 10000`. Keep it outside the repo; back it up.
2. `~/.gradle/gradle.properties`: `MKHAYAKH_UPLOAD_STORE_FILE=/Users/<you>/keys/mkhayakh-upload.p12`, `MKHAYAKH_UPLOAD_STORE_PASSWORD=…`, `MKHAYAKH_UPLOAD_KEY_ALIAS=upload`, `MKHAYAKH_UPLOAD_KEY_PASSWORD=…`.
3. Build: `npx expo prebuild --platform android --clean && cd android && ./gradlew bundleRelease` → `android/app/build/outputs/bundle/release/app-release.aab`.
4. Play Console: create the app (default language Arabic), enable Play App Signing, upload the `.aab` to a closed testing track.
5. Store listing: texts from `store/google-play/<lang>/listing.md`, `feature-graphic-1024x500.png`, `icon-512.png`, screenshots from `store/google-play/<lang>/screenshots/`.
6. App content: privacy policy URL (same as App Store), data safety from `data-safety.md`, foreground service declaration from `fgs-declaration.md` + video, target audience 13+, no ads.
7. A personal developer account created after November 2023 must run the closed test with at least 12 testers for 14 days in a row before applying for production.
```

- [x] **Step 5: Play screenshots (2:1 max ratio)**

> **Corrected (controller ruling, Task 14 session):** the padded-iPhone script below was not used: Play shows Android UI. Instead, real Pixel 9 emulator captures (store-capture fixtures `happy` / `low` / `welcome`, plus the real `BlockActivity` as `06.png`) live in `store/source/captures-android/<lang>/` (1080 × 2424, provenance in its README), and `npm run store:play` (`node --experimental-strip-types scripts/compose-play-images.mjs`) frames them in the App Store style (title from `copy.marketing.screenshots` + `marketing.playBlockScreenshot`, app name, rounded capture on `store/source/backgrounds/portrait.png`) at 1080 × 2160: **18 PNGs** (6 per language). On Android a fixture now gets no native per-app card (`createAppUsageView` → null while `isStoreCapture`), so the mock usage card shows the TikTok / Instagram split as on the iOS simulator. The checker (Step 6) expects 6 Play screenshots per language.
>
> Also done in this task: the Android launcher icon was still the Expo template → `npm run android:icons` exports the adaptive icon (foreground = `identity/logo/app-icon.svg` without its sky, scaled 0.64 into the safe zone; background = the sky gradient; monochrome = `glyph-mono.svg`) and the branded white notification glyph (`mk_notify.png`, 96 × 96); `app.json` adaptive background `#1D5C9E`; `android.blockedPermissions` drops the unused storage permissions; the privacy pages gain an Android section (Usage access, Display over other apps, ongoing notification).

```js
// scripts/play-screenshots.mjs
// Play refuses phone screenshots longer than 2:1; the App Store ones are 1320 × 2868 (2.17:1).
// This fits each into a 1080 × 2160 canvas on the brand cream (identity/colors.md).
import { Resvg } from '@resvg/resvg-js';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const W = 1080, H = 2160, BG = '#FBF6EE';
const h = H, w = Math.round((1320 / 2868) * h), x = Math.round((W - w) / 2);
for (const lang of ['ar', 'fr', 'en']) {
  mkdirSync(`store/google-play/${lang}/screenshots`, { recursive: true });
  for (let n = 1; n <= 5; n++) {
    const src = readFileSync(`store/app-store/${lang}/screenshots/0${n}.png`).toString('base64');
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><rect width="100%" height="100%" fill="${BG}"/><image x="${x}" y="0" width="${w}" height="${h}" href="data:image/png;base64,${src}"/></svg>`;
    writeFileSync(`store/google-play/${lang}/screenshots/0${n}.png`, new Resvg(svg, { fitTo: { mode: 'original' } }).render().asPng());
  }
}
console.log('Play screenshots written');
```

Add `"store:play": "node scripts/play-screenshots.mjs"` to `package.json` scripts, then run `npm run store:play`.
Expected: 15 PNGs at 1080 × 2160.

- [x] **Step 6: Extend the store checker (TDD)**

In `__tests__/scripts/checkStore.test.ts`, the temp store must now also hold Play listings, or every existing test fails. Add after the `write` helper:

```ts
const playSections = ['Title', 'Short description', 'Full description'];
const playListing = (overrides: Record<string, string> = {}) => playSections.map(h => `## ${h}\n${overrides[h] ?? 'Example'}\n`).join('\n');
const writePlay = (lang: string, body: string) => writeFileSync(join(root, 'google-play', lang, 'listing.md'), body);
```

In `beforeEach`, inside the language loop, add:

```ts
    mkdirSync(join(root, 'google-play', lang), { recursive: true });
    writePlay(lang, playListing());
```

Append:

```ts
test.each([['Title', 30], ['Short description', 80], ['Full description', 4000]] as const)('rejects an oversized Play %s', (heading, limit) => {
  writePlay('ar', playListing({ [heading]: 'x'.repeat(limit + 1) }));
  const result = run();
  expect(result.status).toBe(1);
  expect(result.stderr).toContain(`google-play/ar/listing.md: ${heading}: ${limit + 1} characters exceeds ${limit}`);
});
test('reports a missing Play listing', () => {
  rmSync(join(root, 'google-play', 'fr', 'listing.md'));
  expect(run().stderr).toContain('google-play/fr/listing.md: missing listing');
});
```

Run: `npx jest __tests__/scripts/checkStore.test.ts` — Expected: the new tests FAIL.

Then in `scripts/check-store.mjs`: add `export const PLAY_LIMITS = { Title: 30, 'Short description': 80, 'Full description': 4000 };`, then turn the body of `checkStore`'s language loop into a helper `checkListing(directory, file, limits, issues)` (same parsing and messages; the `Keywords` byte check stays inside, it only matches the App Store key) and call it twice per language: `checkListing(directory, \`app-store/${lang}/listing.md\`, LIMITS, issues)` and `checkListing(directory, \`google-play/${lang}/listing.md\`, PLAY_LIMITS, issues)`. Extend `checkStoreImages` with `[`google-play/${lang}/screenshots/0${n}.png`, 1080, 2160]` for n = 1..5 in each language.

Run: `npx jest __tests__/scripts/checkStore.test.ts && npm run store:check`
Expected: PASS and `Store listings and requested assets OK`.

- [x] **Step 7: Release build smoke (debug-signed if no key yet)**

> **Corrected (Task 14 session):** the first `bundleRelease` failed in `:app:lintVitalRelease` (`ExtraTranslation`): `app.json` `locales` files had a top-level `CFBundleDisplayName`, which Expo writes to Android `values-b+<lang>/strings.xml` too, while the default `values/strings.xml` lacks it. `locales/{ar,fr,en}.json` now nest it under `ios` and translate Android's `app_name` under `android` (the iOS resolution is byte-identical; checked with `getResolvedLocalesAsync`, and `ios:fingerprint` unchanged). Guard: `__tests__/scripts/appLocales.test.ts`. Run prebuild with `--clean` once so the stale `values-b+*` files go.

```bash
npx expo prebuild --platform android --no-install && cd android && ./gradlew bundleRelease && ls -la app/build/outputs/bundle/release/
```

Expected: `app-release.aab` exists. Do not upload it; the owner does, with the upload key.

- [x] **Step 8: Gate and commit**

Run: `npm test && npm run typecheck && npm run lint && npm run ios:fingerprint -- --check`

```bash
git add plugins/withAndroidSigning.js app.json store/google-play scripts/play-screenshots.mjs scripts/check-store.mjs package.json __tests__/scripts
git commit -m "release(android): signing plugin, Play listing, screenshots and declarations (D-050)"
```

---

### Task 15: iOS regression gate and handoff

**Files:**
- Modify: `docs/plans/2026-11-21-android-parity.md` (ticks), `docs/decisions.md` (D-050 status line), `docs/qa/launch-checklist.md` (Android section pointing at `store/google-play/README.md`), `AGENTS.md` plans row

- [x] **Step 1: Fingerprint**

Run: `npm run ios:fingerprint -- --check`
Expected: `iOS fingerprint unchanged`. If it changed, `diff` the two files; any change caused by Android work is a regression to fix before going on.

- [x] **Step 2: Untouched iOS files**

Run: `git diff --stat 544626e -- src/platform/ios targets modules/activity-report plugins/withExtensionBuildNumbers.js`
Expected: no output.

- [x] **Step 3: iOS simulator smoke**

```bash
npx expo run:ios --device "iPhone 17 Pro"
```

On the simulator: language → welcome → permissions (iOS screen, one button) → picker mock → limit → home; open the daily puzzle and finish one move. Expected: identical to before (mock source on simulator). Note the result in `docs/qa/android-checklist.md` under a heading `## iOS regression check`.

- [x] **Step 4: Full gate**

Run: `npm test && npm run typecheck && npm run lint && npm run store:check`
Expected: all pass.

- [x] **Step 5: Docs**

- `docs/decisions.md` D-050 Status → `active; built (simulator + emulator), Play submission pending (owner)`.
- `docs/qa/launch-checklist.md`: add `## Android (D-050)` with the unchecked owner steps from `store/google-play/README.md` and "owner approves the draft darija in `copy.android`".
- `AGENTS.md` plans row: add `2026-11-21-android-parity.md` as current.
- Tick every box in this plan.

- [x] **Step 6: Commit**

```bash
git add docs AGENTS.md
git commit -m "docs(android): iOS regression check passed, Play handoff (D-050)"
```

---

## Execution order

1 → 2 → 5 → 3 → 4 → 6 → 7 → 8 → 9 → 10 → 11 → 12 → 13 → 14 → 15 (Task 3 needs the copy keys from Task 5).
