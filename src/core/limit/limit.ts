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

export function clampLimit(minutes: number): number {
  return Math.min(MAX_LIMIT, Math.max(MIN_LIMIT, minutes));
}

export function taperStep(limit: number): number {
  if (limit <= LIMIT_FLOOR) return limit;
  return Math.max(LIMIT_FLOOR, roundTo5(limit * TAPER));
}

export function isInBaseline(s: Settings, date: DateKey): boolean {
  return s.onboardedAt !== null && s.baselineEndsOn !== null && s.onboardedAt <= date && date < s.baselineEndsOn;
}

export function baselineDay(s: Settings, date: DateKey): number {
  if (!s.onboardedAt) return 1;
  return Math.min(7, Math.max(1, daysBetween(s.onboardedAt, date) + 1));
}

/** Null means the review is not due. A due review without a lower suggestion is skipped. */
export function evaluateLimitReview(s: Settings, history: HistoryMap, date: DateKey): { suggested: number | null } | null {
  const { onboardedAt, baselineEndsOn, limitMinutes } = s;
  if (s.limitReviewDone || !onboardedAt || !baselineEndsOn || date < baselineEndsOn || limitMinutes === null) return null;
  let days = 0;
  let minutes = 0;
  for (let d = onboardedAt; d < baselineEndsOn; d = addDays(d, 1)) {
    const record = history[d];
    if (!record) continue;
    days++;
    minutes += record.usage.totalMinutes;
  }
  if (days < 3) return { suggested: null };
  const suggested = Math.max(LIMIT_FLOOR, roundTo5(Math.min(limitMinutes, minutes / days) * TAPER));
  return { suggested: suggested < limitMinutes ? suggested : null };
}

export function answerLimitReview(s: Settings, history: HistoryMap, date: DateKey, accept: boolean): Settings {
  const suggestion = evaluateLimitReview(s, history, date)?.suggested;
  if (suggestion == null) return s;
  if (!accept) return { ...s, limitReviewDone: true, limitSetOn: date };
  // D-040: today keeps the limit it started with; the new one begins tomorrow and the taper counts from then.
  const from = addDays(date, 1);
  return { ...s, limitReviewDone: true, limitSetOn: from, pendingLimit: { minutes: suggestion, from } };
}

function applyPendingLimit(s: Settings, date: DateKey): Settings {
  const p = s.pendingLimit;
  if (!p || date < p.from) return s;
  return { ...s, limitMinutes: p.minutes, limitIsOverride: false, pendingLimit: null };
}

export function resolveLimit(settings: Settings, date: DateKey): Settings {
  const s = applyPendingLimit(settings, date);
  if (!s.limitReviewDone || s.limitMinutes === null || !s.limitSetOn) return s;
  const steps = Math.floor(daysBetween(s.limitSetOn, date) / 7);
  if (steps <= 0) return s;
  let limit = s.limitMinutes;
  for (let i = 0; i < steps && limit > LIMIT_FLOOR; i++) limit = taperStep(limit);
  return { ...s, limitMinutes: limit, limitSetOn: addDays(s.limitSetOn, 7 * steps) };
}

export function overrideLimit(s: Settings, delta: number, date: DateKey): Settings {
  if (s.limitMinutes === null) return s;
  // A manual change while a suggestion waits starts from the accepted value and applies now.
  const limitMinutes = clampLimit((s.pendingLimit?.minutes ?? s.limitMinutes) + delta);
  return { ...s, limitMinutes, limitIsOverride: true, limitSetOn: date, pendingLimit: null };
}

export function nextTaperPreview(limit: number | null): number | null {
  return limit === null ? null : taperStep(limit);
}
