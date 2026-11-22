import { fireEvent, render, screen } from '@testing-library/react-native';
import type { MkUsageNative } from '@/modules/usage-android';
import { ar } from '@/src/core/copy/ar-TN';
import { BatteryTip } from '@/src/platform/android/BatteryTip';

const n = { openBatterySettings: jest.fn() } as unknown as MkUsageNative;

test('shown on phone makers that kill background apps, opens battery settings', async () => {
  await render(<BatteryTip manufacturer="Xiaomi" native={() => n} />);
  await fireEvent.press(screen.getByRole('button', { name: ar.android.batteryCta }));
  expect(n.openBatterySettings).toHaveBeenCalled();
});

test('hidden on Google Pixel', async () => {
  await render(<BatteryTip manufacturer="Google" native={() => n} />);
  expect(screen.queryByText(ar.android.batteryTitle)).toBeNull();
});
