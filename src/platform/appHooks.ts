import type { AppHooks } from '../state/AppProvider';
import { createNudgeScheduler } from './nudgeScheduler';

/** Platform work done after each refresh: reminders (D-059). The widget and mood icon join here (D-060). */
export function createAppHooks(): AppHooks {
  const nudges = createNudgeScheduler();
  return { scheduleNudges: (list) => nudges.schedule(list) };
}
