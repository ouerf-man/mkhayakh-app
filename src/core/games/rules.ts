import { pickVariant } from '../copy/copy';
import type { DateKey, GameId } from '../types';

export const GAME_IDS: GameId[] = ['focus', 'math', 'memory', 'odd'];
export const GAME_SECONDS = 60;
export const HEAL_THRESHOLD: Record<GameId, number> = { focus: 10, math: 8, memory: 2, odd: 6 };

export interface GameResult { game: GameId; score: number; finished: boolean }

export function earnsHeal(r: GameResult): boolean {
  return r.finished && r.score >= HEAL_THRESHOLD[r.game];
}

export function suggestedGame(today: DateKey): GameId {
  return pickVariant(GAME_IDS, `${today}:game`);
}
