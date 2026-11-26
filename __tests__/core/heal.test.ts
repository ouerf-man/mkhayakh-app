import { emptyHeal, grantHeal, healPoints, healState, isFullHp, isLowHp } from '@/src/core/heal/heal';

describe('healPoints', () => {
  test('none', () => expect(healPoints(undefined)).toBe(0));
  test('5 per game, 3 per break', () => expect(healPoints({ games: 1, breaks: 1 })).toBe(8));
  test('per-kind caps', () => expect(healPoints({ games: 5, breaks: 0 })).toBe(15));
  test('daily cap 15', () => expect(healPoints({ games: 2, breaks: 2 })).toBe(15));
});

describe('grantHeal', () => {
  test('game gives 5', () => expect(grantHeal(emptyHeal(), 'game')).toEqual({ log: { games: 1, breaks: 0 }, points: 5 }));
  test('break gives 3', () => expect(grantHeal(emptyHeal(), 'break')).toEqual({ log: { games: 0, breaks: 1 }, points: 3 }));
  test('4th game gives nothing', () => expect(grantHeal({ games: 3, breaks: 0 }, 'game')).toEqual({ log: { games: 3, breaks: 0 }, points: 0 }));
  test('3rd break gives nothing', () => expect(grantHeal({ games: 0, breaks: 2 }, 'break').points).toBe(0));
  test('last game is trimmed to the cap', () => expect(grantHeal({ games: 1, breaks: 2 }, 'game')).toEqual({ log: { games: 2, breaks: 2 }, points: 4 }));
});

describe('healState', () => {
  test('fresh day', () => expect(healState(emptyHeal())).toEqual({ pointsToday: 0, gamesLeft: 3, breaksLeft: 2, done: false }));
  test('cap reached → nothing left, done', () => expect(healState({ games: 3, breaks: 0 })).toEqual({ pointsToday: 15, gamesLeft: 0, breaksLeft: 0, done: true }));
  test('breaks used, games left', () => expect(healState({ games: 0, breaks: 2 })).toMatchObject({ gamesLeft: 3, breaksLeft: 0, done: false }));
});

describe('isLowHp', () => {
  test('below 60 and not done', () => expect(isLowHp(59, emptyHeal())).toBe(true));
  test('60 is not low', () => expect(isLowHp(60, emptyHeal())).toBe(false));
  test('done healing → not highlighted', () => expect(isLowHp(20, { games: 3, breaks: 0 })).toBe(false));
});

describe('isFullHp (D-061)', () => {
  test('only 100 HP is full', () => {
    expect(isFullHp(100)).toBe(true);
    expect(isFullHp(99)).toBe(false);
    expect(isFullHp(0)).toBe(false);
  });
  test('no record for today yet is not full, so healing is not blocked', () => {
    expect(isFullHp(null)).toBe(false);
    expect(isFullHp(undefined)).toBe(false);
  });
});
