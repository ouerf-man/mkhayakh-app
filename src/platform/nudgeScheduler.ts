import * as Notifications from 'expo-notifications';
import { AndroidImportance, SchedulableTriggerInputTypes } from 'expo-notifications';
import { copy } from '../core/copy';
import type { Nudge } from '../core/nudges/plan';
import { platformEnv } from './env';

export interface NudgeScheduler { schedule(list: readonly Nudge[]): Promise<void> }

const PREFIX = 'nudge.';
const CHANNEL = 'mk.nudges';

type Api = Pick<typeof Notifications,
  'getAllScheduledNotificationsAsync' | 'cancelScheduledNotificationAsync' | 'scheduleNotificationAsync' | 'setNotificationChannelAsync'>;

/**
 * Local reminders (D-059): every app open cancels our pending `nudge.*` notifications and schedules the new list.
 * Failures are swallowed: reminders are optional (D-019), the app keeps working without them.
 */
export function createNudgeScheduler(
  env: { isIosDevice: boolean; isAndroid?: boolean } = platformEnv(),
  api: Api = Notifications,
): NudgeScheduler {
  let channelReady = false;
  let pending = Promise.resolve();
  const run = async (list: readonly Nudge[]) => {
    if (!env.isIosDevice && !env.isAndroid) return;
    try {
      if (env.isAndroid && !channelReady) {
        await api.setNotificationChannelAsync(CHANNEL, { name: copy.settings.nudges, importance: AndroidImportance.DEFAULT });
        channelReady = true;
      }
      const scheduled = await api.getAllScheduledNotificationsAsync();
      for (const n of scheduled) if (n.identifier.startsWith(PREFIX)) await api.cancelScheduledNotificationAsync(n.identifier);
      const now = Date.now();
      for (const n of list) {
        if (n.fireAt.getTime() <= now) continue;
        await api.scheduleNotificationAsync({
          identifier: n.id,
          content: { title: copy.appName, body: n.body, data: { url: n.url } },
          trigger: { type: SchedulableTriggerInputTypes.DATE, date: n.fireAt, ...(env.isAndroid ? { channelId: CHANNEL } : {}) },
        });
      }
    } catch { /* reminders are optional */ }
  };
  return {
    schedule(list) {
      // One at a time, so two quick refreshes can't interleave cancel and schedule.
      pending = pending.then(() => run(list));
      return pending;
    },
  };
}
