import type { Mood, Tone, TrendDirection } from '../types';
import { copy } from './index';

export function fill(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (m, key: string) => (key in vars ? String(vars[key]) : m));
}

/** Keep a complete signed HP token left-to-right inside any localized sentence. */
export function formatHp(template: string, vars: Record<string, string | number> = {}): string {
  return fill(template, vars).replace(/(?<!\u2066)[+−-]\d+(?:\s*\/\s*\d+)?\s+HP\b/g, '\u2066$&\u2069');
}

export function pickTone(o: { trend: TrendDirection; pctOfLimit: number; roastOn: boolean }): Tone {
  if (o.trend === 'up') return 'praise';
  if (o.roastOn && o.pctOfLimit >= 80) return 'roast';
  return 'neutral';
}

/** Deterministic pick (djb2 hash of the seed), so a message stays put across re-renders. */
export function pickVariant<T>(list: readonly T[], seed: string): T {
  let h = 5381;
  for (let i = 0; i < seed.length; i++) h = ((h << 5) + h + seed.charCodeAt(i)) | 0;
  return list[Math.abs(h) % list.length]!;
}

/** Mascot speech-bubble lines, with the same tone rule as notifications (spec §7, D-007). */
export function pickBubbles(o: { mood: Mood; trend: TrendDirection; roastOn: boolean }): readonly string[] {
  if (o.mood === 'happy' || o.mood === 'ok') return copy.bubble[o.mood];
  if (o.trend === 'up') return copy.bubbleImproving;
  if (!o.roastOn) return copy.bubbleGentle;
  return copy.bubble[o.mood];
}
