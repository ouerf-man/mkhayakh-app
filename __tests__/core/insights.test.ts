import { addDays } from '@/src/core/dates';
import { defaultSettings } from '@/src/core/history/repo';
import { hardestWeekday, minutesWonBack, shieldOutcome, streaks, weekBars } from '@/src/core/insights/insights';
import type { DateKey, DayRecord, HistoryMap } from '@/src/core/types';

const day = (date: DateKey, o: { min?: number; limit?: number | null; hp?: number; back?: number; extra?: number } = {}): DayRecord => ({
  usage: { date, totalMinutes: o.min ?? 30, nightMinutes: 0 },
  taps: { back: o.back ?? 0, extra: o.extra ?? 0 },
  limitMinutes: o.limit === undefined ? 60 : o.limit,
  hp: o.hp ?? 90,
});
const map = (days: DayRecord[]): HistoryMap => Object.fromEntries(days.map((r) => [r.usage.date, r]));
const run = (from: DateKey, n: number, o: Parameters<typeof day>[1] = {}) => Array.from({ length: n }, (_, i) => day(addDays(from, i), o));

describe('streaks', () => {
  test('null when no day has a limit', () => {
    expect(streaks({}, '2026-11-22')).toBeNull();
    expect(streaks(map(run('2026-11-20', 3, { limit: null })), '2026-11-22')).toBeNull();
  });

  test('current counts back from today; best is the longest run', () => {
    const h = map([...run('2026-11-01', 5), day('2026-11-06', { min: 90 }), ...run('2026-11-07', 3)]);
    expect(streaks(h, '2026-11-09')).toEqual({ current: 3, best: 5 });
  });

  test('a missing day breaks the run', () => {
    const h = map([...run('2026-11-01', 2), ...run('2026-11-04', 2)]);
    expect(streaks(h, '2026-11-05')).toEqual({ current: 2, best: 2 });
  });

  test('today over the limit makes the current run 0', () => {
    const h = map([...run('2026-11-01', 4), day('2026-11-05', { min: 61 })]);
    expect(streaks(h, '2026-11-05')).toEqual({ current: 0, best: 4 });
  });

  test('without a record for today, the run ends yesterday', () => {
    expect(streaks(map(run('2026-11-01', 4)), '2026-11-05')).toEqual({ current: 4, best: 4 });
  });
});

describe('minutesWonBack', () => {
  const settings = { ...defaultSettings(), onboardedAt: '2026-11-01', baselineEndsOn: '2026-11-08' };
  const measured = run('2026-11-01', 7, { min: 100 });

  test('null during the measuring week and on its last day', () => {
    expect(minutesWonBack(map(measured), settings, '2026-11-05')).toBeNull();
    expect(minutesWonBack(map(measured), settings, '2026-11-08')).toBeNull();
  });

  test('null with fewer than 3 measured days', () => {
    expect(minutesWonBack(map([...run('2026-11-05', 2, { min: 100 }), ...run('2026-11-08', 3, { min: 40 })]), settings, '2026-11-11')).toBeNull();
  });

  test('sums baseline minus each finished day, not today', () => {
    const h = map([...measured, ...run('2026-11-08', 3, { min: 40 }), day('2026-11-11', { min: 0 })]);
    expect(minutesWonBack(h, settings, '2026-11-11')).toBe(180);
  });

  test('can be negative', () => {
    expect(minutesWonBack(map([...measured, day('2026-11-08', { min: 130 })]), settings, '2026-11-09')).toBe(-30);
  });
});

describe('weekBars', () => {
  test('4 rolling windows, this week first; under 3 days is null', () => {
    const h = map([...run('2026-11-16', 7, { hp: 80 }), ...run('2026-11-09', 3, { hp: 60 }), ...run('2026-11-02', 2, { hp: 40 })]);
    expect(weekBars(h, '2026-11-22')).toEqual([80, 60, null, null]);
  });
});

describe('shieldOutcome', () => {
  test('null under 3 taps', () => {
    expect(shieldOutcome(map([day('2026-11-01', { back: 1, extra: 1 })]))).toBeNull();
  });
  test('sums taps over history', () => {
    expect(shieldOutcome(map([day('2026-11-01', { back: 2, extra: 1 }), day('2026-11-02', { back: 1 })]))).toEqual({ back: 3, extra: 1, pct: 75 });
  });
});

describe('hardestWeekday', () => {
  test('null under 14 days', () => {
    expect(hardestWeekday(map(run('2026-11-01', 13)))).toBeNull();
  });

  test('lowest average weekday with at least 2 days', () => {
    // 2026-11-01 is a Sunday; the two Fridays (6th, 13th) are lowest.
    const h = map(run('2026-11-01', 14).map((r) => ({ ...r, hp: [6, 13].includes(Number(r.usage.date.slice(8))) ? 40 : 90 })));
    expect(hardestWeekday(h)).toEqual({ weekday: 5, hp: 40 });
  });

  test('a weekday seen once does not count; ties keep the first weekday', () => {
    // Sunday 11-08 is missing, so Sunday 11-15 (10 HP) is seen once and is ignored.
    const h = map(run('2026-11-02', 15).filter((r) => r.usage.date !== '2026-11-08').map((r) => ({ ...r, hp: r.usage.date === '2026-11-15' ? 10 : 70 })));
    expect(hardestWeekday(h)).toEqual({ weekday: 1, hp: 70 });
  });
});
