import { addDays } from '@/src/core/dates';
import { defaultSettings } from '@/src/core/history/repo';
import { tips } from '@/src/core/insights/tips';
import type { DailyUsage, DateKey, DayRecord, HistoryMap } from '@/src/core/types';

const TODAY = '2026-11-22';
type Over = Partial<DailyUsage> & { hp?: number; extra?: number; limit?: number | null };
const day = (date: DateKey, o: Over = {}): DayRecord => {
  const { hp = 90, extra = 0, limit = 60, ...usage } = o;
  return { usage: { date, totalMinutes: 70, nightMinutes: 0, ...usage }, taps: { back: 0, extra }, limitMinutes: limit, hp };
};
// Default week: 70 min over a 60 limit, no night, no taps → no rule fires.
const week = (o: Over = {}, n = 7): HistoryMap => Object.fromEntries(Array.from({ length: n }, (_, i) => {
  const d = addDays(TODAY, -i);
  return [d, day(d, o)];
}));
const run = (history: HistoryMap, scope: 'day' | 'all', settings = defaultSettings(), healToday = { games: 0, breaks: 0 }) =>
  tips({ history, today: TODAY, settings, healToday }, scope);

test('steady when nothing matches', () => {
  expect(run(week(), 'day')).toEqual(['steady']);
  expect(run({}, 'all')).toEqual(['steady']);
});

test('heal on a low day while healing is left, day view only', () => {
  const h = week({ hp: 50 });
  expect(run(h, 'day')).toEqual(['heal']);
  expect(run(h, 'day', defaultSettings(), { games: 3, breaks: 2 })).toEqual(['steady']);
  expect(run(h, 'all')).toEqual(['steady']);
});

test('night at 25 % of at least 30 minutes', () => {
  expect(run(week({ nightMinutes: 18 }), 'day')).toEqual(['night']);
  expect(run(week({ nightMinutes: 17 }), 'day')).toEqual(['steady']);
  expect(run({ [TODAY]: day(TODAY, { totalMinutes: 20, nightMinutes: 20 }) }, 'day')).toEqual(['steady']);
});

test('extras on 3 days, only when the allowance is above 0', () => {
  const h = { ...week(), ...week({ extra: 2 }, 3) };
  expect(run(h, 'day')).toEqual(['extras']);
  expect(run(h, 'day', { ...defaultSettings(), extraTapsPerDay: 0 })).toEqual(['steady']);
  expect(run({ ...week(), ...week({ extra: 2 }, 2) }, 'day')).toEqual(['steady']);
});

test('Android-only rules: long sessions and many opens', () => {
  expect(run({ ...week(), ...week({ longestSessionMin: 31 }, 3) }, 'all')).toEqual(['longSession']);
  expect(run({ ...week(), ...week({ opens: 21 }, 3) }, 'all')).toEqual(['opens']);
});

test('iOS-shaped records never give Android-only tips', () => {
  expect(run(week({ totalMinutes: 200 }), 'all')).toEqual(['steady']);
});

test('streak praise from 3 days under the limit', () => {
  expect(run(week({ totalMinutes: 30 }, 3), 'day')).toEqual(['streak']);
  expect(run(week({ totalMinutes: 30 }, 2), 'day')).toEqual(['steady']);
});

test('priority order; all view caps at two and skips heal', () => {
  const h = week({ hp: 50, nightMinutes: 30, extra: 2, longestSessionMin: 40, opens: 30 });
  expect(run(h, 'day')).toEqual(['heal']);
  expect(run(h, 'all')).toEqual(['night', 'extras']);
});
