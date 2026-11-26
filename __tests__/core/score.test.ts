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
  test('the bonus and shield taps apply together on day one', () => {
    expect(computeHp(usage({ totalMinutes: 60 }), { back: 2, extra: 1 }, 60)).toBe(94);
  });
  test('no bonus over the limit', () => {
    expect(computeHp(usage({ totalMinutes: 61 }), noTaps, 60)).toBe(85);
  });
  test('historical days from before limit activation retain their score', () => {
    expect(computeHp(usage({ totalMinutes: 10 }), noTaps, null)).toBe(98);
  });
  test('shield taps: +2 per back, −5 per extra', () => {
    expect(computeHp(usage({ totalMinutes: 60 }), { back: 2, extra: 1 }, null)).toBe(84);
  });
  test('only one back tap per block pays, so repeated opens can\'t farm HP', () => {
    // 100 − 25 + 2 (one paid back, no extras)
    expect(computeHp(usage({ totalMinutes: 100 }), { back: 20, extra: 0 }, 60)).toBe(77);
    // two blocks (one extra) → two paid backs: 100 − 25 + 4 − 5
    expect(computeHp(usage({ totalMinutes: 100 }), { back: 20, extra: 1 }, 60)).toBe(74);
  });
  test('extras beyond the daily allowance cost −10 each', () => {
    // 100 − 25 − 3×5 − 2×10 + 2×5 paid backs
    expect(computeHp(usage({ totalMinutes: 100 }), { back: 5, extra: 5 }, 60, undefined, 3)).toBe(50);
    expect(computeHp(usage({ totalMinutes: 100 }), { back: 0, extra: 2 }, 60, undefined, 0)).toBe(55);
  });
  test('Android-only fields apply only when present', () => {
    expect(computeHp(usage({ totalMinutes: 60, opens: 14 }), noTaps, null)).toBe(83);
    expect(computeHp(usage({ totalMinutes: 60, longestSessionMin: 45 }), noTaps, null)).toBe(80);
    expect(computeHp(usage({ totalMinutes: 60, longestSessionMin: 30 }), noTaps, null)).toBe(85);
  });
  test('clamps to 0–100', () => {
    expect(computeHp(usage({ totalMinutes: 600 }), noTaps, null)).toBe(0);
    expect(computeHp(usage(), { back: 1, extra: 0 }, 60)).toBe(100);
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

test('healing adds up to +15 and still clamps', () => {
  expect(computeHp(usage({ totalMinutes: 60 }), noTaps, null, { games: 1, breaks: 0 })).toBe(90);
  expect(computeHp(usage({ totalMinutes: 400 }), noTaps, null, { games: 3, breaks: 2 })).toBe(15);
  expect(computeHp(usage({ totalMinutes: 0 }), noTaps, null, { games: 3, breaks: 0 })).toBe(100);
});

test('healing counts from 0 when scrolling took HP far below 0 (D-061)', () => {
  expect(computeHp(usage({ totalMinutes: 600 }), noTaps, null, { games: 1, breaks: 0 })).toBe(5);
  expect(computeHp(usage({ totalMinutes: 600 }), noTaps, null, { games: 3, breaks: 2 })).toBe(15);
});
