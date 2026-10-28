import type { DailyUsage, DateKey, ShieldTaps } from '../../core/types';

export type Getter = (key: string) => number | undefined;

/** Reads the per-day counters written by the extension MkCounters.swift files. */
export function readDailyUsage(get: Getter, date: DateKey): DailyUsage {
  const totalMinutes = get(`mk.min.${date}`) ?? 0;
  const night = (get(`mk.nighta.${date}`) ?? 0) + (get(`mk.nightb.${date}`) ?? 0);
  return { date, totalMinutes, nightMinutes: Math.min(night, totalMinutes) };
}

export function readShieldTaps(get: Getter, date: DateKey): ShieldTaps {
  return { back: get(`mk.back.${date}`) ?? 0, extra: get(`mk.extra.${date}`) ?? 0 };
}
