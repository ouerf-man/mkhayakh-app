import { createRng, randInt } from '@/src/core/games/rng';
import { earnsHeal, GAME_IDS, HEAL_THRESHOLD, suggestedGame } from '@/src/core/games/rules';
import { FOCUS_COLORS, focusRound } from '@/src/core/games/focus';
import { mathRound, maxOperand } from '@/src/core/games/math';
import { checkInput, memorySequence, stepsForRound } from '@/src/core/games/memory';
import { oddRound } from '@/src/core/games/odd';

describe('rng', () => {
  test('same seed → same numbers, in [0,1)', () => {
    const a = createRng(42), b = createRng(42);
    for (let i = 0; i < 50; i++) { const x = a(); expect(x).toBe(b()); expect(x).toBeGreaterThanOrEqual(0); expect(x).toBeLessThan(1); }
  });
  test('randInt stays inside the range', () => {
    const rng = createRng(1);
    for (let i = 0; i < 500; i++) { const n = randInt(rng, 3, 7); expect(n).toBeGreaterThanOrEqual(3); expect(n).toBeLessThanOrEqual(7); }
  });
});

describe('rules', () => {
  test('thresholds from the spec', () => expect(HEAL_THRESHOLD).toEqual({ focus: 10, math: 8, memory: 2, odd: 6 }));
  test('heals only when finished and at the threshold', () => {
    expect(earnsHeal({ game: 'focus', score: 10, finished: true })).toBe(true);
    expect(earnsHeal({ game: 'focus', score: 9, finished: true })).toBe(false);
    expect(earnsHeal({ game: 'focus', score: 30, finished: false })).toBe(false);
  });
  test('daily suggestion is stable and valid', () => {
    expect(GAME_IDS).toContain(suggestedGame('2026-11-03'));
    expect(suggestedGame('2026-11-03')).toBe(suggestedGame('2026-11-03'));
  });
});

describe('focus', () => {
  test('about 25 % same color, ink always a known color', () => {
    const rng = createRng(7);
    let same = 0;
    for (let i = 0; i < 2000; i++) {
      const r = focusRound(rng);
      expect(FOCUS_COLORS).toContain(r.ink);
      if (r.ink === r.word) same++;
    }
    expect(same / 2000).toBeGreaterThan(0.18);
    expect(same / 2000).toBeLessThan(0.32);
  });
});

describe('math', () => {
  test('difficulty steps', () => {
    expect([maxOperand(0), maxOperand(5), maxOperand(10)]).toEqual([10, 20, 50]);
  });
  test('answers are right, never negative, 3 distinct sorted options', () => {
    const rng = createRng(3);
    for (let i = 0; i < 500; i++) {
      const r = mathRound(rng, i % 15);
      expect(r.answer).toBe(r.op === '+' ? r.a + r.b : r.a - r.b);
      expect(r.answer).toBeGreaterThanOrEqual(0);
      expect(new Set(r.options).size).toBe(3);
      expect(r.options).toContain(r.answer);
      expect([...r.options].sort((x, y) => x - y)).toEqual(r.options);
      expect(Math.max(r.a, r.b)).toBeLessThanOrEqual(maxOperand(i % 15));
    }
  });
});

describe('memory', () => {
  test('round n has n + 2 steps', () => expect([stepsForRound(1), stepsForRound(4)]).toEqual([3, 6]));
  test('sequence: right length, tiles 0–8, no tile twice in a row', () => {
    const seq = memorySequence(createRng(9), 12);
    expect(seq).toHaveLength(12);
    seq.forEach((t, i) => { expect(t).toBeGreaterThanOrEqual(0); expect(t).toBeLessThan(9); if (i) expect(t).not.toBe(seq[i - 1]); });
  });
  test('checkInput', () => {
    expect(checkInput([1, 4, 2], [1])).toBe('continue');
    expect(checkInput([1, 4, 2], [1, 4, 2])).toBe('roundDone');
    expect(checkInput([1, 4, 2], [1, 5])).toBe('wrong');
  });
});

describe('odd', () => {
  test('grid grows after 5 finds; variants get subtler', () => {
    const rng = createRng(5);
    expect(oddRound(rng, 0)).toMatchObject({ size: 16, variant: 'eyes' });
    expect(oddRound(rng, 4)).toMatchObject({ size: 16, variant: 'sparkle' });
    expect(oddRound(rng, 5)).toMatchObject({ size: 25 });
    expect(oddRound(rng, 7).variant).toBe('shade');
  });
  test('odd index inside the grid', () => {
    const rng = createRng(11);
    for (let f = 0; f < 30; f++) { const r = oddRound(rng, f); expect(r.oddIndex).toBeLessThan(r.size); }
  });
});
