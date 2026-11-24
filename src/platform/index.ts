import type { ComponentType } from 'react';
import type { UsageSource } from '../core/types';
import type { AppPickerProps } from './AppPicker';
import type { AppUsageViewProps } from './AppUsageView';
import { platformEnv } from './env';
import { AndroidAppPicker } from './android/AndroidAppPicker';
import { AndroidAppUsageView } from './android/AndroidAppUsageView';
import { AndroidUsageSource } from './android/AndroidUsageSource';
import { IosAppPicker } from './ios/IosAppPicker';
import { IosAppUsageView } from './ios/IosAppUsageView';
import { IosUsageSource } from './ios/IosUsageSource';
import { CaptureAppUsageView } from './mock/CaptureAppUsageView';
import { MockAppPicker } from './mock/MockAppPicker';
import { MockUsageSource } from './mock/MockUsageSource';
import { isStoreCapture } from './mock/storeCapture';

type Env = ReturnType<typeof platformEnv>;

/** Picks the usage source at startup (spec §2, D-017, D-050). */
export function createUsageSource(env: Env = platformEnv()): UsageSource {
  if (env.isIosDevice) return new IosUsageSource();
  if (env.isAndroid) return new AndroidUsageSource();
  if (env.isDev) return new MockUsageSource({ scenario: 'random', auth: 'notDetermined' });
  throw new Error('No usage source for this platform yet (Android comes later).');
}

export function createAppPicker(env: Env = platformEnv()): ComponentType<AppPickerProps> {
  if (env.isIosDevice) return IosAppPicker;
  if (env.isAndroid) return AndroidAppPicker;
  if (env.isDev) return MockAppPicker;
  throw new Error('No app picker for this platform yet.');
}

/**
 * Per-app minutes (Stats «today», D-052). Null where the platform can't draw it (dev mock).
 * An Android store-capture fixture feeds mock usage, so its rows read the fixture minutes (Play screenshots, D-050).
 */
export function createAppUsageView(
  env: Env = platformEnv(),
  capture: string | undefined = process.env.EXPO_PUBLIC_STORE_CAPTURE,
): ComponentType<AppUsageViewProps> | null {
  if (env.isIosDevice) return IosAppUsageView;
  if (!env.isAndroid) return null;
  return isStoreCapture(env, capture) ? CaptureAppUsageView : AndroidAppUsageView;
}
