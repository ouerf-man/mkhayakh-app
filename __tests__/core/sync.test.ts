import { completeOnboarding, syncHistory } from '@/src/core/sync';
import { createMemoryStore } from '@/src/core/history/store';
import { defaultSettings, HistoryRepo } from '@/src/core/history/repo';
import { MockUsageSource } from '@/src/platform/mock/MockUsageSource';
import type { UsageSource } from '@/src/core/types';
import { addDays } from '@/src/core/dates';

function setup(minutes: number) {
  const source = new MockUsageSource();
  for (let i = 0; i < 30; i++) {
    const d = addDays('2026-10-01', i);
    source.setUsage({ date: d, totalMinutes: minutes, nightMinutes: 0 });
  }
  const repo = new HistoryRepo(createMemoryStore());
  const settings = completeOnboarding(defaultSettings(), '2026-10-01', 60);
  repo.saveSettings(settings);
  return { source, repo, settings };
}

test('completeOnboarding sets the chosen limit and starts the measuring week', () => {
  const s = completeOnboarding(defaultSettings(), '2026-10-01', 45);
  expect(s).toMatchObject({ onboardedAt: '2026-10-01', baselineEndsOn: '2026-10-08', limitMinutes: 45,
    limitSetOn: '2026-10-01', limitReviewDone: false, limitIsOverride: false });
  expect(completeOnboarding(s, '2026-10-02', 30)).toEqual(s);
});

test('a legacy user picks once and retains the original review date', () => {
  const legacy = { ...defaultSettings(), onboardedAt: '2026-10-01', baselineEndsOn: '2026-10-08' };
  expect(completeOnboarding(legacy, '2026-10-05', 45)).toMatchObject({
    onboardedAt: '2026-10-01', baselineEndsOn: '2026-10-08', limitMinutes: 45, limitSetOn: '2026-10-05',
    limitReviewDone: false, limitIsOverride: false,
  });
});

test('fills measured days from onboarding and scores against the limit from day one', async () => {
  const { source, repo, settings } = setup(60);
  const { history, limitSuggestion } = await syncHistory({ source, repo, settings, today: '2026-10-05' });
  expect(Object.keys(history).sort()).toEqual(['2026-10-01', '2026-10-02', '2026-10-03', '2026-10-04', '2026-10-05']);
  expect(history['2026-10-01']).toMatchObject({ limitMinutes: 60, hp: 95 });
  expect(history['2026-10-05']).toMatchObject({ limitMinutes: 60, hp: 95 });
  expect(limitSuggestion).toBeNull();
});

test('backfills the measuring week before suggesting a lower limit; leaves the limit active', async () => {
  const { source, repo, settings } = setup(60);
  const result = await syncHistory({ source, repo, settings, today: '2026-10-18' });
  expect(result.limitSuggestion).toBe(50);
  expect(result.history['2026-10-18']).toMatchObject({ limitMinutes: 60, hp: 95 });
  expect(repo.getSettings()).toMatchObject({ limitMinutes: 60, limitSetOn: '2026-10-01', limitReviewDone: false });
});

test.each([0, 2])('only %i measured days skips the review and anchors it on day 8', async measured => {
  const { source, repo, settings } = setup(60);
  const read = source.getUsage.bind(source);
  const sparse: UsageSource = { authorizationStatus: source.authorizationStatus.bind(source), requestAuthorization: source.requestAuthorization.bind(source),
    hasPickedApps: source.hasPickedApps.bind(source), getShieldTaps: source.getShieldTaps.bind(source), applyPlan: source.applyPlan.bind(source),
    getUsage: date => date < addDays('2026-10-01', measured) || date >= '2026-10-08' ? read(date) : Promise.resolve(null) };
  const result = await syncHistory({ source: sparse, repo, settings, today: '2026-10-08' });
  expect(result.limitSuggestion).toBeNull();
  expect(Object.keys(result.history)).toHaveLength(measured + 1);
  expect(repo.getSettings()).toMatchObject({ limitMinutes: 60, limitSetOn: '2026-10-08', limitReviewDone: true });
  const caughtUp = await syncHistory({ source: sparse, repo, settings: repo.getSettings(), today: '2026-10-22' });
  expect(caughtUp.history['2026-10-14']?.limitMinutes).toBe(60);
  expect(caughtUp.history['2026-10-15']?.limitMinutes).toBe(50);
  expect(caughtUp.history['2026-10-22']?.limitMinutes).toBe(45);
});

test('no lower suggestion skips the review automatically', async () => {
  const { source, repo, settings } = setup(60);
  const result = await syncHistory({ source, repo, settings: { ...settings, limitMinutes: 30 }, today: '2026-10-10' });
  expect(result.limitSuggestion).toBeNull();
  expect(result.settings).toMatchObject({ limitMinutes: 30, limitSetOn: '2026-10-08', limitReviewDone: true });
});

test('migration preserves past no-limit records and applies the new limit from selection', async () => {
  const { source, repo, settings } = setup(60);
  const legacy = { ...settings, limitMinutes: null, limitSetOn: null };
  const old = await syncHistory({ source, repo, settings: legacy, today: '2026-10-06' });
  expect(old.limitSuggestion).toBeNull();
  const picked = completeOnboarding(legacy, '2026-10-08', 60);
  const result = await syncHistory({ source, repo, settings: picked, today: '2026-10-08' });
  expect(result.limitSuggestion).toBe(50);
  expect(result.history['2026-10-06']).toMatchObject({ limitMinutes: null, hp: 85 });
  expect(result.history['2026-10-07']).toMatchObject({ limitMinutes: null, hp: 85 });
  expect(result.history['2026-10-08']).toMatchObject({ limitMinutes: 60, hp: 95 });
});

test('an accepted suggestion leaves today scored on the old limit and applies tomorrow (D-040)', async () => {
  const { source, repo } = setup(40);
  const settings = { ...repo.getSettings(), limitReviewDone: true, limitSetOn: '2026-10-11', pendingLimit: { minutes: 35, from: '2026-10-11' } };
  const today = await syncHistory({ source, repo, settings, today: '2026-10-10' });
  expect(today.history['2026-10-10']).toMatchObject({ limitMinutes: 60, hp: 100 });
  expect(today.settings).toMatchObject({ limitMinutes: 60, pendingLimit: { minutes: 35, from: '2026-10-11' } });
  const next = await syncHistory({ source, repo, settings: today.settings, today: '2026-10-11' });
  expect(next.history['2026-10-10']!.limitMinutes).toBe(60);
  expect(next.history['2026-10-11']).toMatchObject({ limitMinutes: 35 });
  expect(next.settings).toMatchObject({ limitMinutes: 35, pendingLimit: null });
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
  expect(history['2026-10-03']).toMatchObject({ heal: { games: 2, breaks: 0 }, hp: 100 });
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
