import {
  HOOD_EPOCH, HOOD_EXTRAS_PER_DAY, dailyNumber, dailySize, emptyHoodProgress, nextHood, parseHoodDay, recordHood,
  type HoodProgress,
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

  test('first play ever is the 5×5 starter', () => {
    const spec = nextHood(emptyHoodProgress(SUN), SUN)!;
    expect(spec).toMatchObject({ kind: 'starter', size: 5, number: 0 });
  });

  test('then the daily puzzle, same seed for everyone on that date', () => {
    const p: HoodProgress = { ...emptyHoodProgress(SUN), solved: 1 };
    const a = nextHood(p, SUN)!, b = nextHood(p, SUN)!;
    expect(a).toMatchObject({ kind: 'daily', size: 8, number: 2 });
    expect(a.seed).toBe(b.seed);
    expect(nextHood(p, MON)!.seed).not.toBe(a.seed);
  });

  test('then two 6×6 extras, then nothing until tomorrow', () => {
    let p: HoodProgress = { ...emptyHoodProgress(MON), solved: 1 };
    p = recordHood(p, MON, nextHood(p, MON)!, solve);
    const seeds = new Set<number>();
    for (let k = 0; k < HOOD_EXTRAS_PER_DAY; k++) {
      const spec = nextHood(p, MON)!;
      expect(spec).toMatchObject({ kind: 'extra', size: 6, extra: k + 1, number: 3 });
      seeds.add(spec.seed);
      p = recordHood(p, MON, spec, solve);
    }
    expect(seeds.size).toBe(HOOD_EXTRAS_PER_DAY);
    expect(nextHood(p, MON)).toBeNull();
    expect(nextHood(p, '2026-11-24')).toMatchObject({ kind: 'daily', number: 4 });
  });

  test('recording keeps the daily result and counts every solve', () => {
    let p: HoodProgress = { ...emptyHoodProgress(MON), solved: 1 };
    p = recordHood(p, MON, nextHood(p, MON)!, solve);
    expect(p.day).toEqual({ date: MON, daily: solve, extras: 0 });
    expect(p.solved).toBe(2);
  });

  test('a stored day from another date starts fresh', () => {
    const p: HoodProgress = { day: { date: SUN, daily: solve, extras: 2 }, solved: 5 };
    expect(nextHood(p, MON)).toMatchObject({ kind: 'daily' });
    expect(recordHood(p, MON, { kind: 'extra', number: 3, size: 6, seed: 1, extra: 1 }, solve).day).toEqual({ date: MON, daily: null, extras: 1 });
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
