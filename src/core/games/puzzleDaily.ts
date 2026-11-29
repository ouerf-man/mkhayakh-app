// puzzleDaily.ts — what daily logic puzzle to play today, shared by «مخاخ الحومة» (D-048, D-051) and «تاي ولا قهوة» (D-067).
import { daysBetween, fromDateKey } from '../dates';
import { countIn, dateKey, numberIn, object } from '../history/validation';
import type { DateKey } from '../types';
import type { HoodGrade } from './hood';

/** Both puzzles grade with the same names (D-051); each game defines what they mean in steps. */
export type PuzzleGrade = HoodGrade;
export type PuzzleKind = 'starter' | 'daily' | 'extra';
export interface PuzzleSpec {
  kind: PuzzleKind; number: number; size: number; grade: PuzzleGrade; seed: number;
  extra?: number;
  /** The day a `daily` or `extra` puzzle belongs to: a solve that lands on a later day counts for nothing on that day. */
  date?: DateKey;
  /** Learning puzzle 1..lessons.length, for `starter` only. */
  lesson?: number;
}
export interface PuzzleSolve { seconds: number; stars: 1 | 2 | 3; hints: number }
export interface PuzzleDay { date: DateKey; daily: PuzzleSolve | null; extras: number }
export interface PuzzleProgress { day: PuzzleDay; /** puzzles solved, ever */ solved: number }

export interface PuzzleSchedule {
  /** Seed prefix and storage key prefix. */
  id: 'hood' | 'tea';
  /** Daily puzzle #1. */
  epoch: DateKey;
  extra: { size: number; grade: PuzzleGrade };
  /** Sunday first (Date#getDay). */
  sizeByWeekday: readonly number[];
  /** Sunday first (Date#getDay). */
  gradeByWeekday: readonly PuzzleGrade[];
  /** The first plays ever: each learning puzzle adds one new kind of step. */
  lessons: readonly { size: number; grade: PuzzleGrade }[];
}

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

/** djb2, unsigned: the same text gives the same seed on every phone. */
export function hashSeed(text: string): number {
  let h = 5381;
  for (let i = 0; i < text.length; i++) h = ((h << 5) + h + text.charCodeAt(i)) | 0;
  return h >>> 0;
}

export const dayNumber = (s: PuzzleSchedule, date: DateKey): number => daysBetween(s.epoch, date) + 1;
export const daySize = (s: PuzzleSchedule, date: DateKey): number => s.sizeByWeekday[fromDateKey(date).getDay()]!;
export const dayGrade = (s: PuzzleSchedule, date: DateKey): PuzzleGrade => s.gradeByWeekday[fromDateKey(date).getDay()]!;

/** Extras are unlimited (D-071); the count only feeds seeds, so it is bounded for storage checks. */
const MAX_EXTRAS = 10_000;

export const emptyPuzzleDay = (date: DateKey): PuzzleDay => ({ date, daily: null, extras: 0 });
export const emptyPuzzleProgress = (date: DateKey): PuzzleProgress => ({ day: emptyPuzzleDay(date), solved: 0 });

const dayFor = (p: PuzzleProgress, date: DateKey): PuzzleDay => (p.day.date === date ? p.day : emptyPuzzleDay(date));

/** The next puzzle to offer: a learning one, today's daily one, then as many extras as the player wants (D-071).
 * Null is kept in the type for callers, but no schedule returns it any more. */
export function nextPuzzle(s: PuzzleSchedule, p: PuzzleProgress, date: DateKey): PuzzleSpec | null {
  const learning = s.lessons[p.solved];
  if (learning) {
    const lesson = p.solved + 1;
    const seed = hashSeed(lesson === 1 ? `${s.id}:starter` : `${s.id}:starter:${lesson}`);
    return { kind: 'starter', number: 0, size: learning.size, grade: learning.grade, seed, lesson };
  }
  const day = dayFor(p, date);
  const number = dayNumber(s, date);
  if (!day.daily) return { kind: 'daily', number, size: daySize(s, date), grade: dayGrade(s, date), seed: hashSeed(`${s.id}:${date}`), date };
  const extra = day.extras + 1;
  return { kind: 'extra', number, size: s.extra.size, grade: s.extra.grade, seed: hashSeed(`${s.id}:${date}:extra:${extra}`), extra, date };
}

export function recordPuzzle(s: PuzzleSchedule, p: PuzzleProgress, date: DateKey, spec: PuzzleSpec, solve: PuzzleSolve): PuzzleProgress {
  const day = dayFor(p, date);
  // Started before midnight, solved after: it still counts as solved, but must not use up the new day's puzzles.
  if (spec.kind !== 'starter' && spec.date !== undefined && spec.date !== date) return { day, solved: p.solved + 1 };
  const next: PuzzleDay =
    spec.kind === 'daily' ? { ...day, daily: day.daily ?? solve }
    : spec.kind === 'extra' ? { ...day, extras: Math.min(MAX_EXTRAS, day.extras + 1) }
    : day;
  return { day: next, solved: p.solved + 1 };
}

function parseSolve(value: unknown): PuzzleSolve | null {
  const v = object(value);
  if (!v || !numberIn(v.seconds, 0, 86_400) || !countIn(v.stars, 1, 3) || !countIn(v.hints, 0, 10_000)) return null;
  return { seconds: v.seconds, stars: v.stars as 1 | 2 | 3, hints: v.hints };
}

/** Today's stored day, or a fresh one when the value is broken or from another date (D-031). */
export function parsePuzzleDay(s: PuzzleSchedule, value: unknown, today: DateKey): PuzzleDay {
  const d = object(value);
  if (!d || !dateKey(d.date) || d.date !== today || !countIn(d.extras, 0, MAX_EXTRAS)) return emptyPuzzleDay(today);
  return { date: today, daily: d.daily === null ? null : parseSolve(d.daily), extras: d.extras };
}
