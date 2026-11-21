import type { GameId } from '../types';
import type { HoodSolve, HoodSpec } from './hoodDaily';

/** «مخاخ الحومة» first: it is the daily puzzle (D-048). */
export const GAME_IDS: GameId[] = ['hood', 'focus', 'memory', 'odd'];
export const GAME_SECONDS = 60;
export const HEAL_THRESHOLD: Record<GameId, number> = { focus: 10, memory: 2, odd: 6, hood: 0 };

/** `hood` (D-048): score is the solve time in seconds; a finished puzzle is a solved one. */
export interface GameResult { game: GameId; score: number; finished: boolean; hood?: { spec: HoodSpec; solve: HoodSolve } }

export function earnsHeal(r: GameResult): boolean {
  return r.finished && r.score >= HEAL_THRESHOLD[r.game];
}

