// math.ts
import { randInt, type Rng } from './rng';

export interface MathRound { a: number; b: number; op: '+' | '-'; answer: number; options: number[] }

export function maxOperand(correct: number): number {
  return correct < 5 ? 10 : correct < 10 ? 20 : 50;
}

export function mathRound(rng: Rng, correct: number): MathRound {
  const max = maxOperand(correct);
  let a = randInt(rng, 1, max);
  let b = randInt(rng, 1, max);
  const op: '+' | '-' = rng() < 0.5 ? '+' : '-';
  if (op === '-' && b > a) [a, b] = [b, a];
  const answer = op === '+' ? a + b : a - b;
  const opts = new Set<number>([answer]);
  while (opts.size < 3) {
    const v = answer + randInt(rng, 1, 3) * (rng() < 0.5 ? -1 : 1);
    if (v >= 0) opts.add(v);
  }
  return { a, b, op, answer, options: [...opts].sort((x, y) => x - y) };
}
