import { addDays, monthOf } from '../dates';
import type { DateKey, HistoryMap, TrendResult } from '../types';

const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;

function windowHps(history: HistoryMap, today: DateKey, offset: number): number[] {
  const hps: number[] = [];
  for (let i = 0; i < 7; i++) {
    const r = history[addDays(today, -(offset + i))];
    if (r) hps.push(r.hp);
  }
  return hps;
}

export function trend(history: HistoryMap, today: DateKey): TrendResult {
  const current = windowHps(history, today, 0);
  const previous = windowHps(history, today, 7);
  if (current.length < 3 || previous.length < 3) return { direction: 'none', diff: 0 };
  const diff = Math.round(mean(current) - mean(previous));
  return { direction: diff >= 3 ? 'up' : diff <= -3 ? 'down' : 'flat', diff };
}

export function monthAverage(history: HistoryMap, month: string): number | null {
  const hps = Object.entries(history).filter(([d]) => monthOf(d) === month).map(([, r]) => r.hp);
  return hps.length ? Math.round(mean(hps)) : null;
}

export function overall(history: HistoryMap): { days: number; averageHp: number | null } {
  const hps = Object.values(history).map((r) => r.hp);
  return { days: hps.length, averageHp: hps.length ? Math.round(mean(hps)) : null };
}

export function bestDay(history: HistoryMap, month: string): { date: DateKey; hp: number } | null {
  let best: { date: DateKey; hp: number } | null = null;
  for (const d of Object.keys(history).filter((k) => monthOf(k) === month).sort()) {
    const hp = history[d]!.hp;
    if (!best || hp > best.hp) best = { date: d, hp };
  }
  return best;
}
