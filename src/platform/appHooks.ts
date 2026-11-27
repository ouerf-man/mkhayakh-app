import { copy, getLanguage, isRtl } from '../core/copy';
import { addDays } from '../core/dates';
import { moodIconFor } from '../core/icon/moodIcon';
import { widgetPayload } from '../core/widget/table';
import type { AppHooks } from '../state/AppProvider';
import { applyMoodIcon } from './appIcon';
import { createBrainSurface } from './brainSurface';
import { platformEnv } from './env';
import { createNudgeScheduler } from './nudgeScheduler';

/** Platform work after each refresh: reminders (D-059), the brain widget and the opt-in mood icon (D-060), the camera bar (D-064). */
export function createAppHooks(env = platformEnv()): AppHooks {
  const nudges = createNudgeScheduler(env);
  // Dev build on the iOS simulator: mock usage, but the widget and Live Activity still draw (D-064 checks).
  const widget = createBrainSurface({ ...env, isIosSimDev: env.isDev && !env.isIosDevice && !env.isAndroid });
  return {
    scheduleNudges: (list) => nudges.schedule(list),
    async afterRefresh({ today, settings, history, heal }) {
      widget.publish(widgetPayload({ today, settings, todayRecord: history[today] ?? null, heal, text: { hp: copy.hp, ...copy.widget }, liveText: copy.live, rtl: isRtl(getLanguage()) }),
        { date: today, minutes: history[today]?.usage.totalMinutes ?? 0 });
      if (env.isIosDevice) await applyMoodIcon(settings.moodIcon ? moodIconFor(history[addDays(today, -1)]?.hp) : null);
    },
  };
}
