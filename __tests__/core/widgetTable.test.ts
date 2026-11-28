import { defaultSettings } from '@/src/core/history/repo';
import { computeHp } from '@/src/core/score/score';
import { widgetPayload } from '@/src/core/widget/table';
import type { DayRecord, Settings } from '@/src/core/types';

const text = { hp: 'HP', left: '{n} left', over: 'over', empty: 'open' };
const liveText = { title: 'M: {hp} HP', stale: 'open', updated: 'at', chipLeft: '{n}m', chipOver: '+{n}m' };
const settings = { ...defaultSettings(), onboardedAt: '2026-11-01', limitMinutes: 60 };
const record: DayRecord = { usage: { date: '2026-11-26', totalMinutes: 40, nightMinutes: 10 }, taps: { back: 1, extra: 2 }, limitMinutes: 60, hp: 0 };

test('today rows match computeHp with today’s taps, night and healing', () => {
  const p = widgetPayload({ today: '2026-11-26', settings, todayRecord: record, heal: { games: 1, breaks: 0 }, text, liveText, rtl: true });
  const rows = p.days['2026-11-26']!;
  expect(rows).toHaveLength(121);
  for (const [m, hp] of rows) {
    expect(hp).toBe(computeHp({ ...record.usage, totalMinutes: m }, record.taps, 60, { games: 1, breaks: 0 }, 3));
  }
  expect(p).toMatchObject({ v: 1, limit: 60, rtl: true, text, url: 'mkhayakh://' });
});

test('tomorrow is a fresh day with tomorrow’s limit', () => {
  const p = widgetPayload({ today: '2026-11-26', settings: { ...settings, pendingLimit: { minutes: 45, from: '2026-11-27' } }, todayRecord: null, text, liveText, rtl: false });
  expect(p.days['2026-11-27']![0]).toEqual([0, 100]);
  expect(p.days['2026-11-27']!.find(([m]) => m === 50)![1]).toBe(computeHp({ date: '2026-11-27', totalMinutes: 50, nightMinutes: 0 }, { back: 0, extra: 0 }, 45));
  expect(p.days['2026-11-26']![0]).toEqual([0, 100]);
  expect(p.limit).toBe(60);
  expect(p.limits).toEqual({ '2026-11-26': 60, '2026-11-27': 45 });
});


test('live block: on from 80 % of the limit, off without a limit or with the switch off (D-064)', () => {
  const p = (over: Partial<Settings>) => widgetPayload({ today: '2026-11-26', settings: { ...settings, ...over }, todayRecord: null, text, liveText, rtl: true }).live;
  expect(p({})).toEqual({ on: true, from: 48, text: liveText });
  expect(p({ liveOn: false })).toMatchObject({ on: false, from: 48 });
  expect(p({ limitMinutes: null })).toMatchObject({ on: false, from: null });
});
