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
    .toMatchObject({ usageLine: fill(ar.home.usageOf, { used: 34, limit: 60 }), over: false, pct: 57, limitMark: null, trendLine: fill(ar.home.trendUp, { diff: 12 }), trendUp: true });
});
test('over the limit', () => {
  const t = homeText({ record: rec(92, 60), settings, trend: { direction: 'down', diff: -21 }, today: '2026-10-28' });
  expect(t).toMatchObject({ usageLine: fill(ar.home.overBy, { over: 32 }), over: true, pct: 100, limitMark: 100 * 60 / 92, trendUp: false });
  expect(t.trendLine).toBe(fill(ar.home.trendDown, { diff: 21 }));
});
test('measuring week keeps the real usage line and adds a separate day tag', () => {
  const t = homeText({ record: rec(20, 60), settings, trend: { direction: 'none', diff: 0 }, today: '2026-10-03' });
  expect(t).toMatchObject({ usageLine: fill(ar.home.usageOf, { used: 20, limit: 60 }), measuringDay: fill(ar.home.measuringDay, { day: 3 }), over: false, pct: 33, limitMark: null, trendUp: null });
});
