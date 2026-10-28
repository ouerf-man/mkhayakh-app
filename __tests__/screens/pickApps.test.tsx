import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { ar } from '@/src/core/copy/ar-TN';
import { createMemoryStore } from '@/src/core/history/store';
import { MockUsageSource } from '@/src/platform/mock/MockUsageSource';
import { AppProvider } from '@/src/state/AppProvider';
import PickApps from '@/app/pick-apps';
import { requestNotificationPermission } from '@/src/platform/notificationPermission';
jest.mock('@/src/platform/notificationPermission', () => ({ requestNotificationPermission: jest.fn(async () => {}) }));

const mockReplace = jest.fn();
const mockBack = jest.fn();
let mockParams: { next?: string } = {};
jest.mock('expo-router', () => ({
  useRouter: () => ({ replace: mockReplace, back: mockBack }),
  useLocalSearchParams: () => mockParams,
}));
jest.mock('@/src/platform/env', () => ({ platformEnv: () => ({ isDev: true, isIosDevice: false }) }));

const wrap = () => render(<AppProvider source={new MockUsageSource()} store={createMemoryStore()}><PickApps /></AppProvider>);
beforeEach(() => { mockReplace.mockClear(); mockBack.mockClear(); });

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
