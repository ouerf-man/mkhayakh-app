import { addDays } from '@/src/core/dates';
import { createRng } from '@/src/core/games/rng';
import { dayGrade, daySize, emptyPuzzleProgress } from '@/src/core/games/puzzleDaily';
import { difficulty, fitsGrade, generateTea } from '@/src/core/games/tea';
import { nextHood } from '@/src/core/games/hoodDaily';
import { TEA, TEA_EPOCH, TEA_LESSONS, nextTea, recordTea } from '@/src/core/games/teaDaily';

const MON = '2026-11-30';
const solve = { seconds: 50, stars: 3 as const, hints: 0 };

test('week: 6×6 Mon–Sat graded easy → hard, Sun 8×8 medium', () => {
  const week = Array.from({ length: 7 }, (_, k) => addDays(MON, k));
  expect(week.map((d) => daySize(TEA, d))).toEqual([6, 6, 6, 6, 6, 6, 8]);
  expect(week.map((d) => dayGrade(TEA, d))).toEqual(['easy', 'gentle', 'medium', 'medium', 'gentle', 'hard', 'medium']);
});

test('three learning puzzles first: 4×4 easy, 6×6 gentle, 6×6 oneBlock; then the daily one', () => {
  expect(TEA_LESSONS).toEqual([{ size: 4, grade: 'easy' }, { size: 6, grade: 'gentle' }, { size: 6, grade: 'oneBlock' }]);
  let p = emptyPuzzleProgress(MON);
  for (const lesson of [1, 2, 3]) {
    const spec = nextTea(p, MON)!;
    expect(spec).toMatchObject({ kind: 'starter', lesson });
    p = recordTea(p, MON, spec, solve);
  }
  expect(nextTea(p, MON)).toMatchObject({ kind: 'daily', number: 3, size: 6, grade: 'easy' });
});

test('tea and hood seeds differ on the same date', () => {
  const p = { ...emptyPuzzleProgress(MON), solved: 3 };
  expect(TEA_EPOCH).toBe('2026-11-28');
  expect(nextTea(p, MON)!.seed).not.toBe(nextHood(p, MON)!.seed);
});

test('the first eight weeks of daily puzzles fit their grade', () => {
  const p = { ...emptyPuzzleProgress(MON), solved: 3 };
  for (let k = 0; k < 56; k++) {
    const date = addDays(TEA_EPOCH, k);
    const spec = nextTea({ ...p, day: { date, daily: null, extras: 0 } }, date)!;
    const d = difficulty(generateTea(createRng(spec.seed), spec.size, spec.grade));
    expect(fitsGrade(d!, spec.grade)).toBe(true);
  }
});
