import { moodFor } from '../score/score';

export type MoodIcon = 'Tired' | 'Rotting' | null;

/** The opt-in app icon follows yesterday's final mood (D-060): happy/ok keep the main icon. */
export function moodIconFor(hp: number | undefined): MoodIcon {
  if (hp === undefined) return null;
  const mood = moodFor(hp);
  return mood === 'tired' ? 'Tired' : mood === 'rotting' || mood === 'yogurt' ? 'Rotting' : null;
}
