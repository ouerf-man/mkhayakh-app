import { fromDateKey } from '../../core/dates';
import type { DailyUsage, DateKey } from '../../core/types';

/** fg = an activity resumed, bg = it paused, off = screen off or shutdown (modules/usage-android Events.kt). */
export type EventKind = 'fg' | 'bg' | 'off';
export interface UsageEvent { pkg: string; cls: string; kind: EventKind; t: number }
export interface Session { pkg: string; start: number; end: number }

/** Leaving an app and coming back within this gap counts as the same session (one open). */
export const MERGE_GAP_MS = 30_000;

/**
 * Foreground spans of the picked apps, clipped to [from, to). An app is in front from its first resumed
 * activity until all its activities paused, another app came to the front, or the screen went off.
 * Kotlin's Tracker (GuardService) follows the same rules for today's total.
 */
export function sessionsFrom(events: UsageEvent[], picked: ReadonlySet<string>, from: number, to: number): Session[] {
  const raw: Session[] = [];
  let front: string | null = null;
  let start = 0;
  const open = new Set<string>();
  const end = (t: number) => {
    if (front !== null && picked.has(front)) {
      const s = Math.max(start, from);
      const e = Math.min(t, to);
      if (e > s) raw.push({ pkg: front, start: s, end: e });
    }
    front = null;
    open.clear();
  };
  for (const ev of [...events].sort((a, b) => a.t - b.t)) {
    if (ev.kind === 'fg') {
      if (front !== ev.pkg) { end(ev.t); front = ev.pkg; start = ev.t; }
      open.add(ev.cls);
    } else if (ev.kind === 'bg') {
      if (front === ev.pkg) { open.delete(ev.cls); if (open.size === 0) end(ev.t); }
    } else end(ev.t);
  }
  end(to);

  const merged: Session[] = [];
  for (const s of raw) {
    const last = merged[merged.length - 1];
    if (last && last.pkg === s.pkg && s.start - last.end <= MERGE_GAP_MS) last.end = s.end;
    else merged.push({ ...s });
  }
  return merged;
}

const overlap = (s: Session, a: number, b: number) => Math.max(0, Math.min(s.end, b) - Math.max(s.start, a));
const minutes = (ms: number) => Math.round(ms / 60_000);

/** One day's usage from that day's sessions. `minutesByApp` is keyed by package name. */
export function summarize(date: DateKey, sessions: Session[]): DailyUsage {
  const hour = (h: number) => { const d = fromDateKey(date); d.setHours(h); return d.getTime(); };
  const [h0, h5, h23, h24] = [hour(0), hour(5), hour(23), hour(24)];
  let total = 0, night = 0, longest = 0;
  const byApp: Record<string, number> = {};
  for (const s of sessions) {
    const len = s.end - s.start;
    total += len;
    longest = Math.max(longest, len);
    byApp[s.pkg] = (byApp[s.pkg] ?? 0) + len;
    night += overlap(s, h0, h5) + overlap(s, h23, h24);
  }
  const totalMinutes = minutes(total);
  return {
    date, totalMinutes,
    minutesByApp: Object.fromEntries(Object.entries(byApp).map(([k, v]) => [k, minutes(v)])),
    nightMinutes: Math.min(minutes(night), totalMinutes),
    longestSessionMin: minutes(longest),
    opens: sessions.length,
  };
}
