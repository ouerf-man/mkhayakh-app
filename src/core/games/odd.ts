// odd.ts
import { randInt, type Rng } from './rng';

export type OddVariant = 'eyes' | 'sparkle' | 'shade';
export interface OddRound { size: 16 | 25; oddIndex: number; variant: OddVariant }
export const ODD_WRONG_PENALTY_S = 1;

export function oddRound(rng: Rng, found: number): OddRound {
  const size = found < 5 ? 16 : 25;
  const variant: OddVariant = found < 3 ? 'eyes' : found < 7 ? 'sparkle' : 'shade';
  return { size, oddIndex: randInt(rng, 0, size - 1), variant };
}
