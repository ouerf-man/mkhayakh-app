import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { ar } from '@/src/core/copy/ar-TN';
import { createMemoryStore } from '@/src/core/history/store';
import { MockUsageSource } from '@/src/platform/mock/MockUsageSource';
import { AppProvider } from '@/src/state/AppProvider';
import Permissions from '@/app/(onboarding)/permissions';
import Welcome from '@/app/(onboarding)/welcome';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush, replace: mockPush }) }));

const wrap = (ui: React.ReactElement, source = new MockUsageSource({ auth: 'notDetermined' })) =>
  render(<AppProvider source={source} store={createMemoryStore()}>{ui}</AppProvider>);

beforeEach(() => mockPush.mockClear());

test('welcome → permissions', async () => {
  await wrap(<Welcome />);
  await fireEvent.press(screen.getByText(ar.onboarding.welcomeCta));
  expect(mockPush).toHaveBeenCalledWith('/permissions');
});

test('permissions granted → app picker, then baseline', async () => {
  await wrap(<Permissions />);
  await fireEvent.press(screen.getByText(ar.onboarding.permCta));
  await waitFor(() => expect(mockPush).toHaveBeenCalledWith('/pick-apps?next=/baseline'));
});

test('permissions denied → explains and offers retry', async () => {
  await wrap(<Permissions />, new MockUsageSource({ auth: 'denied' }));
  await fireEvent.press(screen.getByText(ar.onboarding.permCta));
  await waitFor(() => expect(screen.getByText(ar.onboarding.permDenied)).toBeTruthy());
  expect(screen.getByText(ar.onboarding.retry)).toBeTruthy();
  expect(mockPush).not.toHaveBeenCalled();
});
