import * as Notifications from 'expo-notifications';
import { notificationPermissionStatus, requestNotificationPermission } from '@/src/platform/notificationPermission';

jest.mock('expo-notifications', () => ({ requestPermissionsAsync: jest.fn(async () => ({ granted: true })), getPermissionsAsync: jest.fn(async () => ({ granted: true })), IosAuthorizationStatus: { PROVISIONAL: 3, EPHEMERAL: 4 } }));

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

test('explicit OS denial is reported separately from an API failure', async () => {
  jest.mocked(Notifications.requestPermissionsAsync).mockResolvedValueOnce({ granted: false } as never);
  await expect(requestNotificationPermission({ isIosDevice: true })).resolves.toBe(false);
});

test('foreground status reads do not prompt and notice revocation', async () => {
  jest.mocked(Notifications.getPermissionsAsync).mockResolvedValueOnce({ granted: false } as never);
  await expect(notificationPermissionStatus({ isIosDevice: true })).resolves.toBe(false);
  expect(Notifications.requestPermissionsAsync).not.toHaveBeenCalled();
});
test('provisional notification authorization remains usable', async () => {
  jest.mocked(Notifications.getPermissionsAsync).mockResolvedValueOnce({ granted: false, ios: { status: 3 } } as never);
  await expect(notificationPermissionStatus({ isIosDevice: true })).resolves.toBe(true);
});

test('Android asks too (POST_NOTIFICATIONS on Android 13+)', async () => {
  await expect(requestNotificationPermission({ isIosDevice: false, isAndroid: true })).resolves.toBe(true);
  expect(Notifications.requestPermissionsAsync).toHaveBeenCalledTimes(1);
});
test('Android status read does not prompt', async () => {
  await expect(notificationPermissionStatus({ isIosDevice: false, isAndroid: true })).resolves.toBe(true);
  expect(Notifications.requestPermissionsAsync).not.toHaveBeenCalled();
});
