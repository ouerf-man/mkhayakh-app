import type { GameId } from '../types';
import type { PuzzleSolve, PuzzleSpec } from './puzzleDaily';

/** The two daily puzzles lead the list (D-048, D-067). */
export const GAME_IDS: GameId[] = ['hood', 'tea', 'focus', 'memory', 'odd'];
export const GAME_SECONDS = 60;
export const HEAL_THRESHOLD: Record<GameId, number> = { focus: 10, memory: 2, odd: 6, hood: 0, tea: 0 };

export const isPuzzle = (game: GameId): game is 'hood' | 'tea' => game === 'hood' || game === 'tea';

/** Puzzles (D-048, D-067): score is the solve time in seconds; a finished puzzle is a solved one. */
export interface GameResult {
  game: GameId; score: number; finished: boolean;
  hood?: { spec: PuzzleSpec; solve: PuzzleSolve };
  tea?: { spec: PuzzleSpec; solve: PuzzleSolve };
}

export function earnsHeal(r: GameResult): boolean {
  return r.finished && r.score >= HEAL_THRESHOLD[r.game];
}
