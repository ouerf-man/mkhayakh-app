import { addDays } from '../core/dates';
import { moodIconFor } from '../core/icon/moodIcon';
import type { AppHooks } from '../state/AppProvider';
import { applyMoodIcon } from './appIcon';
import { platformEnv } from './env';

/** Platform work after each refresh: the opt-in mood icon (D-060). */
export function createAppHooks(env = platformEnv()): AppHooks {
  return {
    async afterRefresh({ today, settings, history }) {
      if (env.isIosDevice) await applyMoodIcon(settings.moodIcon ? moodIconFor(history[addDays(today, -1)]?.hp) : null);
    },
  };
}
