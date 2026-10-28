import { createAppPicker, createUsageSource } from '@/src/platform';
import { IosAppPicker } from '@/src/platform/ios/IosAppPicker';
import { IosUsageSource } from '@/src/platform/ios/IosUsageSource';
import { MockAppPicker } from '@/src/platform/mock/MockAppPicker';
import { MockUsageSource } from '@/src/platform/mock/MockUsageSource';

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
