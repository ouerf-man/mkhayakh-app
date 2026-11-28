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

test('first block is the full-allowance shield; extras chain down to s0, the back button swaps to its twin', () => {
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
  expect(g.messages).toEqual({ at50: [], at80: [], at100: [], evening: [], puzzle: [], over30: [], over60: [] });
  expect(g.shields.length).toBeGreaterThan(0);
});

test('the JSON survives a round trip (it is what the service reads)', () => {
  const g = buildGuardPlan(planFor(30), true)!;
  expect(JSON.parse(JSON.stringify(g))).toEqual(g);
  expect(g.v).toBe(1);
  expect(g.ongoing.title.length).toBeGreaterThan(0);
});

test('carries the low-HP minute and the D-059 lines', () => {
  const p = buildInterventionPlan({ settings: { ...defaultSettings(), limitMinutes: 45 }, trend: { direction: 'flat', diff: 0 }, today: '2026-11-26', lowHpMinutes: 230 });
  const g = buildGuardPlan(p, true)!;
  expect(g.lowHp).toBe(230);
  expect(g.messages.puzzle.length).toBeGreaterThan(0);
  expect(g.messages.over30.every((s) => s.includes('30'))).toBe(true);
  expect(buildGuardPlan({ ...p, lowHpMinutes: undefined }, true)!.lowHp).toBeNull();
});

test('carries the plan day and whether the 80 % line is the day-bound streak text', () => {
  const settings = { ...defaultSettings(), limitMinutes: 45 };
  const trend = { direction: 'flat' as const, diff: 0 };
  const streak = buildGuardPlan(buildInterventionPlan({ settings, trend, today: '2026-11-26', streak: 4 }), true)!;
  expect(streak.day).toBe('2026-11-26');
  expect(streak.at80ForDay).toBe(true);
  expect(buildGuardPlan(buildInterventionPlan({ settings, trend, today: '2026-11-26' }), true)!.at80ForDay).toBe(false);
});
