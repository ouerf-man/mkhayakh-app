import { fill, pickVariant } from '../copy/copy';
import { addDays, fromDateKey, toDateKey } from '../dates';

export type NudgeKind = 'checkin' | 'comeback' | 'lastCall';
export interface Nudge { id: string; kind: NudgeKind; fireAt: Date; body: string; url: string }
export interface NudgeCopy { checkin: readonly string[]; comeback: readonly string[]; lastCall: readonly string[] }

/** Nudges fire only in this window (D-059). */
export const WINDOW = { start: 9 * 60, end: 21 * 60 + 30 } as const;
const DEFAULT_MINUTE = 19 * 60;
/** The daily evening notification fires at 21:00 (D-017): a reminder due 20:30–21:30 moves to 20:30 instead. */
const BEFORE_EVENING = 20 * 60 + 30;

/** Usual first-open time (minutes after midnight): median of the last 7, 19:00 until there are 3. */
export function usualMinute(firstOpens: readonly Date[]): number {
  const last = firstOpens.slice(-7).map((d) => d.getHours() * 60 + d.getMinutes()).sort((a, b) => a - b);
  if (last.length < 3) return DEFAULT_MINUTE;
  const mid = last.length % 2 ? last[(last.length - 1) / 2]! : Math.round((last[last.length / 2 - 1]! + last[last.length / 2]!) / 2);
  return Math.min(WINDOW.end, Math.max(WINDOW.start, mid));
}

const LADDER: { day: number; kind: NudgeKind }[] = [
  { day: 1, kind: 'checkin' }, { day: 2, kind: 'comeback' }, { day: 3, kind: 'comeback' }, { day: 4, kind: 'lastCall' },
];

/**
 * Reminders for the days after this open (D-059): check-in tomorrow, comeback on days 2–3, one last call
 * on day 4, then silence. Every open cancels and replans, so a user who comes back is never pinged that day.
 */
export function planNudges(o: { now: Date; opens: readonly Date[]; on: boolean; copy: NudgeCopy }): Nudge[] {
  if (!o.on) return [];
  const today = toDateKey(o.now);
  const minute = Math.min(usualMinute(o.opens), BEFORE_EVENING);
  return LADDER.map(({ day, kind }) => {
    const date = addDays(today, day);
    const fireAt = fromDateKey(date);
    fireAt.setHours(Math.floor(minute / 60), minute % 60, 0, 0);
    const body = fill(pickVariant(o.copy[kind], `${date}:nudge:${kind}`), { days: day });
    return { id: `nudge.${kind}.${day}`, kind, fireAt, body, url: '/' };
  });
}
