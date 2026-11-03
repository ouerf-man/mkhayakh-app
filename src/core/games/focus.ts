// focus.ts
import { randInt, type Rng } from './rng';

export type FocusColor = 'red' | 'blue' | 'black' | 'purple';
export const FOCUS_COLORS: FocusColor[] = ['red', 'blue', 'black', 'purple'];
export interface FocusRound { word: FocusColor; ink: FocusColor }

/** 25 % of rounds show the word in its own color, so players can't just pick "not the word". */
export function focusRound(rng: Rng): FocusRound {
  const word = FOCUS_COLORS[randInt(rng, 0, 3)]!;
  if (rng() < 0.25) return { word, ink: word };
  const others = FOCUS_COLORS.filter((c) => c !== word);
  return { word, ink: others[randInt(rng, 0, 2)]! };
}
