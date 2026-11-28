// hoodDaily.ts — which «مخاخ الحومة» puzzle to play today (D-048, spec §3; difficulty curve D-051). Logic: puzzleDaily.ts.
import type { DateKey } from '../types';
import type { HoodGrade } from './hood';
import {
  dayGrade, dayNumber, daySize, emptyPuzzleDay, emptyPuzzleProgress, nextPuzzle, parsePuzzleDay, recordPuzzle,
  type PuzzleDay, type PuzzleKind, type PuzzleProgress, type PuzzleSchedule, type PuzzleSolve, type PuzzleSpec,
} from './puzzleDaily';

export { formatClock, hashSeed, untilMidnight } from './puzzleDaily';
export type HoodKind = PuzzleKind;
export type HoodSpec = PuzzleSpec;
export type HoodSolve = PuzzleSolve;
export type HoodDay = PuzzleDay;
export type HoodProgress = PuzzleProgress;

export const HOOD_EPOCH: DateKey = '2026-11-21';
export const HOOD_EXTRAS_PER_DAY = 2;
/** The first plays ever (D-051): each learning puzzle adds one new kind of step. */
export const HOOD_LESSONS: readonly { size: number; grade: HoodGrade }[] = [
  { size: 5, grade: 'easy' },
  { size: 5, grade: 'gentle' },
  { size: 6, grade: 'oneBlock' },
];

export const HOOD: PuzzleSchedule = {
  id: 'hood', epoch: HOOD_EPOCH, extrasPerDay: HOOD_EXTRAS_PER_DAY, extra: { size: 6, grade: 'medium' },
  /** Sunday first: Mon 5, Tue 6, Wed 6, Thu 7, Fri 6 (relief), Sat 7, Sun 8. */
  sizeByWeekday: [8, 5, 6, 6, 7, 6, 7],
  /** Sunday first (D-051): Mon easy → Sat hard; Fri is the relief day; Sun is big but medium. */
  gradeByWeekday: ['medium', 'easy', 'gentle', 'medium', 'medium', 'gentle', 'hard'],
  lessons: HOOD_LESSONS,
};

export const dailyNumber = (date: DateKey) => dayNumber(HOOD, date);
export const dailySize = (date: DateKey) => daySize(HOOD, date);
export const dailyGrade = (date: DateKey) => dayGrade(HOOD, date);
export const emptyHoodDay = emptyPuzzleDay;
export const emptyHoodProgress = emptyPuzzleProgress;
export const nextHood = (p: HoodProgress, date: DateKey) => nextPuzzle(HOOD, p, date);
export const recordHood = (p: HoodProgress, date: DateKey, spec: HoodSpec, solve: HoodSolve) => recordPuzzle(HOOD, p, date, spec, solve);
export const parseHoodDay = (value: unknown, today: DateKey) => parsePuzzleDay(HOOD, value, today);
