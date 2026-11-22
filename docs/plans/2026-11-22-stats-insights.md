# Stats insights (D-052) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Move the per-app card to the stats «اليوم» view and fill «اليوم» and «الكل» with an HP receipt, chips, streaks, minutes won back, 4-week bars, block-screen outcome, hardest weekday and on-device tips — the same on iOS and Android.

**Architecture:** Pure functions in `src/core` (score parts, insights, tips) computed from `HistoryMap` + `Settings`; small presentational views in `src/ui/stats/` read `useApp()`. The per-app card renders whatever `createAppUsageView()` returns, so iOS (Screen Time report) and Android (RN rows, other branch) share one host.

**Tech Stack:** Expo SDK 58, React Native, expo-router, jest-expo + @testing-library/react-native, TypeScript.

**Spec:** `docs/specs/2026-11-22-stats-insights-design.md`

## Global Constraints

- All user-facing strings in `src/core/copy/{ar-TN,fr,en}.ts` (parity test `__tests__/core/copyParity.test.ts` checks keys and placeholders).
- Darija word rules D-025 / D-041: «انزل على», «كمّلت», «ارتاح/ارتحت», «اغزر», no gendered nouns for the user.
- Signed HP text goes through `formatHp` so `+10 HP` stays left-to-right in RTL.
- No `Platform.OS` checks; a block with missing data does not render.
- `computeHp` results must not change (existing `__tests__/core/score.test.ts` stays green).
- Do not edit `targets/`, `modules/`, `src/platform/*` or any Android file.
- `npm test`, `npm run typecheck`, `npm run lint` pass before each commit.
- Only stage files this plan touches (the working tree holds another session's uncommitted spike files, including a hunk at the end of `src/core/copy/ar-TN.ts`).

---

### Task 1: HP parts and receipt

**Files:**
- Modify: `src/core/score/score.ts`
- Test: `__tests__/core/receipt.test.ts`

**Interfaces:**
- Produces: `type HpPartKey = 'minutes' | 'night' | 'longSession' | 'opens' | 'underLimit' | 'back' | 'extra' | 'heal'`; `interface HpPart { key: HpPartKey; points: number; count?: number }`; `hpParts(usage, taps, limitMinutes, heal?, freeExtras = 3): HpPart[]`; `type ReceiptKey = HpPartKey | 'capTop' | 'capBottom'`; `interface ReceiptLine { key: ReceiptKey; points: number; count?: number }`; `hpReceipt(parts: HpPart[], hp: number): ReceiptLine[]`.

- [x] **Step 1: Failing tests** — `hpParts` covers each part (count = minutes, night minutes, opens, paid «نرجع», extras); iOS-shaped usage has no `longSession`/`opens` parts; `computeHp` equals `clamp(round(100 + Σ points))` for a grid of inputs; `hpReceipt` drops zero lines, rounds, always sums to `hp − 100`, adds `capTop` when the raw sum is over 100 and `capBottom` under 0, and folds a rounding gap into `minutes`.
- [x] **Step 2:** `npx jest __tests__/core/receipt.test.ts` → FAIL (not exported).
- [x] **Step 3: Implement**

```ts
export function hpParts(usage: DailyUsage, taps: ShieldTaps, limitMinutes: number | null, heal?: HealLog, freeExtras = 3): HpPart[] {
  const parts: HpPart[] = [
    { key: 'minutes', points: -0.25 * usage.totalMinutes, count: usage.totalMinutes },
    { key: 'night', points: -0.25 * usage.nightMinutes, count: usage.nightMinutes },
  ];
  if (usage.longestSessionMin !== undefined && usage.longestSessionMin > 30) parts.push({ key: 'longSession', points: -5, count: usage.longestSessionMin });
  if (usage.opens !== undefined) parts.push({ key: 'opens', points: -0.5 * Math.max(0, usage.opens - 10), count: usage.opens });
  // Only legacy records can lack a limit.
  if (limitMinutes !== null && usage.totalMinutes <= limitMinutes) parts.push({ key: 'underLimit', points: 10 });
  const paid = Math.min(taps.back, taps.extra + 1);
  parts.push({ key: 'back', points: 2 * paid, count: paid });
  parts.push({ key: 'extra', points: -(5 * Math.min(taps.extra, freeExtras) + LATE_EXTRA_COST * Math.max(0, taps.extra - freeExtras)), count: taps.extra });
  parts.push({ key: 'heal', points: healPoints(heal) });
  return parts;
}

export function computeHp(...same args) {
  const raw = 100 + hpParts(usage, taps, limitMinutes, heal, freeExtras).reduce((a, p) => a + p.points, 0);
  return Math.min(100, Math.max(0, Math.round(raw)));
}

export function hpReceipt(parts: HpPart[], hp: number): ReceiptLine[] {
  const lines: ReceiptLine[] = parts.filter((p) => p.points !== 0).map((p) => ({ ...p, points: Math.round(p.points) }));
  const raw = 100 + parts.reduce((a, p) => a + p.points, 0);
  const gap = hp - 100 - lines.reduce((a, l) => a + l.points, 0);
  if (gap === 0) return lines;
  if (raw > 100) return [...lines, { key: 'capTop', points: gap }];
  if (raw < 0) return [...lines, { key: 'capBottom', points: gap }];
  const fix = lines.find((l) => l.key === 'minutes') ?? lines[lines.length - 1];
  if (fix) fix.points += gap;
  return lines;
}
```

- [x] **Step 4:** run receipt + score tests → PASS.
- [x] **Step 5:** commit `feat(stats): HP parts and a receipt that adds up to the score (D-052)`.

### Task 2: Insights

**Files:**
- Create: `src/core/insights/insights.ts`
- Test: `__tests__/core/insights.test.ts`

**Interfaces:**
- Produces:
  - `streaks(history: HistoryMap, today: DateKey): { current: number; best: number } | null` — null when no day has a limit.
  - `minutesWonBack(history: HistoryMap, settings: Settings, today: DateKey): number | null` — null before the first finished day after the measuring week or with < 3 measured days.
  - `weekBars(history: HistoryMap, today: DateKey): (number | null)[]` — 4 entries, index 0 = the 7 days ending today; null when a window has < 3 days.
  - `shieldOutcome(history: HistoryMap): { back: number; extra: number; pct: number } | null` — null when back + extra < 3.
  - `hardestWeekday(history: HistoryMap): { weekday: number; hp: number } | null` — `weekday` is `Date#getDay()`; null under 14 days; each weekday needs ≥ 2 days.

- [x] **Step 1: Failing tests** for each function: empty history, the edge where the block appears, a gap that breaks a streak, today over the limit (current 0), won back negative (returns the negative number; UI shows «مازال، كمّل»), a window with 2 days (null bar), ties in weekday (lowest weekday index wins).
- [x] **Step 2:** run → FAIL.
- [x] **Step 3: Implement**

```ts
const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
const under = (r: DayRecord) => r.limitMinutes !== null && r.usage.totalMinutes <= r.limitMinutes;

export function streaks(history, today) {
  const dates = Object.keys(history).filter((d) => d <= today).sort();
  if (!dates.some((d) => history[d]!.limitMinutes !== null)) return null;
  let best = 0, run = 0, prev: DateKey | null = null;
  for (const d of dates) {
    run = !under(history[d]!) ? 0 : prev !== null && daysBetween(prev, d) === 1 ? run + 1 : 1;
    best = Math.max(best, run); prev = d;
  }
  let current = 0;
  for (let d = history[today] ? today : addDays(today, -1); history[d] && under(history[d]!); d = addDays(d, -1)) current++;
  return { current, best };
}

export function minutesWonBack(history, settings, today) {
  const { onboardedAt: start, baselineEndsOn: end } = settings;
  if (!start || !end || today <= end) return null;
  const days = Object.entries(history);
  const base = days.filter(([d]) => d >= start && d < end).map(([, r]) => r.usage.totalMinutes);
  if (base.length < 3) return null;
  const avg = mean(base);
  return Math.round(days.filter(([d]) => d >= end && d < today).reduce((a, [, r]) => a + avg - r.usage.totalMinutes, 0));
}

export function weekBars(history, today) {
  return [0, 1, 2, 3].map((w) => {
    const hps = [0, 1, 2, 3, 4, 5, 6].map((i) => history[addDays(today, -(7 * w + i))]?.hp).filter((h): h is number => h !== undefined);
    return hps.length >= 3 ? Math.round(mean(hps)) : null;
  });
}

export function shieldOutcome(history) {
  let back = 0, extra = 0;
  for (const r of Object.values(history)) { back += r.taps.back; extra += r.taps.extra; }
  return back + extra < 3 ? null : { back, extra, pct: Math.round((100 * back) / (back + extra)) };
}

export function hardestWeekday(history) {
  const days = Object.entries(history);
  if (days.length < 14) return null;
  const by: number[][] = [[], [], [], [], [], [], []];
  for (const [d, r] of days) by[fromDateKey(d).getDay()]!.push(r.hp);
  let worst: { weekday: number; hp: number } | null = null;
  by.forEach((hps, weekday) => {
    if (hps.length < 2) return;
    const hp = Math.round(mean(hps));
    if (!worst || hp < worst.hp) worst = { weekday, hp };
  });
  return worst;
}
```

- [x] **Step 4:** run → PASS.
- [x] **Step 5:** commit `feat(stats): streaks, minutes won back, week bars, block outcome, hardest weekday (D-052)`.

### Task 3: Tips

**Files:**
- Create: `src/core/insights/tips.ts`
- Test: `__tests__/core/tips.test.ts`

**Interfaces:**
- Consumes: `streaks` (Task 2), `isLowHp` (`src/core/heal/heal.ts`).
- Produces: `type TipId = 'heal' | 'night' | 'extras' | 'longSession' | 'opens' | 'streak' | 'steady'`; `tips(o: { history: HistoryMap; today: DateKey; settings: Settings; healToday: HealLog }, scope: 'day' | 'all'): TipId[]` — `day` → exactly 1 id, `all` → 1–2 ids, never `heal`.

- [x] **Step 1: Failing tests:** each rule fires alone; priority order heal > night > extras > longSession > opens > streak; `steady` only when nothing matches; `all` skips heal and caps at 2; iOS-shaped records never give `longSession`/`opens`; `extras` needs `settings.extraTapsPerDay > 0`.
- [x] **Step 2:** run → FAIL.
- [x] **Step 3: Implement**

```ts
export function tips(o, scope) {
  const week = [0, 1, 2, 3, 4, 5, 6].map((i) => o.history[addDays(o.today, -i)]).filter((r): r is DayRecord => r !== undefined);
  const days = (f: (r: DayRecord) => boolean) => week.filter(f).length;
  const total = week.reduce((a, r) => a + r.usage.totalMinutes, 0);
  const nightSum = week.reduce((a, r) => a + r.usage.nightMinutes, 0);
  const today = o.history[o.today];
  const ids: TipId[] = [];
  if (scope === 'day' && today && isLowHp(today.hp, o.healToday)) ids.push('heal');
  if (total >= 30 && nightSum / total >= 0.25) ids.push('night');
  if (o.settings.extraTapsPerDay > 0 && days((r) => r.taps.extra >= 2) >= 3) ids.push('extras');
  if (days((r) => (r.usage.longestSessionMin ?? 0) > 30) >= 3) ids.push('longSession');
  if (days((r) => (r.usage.opens ?? 0) > 20) >= 3) ids.push('opens');
  if ((streaks(o.history, o.today)?.current ?? 0) >= 3) ids.push('streak');
  if (ids.length === 0) ids.push('steady');
  return ids.slice(0, scope === 'day' ? 1 : 2);
}
```

- [x] **Step 4:** run → PASS.
- [x] **Step 5:** commit `feat(stats): on-device tip rules (D-052)`.

### Task 4: Copy in three languages

**Files:**
- Modify: `src/core/copy/ar-TN.ts`, `src/core/copy/fr.ts`, `src/core/copy/en.ts` (the `stats` block)
- Test: existing `__tests__/core/copyParity.test.ts`

Add under `stats`: `receipt` (title, start, minutes, night, longSession, opens, underLimit, back, extra, heal, capTop, capBottom, total, totalValue `'{hp} HP'` (added in Task 5), plus `'+{n} HP'`, minus `'−{n} HP'`), `chips` (shield, shieldValue, night, nightValue, opens, opensValue), `streak`, `streakValue`, `wonBack`, `wonBackMinutes`, `wonBackHours`, `wonBackNone`, `wonBackNote`, `weeks` (title, labels[4]), `outcome` (title, back, extra), `hardestDay`, `hardestDayValue`, `tipTitle`, `tipsTitle`, `tips` (heal, night, extras, longSession, opens, streak, steady). Darija text as in the spec table.

- [x] Steps: add keys → `npx jest __tests__/core/copyParity.test.ts __tests__/core/copy.test.ts` → PASS → commit `feat(stats): copy for the stats insights in darija, French and English (D-052)` (stage only the new hunks of `ar-TN.ts`; leave the spike hunk unstaged).

### Task 5: «اليوم» view and the card move

**Files:**
- Create: `src/ui/stats/AppUsageCard.tsx`, `src/ui/stats/HpReceipt.tsx`, `src/ui/stats/TipCard.tsx`, `src/ui/stats/DayView.tsx`
- Modify: `app/(tabs)/stats.tsx` (default tab `day`, render `DayView`), `app/(tabs)/index.tsx` (remove the per-app card and `createAppUsageView`)
- Test: `__tests__/ui/statsDay.test.tsx`, `__tests__/screens/stats.test.tsx`, `__tests__/screens/home.test.tsx`

**Interfaces:**
- `AppUsageCard({ View, byApp }: { View: ComponentType<AppUsageViewProps> | null; byApp?: Record<string, number> })` → null when `!View` or `byApp` is defined and has no keys; otherwise a card (`testID="app-usage"`) titled `copy.home.byApp` rendering `<View dark={false} />`.
- `DayView({ AppUsageView }: { AppUsageView: ComponentType<AppUsageViewProps> | null })`.

- [x] Steps: failing tests (card shows with a fake view, hides on `{}`, hides with null view; receipt lines and total; chips hidden at zero; one tip; Stats opens on «اليوم»; home has no `app-usage`) → implement → PASS → commit `feat(stats): per-app card, HP receipt, chips and tip on the Day view (D-052)`.

### Task 6: «الكل» view

Tasks 5 and 6 landed in one commit (both edit `app/(tabs)/stats.tsx`). Shared pieces: `src/ui/stats/ChipRows.tsx`, `TipCard.tsx`, `tipText.ts`. The hardest weekday is a chip next to the streak and time won back.

**Files:**
- Create: `src/ui/stats/WeekBars.tsx`, `src/ui/stats/AllView.tsx`
- Modify: `app/(tabs)/stats.tsx`
- Test: `__tests__/ui/statsAll.test.tsx`, `__tests__/screens/stats.test.tsx`

- [x] Steps: failing tests (each block appears with enough data and hides without; won back minutes/hours/none; bars count and labels; outcome pct; hardest weekday name; two tips) → implement → PASS → commit `feat(stats): streak, time won back, weeks, block outcome and tips on the All view (D-052)`.

### Task 7: Checks and docs

- [x] iOS simulator (darija, mock data): «اليوم» and «الكل», large text, narrow screen; screenshots in `docs/qa/stats-insights-checklist.md`.
- [x] Android emulator (RTL, small screen) only after the session using Pixel_9 agrees; otherwise note it as pending in the checklist. (Pending: the emulator belongs to the Android release session today; noted in the checklist.)
- [x] Commit `docs(qa): stats insights checks (D-052)`. The simulator check found three layout fixes, committed with it (`src/ui/stats/hpText.ts`, week bars as rows at large text, won-back note placement).
