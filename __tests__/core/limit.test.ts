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
