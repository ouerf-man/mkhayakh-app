import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import * as RNDA from 'react-native-device-activity';
import Spike from '@/app/dev/spike';
import { platformEnv } from '@/src/platform/env';
import { requestNotificationPermission } from '@/src/platform/notificationPermission';

jest.mock('expo-router', () => ({ Redirect: () => null }));
jest.mock('@/src/platform/env', () => ({ platformEnv: jest.fn() }));
jest.mock('@/src/platform/notificationPermission', () => ({ requestNotificationPermission: jest.fn() }));
jest.mock('react-native-device-activity', () => ({
  DeviceActivitySelectionView: () => null,
  getFamilyActivitySelectionId: jest.fn(),
  activitySelectionMetadata: jest.fn(() => ({ applicationCount: 2, categoryCount: 0 })),
  requestAuthorization: jest.fn(),
  getAuthorizationStatus: jest.fn(() => 2),
  configureActions: jest.fn(),
  startMonitoring: jest.fn(),
  getActivities: jest.fn(() => ['spikeday']),
}));

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(platformEnv).mockReturnValue({ isDev: true, isIosDevice: true });
  jest.mocked(RNDA.getFamilyActivitySelectionId).mockReturnValue('selection');
});

test.each([
  { isDev: false, isIosDevice: true },
  { isDev: true, isIosDevice: false },
])('does not expose the spike outside a development iPhone build (%j)', async (env) => {
  jest.mocked(platformEnv).mockReturnValue(env);
  await render(<Spike />);
  expect(screen.queryByText('1 authorize')).toBeNull();
  expect(RNDA.getFamilyActivitySelectionId).not.toHaveBeenCalled();
});

test('requests the separate notification permission and configures the 120 real threshold events', async () => {
  jest.mocked(requestNotificationPermission).mockResolvedValue(true);
  await render(<Spike />);
  await fireEvent.press(screen.getByText('1 authorize'));
  await waitFor(() => expect(requestNotificationPermission).toHaveBeenCalledTimes(1));
  expect(RNDA.requestAuthorization).toHaveBeenCalledWith('individual');
  await fireEvent.press(screen.getByText('3 start 120-event monitor (1-min steps)'));
  await waitFor(() => expect(RNDA.startMonitoring).toHaveBeenCalledTimes(1));
  const [name, schedule, events] = jest.mocked(RNDA.startMonitoring).mock.calls[0]!;
  expect(name).toBe('spikeday');
  expect(schedule.repeats).toBe(true);
  expect(events).toHaveLength(120);
  expect(events[0]).toEqual({ eventName: 'm1', familyActivitySelection: 'selection', threshold: { hour: 0, minute: 1 }, includesPastActivity: true });
  expect(events[119]).toMatchObject({ eventName: 'm120', threshold: { hour: 2, minute: 0 } });
  expect(RNDA.configureActions).toHaveBeenCalledWith(expect.objectContaining({ activityName: 'spikeday', eventName: 'm2' }));
});
