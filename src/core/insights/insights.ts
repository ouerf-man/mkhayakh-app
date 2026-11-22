import { addDays, daysBetween, fromDateKey } from '../dates';
import type { DateKey, DayRecord, HistoryMap, Settings } from '../types';

const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
const under = (r: DayRecord) => r.limitMinutes !== null && r.usage.totalMinutes <= r.limitMinutes;

/** Runs of days in a row under the limit (D-052). A missing day breaks a run; today counts while it is under. */
export function streaks(history: HistoryMap, today: DateKey): { current: number; best: number } | null {
  const dates = Object.keys(history).filter((d) => d <= today).sort();
  if (!dates.some((d) => history[d]!.limitMinutes !== null)) return null;
  let best = 0;
  let run = 0;
  let prev: DateKey | null = null;
  for (const d of dates) {
    run = !under(history[d]!) ? 0 : prev !== null && daysBetween(prev, d) === 1 ? run + 1 : 1;
    best = Math.max(best, run);
    prev = d;
  }
  let current = 0;
  for (let d = history[today] ? today : addDays(today, -1); history[d] && under(history[d]!); d = addDays(d, -1)) current++;
  return { current, best };
}

/** Minutes saved on finished days since the measuring week, compared with its average. Can be negative. */
export function minutesWonBack(history: HistoryMap, settings: Settings, today: DateKey): number | null {
  const { onboardedAt: start, baselineEndsOn: end } = settings;
  if (!start || !end || today <= end) return null;
  const days = Object.entries(history);
  const base = days.filter(([d]) => d >= start && d < end).map(([, r]) => r.usage.totalMinutes);
  if (base.length < 3) return null;
  const avg = mean(base);
  return Math.round(days.filter(([d]) => d >= end && d < today).reduce((a, [, r]) => a + avg - r.usage.totalMinutes, 0));
}

/** Average HP of 4 rolling 7-day windows, index 0 ending today; null when a window has fewer than 3 days. */
export function weekBars(history: HistoryMap, today: DateKey): (number | null)[] {
  return [0, 1, 2, 3].map((w) => {
    const hps = [0, 1, 2, 3, 4, 5, 6].map((i) => history[addDays(today, -(7 * w + i))]?.hp).filter((h): h is number => h !== undefined);
    return hps.length >= 3 ? Math.round(mean(hps)) : null;
  });
}

/** «نرجع» vs extra-time taps on the block screen over all history. */
export function shieldOutcome(history: HistoryMap): { back: number; extra: number; pct: number } | null {
  let back = 0;
  let extra = 0;
  for (const r of Object.values(history)) {
    back += r.taps.back;
    extra += r.taps.extra;
  }
  return back + extra < 3 ? null : { back, extra, pct: Math.round((100 * back) / (back + extra)) };
}

/** Weekday (Date#getDay) with the lowest average HP, once there are 14 days; each weekday needs 2 days. */
export function hardestWeekday(history: HistoryMap): { weekday: number; hp: number } | null {
  const days = Object.entries(history);
  if (days.length < 14) return null;
  const by: number[][] = [[], [], [], [], [], [], []];
  for (const [d, r] of days) by[fromDateKey(d).getDay()]!.push(r.hp);
  let worst: { weekday: number; hp: number } | null = null;
  by.forEach((hps, weekday) => {
    if (hps.length < 2) return;
    const hp = Math.round(mean(hps));
    if (!worst || hp < worst.hp) worst = { weekday, hp };
  });
  return worst;
}
