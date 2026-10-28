# Wave 1 — app shell + core — implementation plan

> **For agentic workers (Codex, Claude):** execute this plan task by task, in order. Each task ends with tests passing and a commit. Steps use checkboxes (`- [ ]`); tick them as you go. Read `AGENTS.md` and the spec first. If something in this plan conflicts with the spec, stop and ask the owner.

**Goal:** A working مخيّخ app in the iOS simulator: onboarding, home, stats and settings screens, the animated mascot, and the full scoring/limit logic, all running on fake usage data (`MockUsageSource`).

**Architecture:** Expo (dev client, expo-router) app. All logic lives in pure TypeScript under `src/core` and is unit-tested first (TDD). Screens read state from one `AppProvider`, which talks to a `UsageSource` interface. Wave 2 adds the real iOS source behind the same interface.

**Tech stack:** Expo (latest stable SDK), TypeScript strict, expo-router, react-native-svg, react-native-reanimated, react-native-mmkv, @expo-google-fonts (Baloo Bhaijaan 2, IBM Plex Sans Arabic), Jest (jest-expo) + React Native Testing Library.

**Spec:** `docs/specs/2026-10-28-mkhayakh-mvp-design.md` — read it fully before Task 1. Visual reference: `identity/` and the canvas linked in `docs/decisions.md` D-013.

## Global constraints

- All user-facing text is Tunisian darija in Arabic script, and lives only in `src/core/copy/ar-TN.ts` (an ESLint rule enforces it from Task 1).
- Layout is right-to-left. Use `start`/`end` (`marginStart`, `paddingEnd`, …), never `left`/`right`, except inside the mascot SVG.
- Western digits only (45, not ٤٥).
- `src/core/**` must not import `react-native`, `expo-*`, `react` or `src/platform/**`.
- No network calls, no analytics, no accounts.
- Colors, fonts and sizes come only from `src/ui/theme` (Task 9). Never green for "success".
- Dates are `DateKey` strings `'YYYY-MM-DD'` in the device's local time zone.
- Every task: `npm test` and `npm run typecheck` pass before the commit.
- Out of scope for wave 1 (do not build): real iOS Screen Time, the native shield, notifications, dark mode, the mascot blink and mood-change shake (all in `docs/roadmap.md`).

## File map

```
app/_layout.tsx                    fonts, RTL check, AppProvider, onboarding gate
app/(onboarding)/_layout.tsx       stack
app/(onboarding)/welcome.tsx
app/(onboarding)/permissions.tsx
app/(onboarding)/baseline.tsx
app/(tabs)/_layout.tsx             tab bar
app/(tabs)/index.tsx               home
app/(tabs)/stats.tsx
app/(tabs)/settings.tsx
src/core/types.ts                  shared types (spec §3)
src/core/dates.ts                  DateKey helpers
src/core/score/score.ts            computeHp, moodFor
src/core/trend/trend.ts            trend, monthAverage, overall, bestDay
src/core/trend/calendar.ts         buildMonthCells
src/core/limit/limit.ts            roundTo5, startLimit, taperStep, resolveLimit, overrideLimit, …
src/core/copy/ar-TN.ts             every string
src/core/copy/copy.ts              fill, pickTone, pickVariant
src/core/copy/plan.ts              buildInterventionPlan
src/core/history/store.ts          KeyValueStore, createMemoryStore
src/core/history/repo.ts           HistoryRepo, defaultSettings
src/core/sync.ts                   syncHistory, completeOnboarding
src/platform/mock/MockUsageSource.ts
src/platform/mmkvStore.ts          MMKV-backed KeyValueStore
src/state/AppProvider.tsx          context + useApp()
src/ui/theme/index.ts              tokens
src/ui/mascot/Mascot.tsx
src/ui/components/{Screen,Button,Card,HpBadge,UsageBar,Scene,SpeechBubble,Calendar,TabIcon}.tsx
__tests__/…                        mirrors src/
```

---

### Task 1: Project scaffold and tooling

**Files:**
- Create: Expo project files at the repo root (`package.json`, `app.json`, `tsconfig.json`, `app/`, …)
- Create: `eslint.config.js`, `jest.setup.ts`, `__tests__/smoke.test.ts`
- Modify: `.gitignore`

**Interfaces:**
- Produces: `npm test`, `npm run typecheck`, `npm run lint`, `npx expo run:ios` all work.

- [x] **Step 1: Make the repo a git repo (skip if `git status` already works)**

```bash
git init
git add AGENTS.md CLAUDE.md docs identity
git commit -m "docs: decisions, roadmap, research, identity, spec and wave 1 plan"
```

- [x] **Step 2: Create the Expo app in a temp folder and move it to the root**

The repo root already holds `docs/` and `identity/`, so scaffold next to it:

```bash
npx create-expo-app@latest .expo-tmp --template blank-typescript
rsync -a --exclude .git .expo-tmp/ ./
rm -rf .expo-tmp
```

Use `app.config.ts` to read `ar.appName` from `src/core/copy/ar-TN.ts` (minimal copy file created now; expanded in Task 6); Arabic must not be duplicated in config. Then in `app.json` set `"name": "مخيّخ"`, `"slug": "mkhayakh"`, `"scheme": "mkhayakh"`, `"ios": { "bundleIdentifier": "com.raedouerfelli.mkhayakh", "supportsTablet": false }`, `"userInterfaceStyle": "light"`. (Ask the owner if a different bundle identifier is wanted; it must match the one used for the Family Controls entitlement request.)

- [x] **Step 3: Install dependencies**

```bash
npx expo install expo-router expo-linking expo-constants expo-status-bar react-native-safe-area-context react-native-screens react-native-svg react-native-reanimated react-native-mmkv expo-font expo-splash-screen expo-dev-client @expo-google-fonts/baloo-bhaijaan-2 @expo-google-fonts/ibm-plex-sans-arabic
npm install -D jest jest-expo @testing-library/react-native @types/jest eslint eslint-config-expo typescript
```

Set `"main": "expo-router/entry"` in `package.json` and add `"plugins": ["expo-router", "expo-font"]` to `app.json`. Delete the template's `App.tsx` and `index.ts` if present. Also install `react-native-worklets` (Reanimated 4), `react-native-nitro-modules` (MMKV 4), and use Node 22.22 (`.nvmrc`). Follow the react-native-reanimated install notes for the installed version (Babel plugin or worklets plugin).

- [x] **Step 4: Scripts, TypeScript, Jest**

SDK 58 uses TypeScript 6 and Jest 30. Use `setupFilesAfterEnv`, Reanimated's Jest resolver and `setUpTests()`, plus the `useReducedMotion` override. Add `allowImportingTsExtensions` for the dynamic Expo config's explicit `.ts` import; drop deprecated `baseUrl` (paths are root-relative), and explicitly include `types: ["jest", "node", "react"]`. Pin `react-dom` to `19.3.0` to match Expo's React version (npm otherwise selects an incompatible newer peer). Install `@react-native/jest-preset` and RNTL 14's `test-renderer` peer dependency.

In `package.json`:

```json
"scripts": {
  "start": "expo start --dev-client",
  "ios": "expo run:ios",
  "test": "jest --runInBand",
  "typecheck": "tsc --noEmit",
  "lint": "eslint ."
},
"jest": {
  "preset": "jest-expo",
  "setupFilesAfterEnv": ["./jest.setup.ts"],
  "resolver": "react-native-reanimated/jest/resolver",
  "moduleNameMapper": { "^@/(.*)$": "<rootDir>/$1" },
  "transformIgnorePatterns": [
    "node_modules/(?!((jest-)?react-native|@react-native(-community)?)|expo(nent)?|@expo(nent)?/.*|@expo-google-fonts/.*|react-navigation|@react-navigation/.*|react-native-svg)"
  ]
}
```

`tsconfig.json`:

```json
{
  "extends": "expo/tsconfig.base",
  "compilerOptions": {
    "allowImportingTsExtensions": true,
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "paths": {
      "@/*": [
        "./*"
      ]
    },
    "types": [
      "jest",
      "node",
      "react"
    ]
  },
  "include": [
    "**/*.ts",
    "**/*.tsx",
    ".expo/types/**/*.ts",
    "expo-env.d.ts"
  ]
}
```

`jest.setup.ts` (Reanimated 3 mock; for Reanimated 4 use the setup the library's testing docs give, keeping the `useReducedMotion` override):

```ts
import { setUpTests } from 'react-native-reanimated';
setUpTests();
jest.mock('react-native-reanimated', () => ({
  ...jest.requireActual('react-native-reanimated'),
  useReducedMotion: () => false,
}));
jest.mock('react-native-safe-area-context', () => jest.requireActual('react-native-safe-area-context/jest/mock').default);
```

- [x] **Step 5: ESLint 9 flat config (`eslint-config-expo/flat`) with the "no Arabic outside copy" rule**

`eslint.config.js`:

```js
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  { ignores: ['ios/**', 'android/**', 'dist/**', '.expo/**', 'design/**'] },
  {
    rules: {
      'no-restricted-syntax': [
        'error',
        { selector: 'Literal[value=/[\\u0600-\\u06FF]/]', message: 'Put user-facing text in src/core/copy/ar-TN.ts' },
        { selector: 'TemplateElement[value.raw=/[\\u0600-\\u06FF]/]', message: 'Put user-facing text in src/core/copy/ar-TN.ts' },
        { selector: 'JSXText[value=/[\\u0600-\\u06FF]/]', message: 'Put user-facing text in src/core/copy/ar-TN.ts' },
      ],
    },
  },
  { files: ['src/core/copy/ar-TN.ts'], rules: { 'no-restricted-syntax': 'off' } },
  {
    files: ['src/core/**'],
    rules: { 'no-restricted-imports': ['error', { patterns: ['react', 'react-native', 'react-native/*', 'expo', 'expo-*', '**/platform/**'] }] },
  },
]);
```

- [x] **Step 6: Smoke test**

`__tests__/smoke.test.ts`:

```ts
test('jest runs', () => {
  expect(1 + 1).toBe(2);
});
```

Run: `npm test && npm run typecheck && npm run lint` — Expected: all pass.

- [x] **Step 7: Temporary root screen and simulator run**

`app/_layout.tsx`:

```tsx
import { Stack } from 'expo-router';
export default function RootLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
```

`app/index.tsx`:

```tsx
import { View } from 'react-native';
export default function Index() {
  return <View style={{ flex: 1, backgroundColor: '#FBF6EE' }} />;
}
```

Run: `npx expo run:ios` — Expected: the app opens in the simulator with a cream screen. Verified on the dedicated Mkhayakh Wave 1 / iPhone 16 Pro simulator, iOS 18.4 (the existing iOS 26.3 simulator became unresponsive). Native build: 0 errors, 5 upstream warnings. (Expo Go is not supported: MMKV and, later, Screen Time need a dev build.)

- [x] **Step 8: Commit**

`.gitignore` must include `node_modules/`, `.expo/`, `ios/`, `android/`, `*.log`.

```bash
git add -A
git commit -m "chore: scaffold Expo app with router, jest, eslint copy rule"
```

---

### Task 2: Core types and date helpers

**Files:**
- Create: `src/core/types.ts`, `src/core/dates.ts`
- Test: `__tests__/core/dates.test.ts`

**Interfaces:**
- Produces: all types from spec §3 (`DateKey`, `DailyUsage`, `ShieldTaps`, `DayRecord`, `Settings`, `UsageSource`, `InterventionPlan`) plus `Mood`, `HistoryMap`, `TrendResult`; `toDateKey(d: Date): DateKey`, `fromDateKey(k): Date`, `addDays(k, n): DateKey`, `daysBetween(a, b): number` (b − a), `monthOf(k): string` ('YYYY-MM').

- [x] **Step 1: Write `src/core/types.ts`**

```ts
export type DateKey = string; // 'YYYY-MM-DD', device local time

export type Mood = 'happy' | 'ok' | 'tired' | 'rotting' | 'yogurt';

export interface DailyUsage {
  date: DateKey;
  totalMinutes: number;
  minutesByApp?: Record<string, number>;
  nightMinutes: number;
  longestSessionMin?: number;
  opens?: number;
}

export interface ShieldTaps {
  back: number;
  extra: number;
}

export interface DayRecord {
  usage: DailyUsage;
  taps: ShieldTaps;
  limitMinutes: number | null;
  hp: number;
}

export type HistoryMap = Record<DateKey, DayRecord>;

export interface Settings {
  onboardedAt: DateKey | null;
  baselineEndsOn: DateKey | null;
  limitMinutes: number | null;
  limitSetOn: DateKey | null;
  limitIsOverride: boolean;
  extraTapsPerDay: number;
  quietHours: { start: string; end: string };
  notificationsOn: boolean;
  roastOn: boolean;
}

export type TrendDirection = 'up' | 'down' | 'flat' | 'none';
export interface TrendResult {
  direction: TrendDirection;
  diff: number;
}

export type Tone = 'praise' | 'neutral' | 'roast';

export interface InterventionPlan {
  limitMinutes: number | null;
  extraTapsPerDay: number;
  messages: { at50: string[]; at80: string[]; at100: string[]; evening: string[] };
  shield: { title: string; subtitle: string; back: string; extra: string; noExtra: string };
  quietHours: { start: string; end: string };
  notificationsOn: boolean;
}

export type AuthStatus = 'granted' | 'denied' | 'notDetermined';

export interface UsageSource {
  requestAuthorization(): Promise<'granted' | 'denied'>;
  authorizationStatus(): Promise<AuthStatus>;
  pickApps(): Promise<boolean>;
  getUsage(date: DateKey): Promise<DailyUsage>;
  getShieldTaps(date: DateKey): Promise<ShieldTaps>;
  applyPlan(plan: InterventionPlan): Promise<void>;
}
```

- [x] **Step 2: Write the failing test `__tests__/core/dates.test.ts`**

```ts
import { addDays, daysBetween, fromDateKey, monthOf, toDateKey } from '@/src/core/dates';

describe('dates', () => {
  test('toDateKey pads month and day', () => {
    expect(toDateKey(new Date(2026, 0, 5))).toBe('2026-01-05');
  });
  test('fromDateKey round-trips', () => {
    expect(toDateKey(fromDateKey('2026-10-28'))).toBe('2026-10-28');
  });
  test('addDays crosses month and year ends', () => {
    expect(addDays('2026-10-31', 1)).toBe('2026-11-01');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
  });
  test('daysBetween is b minus a', () => {
    expect(daysBetween('2026-10-01', '2026-10-08')).toBe(7);
    expect(daysBetween('2026-10-08', '2026-10-01')).toBe(-7);
    expect(daysBetween('2026-10-28', '2026-10-28')).toBe(0);
  });
  test('monthOf', () => {
    expect(monthOf('2026-10-28')).toBe('2026-10');
  });
});
```

- [x] **Step 3: Run it** — `npx jest __tests__/core/dates.test.ts` — Expected: FAIL, module not found.

- [x] **Step 4: Write `src/core/dates.ts`**

```ts
import type { DateKey } from './types';

const pad = (n: number) => String(n).padStart(2, '0');

export function toDateKey(d: Date): DateKey {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function fromDateKey(k: DateKey): Date {
  const [y, m, d] = k.split('-').map(Number) as [number, number, number];
  return new Date(y, m - 1, d);
}

export function addDays(k: DateKey, n: number): DateKey {
  const d = fromDateKey(k);
  d.setDate(d.getDate() + n);
  return toDateKey(d);
}

/** Whole days from a to b (b − a). Rounds to absorb daylight-saving shifts. */
export function daysBetween(a: DateKey, b: DateKey): number {
  return Math.round((fromDateKey(b).getTime() - fromDateKey(a).getTime()) / 86_400_000);
}

export function monthOf(k: DateKey): string {
  return k.slice(0, 7);
}
```

- [x] **Step 5: Run** `npm test && npm run typecheck` — Expected: PASS.

- [x] **Step 6: Commit** — `git add -A && git commit -m "feat(core): shared types and DateKey helpers"`

---

### Task 3: Score engine

**Files:**
- Create: `src/core/score/score.ts`
- Test: `__tests__/core/score.test.ts`

**Interfaces:**
- Consumes: `DailyUsage`, `ShieldTaps`, `Mood` (Task 2)
- Produces: `computeHp(usage: DailyUsage, taps: ShieldTaps, limitMinutes: number | null): number`, `moodFor(hp: number): Mood`

- [x] **Step 1: Write the failing test**

```ts
import { computeHp, moodFor } from '@/src/core/score/score';
import type { DailyUsage } from '@/src/core/types';

const usage = (over: Partial<DailyUsage> = {}): DailyUsage => ({
  date: '2026-10-28', totalMinutes: 0, nightMinutes: 0, ...over,
});
const noTaps = { back: 0, extra: 0 };

describe('computeHp', () => {
  test('no usage, no limit → 100', () => {
    expect(computeHp(usage(), noTaps, null)).toBe(100);
  });
  test('−0.25 per minute', () => {
    expect(computeHp(usage({ totalMinutes: 60 }), noTaps, null)).toBe(85);
  });
  test('night minutes count double', () => {
    // 100 − 15 − 7.5 = 77.5 → 78
    expect(computeHp(usage({ totalMinutes: 60, nightMinutes: 30 }), noTaps, null)).toBe(78);
  });
  test('+10 when at or under the limit', () => {
    expect(computeHp(usage({ totalMinutes: 60 }), noTaps, 60)).toBe(95);
  });
  test('no bonus over the limit', () => {
    expect(computeHp(usage({ totalMinutes: 61 }), noTaps, 60)).toBe(85);
  });
  test('no bonus during baseline (limit null)', () => {
    expect(computeHp(usage({ totalMinutes: 10 }), noTaps, null)).toBe(98);
  });
  test('shield taps: +2 per back, −5 per extra', () => {
    expect(computeHp(usage({ totalMinutes: 60 }), { back: 2, extra: 1 }, null)).toBe(84);
  });
  test('Android-only fields apply only when present', () => {
    expect(computeHp(usage({ totalMinutes: 60, opens: 14 }), noTaps, null)).toBe(83);
    expect(computeHp(usage({ totalMinutes: 60, longestSessionMin: 45 }), noTaps, null)).toBe(80);
    expect(computeHp(usage({ totalMinutes: 60, longestSessionMin: 30 }), noTaps, null)).toBe(85);
  });
  test('clamps to 0–100', () => {
    expect(computeHp(usage({ totalMinutes: 600 }), noTaps, null)).toBe(0);
    expect(computeHp(usage(), { back: 5, extra: 0 }, 60)).toBe(100);
  });
});

describe('moodFor', () => {
  test.each([
    [100, 'happy'], [80, 'happy'], [79, 'ok'], [60, 'ok'], [59, 'tired'],
    [40, 'tired'], [39, 'rotting'], [20, 'rotting'], [19, 'yogurt'], [0, 'yogurt'],
  ])('%i → %s', (hp, mood) => {
    expect(moodFor(hp)).toBe(mood);
  });
});
```

- [x] **Step 2: Run** `npx jest __tests__/core/score.test.ts` — Expected: FAIL, module not found.

- [x] **Step 3: Implement `src/core/score/score.ts`** (spec §4)

```ts
import type { DailyUsage, Mood, ShieldTaps } from '../types';

export function computeHp(usage: DailyUsage, taps: ShieldTaps, limitMinutes: number | null): number {
  let hp = 100;
  hp -= 0.25 * usage.totalMinutes;
  hp -= 0.25 * usage.nightMinutes;
  if (usage.longestSessionMin !== undefined && usage.longestSessionMin > 30) hp -= 5;
  if (usage.opens !== undefined) hp -= 0.5 * Math.max(0, usage.opens - 10);
  if (limitMinutes !== null && usage.totalMinutes <= limitMinutes) hp += 10;
  hp += 2 * taps.back;
  hp -= 5 * taps.extra;
  return Math.min(100, Math.max(0, Math.round(hp)));
}

export function moodFor(hp: number): Mood {
  if (hp >= 80) return 'happy';
  if (hp >= 60) return 'ok';
  if (hp >= 40) return 'tired';
  if (hp >= 20) return 'rotting';
  return 'yogurt';
}
```

- [x] **Step 4: Run** `npm test && npm run typecheck` — Expected: PASS.

- [x] **Step 5: Commit** — `git add -A && git commit -m "feat(core): Brain HP score and mood mapping"`

---

### Task 4: Trend, aggregates and calendar cells

**Files:**
- Create: `src/core/trend/trend.ts`, `src/core/trend/calendar.ts`
- Test: `__tests__/core/trend.test.ts`, `__tests__/core/calendar.test.ts`

**Interfaces:**
- Consumes: `HistoryMap`, `DayRecord`, `TrendResult`, `addDays`, `fromDateKey`, `monthOf`, `moodFor`
- Produces:
  - `trend(history: HistoryMap, today: DateKey): TrendResult`
  - `monthAverage(history: HistoryMap, month: string): number | null`
  - `overall(history: HistoryMap): { days: number; averageHp: number | null }`
  - `bestDay(history: HistoryMap, month: string): { date: DateKey; hp: number } | null`
  - `buildMonthCells(month: string, history: HistoryMap, today: DateKey): CalendarCell[]` with `type CalendarCell = { kind: 'blank' } | { kind: 'day'; date: DateKey; day: number; hp: number | null; mood: Mood | null; isToday: boolean; isFuture: boolean }`

- [x] **Step 1: Write the failing tests**

`__tests__/core/trend.test.ts`:

```ts
import { bestDay, monthAverage, overall, trend } from '@/src/core/trend/trend';
import { addDays } from '@/src/core/dates';
import type { DayRecord, HistoryMap } from '@/src/core/types';

const rec = (date: string, hp: number): DayRecord => ({
  usage: { date, totalMinutes: 0, nightMinutes: 0 }, taps: { back: 0, extra: 0 }, limitMinutes: null, hp,
});
const history = (start: string, hps: number[]): HistoryMap =>
  Object.fromEntries(hps.map((hp, i) => { const d = addDays(start, i); return [d, rec(d, hp)]; }));

describe('trend', () => {
  const today = '2026-10-28';
  test('none when either window has fewer than 3 days', () => {
    expect(trend(history('2026-10-26', [50, 60, 70]), today)).toEqual({ direction: 'none', diff: 0 });
  });
  test('up when last 7 days beat the 7 before by ≥3', () => {
    const h = history('2026-10-15', [50, 50, 50, 50, 50, 50, 50, 60, 60, 60, 60, 60, 60, 60]);
    expect(trend(h, today)).toEqual({ direction: 'up', diff: 10 });
  });
  test('down by ≥3', () => {
    const h = history('2026-10-15', [60, 60, 60, 60, 60, 60, 60, 50, 50, 50, 50, 50, 50, 50]);
    expect(trend(h, today)).toEqual({ direction: 'down', diff: -10 });
  });
  test('flat within ±2', () => {
    const h = history('2026-10-15', [60, 60, 60, 60, 60, 60, 60, 62, 62, 62, 62, 62, 62, 62]);
    expect(trend(h, today)).toEqual({ direction: 'flat', diff: 2 });
  });
});

describe('aggregates', () => {
  const h = history('2026-09-29', [10, 20, 50, 70, 70]); // 09-29, 09-30, 10-01, 10-02, 10-03
  test('monthAverage only counts that month', () => {
    expect(monthAverage(h, '2026-10')).toBe(63);
    expect(monthAverage(h, '2026-08')).toBeNull();
  });
  test('overall', () => {
    expect(overall(h)).toEqual({ days: 5, averageHp: 44 });
    expect(overall({})).toEqual({ days: 0, averageHp: null });
  });
  test('bestDay picks the earliest on ties', () => {
    expect(bestDay(h, '2026-10')).toEqual({ date: '2026-10-02', hp: 70 });
    expect(bestDay(h, '2026-08')).toBeNull();
  });
});
```

`__tests__/core/calendar.test.ts`:

```ts
import { buildMonthCells } from '@/src/core/trend/calendar';

describe('buildMonthCells', () => {
  // 2026-10-01 is a Thursday → 3 blanks before it in a Monday-first week.
  const cells = buildMonthCells('2026-10', {
    '2026-10-01': { usage: { date: '2026-10-01', totalMinutes: 0, nightMinutes: 0 }, taps: { back: 0, extra: 0 }, limitMinutes: null, hp: 85 },
  }, '2026-10-28');

  test('Monday-first blanks', () => {
    expect(cells.slice(0, 3).every((c) => c.kind === 'blank')).toBe(true);
    expect(cells[3]).toMatchObject({ kind: 'day', day: 1, hp: 85, mood: 'happy' });
  });
  test('31 day cells', () => {
    expect(cells.filter((c) => c.kind === 'day')).toHaveLength(31);
  });
  test('today and future flags', () => {
    const day28 = cells.find((c) => c.kind === 'day' && c.day === 28);
    const day29 = cells.find((c) => c.kind === 'day' && c.day === 29);
    expect(day28).toMatchObject({ isToday: true, isFuture: false, hp: null, mood: null });
    expect(day29).toMatchObject({ isToday: false, isFuture: true });
  });
});
```

- [x] **Step 2: Run** `npx jest __tests__/core/trend.test.ts __tests__/core/calendar.test.ts` — Expected: FAIL.

- [x] **Step 3: Implement `src/core/trend/trend.ts`**

```ts
import { addDays, monthOf } from '../dates';
import type { DateKey, HistoryMap, TrendResult } from '../types';

const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;

function windowHps(history: HistoryMap, today: DateKey, offset: number): number[] {
  const hps: number[] = [];
  for (let i = 0; i < 7; i++) {
    const r = history[addDays(today, -(offset + i))];
    if (r) hps.push(r.hp);
  }
  return hps;
}

export function trend(history: HistoryMap, today: DateKey): TrendResult {
  const current = windowHps(history, today, 0);
  const previous = windowHps(history, today, 7);
  if (current.length < 3 || previous.length < 3) return { direction: 'none', diff: 0 };
  const diff = Math.round(mean(current) - mean(previous));
  return { direction: diff >= 3 ? 'up' : diff <= -3 ? 'down' : 'flat', diff };
}

export function monthAverage(history: HistoryMap, month: string): number | null {
  const hps = Object.entries(history).filter(([d]) => monthOf(d) === month).map(([, r]) => r.hp);
  return hps.length ? Math.round(mean(hps)) : null;
}

export function overall(history: HistoryMap): { days: number; averageHp: number | null } {
  const hps = Object.values(history).map((r) => r.hp);
  return { days: hps.length, averageHp: hps.length ? Math.round(mean(hps)) : null };
}

export function bestDay(history: HistoryMap, month: string): { date: DateKey; hp: number } | null {
  let best: { date: DateKey; hp: number } | null = null;
  for (const d of Object.keys(history).filter((k) => monthOf(k) === month).sort()) {
    const hp = history[d]!.hp;
    if (!best || hp > best.hp) best = { date: d, hp };
  }
  return best;
}
```

- [x] **Step 4: Implement `src/core/trend/calendar.ts`**

```ts
import { daysBetween, fromDateKey } from '../dates';
import { moodFor } from '../score/score';
import type { DateKey, HistoryMap, Mood } from '../types';

export type CalendarCell =
  | { kind: 'blank' }
  | { kind: 'day'; date: DateKey; day: number; hp: number | null; mood: Mood | null; isToday: boolean; isFuture: boolean };

/** Monday-first month grid (spec §8). */
export function buildMonthCells(month: string, history: HistoryMap, today: DateKey): CalendarCell[] {
  const first = fromDateKey(`${month}-01`);
  const blanks = (first.getDay() + 6) % 7; // Monday = 0
  const daysInMonth = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const cells: CalendarCell[] = Array.from({ length: blanks }, () => ({ kind: 'blank' as const }));
  for (let day = 1; day <= daysInMonth; day++) {
    const date = `${month}-${String(day).padStart(2, '0')}`;
    const r = history[date];
    const offset = daysBetween(today, date);
    cells.push({
      kind: 'day', date, day,
      hp: r ? r.hp : null,
      mood: r ? moodFor(r.hp) : null,
      isToday: offset === 0,
      isFuture: offset > 0,
    });
  }
  return cells;
}
```

- [x] **Step 5: Run** `npm test && npm run typecheck` — Expected: PASS.

- [x] **Step 6: Commit** — `git add -A && git commit -m "feat(core): trend, aggregates and month calendar cells"`

---

### Task 5: Daily limit engine

**Files:**
- Create: `src/core/limit/limit.ts`
- Test: `__tests__/core/limit.test.ts`

**Interfaces:**
- Consumes: `Settings`, `HistoryMap`, `addDays`, `daysBetween`
- Produces: constants `LIMIT_FLOOR = 30`, `DEFAULT_LIMIT = 60`, `MIN_LIMIT = 5`, `MAX_LIMIT = 600`; `roundTo5(x: number): number`, `startLimit(baselineMinutes: number[]): number`, `taperStep(limit: number): number`, `isInBaseline(s: Settings, date: DateKey): boolean`, `baselineDay(s: Settings, date: DateKey): number` (1–7), `resolveLimit(s: Settings, history: HistoryMap, date: DateKey): Settings`, `overrideLimit(s: Settings, delta: number, date: DateKey): Settings`, `nextTaperPreview(limit: number | null): number | null`

- [x] **Step 1: Write the failing test**

```ts
import {
  baselineDay, isInBaseline, nextTaperPreview, overrideLimit, resolveLimit, roundTo5, startLimit, taperStep,
} from '@/src/core/limit/limit';
import { defaultSettings } from '@/src/core/history/repo';
import { addDays } from '@/src/core/dates';
import type { HistoryMap, Settings } from '@/src/core/types';

const onboarded = (over: Partial<Settings> = {}): Settings => ({
  ...defaultSettings(), onboardedAt: '2026-10-01', baselineEndsOn: '2026-10-08', ...over,
});
const baselineHistory = (minutes: number): HistoryMap =>
  Object.fromEntries(Array.from({ length: 7 }, (_, i) => {
    const d = addDays('2026-10-01', i);
    return [d, { usage: { date: d, totalMinutes: minutes, nightMinutes: 0 }, taps: { back: 0, extra: 0 }, limitMinutes: null, hp: 0 }];
  }));

describe('roundTo5', () => {
  test.each([[52, 50], [53, 55], [52.5, 55], [2, 5], [0, 5]])('%d → %d', (x, y) => expect(roundTo5(x)).toBe(y));
});

describe('startLimit', () => {
  test('no data → 60', () => expect(startLimit([])).toBe(60));
  test('mean rounded to 5', () => expect(startLimit([40, 50, 60])).toBe(50));
  test('under 30 is kept, never raised', () => expect(startLimit([20, 22, 24])).toBe(20));
});

describe('taperStep', () => {
  test.each([[60, 50], [50, 45], [35, 30], [30, 30], [25, 25]])('%d → %d', (a, b) => expect(taperStep(a)).toBe(b));
});

describe('baseline', () => {
  test('in baseline before baselineEndsOn', () => {
    expect(isInBaseline(onboarded(), '2026-10-07')).toBe(true);
    expect(isInBaseline(onboarded(), '2026-10-08')).toBe(false);
  });
  test('baselineDay counts from 1', () => {
    expect(baselineDay(onboarded(), '2026-10-01')).toBe(1);
    expect(baselineDay(onboarded(), '2026-10-07')).toBe(7);
  });
});

describe('resolveLimit', () => {
  test('still baseline → unchanged', () => {
    const s = onboarded();
    expect(resolveLimit(s, baselineHistory(60), '2026-10-07')).toEqual(s);
  });
  test('baseline ends → start limit from baseline average', () => {
    const s = resolveLimit(onboarded(), baselineHistory(60), '2026-10-08');
    expect(s).toMatchObject({ limitMinutes: 60, limitSetOn: '2026-10-08', limitIsOverride: false });
  });
  test('applies one taper step per full week, catching up after a long gap', () => {
    const s = resolveLimit(onboarded(), baselineHistory(60), '2026-10-22');
    expect(s).toMatchObject({ limitMinutes: 45, limitSetOn: '2026-10-22' });
  });
  test('partial week → no step yet', () => {
    const s0 = resolveLimit(onboarded(), baselineHistory(60), '2026-10-08');
    expect(resolveLimit(s0, {}, '2026-10-14')).toMatchObject({ limitMinutes: 60, limitSetOn: '2026-10-08' });
  });
  test('not onboarded → unchanged', () => {
    const s = defaultSettings();
    expect(resolveLimit(s, {}, '2026-10-28')).toEqual(s);
  });
});

describe('overrideLimit', () => {
  const s = onboarded({ limitMinutes: 60, limitSetOn: '2026-10-08' });
  test('±5 and marks override', () => {
    expect(overrideLimit(s, -5, '2026-10-10')).toMatchObject({ limitMinutes: 55, limitIsOverride: true, limitSetOn: '2026-10-10' });
  });
  test('clamps to 5–600', () => {
    expect(overrideLimit({ ...s, limitMinutes: 5 }, -5, '2026-10-10').limitMinutes).toBe(5);
    expect(overrideLimit({ ...s, limitMinutes: 600 }, 5, '2026-10-10').limitMinutes).toBe(600);
  });
  test('no-op during baseline', () => {
    const b = onboarded();
    expect(overrideLimit(b, 5, '2026-10-03')).toEqual(b);
  });
});

test('nextTaperPreview', () => {
  expect(nextTaperPreview(60)).toBe(50);
  expect(nextTaperPreview(null)).toBeNull();
});
```

This test imports `defaultSettings` from Task 7's file. Create a minimal `src/core/history/repo.ts` now with only `defaultSettings` (Task 7 extends the same file):

```ts
import type { Settings } from '../types';

export function defaultSettings(): Settings {
  return {
    onboardedAt: null,
    baselineEndsOn: null,
    limitMinutes: null,
    limitSetOn: null,
    limitIsOverride: false,
    extraTapsPerDay: 3,
    quietHours: { start: '23:00', end: '07:00' },
    notificationsOn: true,
    roastOn: true,
  };
}
```

- [x] **Step 2: Run** `npx jest __tests__/core/limit.test.ts` — Expected: FAIL, `limit` module not found.

- [x] **Step 3: Implement `src/core/limit/limit.ts`** (spec §6)

```ts
import { addDays, daysBetween } from '../dates';
import type { DateKey, HistoryMap, Settings } from '../types';

export const LIMIT_FLOOR = 30;
export const DEFAULT_LIMIT = 60;
export const MIN_LIMIT = 5;
export const MAX_LIMIT = 600;
const TAPER = 0.85;

export function roundTo5(x: number): number {
  return Math.max(MIN_LIMIT, 5 * Math.round(x / 5));
}

export function startLimit(baselineMinutes: number[]): number {
  if (baselineMinutes.length === 0) return DEFAULT_LIMIT;
  return roundTo5(baselineMinutes.reduce((a, b) => a + b, 0) / baselineMinutes.length);
}

export function taperStep(limit: number): number {
  if (limit <= LIMIT_FLOOR) return limit;
  return Math.max(LIMIT_FLOOR, roundTo5(limit * TAPER));
}

export function isInBaseline(s: Settings, date: DateKey): boolean {
  return s.baselineEndsOn !== null && daysBetween(date, s.baselineEndsOn) > 0;
}

export function baselineDay(s: Settings, date: DateKey): number {
  if (!s.onboardedAt) return 1;
  return Math.min(7, Math.max(1, daysBetween(s.onboardedAt, date) + 1));
}

export function resolveLimit(s: Settings, history: HistoryMap, date: DateKey): Settings {
  if (!s.onboardedAt || !s.baselineEndsOn || isInBaseline(s, date)) return s;
  let next = s;
  if (next.limitMinutes === null) {
    const minutes: number[] = [];
    for (let d = s.onboardedAt; daysBetween(d, s.baselineEndsOn) > 0; d = addDays(d, 1)) {
      const r = history[d];
      if (r) minutes.push(r.usage.totalMinutes);
    }
    next = { ...next, limitMinutes: startLimit(minutes), limitSetOn: s.baselineEndsOn, limitIsOverride: false };
  }
  const steps = Math.floor(daysBetween(next.limitSetOn!, date) / 7);
  if (steps <= 0) return next;
  let limit = next.limitMinutes!;
  for (let i = 0; i < steps; i++) limit = taperStep(limit);
  return { ...next, limitMinutes: limit, limitSetOn: addDays(next.limitSetOn!, 7 * steps) };
}

export function overrideLimit(s: Settings, delta: number, date: DateKey): Settings {
  if (s.limitMinutes === null) return s;
  const limitMinutes = Math.min(MAX_LIMIT, Math.max(MIN_LIMIT, s.limitMinutes + delta));
  return { ...s, limitMinutes, limitIsOverride: true, limitSetOn: date };
}

export function nextTaperPreview(limit: number | null): number | null {
  return limit === null ? null : taperStep(limit);
}
```

- [x] **Step 4: Run** `npm test && npm run typecheck` — Expected: PASS.

- [x] **Step 5: Commit** — `git add -A && git commit -m "feat(core): baseline, weekly taper and limit override"`

---

### Task 6: Copy, tone and intervention plan

**Files:**
- Create: `src/core/copy/ar-TN.ts`, `src/core/copy/copy.ts`, `src/core/copy/plan.ts`
- Test: `__tests__/core/copy.test.ts`

**Interfaces:**
- Consumes: `Tone`, `TrendResult`, `Settings`, `InterventionPlan`, `isInBaseline`
- Produces: `ar` (typed strings object); `fill(template: string, vars: Record<string, string | number>): string`; `pickTone(o: { trend: TrendResult['direction']; pctOfLimit: number; roastOn: boolean }): Tone`; `pickVariant<T>(list: readonly T[], seed: string): T`; `pickBubbles(o: { mood: Mood; trend: TrendDirection; roastOn: boolean }): readonly string[]`; `buildInterventionPlan(o: { settings: Settings; trend: TrendResult; today: DateKey }): InterventionPlan`

- [x] **Step 1: Write `src/core/copy/ar-TN.ts`**

Every user-facing string in the app. The owner reviews this file before release (spec §7).

```ts
import type { Mood, Tone } from '../types';

type Variants = readonly string[];
type ToneVariants = Record<Tone, Variants>;

export const ar = {
  appName: 'مخيّخ',
  moods: { happy: 'مخّ فرحان', ok: 'لاباس', tired: 'تعبان', rotting: 'يتعفّن', yogurt: 'ولّى ياغورت' } satisfies Record<Mood, string>,
  // (no `as const` on this object: the nested `satisfies` checks are the type guard)
  bubble: {
    happy: ['اليوم مخّك يلمع! كمّل هكّا', 'نحسّ روحي خفيف اليوم', 'برافو، ما خلّيتنيش نتعب'],
    ok: ['باهي، أما ردّ بالك من الليل', 'لاباس، أما نجّمو نعملو خير', 'ماشي الحال، كمّل هكّا'],
    tired: ['عييت... خلّيني نرتاح شويّة', 'عينيّا ثقال، سكّر التليفون شويّة', 'شويّة سكرول زايد، نحسّ بيه'],
    rotting: ['نسمع في الذبّان يدور عليّا', 'ساعة و نص سكرول؟ نتعفّن هوني', 'عاونّي، سكّر و اخرج تمشّى'],
    yogurt: ['مخّك ولّى ياغورت', 'ما عادش نفكّر... كان في الريلز', 'حطّني في الفريجيدار خير'],
  } satisfies Record<Mood, Variants>,
  // Bad mood but improving week (D-007: never roast someone improving)
  bubbleImproving: ['نهار صعيب، أما الجمعة هاذي أحسن. كمّل', 'طحت اليوم، أما انت ماشي في الطريق الصحيح', 'ما تقلقش، الجمعة كاملة تحسّنت'] satisfies Variants,
  // Bad mood, roast switched off
  bubbleGentle: ['اليوم طوّلت شويّة. غدوة نعاودو', 'خلّينا نرتاحو شويّة من التليفون', 'نحبّ نرتاح شويّة معاك'] satisfies Variants,
  home: {
    greetingMorning: 'صباح الخير يا بطل',
    greetingEvening: 'مسا الخير يا بطل',
    today: 'اليوم',
    usageOf: '{used} من {limit} دقيقة',
    overBy: 'فتّ الحدّ بـ {over} دقيقة',
    baselineDay: 'النهار {day} من 7 · مازلنا نتعرّفو',
    minutesToday: '{used} دقيقة',
    trendUp: '▲ أحسن من الجمعة اللي فاتت بـ {diff} HP',
    trendDown: '▼ أقل من الجمعة اللي فاتت بـ {diff} HP',
    trendFlat: 'كيف الجمعة اللي فاتت تقريب',
    trendNone: 'مازال بكري على المقارنة',
    tapMascot: 'بدّل كلام مخيّخ',
    accessLost: 'مخيّخ ما عادش يشوف الوقت. عاود اعطيه الإذن.',
    regrant: 'نعطي الإذن',
    minutesShort: '{n} د',
  },
  tabs: { home: 'الرئيسية', stats: 'الإحصائيات', settings: 'الإعدادات' },
  onboarding: {
    welcomeTitle: 'أهلا، أنا مخيّخ',
    welcomeBody: 'أنا المخّ متاعك. كل ما تسكرولي برشا، نتعب.\nخلّيني نعاونك نرجع فرحان.',
    welcomeCta: 'يلّا نبداو',
    free: 'مجّاني 100%، بلاش اشتراك',
    permTitle: 'شكون اللي ياكل في مخّك؟',
    permBody: 'باش نعرف قدّاش تقعد على تيك توك و إنستغرام، نستحقّ ثلاثة حاجات صغار:',
    steps: [
      { title: 'إذن «وقت الشاشة»', body: 'آبل تسألك تعطي الإذن. هذا اللي يخلّيني نحسب الوقت.' },
      { title: 'اختار التطبيقات', body: 'في القائمة متاع آبل، اختار تيك توك و إنستغرام. تنجم تزيد يوتيوب ولا سناب.' },
      { title: 'الإشعارات', body: 'باش نجّم نكلّمك وقت اللي تطوّل.' },
    ],
    privacy: 'ما نشوفو حتى شي من غير الوقت. المعطيات متاعك ما تخرجش من التليفون.',
    permCta: 'نعطي الإذن',
    permDenied: 'من غير الإذن ما نجّمش نحسب. تنجم تبدّلها من الإعدادات متاع التليفون.',
    retry: 'نعاود',
    openSettings: 'نحلّ الإعدادات',
    noApps: 'لازم تختار تطبيق واحد على الأقل.',
    baselineTitle: 'جمعة نتعرّفو عليك',
    baselineBody: 'سبعة أيّام نقيسو برك، بلاش حتى منع.\nبعدها نقترحلك حدّ يومي يناسبك، و ننقّصوه شويّة بشويّة.',
    baselineProgress: 'النهار 1 من 7',
    baselineNoLimit: 'الحدّ: مازال',
    baselineNote: 'من بعد: كل جمعة ننقّصو 15% حتّى توصل لـ 30 دقيقة في النهار.',
    baselineCta: 'فهمت، يلّا',
  },
  stats: {
    title: 'الإحصائيات',
    tabs: { day: 'اليوم', month: 'الشهر', all: 'الكل' },
    monthAverage: 'معدّل {month}',
    bestDay: 'أحسن نهار',
    sinceStart: 'من نهار بديت',
    daysAndHp: '{days} نهار · {hp} HP',
    dayAndHp: '{day} {month} · {hp} HP',
    hpAndMood: '{hp} HP · {mood}',
    todayMinutes: 'اليوم: {used} دقيقة',
    noData: 'مازال ما فمّاش معطيات',
    weekdays: ['ن', 'ث', 'ر', 'خ', 'ج', 'س', 'ح'],
  },
  settings: {
    title: 'الإعدادات',
    apps: 'التطبيقات اللي نراقبوها',
    appsChange: 'بدّل',
    limit: 'الحدّ اليومي',
    limitSuggested: 'مقترح من مخيّخ',
    limitOverride: 'حطّيتو انت',
    limitBaseline: 'نحطّوه بعد جمعة التعارف',
    nextWeek: 'الجمعة الجاية {n} د',
    limitValue: '{n} د',
    minus: 'نقّص 5 دقايق',
    plus: 'زيد 5 دقايق',
    extraTaps: '«5 دقايق زادة» في النهار',
    extraTapsValue: '{n} مرّات',
    extraCost: 'كل مرّة −5 HP',
    quiet: 'وقت الراحة',
    quietBody: 'ما نبعثلك حتى إشعار',
    notifications: 'الإشعارات',
    roast: 'تقفيص مخيّخ',
    roastBody: 'يتمسخر عليك كي تطوّل',
    privacy: 'كل شي يتسجّل في تليفونك برك. بلاش حساب، بلاش سيرفر.',
    disclaimer: 'الـ HP تقدير للضحك و التحفيز، موش قيس طبّي.',
  },
  months: ['جانفي', 'فيفري', 'مارس', 'أفريل', 'ماي', 'جوان', 'جويلية', 'أوت', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'],
  weekdaysLong: ['الأحد', 'الاثنين', 'الثلاثاء', 'الإربعاء', 'الخميس', 'الجمعة', 'السبت'],
  messages: {
    at50: {
      praise: ['نص الحدّ و انت ماشي مليح. كمّل هكّا', 'نص الطريق، و مخّك مازال يضحك', 'باهي برشا، باقيلك نص الوقت'],
      neutral: ['وصلت لنص الحدّ متاعك', 'نص الوقت مشى. ردّ بالك', 'نص الحدّ، مخيّخ يراقب'],
      roast: ['نص الحدّ و مازال النهار طويل', 'نص الوقت مشى في الريلز', 'مخيّخ بدا يحسب معاك'],
    },
    at80: {
      praise: ['80% من الحدّ. سكّر توّا و اربح النهار', 'قريب توصل، انت قدّها', 'شويّة برك و تكمّل نهار باهي'],
      neutral: ['وصلت لـ 80% من الحدّ', 'باقيلك شويّة برك من الحدّ', '80%، فكّر تسكّر'],
      roast: ['80%؟ مخّك بدا يسخن', 'باقيلك شويّة و مخيّخ يولّي ياغورت', 'إيه إيه، كمّل سكرول... مخيّخ يبكي'],
    },
    at100: {
      praise: ['وفى الوقت. غدوة نعاودو خير', 'هاو الحدّ. ارتاح و ارجع غدوة', 'كفاية اليوم، مخّك يشكرك'],
      neutral: ['وصلت للحدّ متاعك اليوم', 'الوقت وفى. نسكّرو', 'هذا هو الحدّ متاع اليوم'],
      roast: ['ثلاثة سوايع تيك توك؟ مخّك ولّى ياغورت', 'الحدّ وفى و انت مازلت تسكرولي؟', 'خلاص، مخيّخ دخل في كوما'],
    },
    evening: {
      praise: ['اليوم: {minutes} دقيقة. مخيّخ فرحان بيك', '{minutes} دقيقة برك اليوم. برافو عليك', 'نهار باهي: {minutes} دقيقة. ايجا شوف الـ HP'],
      neutral: ['اليوم: {minutes} دقيقة. حلّ مخيّخ تشوف كيفاش حالو', '{minutes} دقيقة اليوم. ايجا نحكيو', 'ملخّص اليوم: {minutes} دقيقة'],
      roast: ['{minutes} دقيقة؟ مخيّخ يحبّ يحكي معاك', 'اليوم {minutes} دقيقة سكرول. ايجا شوف الضرر', '{minutes} دقيقة... مخيّخ تعب منّك'],
    },
  } satisfies Record<'at50' | 'at80' | 'at100' | 'evening', ToneVariants>,
  shield: {
    title: {
      praise: ['وفى الوقت، و انت ماشي مليح', 'هاو الحدّ. الجمعة هاذي أحسن، كمّل', 'برافو، نسكّرو هوني اليوم'],
      neutral: ['مخّك تعب، ارتاح شويّة', 'الوقت وفى لليوم', 'نرتاحو شويّة من السكرول'],
      roast: ['ديما تقول 5 دقايق… و نعرفوك', 'مخيّخ يطلب الرحمة', 'كفاية، مخّك بدا يذوب'],
    } satisfies ToneVariants,
    subtitle: {
      praise: ['وفيت الوقت متاعك اليوم. ارجع غدوة.', 'الحدّ تكمّل. تنجم تفخر بروحك.', 'نهار باهي، نسكّروه هكّا.'],
      neutral: ['وفيت الوقت متاعك اليوم.', 'الحدّ متاع اليوم تكمّل.', 'نتلاقاو غدوة بوقت جديد.'],
      roast: ['وفيت الوقت و مازلت تحوّس؟', 'الحدّ تكمّل من بكري.', 'مخيّخ ماعادش يتحمّل ريلز.'],
    } satisfies ToneVariants,
    // Button labels stay fixed (spec §7)
    back: 'نرجع (+2 HP)',
    extra: '5 دقايق زادة (−5 HP · باقيلك {left})',
    noExtra: 'كمّلت الـ 5 دقايق متاع اليوم. نتلاقاو غدوة.',
  },
};
```

- [x] **Step 2: Write the failing test `__tests__/core/copy.test.ts`**

Use a language-neutral fixture for `fill`, so Arabic literals remain exclusively in `ar-TN.ts`, including in tests.

```ts
import { ar } from '@/src/core/copy/ar-TN';
import { fill, pickBubbles, pickTone, pickVariant } from '@/src/core/copy/copy';
import { buildInterventionPlan } from '@/src/core/copy/plan';
import { defaultSettings } from '@/src/core/history/repo';

describe('pickBubbles (D-007)', () => {
  test('good moods keep their own lines', () => {
    expect(pickBubbles({ mood: 'happy', trend: 'down', roastOn: true })).toBe(ar.bubble.happy);
    expect(pickBubbles({ mood: 'ok', trend: 'up', roastOn: false })).toBe(ar.bubble.ok);
  });
  test('never roasts someone improving', () => {
    expect(pickBubbles({ mood: 'yogurt', trend: 'up', roastOn: true })).toBe(ar.bubbleImproving);
  });
  test('gentle lines when roast is off', () => {
    expect(pickBubbles({ mood: 'rotting', trend: 'down', roastOn: false })).toBe(ar.bubbleGentle);
  });
  test('roast lines otherwise', () => {
    expect(pickBubbles({ mood: 'rotting', trend: 'down', roastOn: true })).toBe(ar.bubble.rotting);
    expect(pickBubbles({ mood: 'tired', trend: 'none', roastOn: true })).toBe(ar.bubble.tired);
  });
});

describe('fill', () => {
  test('replaces every placeholder', () => {
    expect(fill('Used {used} of {limit}', { used: 34, limit: 60 })).toBe('Used 34 of 60');
  });
  test('leaves unknown placeholders alone', () => {
    expect(fill('{a} {b}', { a: 1 })).toBe('1 {b}');
  });
});

describe('pickTone', () => {
  test('never roasts someone improving', () => {
    expect(pickTone({ trend: 'up', pctOfLimit: 150, roastOn: true })).toBe('praise');
  });
  test('roast at ≥80% when not improving', () => {
    expect(pickTone({ trend: 'down', pctOfLimit: 80, roastOn: true })).toBe('roast');
    expect(pickTone({ trend: 'none', pctOfLimit: 100, roastOn: true })).toBe('roast');
  });
  test('neutral when roast is off or under 80%', () => {
    expect(pickTone({ trend: 'down', pctOfLimit: 100, roastOn: false })).toBe('neutral');
    expect(pickTone({ trend: 'flat', pctOfLimit: 50, roastOn: true })).toBe('neutral');
  });
});

describe('pickVariant', () => {
  test('same seed → same pick', () => {
    const list = ['a', 'b', 'c'];
    expect(pickVariant(list, '2026-10-28:bubble')).toBe(pickVariant(list, '2026-10-28:bubble'));
  });
  test('always returns a list item', () => {
    for (const seed of ['x', 'y', 'z', '2026-01-01']) expect(['a', 'b', 'c']).toContain(pickVariant(['a', 'b', 'c'], seed));
  });
});

describe('buildInterventionPlan', () => {
  const base = { ...defaultSettings(), onboardedAt: '2026-10-01', baselineEndsOn: '2026-10-08', limitMinutes: 60, limitSetOn: '2026-10-08' };
  test('roast at 80/100 when trend is down', () => {
    const plan = buildInterventionPlan({ settings: base, trend: { direction: 'down', diff: -5 }, today: '2026-10-28' });
    expect(plan.messages.at80).toEqual(ar.messages.at80.roast);
    expect(plan.messages.at100).toEqual(ar.messages.at100.roast);
    expect(plan.messages.at50).toEqual(ar.messages.at50.neutral);
    expect(plan.messages.evening).toEqual(ar.messages.evening.roast);
    expect(plan.limitMinutes).toBe(60);
  });
  test('praise everywhere when trend is up', () => {
    const plan = buildInterventionPlan({ settings: base, trend: { direction: 'up', diff: 5 }, today: '2026-10-28' });
    expect(plan.messages.at100).toEqual(ar.messages.at100.praise);
    expect(plan.messages.evening).toEqual(ar.messages.evening.praise);
  });
  test('no limit during baseline', () => {
    const plan = buildInterventionPlan({ settings: { ...base, limitMinutes: null }, trend: { direction: 'none', diff: 0 }, today: '2026-10-03' });
    expect(plan.limitMinutes).toBeNull();
  });
  test('shield strings fill the remaining taps', () => {
    const plan = buildInterventionPlan({ settings: base, trend: { direction: 'flat', diff: 0 }, today: '2026-10-28' });
    expect(plan.shield.extra).toContain('3');
  });
  test('shield title and subtitle follow the tone; buttons stay fixed', () => {
    const down = buildInterventionPlan({ settings: base, trend: { direction: 'down', diff: -5 }, today: '2026-10-28' });
    expect(ar.shield.title.roast).toContain(down.shield.title);
    expect(ar.shield.subtitle.roast).toContain(down.shield.subtitle);
    const up = buildInterventionPlan({ settings: base, trend: { direction: 'up', diff: 5 }, today: '2026-10-28' });
    expect(ar.shield.title.praise).toContain(up.shield.title);
    expect(up.shield.back).toBe(ar.shield.back);
  });
  test('same day → same shield title', () => {
    const a = buildInterventionPlan({ settings: base, trend: { direction: 'flat', diff: 0 }, today: '2026-10-28' });
    const b = buildInterventionPlan({ settings: base, trend: { direction: 'flat', diff: 0 }, today: '2026-10-28' });
    expect(a.shield.title).toBe(b.shield.title);
  });
});
```

- [x] **Step 3: Run** `npx jest __tests__/core/copy.test.ts` — Expected: FAIL.

- [x] **Step 4: Implement `src/core/copy/copy.ts`**

```ts
import type { Mood, Tone, TrendDirection } from '../types';
import { ar } from './ar-TN';

export function fill(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (m, key: string) => (key in vars ? String(vars[key]) : m));
}

export function pickTone(o: { trend: TrendDirection; pctOfLimit: number; roastOn: boolean }): Tone {
  if (o.trend === 'up') return 'praise';
  if (o.roastOn && o.pctOfLimit >= 80) return 'roast';
  return 'neutral';
}

/** Deterministic pick (djb2 hash of the seed), so a message stays put across re-renders. */
export function pickVariant<T>(list: readonly T[], seed: string): T {
  let h = 5381;
  for (let i = 0; i < seed.length; i++) h = ((h << 5) + h + seed.charCodeAt(i)) | 0;
  return list[Math.abs(h) % list.length]!;
}

/** Mascot speech-bubble lines, with the same tone rule as notifications (spec §7, D-007). */
export function pickBubbles(o: { mood: Mood; trend: TrendDirection; roastOn: boolean }): readonly string[] {
  if (o.mood === 'happy' || o.mood === 'ok') return ar.bubble[o.mood];
  if (o.trend === 'up') return ar.bubbleImproving;
  if (!o.roastOn) return ar.bubbleGentle;
  return ar.bubble[o.mood];
}
```

- [x] **Step 5: Implement `src/core/copy/plan.ts`**

```ts
import { isInBaseline } from '../limit/limit';
import type { DateKey, InterventionPlan, Settings, TrendResult } from '../types';
import { ar } from './ar-TN';
import { fill, pickTone, pickVariant } from './copy';

export function buildInterventionPlan(o: { settings: Settings; trend: TrendResult; today: DateKey }): InterventionPlan {
  const { settings, trend, today } = o;
  const tone = (pctOfLimit: number) => pickTone({ trend: trend.direction, pctOfLimit, roastOn: settings.roastOn });
  const shieldTone = tone(100); // the shield only appears at 100%
  const eveningTone = trend.direction === 'up' ? 'praise' : trend.direction === 'down' && settings.roastOn ? 'roast' : 'neutral';
  return {
    limitMinutes: isInBaseline(settings, today) ? null : settings.limitMinutes,
    extraTapsPerDay: settings.extraTapsPerDay,
    messages: {
      at50: [...ar.messages.at50[tone(50)]],
      at80: [...ar.messages.at80[tone(80)]],
      at100: [...ar.messages.at100[tone(100)]],
      evening: [...ar.messages.evening[eveningTone]], // templates keep {minutes}; the platform fills it
    },
    shield: {
      // one variant per day (seeded), so the shield doesn't change text between taps
      title: pickVariant(ar.shield.title[shieldTone], `${today}:shield:title`),
      subtitle: pickVariant(ar.shield.subtitle[shieldTone], `${today}:shield:subtitle`),
      back: ar.shield.back,
      extra: fill(ar.shield.extra, { left: settings.extraTapsPerDay }), // wave 2 refills {left} per tap
      noExtra: ar.shield.noExtra,
    },
    quietHours: settings.quietHours,
    notificationsOn: settings.notificationsOn,
  };
}
```

- [x] **Step 6: Run** `npm test && npm run typecheck && npm run lint` — Expected: PASS.

- [x] **Step 7: Commit** — `git add -A && git commit -m "feat(core): darija copy, tone picker and intervention plan"`

---

### Task 7: Storage and history repository

**Files:**
- Create: `src/core/history/store.ts`, `src/platform/mmkvStore.ts`
- Modify: `src/core/history/repo.ts` (add `HistoryRepo` next to `defaultSettings`)
- Test: `__tests__/core/repo.test.ts`

**Interfaces:**
- Consumes: `DayRecord`, `HistoryMap`, `Settings`
- Produces: `interface KeyValueStore { getString(key: string): string | undefined; set(key: string, value: string): void; delete(key: string): void; getAllKeys(): string[] }`; `createMemoryStore(): KeyValueStore`; `class HistoryRepo { constructor(kv: KeyValueStore); getAll(): HistoryMap; get(date: DateKey): DayRecord | undefined; put(r: DayRecord): void; getSettings(): Settings; saveSettings(s: Settings): void }`; `createMmkvStore(): KeyValueStore`

- [x] **Step 1: Write the failing test**

```ts
import { createMemoryStore } from '@/src/core/history/store';
import { defaultSettings, HistoryRepo } from '@/src/core/history/repo';
import type { DayRecord } from '@/src/core/types';

const rec = (date: string, hp: number): DayRecord => ({
  usage: { date, totalMinutes: 10, nightMinutes: 0 }, taps: { back: 0, extra: 0 }, limitMinutes: null, hp,
});

describe('HistoryRepo', () => {
  test('put and get a day', () => {
    const repo = new HistoryRepo(createMemoryStore());
    repo.put(rec('2026-10-28', 80));
    expect(repo.get('2026-10-28')?.hp).toBe(80);
  });
  test('getAll returns only day records, keyed by date', () => {
    const repo = new HistoryRepo(createMemoryStore());
    repo.put(rec('2026-10-27', 70));
    repo.put(rec('2026-10-28', 80));
    repo.saveSettings(defaultSettings());
    expect(Object.keys(repo.getAll()).sort()).toEqual(['2026-10-27', '2026-10-28']);
  });
  test('settings default, then persist', () => {
    const kv = createMemoryStore();
    expect(new HistoryRepo(kv).getSettings()).toEqual(defaultSettings());
    new HistoryRepo(kv).saveSettings({ ...defaultSettings(), roastOn: false });
    expect(new HistoryRepo(kv).getSettings().roastOn).toBe(false);
  });
  test('missing settings fields fall back to defaults (forward compatible)', () => {
    const kv = createMemoryStore();
    kv.set('settings', JSON.stringify({ roastOn: false }));
    expect(new HistoryRepo(kv).getSettings()).toEqual({ ...defaultSettings(), roastOn: false });
  });
});
```

- [x] **Step 2: Run** `npx jest __tests__/core/repo.test.ts` — Expected: FAIL.

- [x] **Step 3: Implement `src/core/history/store.ts`**

```ts
export interface KeyValueStore {
  getString(key: string): string | undefined;
  set(key: string, value: string): void;
  delete(key: string): void;
  getAllKeys(): string[];
}

export function createMemoryStore(): KeyValueStore {
  const m = new Map<string, string>();
  return {
    getString: (k) => m.get(k),
    set: (k, v) => void m.set(k, v),
    delete: (k) => void m.delete(k),
    getAllKeys: () => [...m.keys()],
  };
}
```

- [x] **Step 4: Add `HistoryRepo` to `src/core/history/repo.ts`** (keep `defaultSettings` from Task 5)

```ts
import type { DateKey, DayRecord, HistoryMap, Settings } from '../types';
import type { KeyValueStore } from './store';

const DAY_PREFIX = 'day.';
const SETTINGS_KEY = 'settings';

// defaultSettings() stays as written in Task 5.

export class HistoryRepo {
  constructor(private readonly kv: KeyValueStore) {}

  getAll(): HistoryMap {
    const out: HistoryMap = {};
    for (const key of this.kv.getAllKeys()) {
      if (!key.startsWith(DAY_PREFIX)) continue;
      const raw = this.kv.getString(key);
      if (raw) out[key.slice(DAY_PREFIX.length)] = JSON.parse(raw) as DayRecord;
    }
    return out;
  }

  get(date: DateKey): DayRecord | undefined {
    const raw = this.kv.getString(DAY_PREFIX + date);
    return raw ? (JSON.parse(raw) as DayRecord) : undefined;
  }

  put(r: DayRecord): void {
    this.kv.set(DAY_PREFIX + r.usage.date, JSON.stringify(r));
  }

  getSettings(): Settings {
    const raw = this.kv.getString(SETTINGS_KEY);
    return { ...defaultSettings(), ...(raw ? (JSON.parse(raw) as Partial<Settings>) : {}) };
  }

  saveSettings(s: Settings): void {
    this.kv.set(SETTINGS_KEY, JSON.stringify(s));
  }
}
```

- [x] **Step 5: Implement `src/platform/mmkvStore.ts`**

Written for react-native-mmkv v3 (`new MMKV`). If v4+ is installed, use `createMMKV({ id })` instead — `delete` is now `remove` (returns a boolean; adapt to the void store interface).

```ts
import { createMMKV } from 'react-native-mmkv';
import type { KeyValueStore } from '../core/history/store';

export function createMmkvStore(): KeyValueStore {
  const mmkv = createMMKV({ id: 'mkhayakh' });
  return {
    getString: (k) => mmkv.getString(k),
    set: (k, v) => mmkv.set(k, v),
    delete: (k) => void mmkv.remove(k),
    getAllKeys: () => mmkv.getAllKeys(),
  };
}
```

- [x] **Step 6: Run** `npm test && npm run typecheck` — Expected: PASS.

- [x] **Step 7: Commit** — `git add -A && git commit -m "feat(core): key-value store and history repository"`

---

### Task 8: Mock usage source and history sync

**Files:**
- Create: `src/platform/mock/MockUsageSource.ts`, `src/core/sync.ts`
- Test: `__tests__/platform/mockSource.test.ts`, `__tests__/core/sync.test.ts`

**Interfaces:**
- Consumes: `UsageSource`, `HistoryRepo`, `computeHp`, `resolveLimit`, `isInBaseline`, date helpers
- Produces:
  - `class MockUsageSource implements UsageSource` with `constructor(opts?: { scenario?: 'random' | 'heavy' | 'light'; auth?: AuthStatus })`, test helpers `setUsage(u: DailyUsage)`, `setTaps(date, taps)`, `setAuth(a: AuthStatus)`, and `lastPlan: InterventionPlan | null`
  - `syncHistory(o: { source: UsageSource; repo: HistoryRepo; settings: Settings; today: DateKey }): Promise<{ settings: Settings; history: HistoryMap }>`
  - `completeOnboarding(s: Settings, today: DateKey): Settings`

- [x] **Step 1: Write the failing tests**

`__tests__/platform/mockSource.test.ts`:

```ts
import { MockUsageSource } from '@/src/platform/mock/MockUsageSource';

describe('MockUsageSource', () => {
  test('same date → same usage (deterministic)', async () => {
    const s = new MockUsageSource();
    expect(await s.getUsage('2026-10-28')).toEqual(await s.getUsage('2026-10-28'));
  });
  test('night minutes never exceed total', async () => {
    const s = new MockUsageSource({ scenario: 'heavy' });
    const u = await s.getUsage('2026-10-20');
    expect(u.nightMinutes).toBeLessThanOrEqual(u.totalMinutes);
  });
  test('setUsage overrides generated data', async () => {
    const s = new MockUsageSource();
    s.setUsage({ date: '2026-10-28', totalMinutes: 5, nightMinutes: 0 });
    expect((await s.getUsage('2026-10-28')).totalMinutes).toBe(5);
  });
  test('records the last plan', async () => {
    const s = new MockUsageSource();
    expect(s.lastPlan).toBeNull();
    await s.applyPlan({ limitMinutes: 60 } as never);
    expect(s.lastPlan?.limitMinutes).toBe(60);
  });
});
```

`__tests__/core/sync.test.ts`:

```ts
import { completeOnboarding, syncHistory } from '@/src/core/sync';
import { createMemoryStore } from '@/src/core/history/store';
import { defaultSettings, HistoryRepo } from '@/src/core/history/repo';
import { MockUsageSource } from '@/src/platform/mock/MockUsageSource';
import { addDays } from '@/src/core/dates';

function setup(minutes: number) {
  const source = new MockUsageSource();
  for (let i = 0; i < 30; i++) {
    const d = addDays('2026-10-01', i);
    source.setUsage({ date: d, totalMinutes: minutes, nightMinutes: 0 });
  }
  const repo = new HistoryRepo(createMemoryStore());
  const settings = completeOnboarding(defaultSettings(), '2026-10-01');
  repo.saveSettings(settings);
  return { source, repo, settings };
}

test('completeOnboarding sets a 7-day baseline', () => {
  expect(completeOnboarding(defaultSettings(), '2026-10-01')).toMatchObject({ onboardedAt: '2026-10-01', baselineEndsOn: '2026-10-08' });
});

test('fills every day from onboarding to today', async () => {
  const { source, repo, settings } = setup(60);
  const { history } = await syncHistory({ source, repo, settings, today: '2026-10-05' });
  expect(Object.keys(history).sort()).toEqual(['2026-10-01', '2026-10-02', '2026-10-03', '2026-10-04', '2026-10-05']);
  expect(history['2026-10-05']).toMatchObject({ limitMinutes: null, hp: 85 });
});

test('sets the limit after baseline and gives the under-limit bonus', async () => {
  const { source, repo, settings } = setup(60);
  const { settings: s, history } = await syncHistory({ source, repo, settings, today: '2026-10-08' });
  expect(s.limitMinutes).toBe(60);
  expect(history['2026-10-08']).toMatchObject({ limitMinutes: 60, hp: 95 });
  expect(repo.getSettings().limitMinutes).toBe(60);
});

test('resumes from the last recorded day and recomputes it', async () => {
  const { source, repo, settings } = setup(60);
  await syncHistory({ source, repo, settings, today: '2026-10-03' });
  source.setUsage({ date: '2026-10-03', totalMinutes: 100, nightMinutes: 0 });
  const { history } = await syncHistory({ source, repo, settings: repo.getSettings(), today: '2026-10-04' });
  expect(history['2026-10-03']!.hp).toBe(75);
  expect(history['2026-10-04']).toBeDefined();
});

test('not onboarded → nothing synced', async () => {
  const repo = new HistoryRepo(createMemoryStore());
  const { history } = await syncHistory({ source: new MockUsageSource(), repo, settings: defaultSettings(), today: '2026-10-04' });
  expect(history).toEqual({});
});
```

- [x] **Step 2: Run** `npx jest __tests__/platform __tests__/core/sync.test.ts` — Expected: FAIL.

- [x] **Step 3: Implement `src/platform/mock/MockUsageSource.ts`**

```ts
import type { AuthStatus, DailyUsage, DateKey, InterventionPlan, ShieldTaps, UsageSource } from '../../core/types';

type Scenario = 'random' | 'heavy' | 'light';
const RANGE: Record<Scenario, [number, number]> = { random: [10, 200], heavy: [120, 300], light: [5, 45] };

function hash(s: string): number {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

/** Fake, deterministic usage for the simulator, tests and demos. Never used in release builds. */
export class MockUsageSource implements UsageSource {
  lastPlan: InterventionPlan | null = null;
  private usage = new Map<DateKey, DailyUsage>();
  private taps = new Map<DateKey, ShieldTaps>();
  private auth: AuthStatus;
  private scenario: Scenario;

  constructor(opts: { scenario?: Scenario; auth?: AuthStatus } = {}) {
    this.scenario = opts.scenario ?? 'random';
    this.auth = opts.auth ?? 'granted';
  }

  setUsage(u: DailyUsage) { this.usage.set(u.date, u); }
  setTaps(date: DateKey, t: ShieldTaps) { this.taps.set(date, t); }
  setAuth(a: AuthStatus) { this.auth = a; }

  async requestAuthorization() {
    if (this.auth === 'notDetermined') this.auth = 'granted';
    return this.auth === 'granted' ? 'granted' : 'denied';
  }
  async authorizationStatus() { return this.auth; }
  async pickApps() { return true; }

  async getUsage(date: DateKey): Promise<DailyUsage> {
    const set = this.usage.get(date);
    if (set) return set;
    const [min, max] = RANGE[this.scenario];
    const total = min + (hash(date) % (max - min + 1));
    const totalMinutes = 5 * Math.round(total / 5); // iOS reports in 5-minute steps
    const night = 5 * Math.round((totalMinutes * (hash(date + 'n') % 30)) / 100 / 5);
    return {
      date, totalMinutes, nightMinutes: Math.min(night, totalMinutes),
      minutesByApp: { tiktok: Math.round(totalMinutes * 0.65), instagram: totalMinutes - Math.round(totalMinutes * 0.65) },
    };
  }

  async getShieldTaps(date: DateKey): Promise<ShieldTaps> {
    return this.taps.get(date) ?? { back: 0, extra: 0 };
  }

  async applyPlan(plan: InterventionPlan) { this.lastPlan = plan; }
}
```

- [x] **Step 4: Implement `src/core/sync.ts`** (spec §10, "App not opened for days")

```ts
import { addDays, daysBetween } from './dates';
import type { HistoryRepo } from './history/repo';
import { isInBaseline, resolveLimit } from './limit/limit';
import { computeHp } from './score/score';
import type { DateKey, HistoryMap, Settings, UsageSource } from './types';

export function completeOnboarding(s: Settings, today: DateKey): Settings {
  return { ...s, onboardedAt: today, baselineEndsOn: addDays(today, 7) };
}

/** Builds records from the last recorded day (recomputed, it may have changed) through today. */
export async function syncHistory(o: {
  source: UsageSource; repo: HistoryRepo; settings: Settings; today: DateKey;
}): Promise<{ settings: Settings; history: HistoryMap }> {
  const { source, repo, today } = o;
  let settings = o.settings;
  const history = repo.getAll();
  if (!settings.onboardedAt) return { settings, history };

  const recorded = Object.keys(history).sort();
  const start = recorded.length ? recorded[recorded.length - 1]! : settings.onboardedAt;

  for (let d = start; daysBetween(d, today) >= 0; d = addDays(d, 1)) {
    settings = resolveLimit(settings, history, d);
    const usage = await source.getUsage(d);
    const taps = await source.getShieldTaps(d);
    const limitMinutes = isInBaseline(settings, d) ? null : settings.limitMinutes;
    const record = { usage, taps, limitMinutes, hp: computeHp(usage, taps, limitMinutes) };
    history[d] = record;
    repo.put(record);
  }
  repo.saveSettings(settings);
  return { settings, history };
}
```

- [x] **Step 5: Run** `npm test && npm run typecheck` — Expected: PASS.

- [x] **Step 6: Commit** — `git add -A && git commit -m "feat: mock usage source and history sync"`

---

### Task 9: Theme, fonts and RTL

**Files:**
- Create: `src/ui/theme/index.ts`, `src/ui/components/Screen.tsx`, `src/ui/components/Button.tsx`, `src/ui/components/Card.tsx`
- Modify: `app/_layout.tsx`, `app.json`
- Test: `__tests__/ui/theme.test.ts`

**Interfaces:**
- Consumes: `Mood`
- Produces: `colors`, `moodColors: Record<Mood, { fill: string; stroke: string }>`, `fonts`, `type` (text style presets), `space`, `radius`; components `Screen({ children, scroll? })`, `Button({ label, onPress, variant?: 'primary' | 'ghost', accessibilityLabel? })`, `Card({ children, style? })`

- [x] **Step 1: Write the failing test** (guards the tokens against drift from `identity/colors.md`)

```ts
import { colors, moodColors } from '@/src/ui/theme';

test('core colors match identity/colors.md', () => {
  expect(colors).toMatchObject({
    bg: '#FBF6EE', card: '#FFFFFF', ink: '#24161D', ink2: '#6B5A62', border: '#E9DFD3',
    blue: '#1D5C9E', blueSoft: '#DCE8F6', pinkDeep: '#B8386E', sun: '#F2B33D',
  });
});

test('mood colors match D-008', () => {
  expect(moodColors.happy).toEqual({ fill: '#F4A6C1', stroke: '#B34A72' });
  expect(moodColors.yogurt).toEqual({ fill: '#A6B373', stroke: '#5E6A2E' });
});
```

- [x] **Step 2: Run** `npx jest __tests__/ui/theme.test.ts` — Expected: FAIL.

- [x] **Step 3: Implement `src/ui/theme/index.ts`**

```ts
import type { TextStyle } from 'react-native';
import type { Mood } from '../../core/types';

export const colors = {
  bg: '#FBF6EE', card: '#FFFFFF', ink: '#24161D', ink2: '#6B5A62', border: '#E9DFD3',
  blue: '#1D5C9E', blueDark: '#174A80', blueSoft: '#DCE8F6', pinkDeep: '#B8386E', sun: '#F2B33D',
  wall: '#F3EADB', jasmineStem: '#7E9A5A',
} as const;

export const moodColors: Record<Mood, { fill: string; stroke: string }> = {
  happy: { fill: '#F4A6C1', stroke: '#B34A72' },
  ok: { fill: '#F2BDCB', stroke: '#B85E7C' },
  tired: { fill: '#E8C0B0', stroke: '#A86A5A' },
  rotting: { fill: '#BCC78C', stroke: '#6E7A3A' },
  yogurt: { fill: '#A6B373', stroke: '#5E6A2E' },
};

export const fonts = {
  display: 'BalooBhaijaan2_800ExtraBold',
  displaySemi: 'BalooBhaijaan2_600SemiBold',
  body: 'IBMPlexSansArabic_400Regular',
  bodyMedium: 'IBMPlexSansArabic_500Medium',
  bodySemi: 'IBMPlexSansArabic_600SemiBold',
} as const;

const t = (fontFamily: string, fontSize: number, lineHeight: number): TextStyle => ({
  fontFamily, fontSize, lineHeight, color: colors.ink, writingDirection: 'rtl',
});

export const type = {
  hp: t(fonts.display, 64, 68),
  display: t(fonts.display, 32, 40),
  title: t(fonts.displaySemi, 22, 30),
  body: t(fonts.body, 17, 26),
  bodyStrong: t(fonts.bodySemi, 17, 26),
  caption: t(fonts.bodyMedium, 14, 20),
  micro: t(fonts.bodyMedium, 12, 16),
} satisfies Record<string, TextStyle>;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 28 } as const;
export const radius = { sm: 10, md: 16, lg: 20, xl: 28, pill: 999 } as const;
```

- [x] **Step 4: Shared components**

`src/ui/components/Screen.tsx`:

```tsx
import type { ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '../theme';

export function Screen({ children, scroll = false }: { children: ReactNode; scroll?: boolean }) {
  const Body = scroll ? ScrollView : View;
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top']}>
      <Body style={{ flex: 1 }} contentContainerStyle={scroll ? { paddingBottom: 24 } : undefined}>{children}</Body>
    </SafeAreaView>
  );
}
```

`src/ui/components/Button.tsx`:

```tsx
import { Pressable, Text } from 'react-native';
import { colors, fonts, radius } from '../theme';

export function Button({ label, onPress, variant = 'primary', accessibilityLabel }: {
  label: string; onPress: () => void; variant?: 'primary' | 'ghost'; accessibilityLabel?: string;
}) {
  const primary = variant === 'primary';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      onPress={onPress}
      style={({ pressed }) => ({
        height: 56, borderRadius: radius.xl, alignItems: 'center', justifyContent: 'center', alignSelf: 'stretch',
        backgroundColor: primary ? (pressed ? colors.blueDark : colors.blue) : 'transparent',
      })}
    >
      <Text style={{ fontFamily: fonts.bodySemi, fontSize: 18, color: primary ? colors.card : colors.blue }}>{label}</Text>
    </Pressable>
  );
}
```

`src/ui/components/Card.tsx`:

```tsx
import type { ReactNode } from 'react';
import { View, type ViewStyle } from 'react-native';
import { colors, radius } from '../theme';

export function Card({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  return (
    <View style={[{ backgroundColor: colors.card, borderColor: colors.border, borderWidth: 1, borderRadius: radius.lg, padding: 16 }, style]}>
      {children}
    </View>
  );
}
```

- [x] **Step 5: Fonts and RTL in `app/_layout.tsx`**

Install `expo-localization` with `npx expo install expo-localization`. In SDK 58 the RTL keys belong to its config plugin, not `extra` ([Expo localization docs](https://docs.expo.dev/guides/localization/)). In `app.json` add:

```json
"plugins": [["expo-localization", { "supportsRTL": true, "forcesRTL": true, "supportedLocales": ["ar"] }]],
"ios": { "infoPlist": { "CFBundleDevelopmentRegion": "ar", "CFBundleLocalizations": ["ar"] } }
```

`app/_layout.tsx`:

```tsx
import { BalooBhaijaan2_600SemiBold, BalooBhaijaan2_800ExtraBold } from '@expo-google-fonts/baloo-bhaijaan-2';
import { IBMPlexSansArabic_400Regular, IBMPlexSansArabic_500Medium, IBMPlexSansArabic_600SemiBold } from '@expo-google-fonts/ibm-plex-sans-arabic';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { I18nManager } from 'react-native';

SplashScreen.preventAutoHideAsync();
I18nManager.allowRTL(true);
I18nManager.forceRTL(true);

export default function RootLayout() {
  const [loaded] = useFonts({
    BalooBhaijaan2_600SemiBold, BalooBhaijaan2_800ExtraBold,
    IBMPlexSansArabic_400Regular, IBMPlexSansArabic_500Medium, IBMPlexSansArabic_600SemiBold,
  });
  useEffect(() => { if (loaded) SplashScreen.hideAsync(); }, [loaded]);
  if (!loaded) return null;
  return <Stack screenOptions={{ headerShown: false }} />;
}
```

- [x] **Step 6: Verify RTL in the simulator**

Run `npx expo run:ios` (a rebuild is needed after `app.json` changes). In `app/index.tsx` temporarily render a row `<View style={{ flexDirection: 'row' }}><Text>1</Text><Text>2</Text></View>` — Expected: "1" appears on the right. Remove the temporary row afterwards.

- [x] **Step 7: Run** `npm test && npm run typecheck && npm run lint` — Expected: PASS.

- [x] **Step 8: Commit** — `git add -A && git commit -m "feat(ui): theme tokens, fonts, RTL and base components"`

---

### Task 10: Mascot component

**Files:**
- Create: `src/ui/mascot/Mascot.tsx`
- Test: `__tests__/ui/mascot.test.tsx`

**Interfaces:**
- Consumes: `Mood`, `moodColors`
- Produces: `Mascot({ mood: Mood; size: number; onPress?: () => void; accessibilityLabel: string })` — breathing loop, squash-and-bounce on press, static when Reduce Motion is on. `testID` is `mascot-<mood>`.

- [x] **Step 1: Write the failing test**

RNTL 14 requires async test callbacks and awaited `render` / `fireEvent` calls; the test below uses the current API. Preserve `__esModule: true` in the Reanimated Jest factory so its default Animated export remains intact.

```tsx
import { fireEvent, render, screen } from '@testing-library/react-native';
import { Mascot } from '@/src/ui/mascot/Mascot';
import type { Mood } from '@/src/core/types';

describe('Mascot', () => {
  test.each<Mood>(['happy', 'ok', 'tired', 'rotting', 'yogurt'])('renders %s', async (mood) => {
    await render(<Mascot mood={mood} size={120} accessibilityLabel="m" />);
    expect(screen.getByTestId(`mascot-${mood}`)).toBeTruthy();
  });
  test('calls onPress', async () => {
    const onPress = jest.fn();
    await render(<Mascot mood="happy" size={120} onPress={onPress} accessibilityLabel="tap" />);
    await fireEvent.press(screen.getByLabelText('tap'));
    expect(onPress).toHaveBeenCalledTimes(1);
  });
});
```

- [x] **Step 2: Run** `npx jest __tests__/ui/mascot.test.tsx` — Expected: FAIL.

- [x] **Step 3: Implement `src/ui/mascot/Mascot.tsx`**

The drawing matches `identity/` and the canvas `Mascot` board (viewBox −64 −60 128 128). SVG coordinates stay left/right as drawn; only the layout around it is RTL.

```tsx
import { useEffect } from 'react';
import { Pressable } from 'react-native';
import Animated, {
  Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withSequence, withSpring, withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Ellipse, G, Path } from 'react-native-svg';
import type { Mood } from '../../core/types';
import { moodColors } from '../theme';

const LOBES: [number, number, number][] = [[-28, -10, 22], [0, -22, 24], [28, -10, 22], [-20, 14, 22], [20, 14, 22]];
const DY: Record<Exclude<Mood, 'yogurt'>, number> = { happy: 0, ok: 0, tired: 3, rotting: 5 };
const FACE = '#24161D';
const ROT_FACE = '#33380F';

function Brain({ mood }: { mood: Exclude<Mood, 'yogurt'> }) {
  const { fill, stroke } = moodColors[mood];
  const dy = DY[mood];
  return (
    <>
      <G stroke={stroke} strokeWidth={5} fill={fill}>
        {LOBES.map(([x, y, r], i) => <Circle key={i} cx={x} cy={y + dy} r={r} />)}
      </G>
      <G fill={fill}>
        {LOBES.map(([x, y, r], i) => <Circle key={i} cx={x} cy={y + dy} r={r} />)}
        <Circle cx={0} cy={6 + dy} r={24} />
      </G>
      <Path d={`M0 ${-44 + dy} C-6 ${-30 + dy} 6 ${-22 + dy} 0 ${-12 + dy}`} stroke={stroke} strokeWidth={2.5} fill="none" strokeLinecap="round" />
    </>
  );
}

function Face({ mood }: { mood: Mood }) {
  switch (mood) {
    case 'happy':
      return (
        <>
          <Path d="M-38 -18 q8 -4 12 4 M30 -22 q6 4 2 10" stroke={moodColors.happy.stroke} strokeWidth={2} fill="none" strokeLinecap="round" />
          <Path d="M-16 4 q6 -8 12 0 M4 4 q6 -8 12 0" stroke={FACE} strokeWidth={3} fill="none" strokeLinecap="round" />
          <Path d="M-10 14 q10 11 20 0" stroke={FACE} strokeWidth={3} fill="none" strokeLinecap="round" />
          <Circle cx={-22} cy={13} r={4} fill="#E86A97" />
          <Circle cx={22} cy={13} r={4} fill="#E86A97" />
          <Path d="M44 -42 l3 7 7 3 -7 3 -3 7 -3 -7 -7 -3 7 -3z M-50 -30 l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2z" fill="#F2B33D" />
        </>
      );
    case 'ok':
      return (
        <>
          <Circle cx={-10} cy={3} r={4} fill={FACE} />
          <Circle cx={10} cy={3} r={4} fill={FACE} />
          <Path d="M-8 15 q8 4 16 0" stroke={FACE} strokeWidth={3} fill="none" strokeLinecap="round" />
        </>
      );
    case 'tired':
      return (
        <>
          <Path d="M-17 4 h12 M5 4 h12" stroke={FACE} strokeWidth={3} strokeLinecap="round" />
          <Path d="M-16 9 q5 3 10 0 M6 9 q5 3 10 0" stroke={moodColors.tired.stroke} strokeWidth={2} fill="none" strokeLinecap="round" />
          <Path d="M-9 18 q4.5 -4 9 0 q4.5 4 9 0" stroke={FACE} strokeWidth={3} fill="none" strokeLinecap="round" />
          <Path d="M36 -34 q6 9 0 13 q-6 -4 0 -13z" fill="#6FB6E8" />
        </>
      );
    case 'rotting':
      return (
        <>
          <Circle cx={-24} cy={-14} r={5} fill="#8E9A55" />
          <Circle cx={26} cy={20} r={4} fill="#8E9A55" />
          <Circle cx={14} cy={-28} r={3} fill="#8E9A55" />
          <Path d="M-11 4 m-6 0 a6 6 0 1 1 6 6 a3.5 3.5 0 1 1 -3 -4" stroke={ROT_FACE} strokeWidth={2.2} fill="none" strokeLinecap="round" />
          <Path d="M11 4 m-6 0 a6 6 0 1 1 6 6 a3.5 3.5 0 1 1 -3 -4" stroke={ROT_FACE} strokeWidth={2.2} fill="none" strokeLinecap="round" />
          <Path d="M-10 22 l5 -4 5 4 5 -4 5 4" stroke={ROT_FACE} strokeWidth={3} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <Circle cx={-48} cy={-36} r={2.5} fill={ROT_FACE} />
          <Circle cx={46} cy={-40} r={2.5} fill={ROT_FACE} />
          <Path d="M-52 -40 l-4 -3 M50 -44 l4 -3" stroke={ROT_FACE} strokeWidth={1.5} strokeLinecap="round" />
        </>
      );
    case 'yogurt':
      return (
        <>
          <Path d="M-17 2 l9 9 M-8 2 l-9 9 M8 2 l9 9 M17 2 l-9 9" stroke="#2C320C" strokeWidth={3} strokeLinecap="round" />
          <Path d="M-9 22 q9 -6 18 0" stroke="#2C320C" strokeWidth={3} fill="none" strokeLinecap="round" />
          <Path d="M2 21 q3 10 8 2" fill="#E86A97" stroke="#2C320C" strokeWidth={1.5} />
        </>
      );
  }
}

function Yogurt() {
  const { fill, stroke } = moodColors.yogurt;
  return (
    <>
      <Ellipse cx={0} cy={54} rx={54} ry={10} fill={fill} />
      <Path
        d="M-46 0 C-50 -34 -22 -40 0 -38 C22 -40 50 -34 46 0 C44 20 40 34 32 48 q-4 8 -8 0 q-4 -14 -10 -6 q-6 14 -12 4 q-4 -10 -10 0 q-6 10 -10 -2 q-4 -12 -8 -2 q-4 6 -6 -4 C-40 30 -44 18 -46 0z"
        fill={fill} stroke={stroke} strokeWidth={4} strokeLinejoin="round"
      />
      <Path d="M0 -36 C-6 -24 6 -18 0 -8" stroke={stroke} strokeWidth={2.5} fill="none" strokeLinecap="round" />
    </>
  );
}

export function Mascot({ mood, size, onPress, accessibilityLabel }: {
  mood: Mood; size: number; onPress?: () => void; accessibilityLabel: string;
}) {
  const reduced = useReducedMotion();
  const breath = useSharedValue(1);
  const press = useSharedValue(1);

  useEffect(() => {
    if (reduced) { breath.value = 1; return; }
    breath.value = withRepeat(withTiming(1.03, { duration: 1600, easing: Easing.inOut(Easing.quad) }), -1, true);
  }, [reduced, breath]);

  const style = useAnimatedStyle(() => ({ transform: [{ scale: breath.value * press.value }] }));

  const handlePress = () => {
    if (!reduced) press.value = withSequence(withTiming(0.92, { duration: 120 }), withSpring(1, { damping: 12, stiffness: 180 }));
    onPress?.();
  };

  return (
    <Pressable accessibilityRole={onPress ? 'button' : 'image'} accessibilityLabel={accessibilityLabel} onPress={handlePress} disabled={!onPress}>
      <Animated.View style={[{ width: size, height: size }, style]} testID={`mascot-${mood}`}>
        <Svg width={size} height={size} viewBox="-64 -60 128 128">
          {mood === 'yogurt' ? <Yogurt /> : <Brain mood={mood} />}
          <Face mood={mood} />
        </Svg>
      </Animated.View>
    </Pressable>
  );
}
```

- [x] **Step 4: Run** `npm test && npm run typecheck` — Expected: PASS.

- [x] **Step 5: Look at it**

Temporarily render all 5 moods in `app/index.tsx`, run in the simulator, compare against the canvas `Brand` board, then remove the temporary code.

- [x] **Step 6: Commit** — `git add -A && git commit -m "feat(ui): mascot with 5 moods, breathing and tap bounce"`

---

### Task 11: App state provider

**Files:**
- Create: `src/state/AppProvider.tsx`
- Test: `__tests__/state/AppProvider.test.tsx`

**Interfaces:**
- Consumes: `UsageSource`, `KeyValueStore`, `HistoryRepo`, `syncHistory`, `completeOnboarding`, `trend`, `moodFor`, `overrideLimit`, `buildInterventionPlan`, `toDateKey`
- Produces:

```ts
interface AppState {
  status: 'loading' | 'ready';
  onboarded: boolean;
  accessLost: boolean;
  today: DateKey;
  settings: Settings;
  history: HistoryMap;
  todayRecord: DayRecord | null;
  mood: Mood;
  trend: TrendResult;
}
interface AppActions {
  refresh(): Promise<void>;
  finishOnboarding(): Promise<void>;
  changeLimit(delta: number): Promise<void>;
  updateSettings(patch: Partial<Settings>): Promise<void>;
  source: UsageSource;
}
function AppProvider(props: { source: UsageSource; store: KeyValueStore; now?: () => Date; children: ReactNode }): JSX.Element
function useApp(): AppState & AppActions
```

- [x] **Step 1: Write the failing test**

```tsx
import { act, render, screen, waitFor } from '@testing-library/react-native';
import { useEffect } from 'react';
import { Text } from 'react-native';
import { AppProvider, useApp } from '@/src/state/AppProvider';
import { createMemoryStore } from '@/src/core/history/store';
import { MockUsageSource } from '@/src/platform/mock/MockUsageSource';

let api: ReturnType<typeof useApp>;
function Probe() {
  const current = useApp();
  useEffect(() => { api = current; }, [current]);
  return <Text testID="hp">{current.todayRecord ? String(current.todayRecord.hp) : 'none'}</Text>;
}

const now = () => new Date(2026, 9, 28, 10, 0);

test('not onboarded → ready with no record', async () => {
  await render(<AppProvider source={new MockUsageSource()} store={createMemoryStore()} now={now}><Probe /></AppProvider>);
  await waitFor(() => expect(api.status).toBe('ready'));
  expect(api.onboarded).toBe(false);
  expect(screen.getByTestId('hp').props.children).toBe('none');
});

test('finishOnboarding syncs today and applies a plan', async () => {
  const source = new MockUsageSource();
  source.setUsage({ date: '2026-10-28', totalMinutes: 40, nightMinutes: 0 });
  await render(<AppProvider source={source} store={createMemoryStore()} now={now}><Probe /></AppProvider>);
  await waitFor(() => expect(api.status).toBe('ready'));
  await act(() => api.finishOnboarding());
  expect(api.onboarded).toBe(true);
  expect(api.todayRecord?.hp).toBe(90);
  expect(api.mood).toBe('happy');
  expect(source.lastPlan?.limitMinutes).toBeNull(); // baseline week
});

test('lost authorization is flagged and nothing is synced', async () => {
  const source = new MockUsageSource();
  const store = createMemoryStore();
  await render(<AppProvider source={source} store={store} now={now}><Probe /></AppProvider>);
  await waitFor(() => expect(api.status).toBe('ready'));
  await act(() => api.finishOnboarding());
  source.setAuth('denied');
  await act(() => api.refresh());
  expect(api.accessLost).toBe(true);
});

test('an onboarded dev session resumes after the mock authorization restarts', async () => {
  const store = createMemoryStore();
  const first = await render(<AppProvider source={new MockUsageSource()} store={store} now={now}><Probe /></AppProvider>);
  await act(() => api.finishOnboarding());
  await first.unmount();
  const source = new MockUsageSource({ auth: 'notDetermined' });
  source.setUsage({ date: '2026-10-28', totalMinutes: 40, nightMinutes: 0 });
  await render(<AppProvider source={source} store={store} now={now}><Probe /></AppProvider>);
  await waitFor(() => expect(api.status).toBe('ready'));
  expect(api.accessLost).toBe(false);
  expect(api.todayRecord?.hp).toBe(90);
});
```

- [x] **Step 2: Run** `npx jest __tests__/state` — Expected: FAIL.

- [x] **Step 3: Implement `src/state/AppProvider.tsx`**

Use awaited RNTL 14 rendering and expose the test probe from an effect (current React lint forbids assigning a module global during render). Add the relaunch regression above: an onboarded source that restarts as `notDetermined` must request authorization before syncing; `denied` still shows the lost-access state. This fixes the mock cold-start behavior without changing the D-016 factory.

```tsx
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppState as RNAppState } from 'react-native';
import { buildInterventionPlan } from '../core/copy/plan';
import { toDateKey } from '../core/dates';
import { HistoryRepo } from '../core/history/repo';
import type { KeyValueStore } from '../core/history/store';
import { overrideLimit } from '../core/limit/limit';
import { moodFor } from '../core/score/score';
import { completeOnboarding, syncHistory } from '../core/sync';
import { trend as computeTrend } from '../core/trend/trend';
import type { DateKey, DayRecord, HistoryMap, Mood, Settings, TrendResult, UsageSource } from '../core/types';

interface AppStateShape {
  status: 'loading' | 'ready';
  onboarded: boolean;
  accessLost: boolean;
  today: DateKey;
  settings: Settings;
  history: HistoryMap;
  todayRecord: DayRecord | null;
  mood: Mood;
  trend: TrendResult;
}
interface AppActions {
  refresh(): Promise<void>;
  finishOnboarding(): Promise<void>;
  changeLimit(delta: number): Promise<void>;
  updateSettings(patch: Partial<Settings>): Promise<void>;
  source: UsageSource;
}

const Ctx = createContext<(AppStateShape & AppActions) | null>(null);

export function AppProvider({ source, store, now = () => new Date(), children }: {
  source: UsageSource; store: KeyValueStore; now?: () => Date; children: ReactNode;
}) {
  const repo = useMemo(() => new HistoryRepo(store), [store]);
  const [state, setState] = useState<AppStateShape>(() => {
    const settings = repo.getSettings();
    return {
      status: 'loading', onboarded: settings.onboardedAt !== null, accessLost: false, today: toDateKey(now()),
      settings, history: {}, todayRecord: null, mood: 'happy', trend: { direction: 'none', diff: 0 },
    };
  });
  const nowRef = useRef(now);

  const refresh = useCallback(async () => {
    const today = toDateKey(nowRef.current());
    const stored = repo.getSettings();
    if (!stored.onboardedAt) {
      setState((s) => ({ ...s, status: 'ready', onboarded: false, today, settings: stored }));
      return;
    }
    let authorization = await source.authorizationStatus();
    if (authorization === 'notDetermined') authorization = await source.requestAuthorization();
    if (authorization !== 'granted') {
      const history = repo.getAll();
      setState((s) => ({ ...s, status: 'ready', onboarded: true, accessLost: true, today, settings: stored, history }));
      return;
    }
    const { settings, history } = await syncHistory({ source, repo, settings: stored, today });
    const todayRecord = history[today] ?? null;
    const tr = computeTrend(history, today);
    await source.applyPlan(buildInterventionPlan({ settings, trend: tr, today }));
    setState({
      status: 'ready', onboarded: true, accessLost: false, today, settings, history, todayRecord,
      mood: moodFor(todayRecord?.hp ?? 100), trend: tr,
    });
  }, [repo, source]);

  useEffect(() => {
    refresh();
    const sub = RNAppState.addEventListener('change', (s) => { if (s === 'active') refresh(); });
    return () => sub.remove();
  }, [refresh]);

  const finishOnboarding = useCallback(async () => {
    repo.saveSettings(completeOnboarding(repo.getSettings(), toDateKey(nowRef.current())));
    await refresh();
  }, [repo, refresh]);

  const changeLimit = useCallback(async (delta: number) => {
    repo.saveSettings(overrideLimit(repo.getSettings(), delta, toDateKey(nowRef.current())));
    await refresh();
  }, [repo, refresh]);

  const updateSettings = useCallback(async (patch: Partial<Settings>) => {
    repo.saveSettings({ ...repo.getSettings(), ...patch });
    await refresh();
  }, [repo, refresh]);

  const value = useMemo(
    () => ({ ...state, refresh, finishOnboarding, changeLimit, updateSettings, source }),
    [state, refresh, finishOnboarding, changeLimit, updateSettings, source],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useApp() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useApp must be used inside AppProvider');
  return v;
}
```

- [x] **Step 4: Run** `npm test && npm run typecheck` — Expected: PASS.

- [x] **Step 5: Commit** — `git add -A && git commit -m "feat(state): AppProvider with sync, plan and settings actions"`

---

### Task 12: Routing gate and onboarding screens

**Files:**
- Modify: `app/_layout.tsx`
- Create: `src/platform/index.ts`, `app/index.tsx` (replace), `app/(onboarding)/_layout.tsx`, `app/(onboarding)/welcome.tsx`, `app/(onboarding)/permissions.tsx`, `app/(onboarding)/baseline.tsx`
- Test: `__tests__/platform/createUsageSource.test.ts`, `__tests__/screens/onboarding.test.tsx`

**Interfaces:**
- Consumes: `AppProvider`, `useApp`, `MockUsageSource`, `createMmkvStore`, `Mascot`, `Button`, `Card`, `Screen`, `ar`, theme
- Produces: `createUsageSource(isDev?: boolean): UsageSource`; routes `/welcome`, `/permissions`, `/baseline`, `/(tabs)`; `app/index.tsx` redirects to `/welcome` when not onboarded, else `/(tabs)`

- [x] **Step 1: Dev-only source factory (spec §2) — test first**

`__tests__/platform/createUsageSource.test.ts`:

```ts
import { createUsageSource } from '@/src/platform';
import { MockUsageSource } from '@/src/platform/mock/MockUsageSource';

test('dev builds get the mock source', () => {
  expect(createUsageSource(true)).toBeInstanceOf(MockUsageSource);
});
test('release builds refuse fake data until wave 2', () => {
  expect(() => createUsageSource(false)).toThrow(/wave 2/);
});
```

Run `npx jest __tests__/platform/createUsageSource.test.ts` — Expected: FAIL. Then create `src/platform/index.ts`:

```ts
import type { UsageSource } from '../core/types';
import { MockUsageSource } from './mock/MockUsageSource';

/** Picks the usage source at startup (spec §2). Wave 2 returns IosUsageSource on a real device. */
export function createUsageSource(isDev: boolean = __DEV__): UsageSource {
  if (isDev) return new MockUsageSource({ scenario: 'random', auth: 'notDetermined' });
  throw new Error('No real UsageSource yet: release builds need wave 2 (IosUsageSource).');
}
```

Run it again — Expected: PASS.

- [x] **Step 1b: Wire the provider in `app/_layout.tsx`**

Add inside `RootLayout`, replacing the bare `<Stack />` return.

```tsx
import { useMemo } from 'react';
import { createUsageSource } from '@/src/platform';
import { createMmkvStore } from '@/src/platform/mmkvStore';
import { AppProvider } from '@/src/state/AppProvider';

// inside RootLayout, before the `if (!loaded)` line:
const source = useMemo(() => createUsageSource(), []);
const store = useMemo(() => createMmkvStore(), []);

// return:
return (
  <AppProvider source={source} store={store}>
    <Stack screenOptions={{ headerShown: false }} />
  </AppProvider>
);
```

- [x] **Step 2: `app/index.tsx` gate**

```tsx
import { Redirect } from 'expo-router';
import { View } from 'react-native';
import { useApp } from '@/src/state/AppProvider';
import { colors } from '@/src/ui/theme';

export default function Index() {
  const { status, onboarded } = useApp();
  if (status === 'loading') return <View style={{ flex: 1, backgroundColor: colors.bg }} />;
  return <Redirect href={onboarded ? '/(tabs)' : '/welcome'} />;
}
```

`app/(onboarding)/_layout.tsx`:

```tsx
import { Stack } from 'expo-router';
export default function OnboardingLayout() {
  return <Stack screenOptions={{ headerShown: false, gestureEnabled: false }} />;
}
```

- [x] **Step 3: Write the failing test `__tests__/screens/onboarding.test.tsx`**

Use async test callbacks and await the render helper and events for RNTL 14.

```tsx
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { ar } from '@/src/core/copy/ar-TN';
import { createMemoryStore } from '@/src/core/history/store';
import { MockUsageSource } from '@/src/platform/mock/MockUsageSource';
import { AppProvider } from '@/src/state/AppProvider';
import Permissions from '@/app/(onboarding)/permissions';
import Welcome from '@/app/(onboarding)/welcome';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush, replace: mockPush }) }));

const wrap = (ui: React.ReactElement, source = new MockUsageSource({ auth: 'notDetermined' })) =>
  render(<AppProvider source={source} store={createMemoryStore()}>{ui}</AppProvider>);

beforeEach(() => mockPush.mockClear());

test('welcome → permissions', async () => {
  await wrap(<Welcome />);
  await fireEvent.press(screen.getByText(ar.onboarding.welcomeCta));
  expect(mockPush).toHaveBeenCalledWith('/permissions');
});

test('permissions granted → baseline', async () => {
  await wrap(<Permissions />);
  await fireEvent.press(screen.getByText(ar.onboarding.permCta));
  await waitFor(() => expect(mockPush).toHaveBeenCalledWith('/baseline'));
});

test('permissions denied → explains and offers retry', async () => {
  await wrap(<Permissions />, new MockUsageSource({ auth: 'denied' }));
  await fireEvent.press(screen.getByText(ar.onboarding.permCta));
  await waitFor(() => expect(screen.getByText(ar.onboarding.permDenied)).toBeTruthy());
  expect(screen.getByText(ar.onboarding.retry)).toBeTruthy();
  expect(mockPush).not.toHaveBeenCalled();
});
```

- [x] **Step 4: Run** `npx jest __tests__/screens/onboarding.test.tsx` — Expected: FAIL.

- [x] **Step 5: `app/(onboarding)/welcome.tsx`**

```tsx
import { useRouter } from 'expo-router';
import { Text, View } from 'react-native';
import { ar } from '@/src/core/copy/ar-TN';
import { Button } from '@/src/ui/components/Button';
import { OnboardingProgress } from '@/src/ui/components/OnboardingProgress';
import { Screen } from '@/src/ui/components/Screen';
import { Mascot } from '@/src/ui/mascot/Mascot';
import { colors, type } from '@/src/ui/theme';

export default function Welcome() {
  const router = useRouter();
  return (
    <Screen>
      <View style={{ flex: 1, alignItems: 'center', paddingHorizontal: 28, paddingTop: 48, paddingBottom: 40, gap: 20 }}>
        <View style={{ width: 300, height: 300, borderRadius: 150, backgroundColor: colors.blueSoft, alignItems: 'center', justifyContent: 'center' }}>
          <Mascot mood="happy" size={240} accessibilityLabel={ar.appName} />
        </View>
        <Text style={[type.display, { textAlign: 'center', marginTop: 12 }]}>{ar.onboarding.welcomeTitle}</Text>
        <Text style={[type.body, { textAlign: 'center', color: colors.ink2 }]}>{ar.onboarding.welcomeBody}</Text>
        <OnboardingProgress step={0} />
        <View style={{ flex: 1 }} />
        <Button label={ar.onboarding.welcomeCta} onPress={() => router.push('/permissions')} />
        <Text style={[type.caption, { color: colors.ink2 }]}>{ar.onboarding.free}</Text>
      </View>
    </Screen>
  );
}
```

- [x] **Step 6: `app/(onboarding)/permissions.tsx`**

Order per spec §8: Screen Time authorization → app picker → notifications (notifications are wave 2; in wave 1 that step is display-only).

```tsx
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Linking, Text, View } from 'react-native';
import { ar } from '@/src/core/copy/ar-TN';
import { useApp } from '@/src/state/AppProvider';
import { Button } from '@/src/ui/components/Button';
import { Card } from '@/src/ui/components/Card';
import { Screen } from '@/src/ui/components/Screen';
import { Mascot } from '@/src/ui/mascot/Mascot';
import { colors, type } from '@/src/ui/theme';

export default function Permissions() {
  const router = useRouter();
  const { source } = useApp();
  const [error, setError] = useState<string | null>(null);

  const ask = async () => {
    setError(null);
    if ((await source.requestAuthorization()) !== 'granted') { setError(ar.onboarding.permDenied); return; }
    if (!(await source.pickApps())) { setError(ar.onboarding.noApps); return; }
    router.push('/baseline');
  };

  return (
    <Screen scroll>
      <View style={{ paddingHorizontal: 24, paddingTop: 40, gap: 18 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Mascot mood="ok" size={84} accessibilityLabel={ar.appName} />
          <Text style={[type.display, { flex: 1, fontSize: 30, lineHeight: 38 }]}>{ar.onboarding.permTitle}</Text>
        </View>
        <Text style={[type.body, { color: colors.ink2 }]}>{ar.onboarding.permBody}</Text>
        {ar.onboarding.steps.map((s, i) => (
          <Card key={s.title} style={{ flexDirection: 'row', gap: 14 }}>
            <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: colors.blue, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={[type.bodyStrong, { color: colors.card }]}>{i + 1}</Text>
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={type.bodyStrong}>{s.title}</Text>
              <Text style={[type.caption, { color: colors.ink2 }]}>{s.body}</Text>
            </View>
          </Card>
        ))}
        <View style={{ backgroundColor: colors.blueSoft, borderRadius: 16, padding: 14 }}>
          <Text style={[type.caption, { color: colors.blue }]}>{ar.onboarding.privacy}</Text>
        </View>
        {error && (
          <View style={{ gap: 8 }}>
            <Text style={[type.body, { color: colors.pinkDeep }]}>{error}</Text>
            <Button variant="ghost" label={ar.onboarding.openSettings} onPress={() => Linking.openSettings()} />
          </View>
        )}
        <Button label={error ? ar.onboarding.retry : ar.onboarding.permCta} onPress={ask} />
      </View>
    </Screen>
  );
}
```

Note: the test presses `ar.onboarding.permCta` first; after a denial the same button shows `ar.onboarding.retry`.

- [x] **Step 7: `app/(onboarding)/baseline.tsx`**

```tsx
import { useRouter } from 'expo-router';
import { Text, View } from 'react-native';
import { ar } from '@/src/core/copy/ar-TN';
import { useApp } from '@/src/state/AppProvider';
import { Button } from '@/src/ui/components/Button';
import { Card } from '@/src/ui/components/Card';
import { OnboardingProgress } from '@/src/ui/components/OnboardingProgress';
import { Screen } from '@/src/ui/components/Screen';
import { Mascot } from '@/src/ui/mascot/Mascot';
import { colors, type } from '@/src/ui/theme';

export default function Baseline() {
  const router = useRouter();
  const { finishOnboarding } = useApp();
  const done = async () => { await finishOnboarding(); router.replace('/(tabs)'); };
  return (
    <Screen>
      <View style={{ flex: 1, alignItems: 'center', paddingHorizontal: 28, paddingTop: 48, paddingBottom: 40, gap: 18 }}>
        <Mascot mood="ok" size={200} accessibilityLabel={ar.appName} />
        <Text style={[type.display, { textAlign: 'center' }]}>{ar.onboarding.baselineTitle}</Text>
        <Text style={[type.body, { textAlign: 'center', color: colors.ink2 }]}>{ar.onboarding.baselineBody}</Text>
        <Card style={{ alignSelf: 'stretch', gap: 12 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={type.caption}>{ar.onboarding.baselineProgress}</Text>
            <Text style={[type.caption, { color: colors.ink2 }]}>{ar.onboarding.baselineNoLimit}</Text>
          </View>
          <View style={{ flexDirection: 'row', gap: 6 }}>
            {Array.from({ length: 7 }, (_, i) => (
              <View key={i} style={{ flex: 1, height: 10, borderRadius: 5, backgroundColor: i === 0 ? colors.blue : colors.border }} />
            ))}
          </View>
          <Text style={[type.caption, { color: colors.ink2 }]}>{ar.onboarding.baselineNote}</Text>
        </Card>
        <OnboardingProgress step={2} />
        <View style={{ flex: 1 }} />
        <Button label={ar.onboarding.baselineCta} onPress={done} />
      </View>
    </Screen>
  );
}
```

- [x] **Step 8: Run** `npm test && npm run typecheck && npm run lint` — Expected: PASS. Visual comparison: restore the approved three-dot indicator on welcome and baseline via `OnboardingProgress` (decorative, RTL). Native status/safe-area insets account for the vertical offset from the PNGs. Then `npx expo run:ios`: fresh install shows welcome → permissions → baseline → (tabs) (the tabs route is added in Task 13; until then the last step may show a "not found" screen).

- [x] **Step 9: Commit** — `git add -A && git commit -m "feat(onboarding): gate, welcome, permissions and baseline screens"`

---

### Task 13: Tabs and home screen

**Files:**
- Create: `app/(tabs)/_layout.tsx`, `app/(tabs)/index.tsx`, `src/ui/components/TabIcon.tsx`, `src/ui/components/Scene.tsx`, `src/ui/components/SpeechBubble.tsx`, `src/ui/components/HpBadge.tsx`, `src/ui/components/UsageBar.tsx`, `src/ui/homeText.ts`
- Test: `__tests__/ui/homeText.test.ts`, `__tests__/screens/home.test.tsx`

**Interfaces:**
- Consumes: `useApp`, `Mascot`, `ar`, `fill`, `pickVariant`, `pickBubbles`, `isInBaseline`, `baselineDay`, theme
- Produces: `homeText({ record, settings, trend, today }): { usageLine: string; over: boolean; pct: number; trendLine: string; trendUp: boolean | null }` and the home screen

- [x] **Step 1: Write the failing test `__tests__/ui/homeText.test.ts`**

Use copy keys in test expectations (no Arabic literals outside `ar-TN.ts`) and await RNTL 14 rendering/events. Keep illustration colors in theme tokens and HP/brand labels in copy, preserving the plan's values and D-016 bubble code. Current navigation uses native `ColorValue` (possibly null); accept it in `TabIcon` and default null to `ink2`.

```ts
import { ar } from '@/src/core/copy/ar-TN';
import { fill } from '@/src/core/copy/copy';
import { homeText } from '@/src/ui/homeText';
import { defaultSettings } from '@/src/core/history/repo';
import type { DayRecord } from '@/src/core/types';

const rec = (totalMinutes: number, limitMinutes: number | null): DayRecord => ({
  usage: { date: '2026-10-28', totalMinutes, nightMinutes: 0 }, taps: { back: 0, extra: 0 }, limitMinutes, hp: 80,
});
const settings = { ...defaultSettings(), onboardedAt: '2026-10-01', baselineEndsOn: '2026-10-08', limitMinutes: 60, limitSetOn: '2026-10-08' };

test('under the limit', () => {
  expect(homeText({ record: rec(34, 60), settings, trend: { direction: 'up', diff: 12 }, today: '2026-10-28' }))
    .toEqual({ usageLine: fill(ar.home.usageOf, { used: 34, limit: 60 }), over: false, pct: 57, trendLine: fill(ar.home.trendUp, { diff: 12 }), trendUp: true });
});
test('over the limit', () => {
  const t = homeText({ record: rec(92, 60), settings, trend: { direction: 'down', diff: -21 }, today: '2026-10-28' });
  expect(t).toMatchObject({ usageLine: fill(ar.home.overBy, { over: 32 }), over: true, pct: 100, trendUp: false });
  expect(t.trendLine).toBe(fill(ar.home.trendDown, { diff: 21 }));
});
test('baseline week', () => {
  const t = homeText({ record: rec(20, null), settings: { ...settings, limitMinutes: null }, trend: { direction: 'none', diff: 0 }, today: '2026-10-03' });
  expect(t).toMatchObject({ usageLine: fill(ar.home.baselineDay, { day: 3 }), over: false, pct: 0, trendUp: null });
});
```

- [x] **Step 2: Run** `npx jest __tests__/ui/homeText.test.ts` — Expected: FAIL.

- [x] **Step 3: Implement `src/ui/homeText.ts`**

```ts
import { ar } from '../core/copy/ar-TN';
import { fill } from '../core/copy/copy';
import { baselineDay, isInBaseline } from '../core/limit/limit';
import type { DateKey, DayRecord, Settings, TrendResult } from '../core/types';

export function homeText(o: { record: DayRecord | null; settings: Settings; trend: TrendResult; today: DateKey }) {
  const used = o.record?.usage.totalMinutes ?? 0;
  const limit = o.settings.limitMinutes;
  let usageLine: string;
  let over = false;
  let pct = 0;
  if (isInBaseline(o.settings, o.today) || limit === null) {
    usageLine = fill(ar.home.baselineDay, { day: baselineDay(o.settings, o.today) });
  } else {
    over = used > limit;
    pct = Math.min(100, Math.round((used / limit) * 100));
    usageLine = over ? fill(ar.home.overBy, { over: used - limit }) : fill(ar.home.usageOf, { used, limit });
  }
  const d = o.trend.direction;
  const trendLine =
    d === 'up' ? fill(ar.home.trendUp, { diff: o.trend.diff })
    : d === 'down' ? fill(ar.home.trendDown, { diff: Math.abs(o.trend.diff) })
    : d === 'flat' ? ar.home.trendFlat
    : ar.home.trendNone;
  return { usageLine, over, pct, trendLine, trendUp: d === 'up' ? true : d === 'down' ? false : null };
}
```

- [x] **Step 4: Run** `npx jest __tests__/ui/homeText.test.ts` — Expected: PASS.

- [x] **Step 5: Components**

`src/ui/components/Scene.tsx` (the Sidi Bou window behind the mascot; spec §8 scene rules):

```tsx
import type { ReactNode } from 'react';
import { View } from 'react-native';
import Svg, { Circle, G, Path } from 'react-native-svg';
import type { Mood } from '../../core/types';
import { colors } from '../theme';

const SKY: Record<Mood, { sky: string; sea: string; night: boolean }> = {
  happy: { sky: colors.daySky, sea: colors.daySea, night: false },
  ok: { sky: colors.daySky, sea: colors.daySea, night: false },
  tired: { sky: colors.duskSky, sea: colors.duskSea, night: false },
  rotting: { sky: colors.nightSky, sea: colors.nightSea, night: true },
  yogurt: { sky: colors.nightSky, sea: colors.nightSea, night: true },
};
const NIGHT = { sky: colors.nightSky, sea: colors.nightSea, night: true };

export function Scene({ mood, hour, bubble, children }: { mood: Mood; hour: number; bubble?: ReactNode; children: ReactNode }) {
  const s = hour >= 23 || hour < 5 ? NIGHT : SKY[mood];
  return (
    <View style={{ height: 330, marginHorizontal: 20, borderRadius: 28, backgroundColor: colors.wall, overflow: 'hidden', alignItems: 'center' }}>
      <View style={{ position: 'absolute', top: 34, width: 240, height: 270, borderWidth: 12, borderBottomWidth: 0, borderColor: colors.blue, borderTopStartRadius: 120, borderTopEndRadius: 120, backgroundColor: s.sky, overflow: 'hidden' }}>
        <View style={{ position: 'absolute', bottom: 0, start: 0, end: 0, height: 56, backgroundColor: s.sea }} />
        {s.night && <View style={{ position: 'absolute', top: 30, end: 40, width: 30, height: 30, borderRadius: 15, backgroundColor: colors.moon }} />}
      </View>
      <View style={{ position: 'absolute', bottom: 26, start: 30, end: 30, height: 14, borderRadius: 7, backgroundColor: colors.blueDark }} />
      <Svg width={70} height={70} viewBox="0 0 70 70" style={{ position: 'absolute', top: 14, end: 10 }}>
        <Path d="M8 62 C20 40 30 30 52 14" stroke={colors.jasmineStem} strokeWidth={3} fill="none" strokeLinecap="round" />
        <G fill={colors.card} stroke={colors.border} strokeWidth={1}>
          <Circle cx={50} cy={14} r={7} /><Circle cx={34} cy={28} r={6} /><Circle cx={20} cy={44} r={6} />
        </G>
        <G fill={colors.sun}><Circle cx={50} cy={14} r={2} /><Circle cx={34} cy={28} r={2} /><Circle cx={20} cy={44} r={2} /></G>
      </Svg>
      <View style={{ position: 'absolute', bottom: 30 }}>{children}</View>
      {bubble}
    </View>
  );
}
```

`src/ui/components/SpeechBubble.tsx`:

```tsx
import { Text, View } from 'react-native';
import { colors, type } from '../theme';

export function SpeechBubble({ text }: { text: string }) {
  return (
    <View style={{ position: 'absolute', top: 18, start: 16, width: 200, backgroundColor: colors.card, borderColor: colors.border, borderWidth: 1, borderRadius: 18, borderBottomStartRadius: 4, paddingVertical: 10, paddingHorizontal: 14 }}>
      <Text style={[type.caption, { fontSize: 15, lineHeight: 24, width: '100%', textAlign: 'center' }]}>{text}</Text>
    </View>
  );
}
```

`src/ui/components/HpBadge.tsx`:

```tsx
import { Text, View } from 'react-native';
import { ar } from '../../core/copy/ar-TN';
import type { Mood } from '../../core/types';
import { colors, moodColors, radius, type } from '../theme';

export function HpBadge({ hp, mood }: { hp: number; mood: Mood }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', paddingHorizontal: 24, paddingTop: 16 }}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
        <Text style={type.hp} testID="hp-value">{hp}</Text>
        <Text style={[type.bodyStrong, { color: colors.ink2 }]}>{ar.hp}</Text>
      </View>
      <View style={{ paddingVertical: 6, paddingHorizontal: 14, borderRadius: radius.pill, backgroundColor: moodColors[mood].fill }}>
        <Text style={[type.bodyStrong, { fontSize: 15, lineHeight: 22 }]}>{ar.moods[mood]}</Text>
      </View>
    </View>
  );
}
```

`src/ui/components/UsageBar.tsx` (fills from the start edge = right in RTL):

```tsx
import { Text, View } from 'react-native';
import { colors, type } from '../theme';
import { Card } from './Card';

export function UsageBar({ title, line, pct, over, breakdown }: {
  title: string; line: string; pct: number; over: boolean; breakdown?: string[];
}) {
  return (
    <Card style={{ marginHorizontal: 20, marginTop: 14, gap: 10 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
        <Text style={type.title}>{title}</Text>
        <Text style={[type.caption, { fontSize: 15, color: over ? colors.pinkDeep : colors.ink2 }]}>{line}</Text>
      </View>
      <View style={{ height: 12, borderRadius: 6, backgroundColor: colors.border, flexDirection: 'row', overflow: 'hidden' }}>
        <View style={{ width: `${pct}%`, height: 12, borderRadius: 6, backgroundColor: over ? colors.pinkDeep : colors.blue }} />
      </View>
      {breakdown && (
        <View style={{ flexDirection: 'row', gap: 16 }}>
          {breakdown.map((b) => <Text key={b} style={[type.caption, { color: colors.ink2 }]}>{b}</Text>)}
        </View>
      )}
    </Card>
  );
}
```

`src/ui/components/TabIcon.tsx` (Tabler outline paths, 24 grid, 2 px stroke):

```tsx
import type { ColorValue } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

const PATHS = {
  home: ['M5 12l-2 0l9 -9l9 9l-2 0', 'M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2 -2v-7', 'M9 21v-6a2 2 0 0 1 2 -2h2a2 2 0 0 1 2 2v6'],
  stats: [
    'M3 13a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v6a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1z',
    'M15 9a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v10a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1z',
    'M9 5a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v14a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1z',
  ],
  settings: [
    'M10.325 4.317c.426 -1.756 2.924 -1.756 3.35 0a1.724 1.724 0 0 0 2.573 1.066c1.543 -.94 3.31 .826 2.37 2.37a1.724 1.724 0 0 0 1.065 2.572c1.756 .426 1.756 2.924 0 3.35a1.724 1.724 0 0 0 -1.066 2.573c.94 1.543 -.826 3.31 -2.37 2.37a1.724 1.724 0 0 0 -2.572 1.065c-.426 1.756 -2.924 1.756 -3.35 0a1.724 1.724 0 0 0 -2.573 -1.066c-1.543 .94 -3.31 -.826 -2.37 -2.37a1.724 1.724 0 0 0 -1.065 -2.572c-1.756 -.426 -1.756 -2.924 0 -3.35a1.724 1.724 0 0 0 1.066 -2.573c-.94 -1.543 .826 -3.31 2.37 -2.37c1 .608 2.296 .07 2.572 -1.065z',
  ],
} as const;

export function TabIcon({ name, color, size = 28 }: { name: keyof typeof PATHS; color: ColorValue; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      {PATHS[name].map((d) => <Path key={d} d={d} />)}
      {name === 'settings' && <Circle cx={12} cy={12} r={3} />}
    </Svg>
  );
}
```

- [x] **Step 6: `app/(tabs)/_layout.tsx`**

```tsx
import { Tabs } from 'expo-router';
import { ar } from '@/src/core/copy/ar-TN';
import { TabIcon } from '@/src/ui/components/TabIcon';
import { colors, fonts } from '@/src/ui/theme';

export default function TabsLayout() {
  return (
    <Tabs screenOptions={{
      headerShown: false,
      tabBarActiveTintColor: colors.blue,
      tabBarInactiveTintColor: colors.ink2,
      tabBarStyle: { backgroundColor: colors.card, borderTopColor: colors.border },
      tabBarLabelStyle: { fontFamily: fonts.bodyMedium, fontSize: 13 },
    }}>
      <Tabs.Screen name="index" options={{ title: ar.tabs.home, tabBarIcon: ({ color }) => <TabIcon name="home" color={color ?? colors.ink2} /> }} />
      <Tabs.Screen name="stats" options={{ title: ar.tabs.stats, tabBarIcon: ({ color }) => <TabIcon name="stats" color={color ?? colors.ink2} /> }} />
      <Tabs.Screen name="settings" options={{ title: ar.tabs.settings, tabBarIcon: ({ color }) => <TabIcon name="settings" color={color ?? colors.ink2} /> }} />
    </Tabs>
  );
}
```

Create placeholder `app/(tabs)/stats.tsx` and `app/(tabs)/settings.tsx` that render `<Screen>{null}</Screen>` so routing works; Tasks 14 and 15 replace them.

- [x] **Step 7: Write the failing screen test `__tests__/screens/home.test.tsx`**

```tsx
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { fill } from '@/src/core/copy/copy';
import { ar } from '@/src/core/copy/ar-TN';
import { createMemoryStore } from '@/src/core/history/store';
import { defaultSettings, HistoryRepo } from '@/src/core/history/repo';
import { MockUsageSource } from '@/src/platform/mock/MockUsageSource';
import { AppProvider } from '@/src/state/AppProvider';
import Home from '@/app/(tabs)/index';

jest.mock('expo-router', () => ({ useRouter: () => ({ push: jest.fn() }) }));

test('shows over-limit state with the rotting mascot', async () => {
  const store = createMemoryStore();
  new HistoryRepo(store).saveSettings({ ...defaultSettings(), onboardedAt: '2026-10-01', baselineEndsOn: '2026-10-08', limitMinutes: 60, limitSetOn: '2026-10-22' });
  const source = new MockUsageSource();
  source.setUsage({ date: '2026-10-28', totalMinutes: 400, nightMinutes: 0 }); // 100 − 100 = 0 HP
  await render(<AppProvider source={source} store={store} now={() => new Date(2026, 9, 28, 10)}><Home /></AppProvider>);
  await waitFor(() => expect(screen.getByText(fill(ar.home.overBy, { over: 340 }))).toBeTruthy());
  expect(screen.getByTestId('mascot-yogurt')).toBeTruthy();
  expect(screen.getByText(ar.moods.yogurt)).toBeTruthy();
});

test('tapping the mascot changes the speech bubble line within the mood', async () => {
  const store = createMemoryStore();
  new HistoryRepo(store).saveSettings({ ...defaultSettings(), onboardedAt: '2026-10-28', baselineEndsOn: '2026-11-04' });
  const source = new MockUsageSource();
  source.setUsage({ date: '2026-10-28', totalMinutes: 10, nightMinutes: 0 });
  await render(<AppProvider source={source} store={store} now={() => new Date(2026, 9, 28, 10)}><Home /></AppProvider>);
  await waitFor(() => expect(screen.getByTestId('mascot-happy')).toBeTruthy());
  const before = ar.bubble.happy.filter((l) => screen.queryByText(l));
  expect(before).toHaveLength(1);
  await act(async () => { await fireEvent.press(screen.getByLabelText(ar.home.tapMascot)); });
  const after = ar.bubble.happy.filter((l) => screen.queryByText(l));
  expect(after).toHaveLength(1);
  expect(after[0]).not.toBe(before[0]);
});
```

- [x] **Step 8: Run** `npx jest __tests__/screens/home.test.tsx` — Expected: FAIL.

- [x] **Step 9: Implement `app/(tabs)/index.tsx`**

```tsx
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { ar } from '@/src/core/copy/ar-TN';
import { fill, pickBubbles, pickVariant } from '@/src/core/copy/copy';
import { fromDateKey } from '@/src/core/dates';
import { useApp } from '@/src/state/AppProvider';
import { Button } from '@/src/ui/components/Button';
import { HpBadge } from '@/src/ui/components/HpBadge';
import { Scene } from '@/src/ui/components/Scene';
import { Screen } from '@/src/ui/components/Screen';
import { SpeechBubble } from '@/src/ui/components/SpeechBubble';
import { TabIcon } from '@/src/ui/components/TabIcon';
import { UsageBar } from '@/src/ui/components/UsageBar';
import { homeText } from '@/src/ui/homeText';
import { Mascot } from '@/src/ui/mascot/Mascot';
import { colors, type } from '@/src/ui/theme';

export default function Home() {
  const router = useRouter();
  const app = useApp();
  const [taps, setTaps] = useState(0);
  if (app.status === 'loading') return <Screen>{null}</Screen>;

  const hour = new Date().getHours();
  const date = fromDateKey(app.today);
  const t = homeText({ record: app.todayRecord, settings: app.settings, trend: app.trend, today: app.today });
  // Same tone rule as notifications: never roast someone improving (D-007, spec §7)
  const bubbles = pickBubbles({ mood: app.mood, trend: app.trend.direction, roastOn: app.settings.roastOn });
  const start = bubbles.indexOf(pickVariant(bubbles, app.today));
  const bubble = bubbles[(start + taps) % bubbles.length]!;
  const byApp = app.todayRecord?.usage.minutesByApp;
  const breakdown = byApp
    ? [fill(ar.home.appUsage, { n: byApp.tiktok ?? 0, app: ar.home.appTiktok }), fill(ar.home.appUsage, { n: byApp.instagram ?? 0, app: ar.home.appInstagram })]
    : undefined;

  return (
    <Screen scroll>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, paddingTop: 12, paddingBottom: 8 }}>
        <View style={{ flex: 1, gap: 2 }}>
        <Text style={[type.display, { fontSize: 26, lineHeight: 32 }]}>{hour < 15 ? ar.home.greetingMorning : ar.home.greetingEvening}</Text>
        <Text style={[type.caption, { color: colors.ink2 }]}>{`${ar.weekdaysLong[date.getDay()]} ${date.getDate()} ${ar.months[date.getMonth()]}`}</Text>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel={ar.tabs.settings} onPress={() => router.push('/(tabs)/settings')} style={{ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border }}>
          <TabIcon name="settings" color={colors.ink2} size={22} />
        </Pressable>
      </View>
      {app.accessLost && (
        <View style={{ marginHorizontal: 20, marginBottom: 8, padding: 14, borderRadius: 16, backgroundColor: colors.blueSoft, gap: 8 }}>
          <Text style={[type.caption, { color: colors.blue }]}>{ar.home.accessLost}</Text>
          <Button label={ar.home.regrant} onPress={() => router.push('/permissions')} />
        </View>
      )}
      <Scene mood={app.mood} hour={hour} bubble={<SpeechBubble text={bubble} />}>
        <Mascot mood={app.mood} size={190} accessibilityLabel={ar.home.tapMascot} onPress={() => setTaps((n) => n + 1)} />
      </Scene>
      <HpBadge hp={app.todayRecord?.hp ?? 100} mood={app.mood} />
      <Text style={[type.caption, { fontSize: 15, paddingHorizontal: 24, color: t.trendUp === false ? colors.pinkDeep : colors.blue }]}>{t.trendLine}</Text>
      <UsageBar title={ar.home.today} line={t.usageLine} pct={t.pct} over={t.over} breakdown={breakdown} />
    </Screen>
  );
}
```

The app names "TikTok"/"Instagram" in the breakdown are Latin on purpose (brand names, not copy). If the owner wants «تيك توك» instead, add `ar.home.appTiktok` / `ar.home.appInstagram` keys and use those.

- [x] **Step 10: Run** `npm test && npm run typecheck && npm run lint` — Expected: PASS. Visual corrections from simulator comparison: keep HP at 64 pt but use an 88 pt native line box (68 clipped the Baloo numerals); restore the approved header settings shortcut and give the bubble a measured 200 pt outer width with an explicit full-width centered Text (fixes native RTL clipping; CSS source includes padding outside its 170 pt content width). Then check the simulator against the canvas `Main` board: scene, bubble on the start (right) side, HP number, mood chip, trend line, usage bar filling from the right.

- [x] **Step 11: Commit** — `git add -A && git commit -m "feat(home): tabs and home screen with scene, HP, trend and usage"`

---

### Task 14: Stats screen

**Files:**
- Create: `src/ui/components/Calendar.tsx`
- Modify: `app/(tabs)/stats.tsx` (replace placeholder)
- Test: `__tests__/screens/stats.test.tsx`

**Interfaces:**
- Consumes: `useApp`, `buildMonthCells`, `monthAverage`, `bestDay`, `overall`, `moodFor`, `ar`, `fill`, `Mascot`, `Card`, theme
- Produces: `Calendar({ cells: CalendarCell[] })`; the stats screen with tabs اليوم / الشهر / الكل (month selected by default)

- [x] **Step 1: Write the failing test**

Await RNTL 14 render/event helpers and use copy keys in expectations. Calendar HP badges use the identity's 12 pt minimum (the original 11 pt sample was too small).

```tsx
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { fill } from '@/src/core/copy/copy';
import { ar } from '@/src/core/copy/ar-TN';
import { addDays } from '@/src/core/dates';
import { createMemoryStore } from '@/src/core/history/store';
import { defaultSettings, HistoryRepo } from '@/src/core/history/repo';
import { MockUsageSource } from '@/src/platform/mock/MockUsageSource';
import { AppProvider } from '@/src/state/AppProvider';
import Stats from '@/app/(tabs)/stats';

// Every day 60 min with 30 at night → 78 HP (88 on days under the limit).
// 10-12 has 0 min → 100 HP, the one unique best day.
async function setup() {
  const store = createMemoryStore();
  new HistoryRepo(store).saveSettings({ ...defaultSettings(), onboardedAt: '2026-10-01', baselineEndsOn: '2026-10-08' });
  const source = new MockUsageSource();
  for (let i = 0; i < 28; i++) source.setUsage({ date: addDays('2026-10-01', i), totalMinutes: 60, nightMinutes: 30 });
  source.setUsage({ date: '2026-10-12', totalMinutes: 0, nightMinutes: 0 });
  await render(<AppProvider source={source} store={store} now={() => new Date(2026, 9, 28, 10)}><Stats /></AppProvider>);
}

test('month tab: average, best day and 31 day cells', async () => {
  await setup();
  await waitFor(() => expect(screen.getByText(ar.stats.bestDay)).toBeTruthy());
  expect(screen.getByText(fill(ar.stats.dayAndHp, { day: 12, month: ar.months[9]!, hp: 100 }))).toBeTruthy();
  expect(screen.getAllByTestId(/^cal-day-/)).toHaveLength(31);
});

test('all tab shows days since start', async () => {
  await setup();
  await waitFor(() => expect(screen.getByText(ar.stats.tabs.all)).toBeTruthy());
  await fireEvent.press(screen.getByText(ar.stats.tabs.all));
  expect(screen.getByText(ar.stats.sinceStart)).toBeTruthy();
  expect(screen.getByText(/^28\b/)).toBeTruthy();
});
```

- [x] **Step 2: Run** `npx jest __tests__/screens/stats.test.tsx` — Expected: FAIL.

- [x] **Step 3: Implement `src/ui/components/Calendar.tsx`**

```tsx
import { Text, View } from 'react-native';
import type { Mood } from '../../core/types';
import { ar } from '../../core/copy/ar-TN';
import type { CalendarCell } from '../../core/trend/calendar';
import { colors, moodColors, type } from '../theme';

export function Calendar({ cells }: { cells: CalendarCell[] }) {
  const rows: CalendarCell[][] = [];
  for (let i = 0; i < cells.length; i += 7) rows.push(cells.slice(i, i + 7));
  const last = rows[rows.length - 1]!;
  while (last.length < 7) last.push({ kind: 'blank' });
  return (
    <View style={{ gap: 5 }}>
      <View style={{ flexDirection: 'row', gap: 5 }}>
        {ar.stats.weekdays.map((w) => <Text key={w} style={[type.micro, { flex: 1, textAlign: 'center', color: colors.ink2 }]}>{w}</Text>)}
      </View>
      {rows.map((row, r) => (
        <View key={r} style={{ flexDirection: 'row', gap: 5 }}>
          {row.map((c, i) => c.kind === 'blank' ? <View key={i} style={{ flex: 1, height: 40 }} /> : (
            <View
              key={c.date}
              testID={`cal-day-${c.day}`}
              style={{
                flex: 1, height: 40, borderRadius: 10, alignItems: 'center', justifyContent: 'center',
                backgroundColor: c.mood ? moodColors[c.mood].fill : colors.bg,
                borderWidth: c.isToday ? 2 : c.mood ? 0 : 1,
                borderColor: c.isToday ? colors.blue : colors.border,
                borderStyle: c.isFuture ? 'dashed' : 'solid',
              }}
            >
              <Text style={[type.micro, { lineHeight: 14 }]}>{c.day}</Text>
              {c.hp !== null && <Text style={[type.micro, { fontSize: 12, lineHeight: 16 }]}>{c.hp}</Text>}
            </View>
          ))}
        </View>
      ))}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, paddingTop: 4 }}>
        {(Object.keys(ar.moods) as Mood[]).map((mood) => (
          <View key={mood} style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
            <View style={{ width: 8, height: 8, borderRadius: 3, backgroundColor: moodColors[mood].fill }} />
            <Text style={[type.micro, { color: colors.ink2 }]}>{ar.moods[mood]}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}
```

- [x] **Step 4: Implement `app/(tabs)/stats.tsx`**

```tsx
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { ar } from '@/src/core/copy/ar-TN';
import { fill } from '@/src/core/copy/copy';
import { fromDateKey, monthOf } from '@/src/core/dates';
import { moodFor } from '@/src/core/score/score';
import { buildMonthCells } from '@/src/core/trend/calendar';
import { bestDay, monthAverage, overall } from '@/src/core/trend/trend';
import { useApp } from '@/src/state/AppProvider';
import { Calendar } from '@/src/ui/components/Calendar';
import { Card } from '@/src/ui/components/Card';
import { Screen } from '@/src/ui/components/Screen';
import { Mascot } from '@/src/ui/mascot/Mascot';
import { colors, type } from '@/src/ui/theme';

type Tab = 'day' | 'month' | 'all';

export default function Stats() {
  const app = useApp();
  const [tab, setTab] = useState<Tab>('month');
  const month = monthOf(app.today);
  const monthName = ar.months[fromDateKey(app.today).getMonth()]!;
  const avg = monthAverage(app.history, month);
  const best = bestDay(app.history, month);
  const all = overall(app.history);

  const big = (hp: number | null, label: string) => (
    <Card style={{ marginHorizontal: 20, marginTop: 14, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <Mascot mood={moodFor(hp ?? 100)} size={72} accessibilityLabel={ar.appName} />
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={[type.caption, { color: colors.ink2 }]}>{label}</Text>
        <Text style={[type.display, { fontSize: 28, lineHeight: 34 }]}>
          {hp === null ? ar.stats.noData : fill(ar.stats.hpAndMood, { hp, mood: ar.moods[moodFor(hp)] })}
        </Text>
      </View>
    </Card>
  );

  return (
    <Screen scroll>
      <View style={{ paddingHorizontal: 20, paddingTop: 12, gap: 14 }}>
        <Text style={[type.display, { fontSize: 30, lineHeight: 38 }]}>{ar.stats.title}</Text>
        <View style={{ flexDirection: 'row', gap: 4, backgroundColor: colors.border, borderRadius: 14, padding: 4 }}>
          {(['day', 'month', 'all'] as const).map((k) => (
            <Pressable
              key={k}
              accessibilityRole="button"
              accessibilityState={{ selected: tab === k }}
              onPress={() => setTab(k)}
              style={{ flex: 1, height: 40, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: tab === k ? colors.card : 'transparent' }}
            >
              <Text style={[type.caption, { fontSize: 15, color: tab === k ? colors.ink : colors.ink2 }]}>{ar.stats.tabs[k]}</Text>
            </Pressable>
          ))}
        </View>
      </View>

      {tab === 'day' && (
        <>
          {big(app.todayRecord?.hp ?? null, ar.stats.tabs.day)}
          <Text style={[type.body, { paddingHorizontal: 24, paddingTop: 12 }]}>
            {fill(ar.stats.todayMinutes, { used: app.todayRecord?.usage.totalMinutes ?? 0 })}
          </Text>
        </>
      )}

      {tab === 'month' && (
        <>
          {big(avg, fill(ar.stats.monthAverage, { month: monthName }))}
          <Card style={{ marginHorizontal: 20, marginTop: 12 }}>
            <Calendar cells={buildMonthCells(month, app.history, app.today)} />
          </Card>
          <View style={{ flexDirection: 'row', gap: 10, marginHorizontal: 20, marginTop: 12 }}>
            <Card style={{ flex: 1, gap: 2 }}>
              <Text style={[type.caption, { color: colors.ink2 }]}>{ar.stats.bestDay}</Text>
              <Text style={type.bodyStrong}>
                {best ? fill(ar.stats.dayAndHp, { day: fromDateKey(best.date).getDate(), month: monthName, hp: best.hp }) : ar.stats.noData}
              </Text>
            </Card>
            <Card style={{ flex: 1, gap: 2 }}>
              <Text style={[type.caption, { color: colors.ink2 }]}>{ar.stats.sinceStart}</Text>
              <Text style={type.bodyStrong}>{fill(ar.stats.daysAndHp, { days: all.days, hp: all.averageHp ?? 0 })}</Text>
            </Card>
          </View>
        </>
      )}

      {tab === 'all' && (
        <>
          {big(all.averageHp, ar.stats.sinceStart)}
          <Text style={[type.bodyStrong, { paddingHorizontal: 24, paddingTop: 12 }]}>
            {fill(ar.stats.daysAndHp, { days: all.days, hp: all.averageHp ?? 0 })}
          </Text>
        </>
      )}
    </Screen>
  );
}
```

- [x] **Step 5: Run** `npm test && npm run typecheck && npm run lint` — Expected: PASS. Compare with the canvas `Stats` board in the simulator. Visual comparison restores its mood legend and the parallel overall-summary card on the month tab, using the existing aggregates (no fabricated past-day records).

- [x] **Step 6: Commit** — `git add -A && git commit -m "feat(stats): day/month/all tabs with mood calendar"`

---

### Task 15: Settings screen

**Files:**
- Modify: `app/(tabs)/settings.tsx` (replace placeholder)
- Test: `__tests__/screens/settings.test.tsx`

**Interfaces:**
- Consumes: `useApp` (`settings`, `changeLimit`, `updateSettings`, `source.pickApps`), `isInBaseline`, `nextTaperPreview`, `ar`, `fill`, `Card`, `Screen`, theme
- Produces: the settings screen

- [x] **Step 1: Write the failing test**

Await RNTL 14 render/event helpers and use centralized copy keys in assertions.

```tsx
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { fill } from '@/src/core/copy/copy';
import { ar } from '@/src/core/copy/ar-TN';
import { createMemoryStore } from '@/src/core/history/store';
import { defaultSettings, HistoryRepo } from '@/src/core/history/repo';
import { MockUsageSource } from '@/src/platform/mock/MockUsageSource';
import { AppProvider } from '@/src/state/AppProvider';
import Settings from '@/app/(tabs)/settings';

async function setup(limitMinutes: number | null) {
  const store = createMemoryStore();
  const repo = new HistoryRepo(store);
  repo.saveSettings({ ...defaultSettings(), onboardedAt: '2026-10-01', baselineEndsOn: '2026-10-08', limitMinutes, limitSetOn: '2026-10-22' });
  await render(<AppProvider source={new MockUsageSource()} store={store} now={() => new Date(2026, 9, 28, 10)}><Settings /></AppProvider>);
  return repo;
}

test('limit stepper changes the limit and marks it as override', async () => {
  const repo = await setup(60);
  await waitFor(() => expect(screen.getByText(fill(ar.settings.limitValue, { n: 60 }))).toBeTruthy());
  await act(async () => { await fireEvent.press(screen.getByLabelText(ar.settings.minus)); });
  expect(repo.getSettings()).toMatchObject({ limitMinutes: 55, limitIsOverride: true });
  expect(screen.getByText(fill(ar.settings.limitValue, { n: 55 }))).toBeTruthy();
});

test('shows next week preview', async () => {
  await setup(60);
  await waitFor(() => expect(screen.getByText(new RegExp(fill(ar.settings.nextWeek, { n: 50 })))).toBeTruthy());
});

test('roast toggle saves', async () => {
  const repo = await setup(60);
  await waitFor(() => expect(screen.getByLabelText(ar.settings.roast)).toBeTruthy());
  await act(async () => { await fireEvent(screen.getByLabelText(ar.settings.roast), 'valueChange', false); });
  expect(repo.getSettings().roastOn).toBe(false);
});
```

- [x] **Step 2: Run** `npx jest __tests__/screens/settings.test.tsx` — Expected: FAIL.

- [x] **Step 3: Implement `app/(tabs)/settings.tsx`**

```tsx
import type { ReactNode } from 'react';
import { Pressable, Switch, Text, View } from 'react-native';
import { ar } from '@/src/core/copy/ar-TN';
import { fill } from '@/src/core/copy/copy';
import { isInBaseline, nextTaperPreview } from '@/src/core/limit/limit';
import { useApp } from '@/src/state/AppProvider';
import { Card } from '@/src/ui/components/Card';
import { Screen } from '@/src/ui/components/Screen';
import { colors, type } from '@/src/ui/theme';

function Row({ title, sub, children, last }: { title: string; sub?: string; children?: ReactNode; last?: boolean }) {
  return (
    <View style={{ minHeight: 60, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: last ? 0 : 1, borderBottomColor: colors.border, gap: 12 }}>
      <View style={{ flex: 1 }}>
        <Text style={type.body}>{title}</Text>
        {sub && <Text style={[type.caption, { color: colors.ink2 }]}>{sub}</Text>}
      </View>
      {children}
    </View>
  );
}

function Stepper({ label, glyph, onPress }: { label: string; glyph: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress}
      style={{ width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={[type.title, { color: colors.blue }]}>{glyph}</Text>
    </Pressable>
  );
}

export default function SettingsScreen() {
  const app = useApp();
  const s = app.settings;
  const baseline = isInBaseline(s, app.today) || s.limitMinutes === null;
  const preview = nextTaperPreview(s.limitMinutes);
  const limitSub = baseline ? ar.settings.limitBaseline
    : `${s.limitIsOverride ? ar.settings.limitOverride : ar.settings.limitSuggested} · ${fill(ar.settings.nextWeek, { n: preview ?? 0 })}`;

  return (
    <Screen scroll>
      <Text style={[type.display, { fontSize: 30, lineHeight: 38, paddingHorizontal: 20, paddingTop: 12, paddingBottom: 8 }]}>{ar.settings.title}</Text>
      <Card style={{ marginHorizontal: 20, paddingVertical: 0 }}>
        <Row title={ar.settings.apps}>
          <Pressable accessibilityRole="button" onPress={() => app.source.pickApps()} style={{ minHeight: 44, justifyContent: 'center' }}>
            <Text style={[type.bodyStrong, { color: colors.blue }]}>{ar.settings.appsChange}</Text>
          </Pressable>
        </Row>
        <Row title={ar.settings.limit} sub={limitSub}>
          {!baseline && (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Stepper label={ar.settings.minus} glyph="−" onPress={() => app.changeLimit(-5)} />
              <Text style={[type.title, { minWidth: 52, textAlign: 'center' }]}>{fill(ar.settings.limitValue, { n: s.limitMinutes ?? 0 })}</Text>
              <Stepper label={ar.settings.plus} glyph="+" onPress={() => app.changeLimit(5)} />
            </View>
          )}
        </Row>
        <Row title={ar.settings.extraTaps} sub={ar.settings.extraCost}>
          <Text style={type.bodyStrong}>{fill(ar.settings.extraTapsValue, { n: s.extraTapsPerDay })}</Text>
        </Row>
        <Row title={ar.settings.quiet} sub={ar.settings.quietBody} last>
          <Text style={[type.bodyStrong, { writingDirection: 'ltr' }]}>{`${s.quietHours.start} – ${s.quietHours.end}`}</Text>
        </Row>
      </Card>
      <Card style={{ marginHorizontal: 20, marginTop: 14, paddingVertical: 0 }}>
        <Row title={ar.settings.notifications}>
          <Switch accessibilityLabel={ar.settings.notifications} value={s.notificationsOn} trackColor={{ true: colors.blue }}
            onValueChange={(v) => app.updateSettings({ notificationsOn: v })} />
        </Row>
        <Row title={ar.settings.roast} sub={ar.settings.roastBody} last>
          <Switch accessibilityLabel={ar.settings.roast} value={s.roastOn} trackColor={{ true: colors.blue }}
            onValueChange={(v) => app.updateSettings({ roastOn: v })} />
        </Row>
      </Card>
      <View style={{ marginHorizontal: 20, marginTop: 14, padding: 14, borderRadius: 16, backgroundColor: colors.blueSoft }}>
        <Text style={[type.caption, { color: colors.blue }]}>{ar.settings.privacy}</Text>
      </View>
      <Text style={[type.micro, { color: colors.ink2, paddingHorizontal: 24, paddingTop: 14 }]}>{ar.settings.disclaimer}</Text>
    </Screen>
  );
}
```

Quiet hours and extra taps per day are display-only in wave 1 (fixed at the defaults); editing them is part of wave 2 when they start to matter.

- [x] **Step 4: Run** `npm test && npm run typecheck && npm run lint` — Expected: PASS. Compare with the canvas `Settings` board.

- [x] **Step 5: Commit** — `git add -A && git commit -m "feat(settings): limit stepper, toggles, privacy and disclaimer"`

---

### Task 16: Wave 1 check and handoff

**Files:**
- Create: `docs/qa/wave-1-simulator-checklist.md`
- Modify: `docs/decisions.md` (append), `docs/roadmap.md` (tick wave 1)

- [x] **Step 1: Full test run** — `npm test && npm run typecheck && npm run lint` — Expected: all PASS. Paste the summary line into the checklist.

- [x] **Step 2: Write `docs/qa/wave-1-simulator-checklist.md` and walk through it in the simulator**

```markdown
# Wave 1 simulator checklist

Device: iPhone simulator, iOS ___ · Build: `npx expo run:ios` · Date: ___

- [x] Fresh install (delete the app first) opens on welcome; text is right-aligned and reads right-to-left
- [x] Fonts: titles in Baloo Bhaijaan 2, body in IBM Plex Sans Arabic (not the system font)
- [x] Permissions → baseline → home; relaunching skips onboarding
- [x] Home during baseline shows «النهار 1 من 7 · مازلنا نتعرّفو», no limit, trend «مازال بكري على المقارنة»
- [x] Mascot breathes; tapping it bounces and changes the speech bubble
- [x] Settings → Accessibility → Reduce Motion on: the mascot is still
- [x] Usage bar fills from the right
- [x] Stats: month tab calendar starts on Monday (ن on the right), today outlined, future dashed
- [x] Settings: stepper hidden during baseline; toggles persist after relaunch
- [x] Background the app and bring it back: the screen refreshes without a crash
- [x] Every screen compared with the canvas board; differences listed below

Differences from the canvas:
-
```

To see post-baseline screens in the disposable QA simulator, temporarily seed the root MMKV store initializer in `app/_layout.tsx` with `new HistoryRepo(kv).saveSettings(completeOnboarding(defaultSettings(), addDays(toDateKey(new Date()), -20)))`, clearing only that test store first. The onboarding completion call is owned by AppProvider, not the baseline screen. Let normal chronological sync populate history, then restore the initializer before reloading. Use temporary `MockUsageSource.setUsage()` fixtures for home mood comparisons; restore the root source initializer afterward. Do not commit fixture code. Keep `createUsageSource()` unchanged (D-016).

- [x] **Step 3: Record the result**

Append to `docs/decisions.md`:

```markdown
## D-015 — Wave 1 done
- Date: <today> · Status: active
- Decision: App shell + core shipped on MockUsageSource. Checklist: `docs/qa/wave-1-simulator-checklist.md`. Next: wave 2 (iOS Screen Time), starting with the device spike in spec §9.
```

- [x] **Step 4: Commit** — `git add -A && git commit -m "docs: wave 1 simulator checklist and status"`
