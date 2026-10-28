import { daysBetween, fromDateKey } from '../dates';
import { moodFor } from '../score/score';
import type { DateKey, HistoryMap, Mood } from '../types';

export type CalendarCell =
  | { kind: 'blank' }
  | { kind: 'day'; date: DateKey; day: number; hp: number | null; mood: Mood | null; isToday: boolean; isFuture: boolean };

/** Monday-first month grid (spec §8). */
export function buildMonthCells(month: string, history: HistoryMap, today: DateKey): CalendarCell[] {
  const first = fromDateKey(`${month}-01`);
  const blanks = (first.getDay() + 6) % 7; // Monday = 0
  const daysInMonth = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const cells: CalendarCell[] = Array.from({ length: blanks }, () => ({ kind: 'blank' as const }));
  for (let day = 1; day <= daysInMonth; day++) {
    const date = `${month}-${String(day).padStart(2, '0')}`;
    const r = history[date];
    const offset = daysBetween(today, date);
    cells.push({
      kind: 'day', date, day,
      hp: r ? r.hp : null,
      mood: r ? moodFor(r.hp) : null,
      isToday: offset === 0,
      isFuture: offset > 0,
    });
  }
  return cells;
}
