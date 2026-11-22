import { healPoints } from '../heal/heal';
import type { DailyUsage, HealLog, Mood, ShieldTaps } from '../types';

/** Extra-time taps after the daily allowance cost this much each (D-043). */
export const LATE_EXTRA_COST = 10;

export type HpPartKey = 'minutes' | 'night' | 'longSession' | 'opens' | 'underLimit' | 'back' | 'extra' | 'heal';
export interface HpPart { key: HpPartKey; points: number; count?: number }
export type ReceiptKey = HpPartKey | 'capTop' | 'capBottom';
export interface ReceiptLine { key: ReceiptKey; points: number; count?: number }

/**
 * The signed parts of the day's HP, before rounding and clamping (D-010, D-052).
 * `freeExtras`: the user's daily «دقايق أخرين» allowance; taps beyond it cost LATE_EXTRA_COST.
 * Only one «نرجع» pays per block (the first shield and one after each extra), so repeated
 * opens of a blocked app can't farm HP (D-043).
 */
export function hpParts(usage: DailyUsage, taps: ShieldTaps, limitMinutes: number | null, heal?: HealLog, freeExtras = 3): HpPart[] {
  const parts: HpPart[] = [
    { key: 'minutes', points: -0.25 * usage.totalMinutes, count: usage.totalMinutes },
    { key: 'night', points: -0.25 * usage.nightMinutes, count: usage.nightMinutes },
  ];
  if (usage.longestSessionMin !== undefined && usage.longestSessionMin > 30) parts.push({ key: 'longSession', points: -5, count: usage.longestSessionMin });
  if (usage.opens !== undefined) parts.push({ key: 'opens', points: -0.5 * Math.max(0, usage.opens - 10), count: usage.opens });
  // Only legacy records can lack a limit.
  if (limitMinutes !== null && usage.totalMinutes <= limitMinutes) parts.push({ key: 'underLimit', points: 10 });
  const paid = Math.min(taps.back, taps.extra + 1);
  parts.push({ key: 'back', points: 2 * paid, count: paid });
  parts.push({ key: 'extra', points: -(5 * Math.min(taps.extra, freeExtras) + LATE_EXTRA_COST * Math.max(0, taps.extra - freeExtras)), count: taps.extra });
  parts.push({ key: 'heal', points: healPoints(heal) });
  return parts;
}

export function computeHp(usage: DailyUsage, taps: ShieldTaps, limitMinutes: number | null, heal?: HealLog, freeExtras = 3): number {
  const raw = 100 + hpParts(usage, taps, limitMinutes, heal, freeExtras).reduce((a, p) => a + p.points, 0);
  return Math.min(100, Math.max(0, Math.round(raw)));
}

/** Whole-number lines for the stats receipt that always add up to `hp − 100`: a cap line, or the minutes line absorbs rounding. */
export function hpReceipt(parts: HpPart[], hp: number): ReceiptLine[] {
  const lines: ReceiptLine[] = parts.filter((p) => p.points !== 0).map((p) => ({ ...p, points: Math.round(p.points) }));
  const raw = 100 + parts.reduce((a, p) => a + p.points, 0);
  const gap = hp - 100 - lines.reduce((a, l) => a + l.points, 0);
  if (gap === 0) return lines;
  if (raw > 100) return [...lines, { key: 'capTop', points: gap }];
  if (raw < 0) return [...lines, { key: 'capBottom', points: gap }];
  const fix = lines.find((l) => l.key === 'minutes') ?? lines[lines.length - 1];
  if (fix) fix.points += gap;
  return lines;
}

export function moodFor(hp: number): Mood {
  if (hp >= 80) return 'happy';
  if (hp >= 60) return 'ok';
  if (hp >= 40) return 'tired';
  if (hp >= 20) return 'rotting';
  return 'yogurt';
}
