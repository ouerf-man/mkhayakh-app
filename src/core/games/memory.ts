// memory.ts
import { randInt, type Rng } from './rng';

export const MEMORY_TILES = 9;
export const stepsForRound = (round: number): number => round + 2;

export function memorySequence(rng: Rng, length: number): number[] {
  const seq: number[] = [];
  while (seq.length < length) {
    const t = randInt(rng, 0, MEMORY_TILES - 1);
    if (t !== seq[seq.length - 1]) seq.push(t);
  }
  return seq;
}

export function checkInput(seq: number[], input: number[]): 'continue' | 'roundDone' | 'wrong' {
  const i = input.length - 1;
  if (input[i] !== seq[i]) return 'wrong';
  return input.length === seq.length ? 'roundDone' : 'continue';
}
