import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { ar } from '@/src/core/copy/ar-TN';
import { HistoryRepo } from '@/src/core/history/repo';
import { createMemoryStore } from '@/src/core/history/store';
import { MockUsageSource } from '@/src/platform/mock/MockUsageSource';
import { AppProvider } from '@/src/state/AppProvider';
import PickApps from '@/app/pick-apps';
import { requestNotificationPermission } from '@/src/platform/notificationPermission';
jest.mock('@/src/platform/notificationPermission', () => ({ requestNotificationPermission: jest.fn(async () => {}) }));

const mockReplace = jest.fn();
const mockBack = jest.fn();
const mockDismiss = jest.fn();
let mockParams: { next?: string } = {};
jest.mock('expo-router', () => ({
  useRouter: () => ({ replace: mockReplace, back: mockBack, dismissTo: mockDismiss }),
  useLocalSearchParams: () => mockParams,
}));
jest.mock('@/src/platform/env', () => ({ platformEnv: () => ({ isDev: true, isIosDevice: false }) }));

const wrap = (store = createMemoryStore()) => render(<AppProvider source={new MockUsageSource()} store={store}><PickApps /></AppProvider>);
beforeEach(() => { mockReplace.mockClear(); mockBack.mockClear(); mockDismiss.mockClear(); jest.mocked(requestNotificationPermission).mockClear(); });

test('onboarding: done → next route', async () => {
  mockParams = { next: '/baseline' };
  await wrap();
  await fireEvent.press(screen.getByText(ar.picker.done));
  await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('/baseline'));
  expect(requestNotificationPermission).toHaveBeenCalled();
  expect(jest.mocked(requestNotificationPermission).mock.invocationCallOrder[0]).toBeLessThan(mockReplace.mock.invocationCallOrder[0]!);
});

test('settings: done → back', async () => {
  mockParams = {};
  await wrap();
  await fireEvent.press(screen.getByText(ar.picker.done));
  await waitFor(() => expect(mockBack).toHaveBeenCalled());
});

test('invalid next parameter cannot navigate outside onboarding', async () => {
  mockParams = { next: '/game/math' };
  await wrap(); await fireEvent.press(screen.getByText(ar.picker.done));
  await waitFor(() => expect(mockBack).toHaveBeenCalled());
  expect(mockReplace).not.toHaveBeenCalled();
});

test('the picker always offers cancellation without changing selection', async () => {
  mockParams = {};
  await wrap();
  await fireEvent.press(screen.getByLabelText(ar.games.close));
  expect(mockBack).toHaveBeenCalledTimes(1);
  expect(mockReplace).not.toHaveBeenCalled();
});

test('notification denial still continues onboarding with the app notification switch off', async () => {
  mockParams = { next: '/baseline' };
  jest.mocked(requestNotificationPermission).mockResolvedValueOnce(false);
  const store = createMemoryStore(); await wrap(store);
  await fireEvent.press(screen.getByText(ar.picker.done));
  await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('/baseline'));
  expect(new HistoryRepo(store).getSettings().notificationsOn).toBe(false);
});

test('re-grant selection returns to home and never starts baseline or asks notification permission', async () => {
  mockParams = { next: '/(tabs)' }; await wrap();
  await fireEvent.press(screen.getByText(ar.picker.done));
  await waitFor(() => expect(mockDismiss).toHaveBeenCalledWith('/(tabs)'));
  expect(mockReplace).not.toHaveBeenCalled();
  expect(requestNotificationPermission).not.toHaveBeenCalled();
});
