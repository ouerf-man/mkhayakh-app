// card.ts — what the «نهارك» story says (D-068, spec §2.3). Pure: no React, no platform.
import type { Copy } from '../copy';
import { fill, pickVariant } from '../copy/copy';
import { moodFor } from '../score/score';
import type { DateKey, Mood } from '../types';

export type SceneName = 'day' | 'tired' | 'night' | 'yogurt';
export type StoryChip =
  | { kind: 'minutes'; text: string }
  | { kind: 'streak'; text: string }
  | { kind: 'puzzle'; text: string; stars: 1 | 2 | 3 };
export interface StoryCard { mood: Mood; hp: number; scene: SceneName; moodName: string; line: string; quotedLine: string; chips: StoryChip[]; ask: string; stores: string }
export interface StoryInput {
  date: DateKey; hp: number; minutes: number; streak: number;
  /** Today's daily puzzle solve; `game` picks the chip's title (default «مخاخ الحومة»). */
  puzzle: { game?: 'hood' | 'tea'; number: number; stars: 1 | 2 | 3 } | null;
  hideMinutes: boolean; roastOn: boolean;
}

const SCENES: Record<Mood, SceneName> = { happy: 'day', ok: 'day', tired: 'tired', rotting: 'night', yogurt: 'yogurt' };
const ROAST_MOODS: readonly Mood[] = ['tired', 'rotting', 'yogurt'];

export function sceneFor(mood: Mood): SceneName {
  return SCENES[mood];
}

export function buildStoryCard(input: StoryInput, c: Copy): StoryCard {
  const mood = moodFor(input.hp);
  const gentle = !input.roastOn && ROAST_MOODS.includes(mood);
  const line = pickVariant(gentle ? c.share.linesGentle : c.share.lines[mood], `${input.date}:story`);
  const chips: StoryChip[] = [];
  if (!input.hideMinutes) chips.push({ kind: 'minutes', text: fill(c.share.minutes, { n: input.minutes }) });
  if (input.streak >= 1) chips.push({ kind: 'streak', text: input.streak === 1 ? c.share.streakOne : fill(c.share.streak, { n: input.streak }) });
  if (input.puzzle) chips.push({ kind: 'puzzle', text: fill(input.puzzle.game === 'tea' ? c.share.puzzleTea : c.share.puzzle, { n: input.puzzle.number }), stars: input.puzzle.stars });
  return { mood, hp: input.hp, scene: sceneFor(mood), moodName: c.moods[mood], line, quotedLine: fill(c.share.quote, { line }), chips, ask: c.share.ask, stores: c.share.stores };
}
