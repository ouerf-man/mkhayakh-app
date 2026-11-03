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
