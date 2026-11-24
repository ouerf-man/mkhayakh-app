import type { MkUsageNative } from '../../../modules/usage-android';
import { copy } from '../../core/copy';
import { AndroidAppUsageView } from '../android/AndroidAppUsageView';
import type { AppUsageViewProps } from '../AppUsageView';

/** The fixture's apps as the picker would name them; no icons (the emulator has no TikTok / Instagram). */
const fixtureNative = {
  getPickedApps: () => [{ packageName: 'tiktok', label: copy.home.appTiktok }, { packageName: 'instagram', label: copy.home.appInstagram }],
  getApps: async () => [],
} as unknown as MkUsageNative;
const native = () => fixtureNative;

/**
 * Android store-capture fixture only (D-050, D-052): the real Android per-app rows, fed by the fixture's
 * mock minutes instead of the native module, so the Stats «today» card shows in Play screenshots.
 */
export function CaptureAppUsageView(props: AppUsageViewProps) {
  return <AndroidAppUsageView {...props} native={native} />;
}
