import { createStoreCapture } from '@/src/platform/mock/storeCapture';
import { HistoryRepo } from '@/src/core/history/repo';
import { syncHistory } from '@/src/core/sync';

const now = new Date(2026, 10, 6, 12);
const simulator = { isDev: true, isIosDevice: false };
test('store capture is unavailable in release and on real iPhones', () => {
  expect(createStoreCapture({ isDev: false, isIosDevice: false }, 'happy', now)).toBeNull();
  expect(createStoreCapture({ isDev: true, isIosDevice: true }, 'low', now)).toBeNull();
  expect(createStoreCapture(simulator, undefined, now)).toBeNull();
  expect(createStoreCapture(simulator, 'unknown', now)).toBeNull();
});
test.each([['happy', 80, 100], ['low', 0, 59]] as const)('%s fixture calculates its HP from raw usage, without overriding scores', async (mode, min, max) => {
  const session = createStoreCapture(simulator, mode, now)!;
  const repo = new HistoryRepo(session.store);
  const { history, limitSuggestion } = await syncHistory({ source: session.source, repo, settings: repo.getSettings(), today: '2026-11-06' });
  expect(history['2026-11-06']!.hp).toBeGreaterThanOrEqual(min);
  expect(history['2026-11-06']!.hp).toBeLessThanOrEqual(max);
  expect(Object.keys(history)).toHaveLength(26);
  expect(limitSuggestion).toBeNull();
});
test('welcome starts without onboarding and each session is isolated in memory', () => {
  const first = createStoreCapture(simulator, 'welcome', now)!;
  first.store.set('unrelated', 'value');
  const second = createStoreCapture(simulator, 'welcome', now)!;
  expect(new HistoryRepo(second.store).getSettings().onboardedAt).toBeNull();
  expect(second.store.getString('unrelated')).toBeUndefined();
});

test('recovery fixtures expose permission, missing-selection and API-failure states only in development', async () => {
  const denied = createStoreCapture(simulator, 'denied', now)!;
  expect(await denied.source.authorizationStatus()).toBe('denied');
  const missing = createStoreCapture(simulator, 'missing', now)!;
  expect(await missing.source.hasPickedApps()).toBe(false);
  const failure = createStoreCapture(simulator, 'failure', now)!;
  await expect(failure.source.getUsage('2026-11-06')).rejects.toThrow();
  for (const mode of ['denied', 'missing', 'failure']) expect(createStoreCapture({ ...simulator, isDev: false }, mode, now)).toBeNull();
});

test.each([
  ['limit-review', 60, 35, 8],
  ['limit-review-empty', 60, null, 1],
  ['limit-migration', null, null, 8],
] as const)('%s isolates a reproducible day-eight state on the simulator', async (mode, limitMinutes, suggestion, days) => {
  expect(createStoreCapture({ isDev: false, isIosDevice: false }, mode, now)).toBeNull();
  expect(createStoreCapture({ isDev: true, isIosDevice: true }, mode, now)).toBeNull();
  const first = createStoreCapture(simulator, mode, now)!;
  const repo = new HistoryRepo(first.store);
  const settings = repo.getSettings();
  expect(settings).toMatchObject({ onboardedAt: '2026-10-30', baselineEndsOn: '2026-11-06', limitMinutes, limitReviewDone: false });
  const result = await syncHistory({ source: first.source, repo, settings, today: '2026-11-06' });
  expect(result.limitSuggestion).toBe(suggestion);
  expect(Object.keys(result.history)).toHaveLength(days);
  if (mode === 'limit-review-empty') expect(result.settings.limitReviewDone).toBe(true);
  const second = createStoreCapture(simulator, mode, now)!;
  expect(new HistoryRepo(second.store).getAll()).toEqual({});
});
