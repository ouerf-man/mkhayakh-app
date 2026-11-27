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
