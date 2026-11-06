import { fromDateKey, toDateKey } from '../dates';
import { HEAL, emptyHeal } from '../heal/heal';
import type { DailyUsage, DayRecord, HealLog } from '../types';

export const object = (value: unknown): Record<string, unknown> | null =>
  value !== null && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : null;
export const numberIn = (value: unknown, min: number, max: number): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max;
export const countIn = (value: unknown, min: number, max: number): value is number => numberIn(value, min, max) && Number.isInteger(value);
export const dateKey = (value: unknown): value is string =>
  typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && toDateKey(fromDateKey(value)) === value;
export function parse(raw: string | undefined): unknown {
  try { return raw === undefined ? undefined : JSON.parse(raw); } catch { return undefined; }
}
export function validUsage(value: unknown, date: string): value is DailyUsage {
  const u = object(value);
  if (!u || u.date !== date || !dateKey(date) || !numberIn(u.totalMinutes, 0, 1440) || !numberIn(u.nightMinutes, 0, u.totalMinutes)) return false;
  if (u.minutesByApp !== undefined && (!object(u.minutesByApp) || !Object.values(u.minutesByApp as object).every(n => numberIn(n, 0, u.totalMinutes as number)))) return false;
  if (u.longestSessionMin !== undefined && !numberIn(u.longestSessionMin, 0, u.totalMinutes)) return false;
  return u.opens === undefined || countIn(u.opens, 0, Number.MAX_SAFE_INTEGER);
}
export function safeHeal(value: unknown): HealLog {
  const log = object(value);
  if (!log) return emptyHeal();
  return { games: countIn(log.games, 0, HEAL.maxGames) ? log.games : 0, breaks: countIn(log.breaks, 0, HEAL.maxBreaks) ? log.breaks : 0 };
}
export function validDay(value: unknown, date: string): value is DayRecord {
  const r = object(value); const taps = object(r?.taps);
  return !!r && validUsage(r.usage, date) && !!taps && countIn(taps.back, 0, Number.MAX_SAFE_INTEGER) && countIn(taps.extra, 0, Number.MAX_SAFE_INTEGER)
    && numberIn(r.hp, 0, 100) && (r.limitMinutes === null || countIn(r.limitMinutes, 5, 600));
}
