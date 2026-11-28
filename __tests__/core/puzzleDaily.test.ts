import {
  dayGrade, dayNumber, daySize, emptyPuzzleProgress, nextPuzzle, parsePuzzleDay, recordPuzzle, type PuzzleSchedule,
} from '@/src/core/games/puzzleDaily';

const S: PuzzleSchedule = {
  id: 'tea', epoch: '2026-11-28', extrasPerDay: 2, extra: { size: 6, grade: 'medium' },
  sizeByWeekday: [8, 6, 6, 6, 6, 6, 6], gradeByWeekday: ['medium', 'easy', 'gentle', 'medium', 'medium', 'gentle', 'hard'],
  lessons: [{ size: 4, grade: 'easy' }, { size: 6, grade: 'gentle' }, { size: 6, grade: 'oneBlock' }],
};
const DAY = '2026-11-30'; // a Monday
const solve = { seconds: 40, stars: 3 as const, hints: 0 };

test('number, size and grade come from the schedule', () => {
  expect(dayNumber(S, '2026-11-28')).toBe(1);
  expect(dayNumber(S, DAY)).toBe(3);
  expect(daySize(S, '2026-11-29')).toBe(8);
  expect(dayGrade(S, DAY)).toBe('easy');
});

test('seeds use the schedule id, so two puzzles never share one', () => {
  const lesson = nextPuzzle(S, emptyPuzzleProgress(DAY), DAY)!;
  expect(lesson).toMatchObject({ kind: 'starter', lesson: 1, size: 4, grade: 'easy' });
  const daily = nextPuzzle(S, { ...emptyPuzzleProgress(DAY), solved: 3 }, DAY)!;
  expect(daily).toMatchObject({ kind: 'daily', number: 3, size: 6, grade: 'easy' });
  const hoodLike = nextPuzzle({ ...S, id: 'hood' }, { ...emptyPuzzleProgress(DAY), solved: 3 }, DAY)!;
  expect(daily.seed).not.toBe(hoodLike.seed);
});

test('daily, then extras, then nothing; broken stored days start fresh', () => {
  let p = { ...emptyPuzzleProgress(DAY), solved: 3 };
  p = recordPuzzle(S, p, DAY, nextPuzzle(S, p, DAY)!, solve);
  expect(nextPuzzle(S, p, DAY)).toMatchObject({ kind: 'extra', extra: 1, size: 6, grade: 'medium' });
  p = recordPuzzle(S, p, DAY, nextPuzzle(S, p, DAY)!, solve);
  p = recordPuzzle(S, p, DAY, nextPuzzle(S, p, DAY)!, solve);
  expect(nextPuzzle(S, p, DAY)).toBeNull();
  expect(parsePuzzleDay(S, p.day, DAY)).toEqual(p.day);
  expect(parsePuzzleDay(S, { date: DAY, daily: null, extras: 9 }, DAY)).toEqual({ date: DAY, daily: null, extras: 0 });
});

test('a daily started before midnight and solved after counts as solved but leaves the new day untouched', () => {
  const sun = '2026-11-29', mon = DAY;
  const p = { ...emptyPuzzleProgress(sun), solved: 3 };
  const late = nextPuzzle(S, p, sun)!;
  expect(late).toMatchObject({ kind: 'daily', date: sun });
  const after = recordPuzzle(S, p, mon, late, solve);
  expect(after.solved).toBe(4);
  expect(after.day).toEqual({ date: mon, daily: null, extras: 0 });
  expect(nextPuzzle(S, after, mon)).toMatchObject({ kind: 'daily', date: mon, number: 3 });
});

test('a late extra from yesterday does not use up an extra today', () => {
  const sun = '2026-11-29', mon = DAY;
  let p = { ...emptyPuzzleProgress(sun), solved: 3 };
  p = recordPuzzle(S, p, sun, nextPuzzle(S, p, sun)!, solve);
  const extra = nextPuzzle(S, p, sun)!;
  expect(extra).toMatchObject({ kind: 'extra', date: sun });
  const monDone = recordPuzzle(S, { ...p, day: { date: mon, daily: solve, extras: 0 } }, mon, extra, solve);
  expect(monDone.day).toEqual({ date: mon, daily: solve, extras: 0 });
  expect(monDone.solved).toBe(p.solved + 1);
});
