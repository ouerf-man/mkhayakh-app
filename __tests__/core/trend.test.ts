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
