// hoodDaily.ts — which «مخاخ الحومة» puzzle to play today (D-048, spec §3; difficulty curve D-051).
import { daysBetween, fromDateKey } from '../dates';
import type { HoodGrade } from './hood';
import { countIn, dateKey, numberIn, object } from '../history/validation';
import type { DateKey } from '../types';

export const HOOD_EPOCH: DateKey = '2026-11-21';
export const HOOD_EXTRAS_PER_DAY = 2;
const EXTRA_SIZE = 6;
const EXTRA_GRADE: HoodGrade = 'medium';
/** Sunday first (Date#getDay): Mon 5, Tue 6, Wed 6, Thu 7, Fri 6 (relief), Sat 7, Sun 8. */
const SIZE_BY_WEEKDAY = [8, 5, 6, 6, 7, 6, 7] as const;
/** Sunday first (D-051): Mon easy → Sat hard; Fri is the relief day; Sun is big but medium. */
const GRADE_BY_WEEKDAY: readonly HoodGrade[] = ['medium', 'easy', 'gentle', 'medium', 'medium', 'gentle', 'hard'];
/** The first plays ever (D-051): each learning puzzle adds one new kind of step. */
export const HOOD_LESSONS: readonly { size: number; grade: HoodGrade }[] = [
  { size: 5, grade: 'easy' },
  { size: 5, grade: 'gentle' },
  { size: 6, grade: 'oneBlock' },
];

export type HoodKind = 'starter' | 'daily' | 'extra';
export interface HoodSpec {
  kind: HoodKind; number: number; size: number; grade: HoodGrade; seed: number;
  extra?: number;
  /** Learning puzzle 1..HOOD_LESSONS.length, for `starter` only. */
  lesson?: number;
}
export interface HoodSolve { seconds: number; stars: 1 | 2 | 3; hints: number }
export interface HoodDay { date: DateKey; daily: HoodSolve | null; extras: number }
export interface HoodProgress { day: HoodDay; /** puzzles solved, ever */ solved: number }

/** 75 → "1:15" (Western digits in every language, D-029). */
export function formatClock(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** Hours and minutes from `now` until the next local midnight (the next daily puzzle). */
export function untilMidnight(now: Date): { h: number; m: number } {
  const midnight = new Date(now);
  midnight.setHours(24, 0, 0, 0);
  const minutes = Math.max(1, Math.ceil((midnight.getTime() - now.getTime()) / 60_000));
  return { h: Math.floor(minutes / 60), m: minutes % 60 };
}

export function dailyNumber(date: DateKey): number {
  return daysBetween(HOOD_EPOCH, date) + 1;
}

export function dailySize(date: DateKey): number {
  return SIZE_BY_WEEKDAY[fromDateKey(date).getDay()]!;
}

export function dailyGrade(date: DateKey): HoodGrade {
  return GRADE_BY_WEEKDAY[fromDateKey(date).getDay()]!;
}

/** djb2, unsigned: the same text gives the same seed on every phone. */
export function hashSeed(text: string): number {
  let h = 5381;
  for (let i = 0; i < text.length; i++) h = ((h << 5) + h + text.charCodeAt(i)) | 0;
  return h >>> 0;
}

export const emptyHoodDay = (date: DateKey): HoodDay => ({ date, daily: null, extras: 0 });
export const emptyHoodProgress = (date: DateKey): HoodProgress => ({ day: emptyHoodDay(date), solved: 0 });

const dayFor = (p: HoodProgress, date: DateKey): HoodDay => (p.day.date === date ? p.day : emptyHoodDay(date));

/** The next puzzle to offer, or null when today's daily one and its extras are done. */
export function nextHood(p: HoodProgress, date: DateKey): HoodSpec | null {
  const learning = HOOD_LESSONS[p.solved];
  if (learning) {
    const lesson = p.solved + 1;
    const seed = hashSeed(lesson === 1 ? 'hood:starter' : `hood:starter:${lesson}`);
    return { kind: 'starter', number: 0, size: learning.size, grade: learning.grade, seed, lesson };
  }
  const day = dayFor(p, date);
  const number = dailyNumber(date);
  if (!day.daily) return { kind: 'daily', number, size: dailySize(date), grade: dailyGrade(date), seed: hashSeed(`hood:${date}`) };
  if (day.extras >= HOOD_EXTRAS_PER_DAY) return null;
  const extra = day.extras + 1;
  return { kind: 'extra', number, size: EXTRA_SIZE, grade: EXTRA_GRADE, seed: hashSeed(`hood:${date}:extra:${extra}`), extra };
}

export function recordHood(p: HoodProgress, date: DateKey, spec: HoodSpec, solve: HoodSolve): HoodProgress {
  const day = dayFor(p, date);
  const next: HoodDay =
    spec.kind === 'daily' ? { ...day, daily: day.daily ?? solve }
    : spec.kind === 'extra' ? { ...day, extras: Math.min(HOOD_EXTRAS_PER_DAY, day.extras + 1) }
    : day;
  return { day: next, solved: p.solved + 1 };
}

function parseSolve(value: unknown): HoodSolve | null {
  const s = object(value);
  if (!s || !numberIn(s.seconds, 0, 86_400) || !countIn(s.stars, 1, 3) || !countIn(s.hints, 0, 10_000)) return null;
  return { seconds: s.seconds, stars: s.stars as 1 | 2 | 3, hints: s.hints };
}

/** Today's stored day, or a fresh one when the value is broken or from another date (D-031). */
export function parseHoodDay(value: unknown, today: DateKey): HoodDay {
  const d = object(value);
  if (!d || !dateKey(d.date) || d.date !== today || !countIn(d.extras, 0, HOOD_EXTRAS_PER_DAY)) return emptyHoodDay(today);
  return { date: today, daily: d.daily === null ? null : parseSolve(d.daily), extras: d.extras };
}
