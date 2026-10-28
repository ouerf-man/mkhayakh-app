import type { UsageSource } from '../core/types';
import { MockUsageSource } from './mock/MockUsageSource';

/** Picks the usage source at startup (spec §2). Wave 2 returns IosUsageSource on a real device. */
export function createUsageSource(isDev: boolean = __DEV__): UsageSource {
  if (isDev) return new MockUsageSource({ scenario: 'random', auth: 'notDetermined' });
  throw new Error('No real UsageSource yet: release builds need wave 2 (IosUsageSource).');
}
