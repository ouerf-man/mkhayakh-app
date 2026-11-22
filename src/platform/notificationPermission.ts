import { getPermissionsAsync, IosAuthorizationStatus, requestPermissionsAsync, type NotificationPermissionsStatus } from 'expo-notifications';
import { platformEnv } from './env';

function allowed(result: NotificationPermissionsStatus): boolean {
  const status = result.ios?.status;
  return result.granted || (status !== undefined && (status === IosAuthorizationStatus?.PROVISIONAL
    || status === IosAuthorizationStatus?.EPHEMERAL));
}

/** Separate from Family Controls (D-019). Undefined means skipped/unavailable, not an OS denial. */
export async function requestNotificationPermission(env: { isIosDevice: boolean; isAndroid?: boolean } = platformEnv()): Promise<boolean | undefined> {
  if (!env.isIosDevice && !env.isAndroid) return;
  try {
    return allowed(await requestPermissionsAsync({ ios: { allowAlert: true, allowBadge: true, allowSound: true } }));
  } catch { return; } // Tracking and onboarding remain available.
}

/** Read-only check on Settings entry/foreground; never prompts in the background. */
export async function notificationPermissionStatus(env: { isIosDevice: boolean; isAndroid?: boolean } = platformEnv()): Promise<boolean | undefined> {
  if (!env.isIosDevice && !env.isAndroid) return;
  try { return allowed(await getPermissionsAsync()); } catch { return; }
}
