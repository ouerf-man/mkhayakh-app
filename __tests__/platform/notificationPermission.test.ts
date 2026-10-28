import * as Notifications from 'expo-notifications';
import { requestNotificationPermission } from '@/src/platform/notificationPermission';

jest.mock('expo-notifications', () => ({ requestPermissionsAsync: jest.fn(async () => ({ granted: true })) }));

beforeEach(() => jest.clearAllMocks());

test('simulator mock flow does not request OS notification access', async () => {
  await requestNotificationPermission({ isIosDevice: false });
  expect(Notifications.requestPermissionsAsync).not.toHaveBeenCalled();
});
test('real iPhone asks for alerts after app picking', async () => {
  await requestNotificationPermission({ isIosDevice: true });
  expect(Notifications.requestPermissionsAsync).toHaveBeenCalledWith({ ios: { allowAlert: true, allowBadge: true, allowSound: true } });
});
test('OS denial or permission failure does not block baseline onboarding', async () => {
  jest.mocked(Notifications.requestPermissionsAsync).mockRejectedValueOnce(new Error('permission unavailable'));
  await expect(requestNotificationPermission({ isIosDevice: true })).resolves.toBeUndefined();
});
