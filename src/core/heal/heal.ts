import type { HealLog } from '../types';

export const HEAL = { gamePoints: 5, breakPoints: 3, maxGames: 3, maxBreaks: 2, dailyCap: 15, lowHp: 60 } as const;

export const emptyHeal = (): HealLog => ({ games: 0, breaks: 0 });

export function healPoints(log?: HealLog): number {
  if (!log) return 0;
  const raw = HEAL.gamePoints * Math.min(log.games, HEAL.maxGames) + HEAL.breakPoints * Math.min(log.breaks, HEAL.maxBreaks);
  return Math.min(HEAL.dailyCap, raw);
}

export function healState(log: HealLog): { pointsToday: number; gamesLeft: number; breaksLeft: number; done: boolean } {
  const pointsToday = healPoints(log);
  const capped = pointsToday >= HEAL.dailyCap;
  const gamesLeft = capped ? 0 : HEAL.maxGames - Math.min(log.games, HEAL.maxGames);
  const breaksLeft = capped ? 0 : HEAL.maxBreaks - Math.min(log.breaks, HEAL.maxBreaks);
  return { pointsToday, gamesLeft, breaksLeft, done: gamesLeft === 0 && breaksLeft === 0 };
}

/** Points are the real HP increase, so the last grant can be trimmed by the daily cap. */
export function grantHeal(log: HealLog, kind: 'game' | 'break'): { log: HealLog; points: number } {
  const st = healState(log);
  if ((kind === 'game' ? st.gamesLeft : st.breaksLeft) === 0) return { log, points: 0 };
  const next = kind === 'game' ? { ...log, games: log.games + 1 } : { ...log, breaks: log.breaks + 1 };
  return { log: next, points: healPoints(next) - healPoints(log) };
}

/** At 100 HP there is nothing to heal: no grant, no slot used (D-061). A day with no record yet is not full. */
export function isFullHp(hp: number | null | undefined): boolean {
  return hp != null && hp >= 100;
}

export function isLowHp(hp: number, log: HealLog): boolean {
  return hp < HEAL.lowHp && !healState(log).done;
}
