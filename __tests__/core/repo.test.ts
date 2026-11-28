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
  test('reminders on and mood icon off by default; both persist (D-059, D-060)', () => {
    const kv = createMemoryStore();
    expect(defaultSettings()).toMatchObject({ nudgesOn: true, moodIcon: false });
    kv.set('settings', JSON.stringify({ nudgesOn: false, moodIcon: true }));
    expect(new HistoryRepo(kv).getSettings()).toMatchObject({ nudgesOn: false, moodIcon: true });
    kv.set('settings', JSON.stringify({ nudgesOn: 'no', moodIcon: 1 }));
    expect(new HistoryRepo(kv).getSettings()).toMatchObject({ nudgesOn: true, moodIcon: false });
  });
});

describe('heal and best scores', () => {
  test('heal defaults to empty, then persists', () => {
    const repo = new HistoryRepo(createMemoryStore());
    expect(repo.getHeal('2026-11-03')).toEqual({ games: 0, breaks: 0 });
    repo.putHeal('2026-11-03', { games: 1, breaks: 1 });
    expect(repo.getHeal('2026-11-03')).toEqual({ games: 1, breaks: 1 });
  });
  test('heal keys are not day records', () => {
    const repo = new HistoryRepo(createMemoryStore());
    repo.putHeal('2026-11-03', { games: 1, breaks: 0 });
    expect(repo.getAll()).toEqual({});
  });
  test('putBest keeps the highest and says when it is new', () => {
    const repo = new HistoryRepo(createMemoryStore());
    expect(repo.getBest('focus')).toBeNull();
    expect(repo.putBest('focus', 12)).toBe(true);
    expect(repo.putBest('focus', 9)).toBe(false);
    expect(repo.putBest('focus', 14)).toBe(true);
    expect(repo.getBest('focus')).toBe(14);
  });
});

describe('hood progress (D-048)', () => {
  test('defaults to a fresh day, then persists', () => {
    const repo = new HistoryRepo(createMemoryStore());
    expect(repo.getHood('2026-11-23')).toEqual({ day: { date: '2026-11-23', daily: null, extras: 0 }, solved: 0 });
    const p = { day: { date: '2026-11-23', daily: { seconds: 70, stars: 2 as const, hints: 0 }, extras: 1 }, solved: 4 };
    repo.putHood(p);
    expect(repo.getHood('2026-11-23')).toEqual(p);
    expect(repo.getHood('2026-11-24')).toEqual({ day: { date: '2026-11-24', daily: null, extras: 0 }, solved: 4 });
    expect(repo.getAll()).toEqual({});
  });
  test('broken values are ignored', () => {
    const store = createMemoryStore(); store.set('hood.day', '{broken'); store.set('hood.solved', '-3');
    expect(new HistoryRepo(store).getHood('2026-11-23')).toEqual({ day: { date: '2026-11-23', daily: null, extras: 0 }, solved: 0 });
  });
});

describe('damaged local data recovery (D-031)', () => {
  test.each(['{broken', 'null', '[]', '"text"'])('invalid settings %s safely default', raw => {
    const store = createMemoryStore(); store.set('settings', raw);
    expect(new HistoryRepo(store).getSettings()).toEqual(defaultSettings());
  });
  test('invalid fields cannot break dates, limits, toggles or quiet hours', () => {
    const store = createMemoryStore();
    store.set('settings', JSON.stringify({ onboardedAt: '2026-02-30', baselineEndsOn: 'bad', limitMinutes: -5, extraTapsPerDay: 999, roastOn: 'yes', quietHours: null }));
    expect(new HistoryRepo(store).getSettings()).toEqual(defaultSettings());
  });
  test('valid partial settings survive damaged sibling fields', () => {
    const store = createMemoryStore();
    store.set('settings', JSON.stringify({ onboardedAt: '2026-10-01', roastOn: false, limitMinutes: 'bad' }));
    expect(new HistoryRepo(store).getSettings()).toMatchObject({ onboardedAt: '2026-10-01', baselineEndsOn: '2026-10-08', roastOn: false, limitMinutes: null });
  });
  test('skips corrupt day records without deleting healthy history', () => {
    const store = createMemoryStore(); const repo = new HistoryRepo(store);
    repo.put(rec('2026-10-28', 80));
    store.set('day.2026-10-27', '{broken');
    store.set('day.2026-10-26', JSON.stringify({ hp: 150, usage: null }));
    store.set('day.not-a-date', JSON.stringify(rec('not-a-date', 10)));
    store.set('day.2026-10-25', JSON.stringify(rec('2026-10-24', 70)));
    expect(Object.keys(repo.getAll())).toEqual(['2026-10-28']);
    expect(repo.get('2026-10-27')).toBeUndefined();
  });
  test('corrupt heal counts and personal bests cannot inflate rewards or poison records', () => {
    const store = createMemoryStore(); const repo = new HistoryRepo(store);
    store.set('heal.2026-10-28', JSON.stringify({ games: -8, breaks: 'oops' }));
    expect(repo.getHeal('2026-10-28')).toEqual({ games: 0, breaks: 0 });
    store.set('heal.2026-10-28', '{broken');
    expect(repo.getHeal('2026-10-28')).toEqual({ games: 0, breaks: 0 });
    store.set('best.odd', 'NaN');
    expect(repo.getBest('odd')).toBeNull();
    expect(repo.putBest('odd', 7)).toBe(true);
    expect(repo.putBest('odd', Infinity)).toBe(false);
    expect(repo.putBest('odd', -1)).toBe(false);
  });
});

test.each([
  [{ minutes: 35, from: '2026-10-09' }, 60, { minutes: 35, from: '2026-10-09' }],
  [{ minutes: 35, from: '2026-10-09' }, null, null],
  [{ minutes: 2, from: '2026-10-09' }, 60, null],
  [{ minutes: 35, from: 'tomorrow' }, 60, null],
  ['35', 60, null],
  [undefined, 60, null],
])('normalizes a waiting limit %j with a saved limit of %s', (pendingLimit, limitMinutes, expected) => {
  const store = createMemoryStore();
  store.set('settings', JSON.stringify({ onboardedAt: '2026-10-01', limitMinutes, limitReviewDone: true, pendingLimit }));
  expect(new HistoryRepo(store).getSettings().pendingLimit).toEqual(expected);
});

test.each([[undefined, 60, true], [undefined, null, false], ['yes', 60, false], [true, null, false], [false, 60, false], [true, 60, true]])(
  'normalizes review state %s with a saved limit of %s', (limitReviewDone, limitMinutes, expected) => {
    const store = createMemoryStore();
    store.set('settings', JSON.stringify({ onboardedAt: '2026-10-01', limitMinutes, limitReviewDone }));
    expect(new HistoryRepo(store).getSettings()).toMatchObject({ limitMinutes, limitReviewDone: expected });
  },
);

test('mood icon is off by default and persists (D-060)', () => {
  const kv = createMemoryStore();
  expect(new HistoryRepo(kv).getSettings().moodIcon).toBe(false);
  kv.set('settings', JSON.stringify({ moodIcon: true }));
  expect(new HistoryRepo(kv).getSettings().moodIcon).toBe(true);
  kv.set('settings', JSON.stringify({ moodIcon: 1 }));
  expect(new HistoryRepo(kv).getSettings().moodIcon).toBe(false);
});

describe('first opens (D-059)', () => {
  test('keeps one entry per day, the first, up to 14 days', () => {
    const repo = new HistoryRepo(createMemoryStore());
    repo.recordOpen(new Date('2026-11-01T08:00:00'));
    repo.recordOpen(new Date('2026-11-01T20:00:00'));
    expect(repo.getFirstOpens().map((d) => d.getHours())).toEqual([8]);
    for (let i = 2; i <= 20; i++) repo.recordOpen(new Date(`2026-11-${String(i).padStart(2, '0')}T09:00:00`));
    const opens = repo.getFirstOpens();
    expect(opens).toHaveLength(14);
    expect(opens[13]!.getDate()).toBe(20);
  });
  test('broken values read as no opens', () => {
    const kv = createMemoryStore();
    kv.set('nudge.opens', '{bad');
    expect(new HistoryRepo(kv).getFirstOpens()).toEqual([]);
    kv.set('nudge.opens', JSON.stringify([1, 'x', null]));
    expect(new HistoryRepo(kv).getFirstOpens()).toHaveLength(1);
  });
});

test('tea progress is stored apart from hood and survives a round trip (D-067)', () => {
  const repo = new HistoryRepo(createMemoryStore());
  const day = { date: '2026-11-30', daily: { seconds: 60, stars: 2 as const, hints: 0 }, extras: 1 };
  repo.putTea({ day, solved: 4 });
  expect(repo.getTea('2026-11-30')).toEqual({ day, solved: 4 });
  expect(repo.getHood('2026-11-30').solved).toBe(0);
  expect(repo.getTea('2026-12-01')).toEqual({ day: { date: '2026-12-01', daily: null, extras: 0 }, solved: 4 });
});

test('shareHideMinutes defaults to false and round-trips', () => {
  const repo = new HistoryRepo(createMemoryStore());
  expect(repo.getSettings().shareHideMinutes).toBe(false);
  repo.saveSettings({ ...defaultSettings(), shareHideMinutes: true });
  expect(repo.getSettings().shareHideMinutes).toBe(true);
});

test('a broken shareHideMinutes falls back to false', () => {
  const store = createMemoryStore();
  store.set('settings', JSON.stringify({ ...defaultSettings(), shareHideMinutes: 'yes' }));
  expect(new HistoryRepo(store).getSettings().shareHideMinutes).toBe(false);
});
