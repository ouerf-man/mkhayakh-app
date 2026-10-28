import { addDays, daysBetween } from '../dates';
import type { DateKey, HistoryMap, Settings } from '../types';

export const LIMIT_FLOOR = 30;
export const DEFAULT_LIMIT = 60;
export const MIN_LIMIT = 5;
export const MAX_LIMIT = 600;
const TAPER = 0.85;

export function roundTo5(x: number): number {
  return Math.max(MIN_LIMIT, 5 * Math.round(x / 5));
}

export function startLimit(baselineMinutes: number[]): number {
  if (baselineMinutes.length === 0) return DEFAULT_LIMIT;
  return roundTo5(baselineMinutes.reduce((a, b) => a + b, 0) / baselineMinutes.length);
}

export function taperStep(limit: number): number {
  if (limit <= LIMIT_FLOOR) return limit;
  return Math.max(LIMIT_FLOOR, roundTo5(limit * TAPER));
}

export function isInBaseline(s: Settings, date: DateKey): boolean {
  return s.baselineEndsOn !== null && daysBetween(date, s.baselineEndsOn) > 0;
}

export function baselineDay(s: Settings, date: DateKey): number {
  if (!s.onboardedAt) return 1;
  return Math.min(7, Math.max(1, daysBetween(s.onboardedAt, date) + 1));
}

export function resolveLimit(s: Settings, history: HistoryMap, date: DateKey): Settings {
  if (!s.onboardedAt || !s.baselineEndsOn || isInBaseline(s, date)) return s;
  let next = s;
  if (next.limitMinutes === null) {
    const minutes: number[] = [];
    for (let d = s.onboardedAt; daysBetween(d, s.baselineEndsOn) > 0; d = addDays(d, 1)) {
      const r = history[d];
      if (r) minutes.push(r.usage.totalMinutes);
    }
    next = { ...next, limitMinutes: startLimit(minutes), limitSetOn: s.baselineEndsOn, limitIsOverride: false };
  }
  const steps = Math.floor(daysBetween(next.limitSetOn!, date) / 7);
  if (steps <= 0) return next;
  let limit = next.limitMinutes!;
  for (let i = 0; i < steps; i++) limit = taperStep(limit);
  return { ...next, limitMinutes: limit, limitSetOn: addDays(next.limitSetOn!, 7 * steps) };
}

export function overrideLimit(s: Settings, delta: number, date: DateKey): Settings {
  if (s.limitMinutes === null) return s;
  const limitMinutes = Math.min(MAX_LIMIT, Math.max(MIN_LIMIT, s.limitMinutes + delta));
  return { ...s, limitMinutes, limitIsOverride: true, limitSetOn: date };
}

export function nextTaperPreview(limit: number | null): number | null {
  return limit === null ? null : taperStep(limit);
}
