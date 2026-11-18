import { healPoints } from '../heal/heal';
import type { DailyUsage, HealLog, Mood, ShieldTaps } from '../types';

export function computeHp(usage: DailyUsage, taps: ShieldTaps, limitMinutes: number | null, heal?: HealLog): number {
  let hp = 100;
  hp -= 0.25 * usage.totalMinutes;
  hp -= 0.25 * usage.nightMinutes;
  if (usage.longestSessionMin !== undefined && usage.longestSessionMin > 30) hp -= 5;
  if (usage.opens !== undefined) hp -= 0.5 * Math.max(0, usage.opens - 10);
  // Only legacy records can lack a limit.
  if (limitMinutes !== null && usage.totalMinutes <= limitMinutes) hp += 10;
  hp += 2 * taps.back;
  hp -= 5 * taps.extra;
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
