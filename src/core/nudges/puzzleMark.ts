import type { KeyValueStore } from '../history/store';
import type { DateKey } from '../types';

const KEY = 'nudge.puzzleAt';

/** The tracked minute where today's low-HP puzzle alert was placed (D-059). */
export interface PuzzleMark { date: DateKey; minute: number }

export function readPuzzleMark(kv: KeyValueStore): PuzzleMark | null {
  try {
    const v = JSON.parse(kv.getString(KEY) ?? 'null') as Partial<PuzzleMark> | null;
    return v && typeof v.date === 'string' && typeof v.minute === 'number' ? { date: v.date, minute: v.minute } : null;
  } catch { return null; }
}

/**
 * At most one puzzle alert a day: once today's placed minute is reached, it has fired (or was due), so a heal
 * that pushes the low-HP point later must not place a second one. iOS has no "sent today" flag like Android.
 * Returns the minute to place now and saves it.
 */
export function placePuzzleMinute(kv: KeyValueStore, o: { today: DateKey; totalMinutes: number; next: number | null }): number | null {
  const mark = readPuzzleMark(kv);
  if (mark && mark.date === o.today && o.totalMinutes >= mark.minute) return null;
  if (o.next !== null) kv.set(KEY, JSON.stringify({ date: o.today, minute: o.next } satisfies PuzzleMark));
  return o.next;
}
