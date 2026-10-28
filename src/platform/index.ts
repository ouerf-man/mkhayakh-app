import type { ComponentType } from 'react';
import type { UsageSource } from '../core/types';
import type { AppPickerProps } from './AppPicker';
import { platformEnv } from './env';
import { IosAppPicker } from './ios/IosAppPicker';
import { IosUsageSource } from './ios/IosUsageSource';
import { MockAppPicker } from './mock/MockAppPicker';
import { MockUsageSource } from './mock/MockUsageSource';

type Env = ReturnType<typeof platformEnv>;

/** Picks the usage source at startup (spec §2, D-017). Android comes later behind the same interface. */
export function createUsageSource(env: Env = platformEnv()): UsageSource {
  if (env.isIosDevice) return new IosUsageSource();
  if (env.isDev) return new MockUsageSource({ scenario: 'random', auth: 'notDetermined' });
  throw new Error('No usage source for this platform yet (Android comes later).');
}

export function createAppPicker(env: Env = platformEnv()): ComponentType<AppPickerProps> {
  if (env.isIosDevice) return IosAppPicker;
  if (env.isDev) return MockAppPicker;
  throw new Error('No app picker for this platform yet.');
}
