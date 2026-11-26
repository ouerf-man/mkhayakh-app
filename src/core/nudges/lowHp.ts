import { computeHp } from '../score/score';
import type { DailyUsage, HealLog, ShieldTaps } from '../types';

export const LOW_HP = 40;

/**
 * The tracked-minutes step where today's HP would first drop below `below` (D-059 puzzle nudge).
 * Night minutes, taps and healing stay as they are now. Null if HP is already low or never gets there.
 */
export function lowHpMinute(o: {
  usage: DailyUsage; taps: ShieldTaps; limitMinutes: number | null; heal?: HealLog; freeExtras?: number;
  step?: number; max?: number; below?: number;
}): number | null {
  const { usage, taps, limitMinutes, heal, freeExtras = 3, step = 5, max = 600, below = LOW_HP } = o;
  const hpAt = (m: number) => computeHp({ ...usage, totalMinutes: m }, taps, limitMinutes, heal, freeExtras);
  if (hpAt(usage.totalMinutes) < below) return null;
  for (let m = (Math.floor(usage.totalMinutes / step) + 1) * step; m <= max; m += step) {
    if (hpAt(m) < below) return m;
  }
  return null;
}
