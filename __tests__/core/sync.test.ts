import { completeOnboarding, syncHistory } from '@/src/core/sync';
import { createMemoryStore } from '@/src/core/history/store';
import { defaultSettings, HistoryRepo } from '@/src/core/history/repo';
import { MockUsageSource } from '@/src/platform/mock/MockUsageSource';
import { addDays } from '@/src/core/dates';

function setup(minutes: number) {
  const source = new MockUsageSource();
  for (let i = 0; i < 30; i++) {
    const d = addDays('2026-10-01', i);
    source.setUsage({ date: d, totalMinutes: minutes, nightMinutes: 0 });
  }
  const repo = new HistoryRepo(createMemoryStore());
  const settings = completeOnboarding(defaultSettings(), '2026-10-01');
  repo.saveSettings(settings);
  return { source, repo, settings };
}

test('completeOnboarding sets a 7-day baseline', () => {
  expect(completeOnboarding(defaultSettings(), '2026-10-01')).toMatchObject({ onboardedAt: '2026-10-01', baselineEndsOn: '2026-10-08' });
});

test('fills every day from onboarding to today', async () => {
  const { source, repo, settings } = setup(60);
  const { history } = await syncHistory({ source, repo, settings, today: '2026-10-05' });
  expect(Object.keys(history).sort()).toEqual(['2026-10-01', '2026-10-02', '2026-10-03', '2026-10-04', '2026-10-05']);
  expect(history['2026-10-05']).toMatchObject({ limitMinutes: null, hp: 85 });
});

test('sets the limit after baseline and gives the under-limit bonus', async () => {
  const { source, repo, settings } = setup(60);
  const { settings: s, history } = await syncHistory({ source, repo, settings, today: '2026-10-08' });
  expect(s.limitMinutes).toBe(60);
  expect(history['2026-10-08']).toMatchObject({ limitMinutes: 60, hp: 95 });
  expect(repo.getSettings().limitMinutes).toBe(60);
});

test('resumes from the last recorded day and recomputes it', async () => {
  const { source, repo, settings } = setup(60);
  await syncHistory({ source, repo, settings, today: '2026-10-03' });
  source.setUsage({ date: '2026-10-03', totalMinutes: 100, nightMinutes: 0 });
  const { history } = await syncHistory({ source, repo, settings: repo.getSettings(), today: '2026-10-04' });
  expect(history['2026-10-03']!.hp).toBe(75);
  expect(history['2026-10-04']).toBeDefined();
});

test('not onboarded → nothing synced', async () => {
  const repo = new HistoryRepo(createMemoryStore());
  const { history } = await syncHistory({ source: new MockUsageSource(), repo, settings: defaultSettings(), today: '2026-10-04' });
  expect(history).toEqual({});
});

test('healing logged for a day is merged into its record and HP', async () => {
  const { source, repo, settings } = setup(60);
  repo.putHeal('2026-10-03', { games: 2, breaks: 0 });
  const { history } = await syncHistory({ source, repo, settings, today: '2026-10-03' });
  expect(history['2026-10-03']).toMatchObject({ heal: { games: 2, breaks: 0 }, hp: 95 });
  expect(history['2026-10-02']!.heal).toEqual({ games: 0, breaks: 0 });
});

test('invalid native usage cannot poison stored HP/history', async () => {
  const { source, repo, settings } = setup(60);
  source.setUsage({ date: '2026-10-01', totalMinutes: NaN, nightMinutes: -5 });
  await expect(syncHistory({ source, repo, settings, today: '2026-10-01' })).rejects.toThrow(/usage/i);
  expect(repo.get('2026-10-01')).toBeUndefined();
});

test('a future-dated record cannot stop today from being synchronized after a clock change', async () => {
  const { source, repo, settings } = setup(60);
  repo.put({ usage: { date: '2026-11-01', totalMinutes: 60, nightMinutes: 0 }, taps: { back: 0, extra: 0 }, limitMinutes: 60, hp: 95 });
  const result = await syncHistory({ source, repo, settings, today: '2026-10-05' });
  expect(result.history['2026-10-05']).toBeDefined();
  expect(result.history['2026-11-01']).toBeUndefined();
  expect(repo.get('2026-11-01')).toBeDefined();
});
