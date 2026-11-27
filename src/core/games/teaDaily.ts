// teaDaily.ts — which «تاي ولا قهوة» puzzle to play today (D-067). Logic: puzzleDaily.ts.
import type { DateKey } from '../types';
import { nextPuzzle, recordPuzzle, type PuzzleProgress, type PuzzleSchedule, type PuzzleSolve, type PuzzleSpec } from './puzzleDaily';
import type { TeaGrade } from './tea';

/** Daily puzzle #1. The release session moves it to the App Store release day of this game. */
export const TEA_EPOCH: DateKey = '2026-11-28';
export const TEA_EXTRAS_PER_DAY = 2;
export const TEA_LESSONS: readonly { size: number; grade: TeaGrade }[] = [
  { size: 4, grade: 'easy' },
  { size: 6, grade: 'gentle' },
  { size: 6, grade: 'oneBlock' },
];

export const TEA: PuzzleSchedule = {
  id: 'tea', epoch: TEA_EPOCH, extrasPerDay: TEA_EXTRAS_PER_DAY, extra: { size: 6, grade: 'medium' },
  /** Sunday first: sizes must be even; 6×6 all week, 8×8 on Sunday. */
  sizeByWeekday: [8, 6, 6, 6, 6, 6, 6],
  /** Sunday first: Mon easy → Sat hard (the peak), Fri relief, Sun big but medium. */
  gradeByWeekday: ['medium', 'easy', 'gentle', 'medium', 'medium', 'gentle', 'hard'],
  lessons: TEA_LESSONS,
};

export const nextTea = (p: PuzzleProgress, date: DateKey) => nextPuzzle(TEA, p, date);
export const recordTea = (p: PuzzleProgress, date: DateKey, spec: PuzzleSpec, solve: PuzzleSolve) => recordPuzzle(TEA, p, date, spec, solve);
