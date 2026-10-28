import * as Notifications from 'expo-notifications';
import { platformEnv } from './env';

/** Notification authorization is separate from Family Controls (D-019). */
export async function requestNotificationPermission(env: { isIosDevice: boolean } = platformEnv()): Promise<void> {
  if (!env.isIosDevice) return;
  try {
    await Notifications.requestPermissionsAsync({ ios: { allowAlert: true, allowBadge: true, allowSound: true } });
  } catch {
    // Tracking and baseline onboarding remain available without notifications.
  }
}
