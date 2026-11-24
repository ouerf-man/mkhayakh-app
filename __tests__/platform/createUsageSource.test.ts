import { createAppPicker, createAppUsageView, createUsageSource } from '@/src/platform';
import { AndroidAppPicker } from '@/src/platform/android/AndroidAppPicker';
import { AndroidAppUsageView } from '@/src/platform/android/AndroidAppUsageView';
import { AndroidUsageSource } from '@/src/platform/android/AndroidUsageSource';
import { IosAppPicker } from '@/src/platform/ios/IosAppPicker';
import { IosUsageSource } from '@/src/platform/ios/IosUsageSource';
import { MockAppPicker } from '@/src/platform/mock/MockAppPicker';
import { MockUsageSource } from '@/src/platform/mock/MockUsageSource';
import { CaptureAppUsageView } from '@/src/platform/mock/CaptureAppUsageView';

jest.mock('react-native-device-activity', () => ({ DeviceActivitySelectionView: () => null }));
jest.mock('expo-asset', () => ({ Asset: { fromModule: jest.fn() } }));

test('real iPhone → real source and picker (dev and release)', () => {
  for (const isDev of [true, false]) {
    expect(createUsageSource({ isDev, isIosDevice: true })).toBeInstanceOf(IosUsageSource);
    expect(createAppPicker({ isDev, isIosDevice: true })).toBe(IosAppPicker);
  }
});
test('simulator in dev → mock', () => {
  expect(createUsageSource({ isDev: true, isIosDevice: false })).toBeInstanceOf(MockUsageSource);
  expect(createAppPicker({ isDev: true, isIosDevice: false })).toBe(MockAppPicker);
});
test('release without a real device source → refuses fake data', () => {
  expect(() => createUsageSource({ isDev: false, isIosDevice: false })).toThrow(/no usage source/i);
});

test('Android (emulator or phone, dev or release) → real Android source, picker and card', () => {
  for (const isDev of [true, false]) {
    const env = { isDev, isIosDevice: false, isAndroid: true };
    expect(createUsageSource(env)).toBeInstanceOf(AndroidUsageSource);
    expect(createAppPicker(env)).toBe(AndroidAppPicker);
    expect(createAppUsageView(env)).toBe(AndroidAppUsageView);
  }
});

test('Android store-capture fixture (dev only) → the Android per-app rows fed by the fixture minutes', () => {
  const dev = { isDev: true, isIosDevice: false, isAndroid: true };
  expect(createAppUsageView(dev, 'happy')).toBe(CaptureAppUsageView);
  expect(createAppUsageView({ ...dev, isDev: false }, 'happy')).toBe(AndroidAppUsageView);
  expect(createAppUsageView(dev, 'not-a-mode')).toBe(AndroidAppUsageView);
});
