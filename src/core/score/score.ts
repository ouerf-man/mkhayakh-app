import { healPoints } from '../heal/heal';
import type { DailyUsage, HealLog, Mood, ShieldTaps } from '../types';

/** Extra-time taps after the daily allowance cost this much each (D-043). */
export const LATE_EXTRA_COST = 10;

/**
 * `freeExtras`: the user's daily «5 دقايق زادة» allowance; taps beyond it cost LATE_EXTRA_COST.
 * Only one «نرجع» pays per block (the first shield and one after each extra), so repeated
 * opens of a blocked app can't farm HP (D-043).
 */
export function computeHp(usage: DailyUsage, taps: ShieldTaps, limitMinutes: number | null, heal?: HealLog, freeExtras = 3): number {
  let hp = 100;
  hp -= 0.25 * usage.totalMinutes;
  hp -= 0.25 * usage.nightMinutes;
  if (usage.longestSessionMin !== undefined && usage.longestSessionMin > 30) hp -= 5;
  if (usage.opens !== undefined) hp -= 0.5 * Math.max(0, usage.opens - 10);
  // Only legacy records can lack a limit.
  if (limitMinutes !== null && usage.totalMinutes <= limitMinutes) hp += 10;
  hp += 2 * Math.min(taps.back, taps.extra + 1);
  hp -= 5 * Math.min(taps.extra, freeExtras) + LATE_EXTRA_COST * Math.max(0, taps.extra - freeExtras);
  hp += healPoints(heal);
  return Math.min(100, Math.max(0, Math.round(hp)));
}

export function moodFor(hp: number): Mood {
  if (hp >= 80) return 'happy';
  if (hp >= 60) return 'ok';
  if (hp >= 40) return 'tired';
  if (hp >= 20) return 'rotting';
  return 'yogurt';
}
