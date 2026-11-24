import { createRng } from '@/src/core/games/rng';
import { difficulty, generateHood } from '@/src/core/games/hood';
import {
  HOOD_EPOCH, HOOD_EXTRAS_PER_DAY, HOOD_LESSONS, dailyGrade, dailyNumber, dailySize, emptyHoodProgress, nextHood,
  parseHoodDay, recordHood, type HoodProgress, type HoodSpec,
} from '@/src/core/games/hoodDaily';

const SAT = '2026-11-21', SUN = '2026-11-22', MON = '2026-11-23';
const solve = { seconds: 80, stars: 3 as const, hints: 0 };

describe('daily schedule', () => {
  test('numbered from the epoch', () => {
    expect(HOOD_EPOCH).toBe(SAT);
    expect(dailyNumber(SAT)).toBe(1);
    expect(dailyNumber(MON)).toBe(3);
  });

  test('weekly saw-tooth sizes: Mon 5, Tue 6, Wed 6, Thu 7, Fri 6, Sat 7, Sun 8', () => {
    const week = ['2026-11-23', '2026-11-24', '2026-11-25', '2026-11-26', '2026-11-27', '2026-11-28', '2026-11-29'];
    expect(week.map(dailySize)).toEqual([5, 6, 6, 7, 6, 7, 8]);
  });

  test('difficulty by weekday (D-051): Mon easy, Tue gentle, Wed medium, Thu medium, Fri gentle, Sat hard, Sun medium', () => {
    const week = ['2026-11-23', '2026-11-24', '2026-11-25', '2026-11-26', '2026-11-27', '2026-11-28', '2026-11-29'];
    expect(week.map(dailyGrade)).toEqual(['easy', 'gentle', 'medium', 'medium', 'gentle', 'hard', 'medium']);
  });

  test('first plays are three learning puzzles: 5×5 easy, 5×5 gentle, 6×6 with one blocks step', () => {
    const specs = [0, 1, 2].map((solved) => nextHood({ ...emptyHoodProgress(SAT), solved }, SAT)!);
    expect(specs).toMatchObject([
      { kind: 'starter', lesson: 1, size: 5, grade: 'easy', number: 0 },
      { kind: 'starter', lesson: 2, size: 5, grade: 'gentle', number: 0 },
      { kind: 'starter', lesson: 3, size: 6, grade: 'oneBlock', number: 0 },
    ]);
    expect(new Set(specs.map((s) => s.seed)).size).toBe(3);
    expect(HOOD_LESSONS).toHaveLength(3);
  });

  test('then the daily puzzle, same seed for everyone on that date', () => {
    const p: HoodProgress = { ...emptyHoodProgress(SUN), solved: HOOD_LESSONS.length };
    const a = nextHood(p, SUN)!, b = nextHood(p, SUN)!;
    expect(a).toMatchObject({ kind: 'daily', size: 8, number: 2, grade: 'medium' });
    expect(a.seed).toBe(b.seed);
    expect(nextHood(p, MON)!.seed).not.toBe(a.seed);
  });

  test('then two 6×6 medium extras, then nothing until tomorrow', () => {
    let p: HoodProgress = { ...emptyHoodProgress(MON), solved: HOOD_LESSONS.length };
    p = recordHood(p, MON, nextHood(p, MON)!, solve);
    const seeds = new Set<number>();
    for (let k = 0; k < HOOD_EXTRAS_PER_DAY; k++) {
      const spec = nextHood(p, MON)!;
      expect(spec).toMatchObject({ kind: 'extra', size: 6, grade: 'medium', extra: k + 1, number: 3 });
      seeds.add(spec.seed);
      p = recordHood(p, MON, spec, solve);
    }
    expect(seeds.size).toBe(HOOD_EXTRAS_PER_DAY);
    expect(nextHood(p, MON)).toBeNull();
    expect(nextHood(p, '2026-11-24')).toMatchObject({ kind: 'daily', number: 4 });
  });

  test('recording keeps the daily result and counts every solve', () => {
    let p: HoodProgress = { ...emptyHoodProgress(MON), solved: HOOD_LESSONS.length };
    p = recordHood(p, MON, nextHood(p, MON)!, solve);
    expect(p.day).toEqual({ date: MON, daily: solve, extras: 0 });
    expect(p.solved).toBe(HOOD_LESSONS.length + 1);
  });

  test('a stored day from another date starts fresh', () => {
    const p: HoodProgress = { day: { date: SUN, daily: solve, extras: 2 }, solved: 5 };
    expect(nextHood(p, MON)).toMatchObject({ kind: 'daily' });
    expect(recordHood(p, MON, { kind: 'extra', number: 3, size: 6, grade: 'medium', seed: 1, extra: 1 }, solve).day).toEqual({ date: MON, daily: null, extras: 1 });
  });
});

describe('the start is easy (D-051)', () => {
  const play = (spec: HoodSpec) => {
    const p = generateHood(createRng(spec.seed), spec.size, spec.grade);
    return difficulty(p.size, p.houses)!;
  };

  test('learning puzzles teach one new step each: none, then confined, then exactly one blocks', () => {
    const [one, two, three] = [0, 1, 2].map((solved) => play(nextHood({ ...emptyHoodProgress(SAT), solved }, SAT)!));
    expect(one).toEqual({ confined: 0, blocks: 0 });
    expect(two!.blocks).toBe(0);
    expect(two!.confined).toBeGreaterThan(0);
    expect(three!.blocks).toBe(1);
  });

  test('the first eight weeks of dailies fit their weekday grade; Mondays need neither confined nor blocks', () => {
    const p: HoodProgress = { ...emptyHoodProgress(SAT), solved: HOOD_LESSONS.length };
    for (let day = 0; day < 56; day++) {
      const d = new Date(2026, 10, 21 + day);
      const date = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const spec = nextHood(p, date)!;
      const got = play(spec);
      if (spec.grade === 'easy') expect(got).toEqual({ confined: 0, blocks: 0 });
      if (spec.grade === 'gentle') expect(got.blocks).toBe(0);
      if (spec.grade === 'medium') expect(got.blocks).toBeLessThanOrEqual(2);
      if (spec.grade === 'hard') expect(got.blocks).toBeGreaterThan(0);
      if (d.getDay() === 1) expect(spec.grade).toBe('easy');
    }
  });
});

describe('parseHoodDay', () => {
  test('keeps a valid record for today', () => {
    expect(parseHoodDay({ date: MON, daily: solve, extras: 1 }, MON)).toEqual({ date: MON, daily: solve, extras: 1 });
  });
  test('drops broken or old values', () => {
    expect(parseHoodDay(undefined, MON)).toEqual({ date: MON, daily: null, extras: 0 });
    expect(parseHoodDay({ date: SUN, daily: solve, extras: 1 }, MON)).toEqual({ date: MON, daily: null, extras: 0 });
    expect(parseHoodDay({ date: MON, daily: { seconds: -1, stars: 3, hints: 0 }, extras: 9 }, MON)).toEqual({ date: MON, daily: null, extras: 0 });
    expect(parseHoodDay({ date: MON, daily: { seconds: 5, stars: 4, hints: 0 }, extras: 'x' }, MON)).toEqual({ date: MON, daily: null, extras: 0 });
  });
});
