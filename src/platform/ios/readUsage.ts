import type { DailyUsage, DateKey, ShieldTaps } from '../../core/types';

export type Getter = (key: string) => number | undefined;

/** Reads the per-day counters written by the extension MkCounters.swift files. */
export function readDailyUsage(get: Getter, date: DateKey, isToday = false): DailyUsage | null {
  const total = get(`mk.min.${date}`);
  if (total === undefined && !isToday) return null;
  const totalMinutes = total ?? 0;
  const night = (get(`mk.nighta.${date}`) ?? 0) + (get(`mk.nightb.${date}`) ?? 0);
  return { date, totalMinutes, nightMinutes: Math.min(night, totalMinutes) };
}

export function readShieldTaps(get: Getter, date: DateKey): ShieldTaps {
  return { back: get(`mk.back.${date}`) ?? 0, extra: get(`mk.extra.${date}`) ?? 0 };
}
