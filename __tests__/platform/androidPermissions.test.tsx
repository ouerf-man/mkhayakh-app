// __tests__/platform/androidPermissions.test.tsx
import { fireEvent, render, screen } from '@testing-library/react-native';
import { AppState } from 'react-native';
import type { MkUsageNative } from '@/modules/usage-android';
import { ar } from '@/src/core/copy/ar-TN';
import { createMemoryStore } from '@/src/core/history/store';
import { AndroidPermissions } from '@/src/platform/android/AndroidPermissions';
import { MockUsageSource } from '@/src/platform/mock/MockUsageSource';
import { AppProvider } from '@/src/state/AppProvider';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush, replace: mockPush, back: jest.fn() }) }));
beforeEach(() => mockPush.mockClear());

function fake(usage: boolean, overlay: boolean) {
  const state = { usage, overlay };
  const n = {
    hasUsageAccess: () => state.usage, canDrawOverlays: () => state.overlay,
    openUsageAccessSettings: jest.fn(), openOverlaySettings: jest.fn(), markAsked: jest.fn(),
  } as unknown as MkUsageNative;
  return { n, state };
}
const wrap = (n: MkUsageNative) => render(
  <AppProvider source={new MockUsageSource({ auth: 'notDetermined' })} store={createMemoryStore()}><AndroidPermissions native={() => n} /></AppProvider>,
);

test('the main button opens the first missing grant, in order', async () => {
  const { n, state } = fake(false, false);
  await wrap(n);
  await fireEvent.press(screen.getByRole('button', { name: ar.android.openNext }));
  expect(n.openUsageAccessSettings).toHaveBeenCalledTimes(1);
  state.usage = true; // granted in Settings; the tap re-reads it
  await fireEvent.press(screen.getByRole('button', { name: ar.android.openNext }));
  expect(n.openOverlaySettings).toHaveBeenCalledTimes(1);
  expect(n.openUsageAccessSettings).toHaveBeenCalledTimes(1);
});

test('coming back to the app re-reads the grants; both on → continue to the picker', async () => {
  const { n, state } = fake(false, false);
  const listeners: ((s: string) => void)[] = [];
  const spy = jest.spyOn(AppState, 'addEventListener').mockImplementation((_, cb) => { listeners.push(cb as (s: string) => void); return { remove: jest.fn() } as never; });
  try {
    await wrap(n);
    state.usage = true; state.overlay = true;
    for (const cb of listeners) cb('active');
    await fireEvent.press(await screen.findByRole('button', { name: ar.android.continue }));
    expect(mockPush).toHaveBeenCalledWith('/pick-apps?next=/baseline');
  } finally { spy.mockImplementation(() => ({ remove: jest.fn() }) as never); } // RN's jest setup already mocks AppState; mockRestore would blank it for later tests
});

test('each row says when it is done', async () => {
  const { n } = fake(true, false);
  await wrap(n);
  expect(screen.getByText(ar.android.usageTitle)).toBeTruthy();
  expect(screen.getAllByLabelText(ar.android.done)).toHaveLength(1);
});
