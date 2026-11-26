import { addDays } from '../core/dates';
import { moodIconFor } from '../core/icon/moodIcon';
import type { AppHooks } from '../state/AppProvider';
import { applyMoodIcon } from './appIcon';
import { platformEnv } from './env';
import { createNudgeScheduler } from './nudgeScheduler';

/** Platform work after each refresh: reminders (D-059) and the opt-in mood icon (D-060). */
export function createAppHooks(env = platformEnv()): AppHooks {
  const nudges = createNudgeScheduler(env);
  return {
    scheduleNudges: (list) => nudges.schedule(list),
    async afterRefresh({ today, settings, history }) {
      if (env.isIosDevice) await applyMoodIcon(settings.moodIcon ? moodIconFor(history[addDays(today, -1)]?.hp) : null);
    },
  };
}
