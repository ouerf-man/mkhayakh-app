import { addDays, toDateKey } from '../../core/dates';
import { defaultSettings, HistoryRepo } from '../../core/history/repo';
import { createMemoryStore } from '../../core/history/store';
import { MockUsageSource } from './MockUsageSource';

/** Explicit simulator-only marketing fixtures. Never read/write the user's real history. */
export function createStoreCapture(
  env: { isDev: boolean; isIosDevice: boolean },
  mode: string | undefined = process.env.EXPO_PUBLIC_STORE_CAPTURE,
  now = new Date(),
) {
  if (!env.isDev || env.isIosDevice || !['happy', 'low', 'welcome', 'denied', 'missing', 'failure'].includes(mode ?? '')) return null;
  const store = createMemoryStore();
  const source = new MockUsageSource({ scenario: 'random', auth: mode === 'denied' ? 'denied' : 'granted' });
  const today = toDateKey(now);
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
