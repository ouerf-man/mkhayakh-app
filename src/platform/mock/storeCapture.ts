import { addDays, toDateKey } from '../../core/dates';
import { defaultSettings, HistoryRepo } from '../../core/history/repo';
import { createMemoryStore } from '../../core/history/store';
import { MockUsageSource } from './MockUsageSource';

const MODES = ['happy', 'low', 'welcome', 'denied', 'missing', 'failure', 'limit-review', 'limit-review-empty', 'limit-migration'];

/**
 * Day 8 of a fresh install (D-038). `limit-review`: 60 min limit, 40 min/day measured → suggestion 35.
 * `limit-review-empty`: no measuring-week data → no card. `limit-migration`: pre-D-038 install without a limit.
 */
function seedLimitReview(repo: HistoryRepo, source: MockUsageSource, today: string, mode: string) {
  const onboardedAt = addDays(today, -7);
  const migration = mode === 'limit-migration';
  repo.saveSettings({
    ...defaultSettings(), onboardedAt, baselineEndsOn: today,
    limitMinutes: migration ? null : 60, limitSetOn: migration ? null : onboardedAt,
    limitIsOverride: false, limitReviewDone: false,
  });
  if (migration) return;
  for (let d = onboardedAt; d !== today; d = addDays(d, 1)) {
    if (mode === 'limit-review-empty') source.setMissingUsage(d);
    else source.setUsage({ date: d, totalMinutes: 40, nightMinutes: 0, minutesByApp: { tiktok: 25, instagram: 15 } });
  }
  source.setUsage({ date: today, totalMinutes: 20, nightMinutes: 0, minutesByApp: { tiktok: 15, instagram: 5 } });
}

/** True when a marketing fixture would run: development, not a real iPhone, a known mode. */
export function isStoreCapture(
  env: { isDev: boolean; isIosDevice: boolean },
  mode: string | undefined = process.env.EXPO_PUBLIC_STORE_CAPTURE,
) {
  return env.isDev && !env.isIosDevice && MODES.includes(mode ?? '');
}

/** Explicit simulator-only marketing fixtures. Never read/write the user's real history. */
export function createStoreCapture(
  env: { isDev: boolean; isIosDevice: boolean },
  mode: string | undefined = process.env.EXPO_PUBLIC_STORE_CAPTURE,
  now = new Date(),
) {
  if (!isStoreCapture(env, mode)) return null;
  const store = createMemoryStore();
  const source = new MockUsageSource({ scenario: 'random', auth: mode === 'denied' ? 'denied' : 'granted' });
  const today = toDateKey(now);
  if (mode?.startsWith('limit-')) {
    seedLimitReview(new HistoryRepo(store), source, today, mode);
    return { source, store };
  }
  if (mode !== 'welcome') {
    new HistoryRepo(store).saveSettings({
      ...defaultSettings(), onboardedAt: addDays(today, -25), baselineEndsOn: addDays(today, -18),
      limitMinutes: 90, limitSetOn: today, limitIsOverride: true, limitReviewDone: true,
    });
    const total = mode === 'happy' ? 50 : 220;
    source.setUsage({ date: today, totalMinutes: total, nightMinutes: mode === 'happy' ? 5 : 20,
      minutesByApp: { tiktok: total * 0.6, instagram: total * 0.4 } });
  }
  if (mode === 'missing') source.hasPickedApps = async () => false;
  if (mode === 'failure') source.getUsage = async () => { throw new Error('Simulated usage API failure'); };
  return { source, store };
}
