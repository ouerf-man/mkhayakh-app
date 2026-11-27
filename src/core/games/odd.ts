// odd.ts
import { randInt, type Rng } from './rng';

/**
 * How the odd face differs (D-066). Every cue is a clear shape or lightness change:
 * eyes open, star missing, mouth turned down, face tilted, or a much deeper pink.
 */
export type OddVariant = 'eyes' | 'sparkle' | 'frown' | 'tilt' | 'shade';
export interface OddRound { size: 16 | 25; oddIndex: number; variant: OddVariant }
export const ODD_WRONG_PENALTY_S = 1;
export const ODD_VARIANTS: OddVariant[] = ['eyes', 'sparkle', 'frown', 'tilt', 'shade'];

/** Visible floors the cues must meet (checked in tests). */
export const ODD_MIN_TILT_DEG = 25;
export const ODD_MIN_LIGHTNESS_GAP = 15;
export const ODD_MIN_DELTA_E = 25;
/** Tilt of the odd face for the 'tilt' cue. */
export const ODD_TILT_DEG = 32;

/** From this many finds on, the cue is picked at random, so the player can't know what to look for. */
export const ODD_MIXED_FROM = 10;

export function oddRound(rng: Rng, found: number): OddRound {
  const size = found < 5 ? 16 : 25;
  const variant: OddVariant =
    found < 3 ? 'eyes'
      : found < 5 ? 'sparkle'
        : found < 7 ? 'frown'
          : found < ODD_MIXED_FROM ? 'tilt'
            : ODD_VARIANTS[randInt(rng, 0, ODD_VARIANTS.length - 1)] ?? 'eyes';
  return { size, oddIndex: randInt(rng, 0, size - 1), variant };
}
