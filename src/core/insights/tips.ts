import { addDays } from '../dates';
import { isLowHp } from '../heal/heal';
import type { DateKey, DayRecord, HealLog, HistoryMap, Settings } from '../types';
import { streaks } from './insights';

export type TipId = 'heal' | 'night' | 'extras' | 'longSession' | 'opens' | 'streak' | 'steady';

/**
 * Fixed rules over the last 7 days, computed on the phone (D-052). Ordered by priority:
 * the day view shows one tip, the all view up to two and never `heal` (it is about today only).
 * `longSession` and `opens` need Android fields, so they never match on iOS.
 */
export function tips(o: { history: HistoryMap; today: DateKey; settings: Settings; healToday: HealLog }, scope: 'day' | 'all'): TipId[] {
  const week = [0, 1, 2, 3, 4, 5, 6].map((i) => o.history[addDays(o.today, -i)]).filter((r): r is DayRecord => r !== undefined);
  const days = (f: (r: DayRecord) => boolean) => week.filter(f).length;
  const total = week.reduce((a, r) => a + r.usage.totalMinutes, 0);
  const night = week.reduce((a, r) => a + r.usage.nightMinutes, 0);
  const today = o.history[o.today];
  const ids: TipId[] = [];
  if (scope === 'day' && today && isLowHp(today.hp, o.healToday)) ids.push('heal');
  if (total >= 30 && night / total >= 0.25) ids.push('night');
  if (o.settings.extraTapsPerDay > 0 && days((r) => r.taps.extra >= 2) >= 3) ids.push('extras');
  if (days((r) => (r.usage.longestSessionMin ?? 0) > 30) >= 3) ids.push('longSession');
  if (days((r) => (r.usage.opens ?? 0) > 20) >= 3) ids.push('opens');
  if ((streaks(o.history, o.today)?.current ?? 0) >= 3) ids.push('streak');
  if (ids.length === 0) ids.push('steady');
  return ids.slice(0, scope === 'day' ? 1 : 2);
}
