import { addDays } from '../dates';
import { computeHp, moodFor } from '../score/score';
import type { DateKey, DayRecord, HealLog, Settings } from '../types';

export interface WidgetText { hp: string; left: string; over: string; empty: string }
export interface WidgetPayload {
  v: 1; days: Record<DateKey, [number, number][]>; text: WidgetText; limit: number | null; rtl: boolean; url: string;
}

const STEP = 5;
const MAX = 600;

/** HP for each tracked-minutes step, with today's taps, night minutes and healing held (D-060). */
function rows(record: Pick<DayRecord, 'usage' | 'taps' | 'limitMinutes'>, heal: HealLog | undefined, freeExtras: number): [number, number][] {
  const out: [number, number][] = [];
  for (let m = 0; m <= MAX; m += STEP) {
    out.push([m, computeHp({ ...record.usage, totalMinutes: m }, record.taps, record.limitMinutes, heal, freeExtras)]);
  }
  return out;
}

/**
 * What the home/lock-screen widget needs to show the brain without the app (D-060): a minutes→HP table for
 * today and tomorrow, so the widget never copies the score. Native code reads today's minutes itself.
 */
export function widgetPayload(o: {
  today: DateKey; settings: Settings; todayRecord: DayRecord | null; heal?: HealLog; text: WidgetText; rtl: boolean;
}): WidgetPayload {
  const { today, settings, todayRecord, heal, text, rtl } = o;
  const tomorrow = addDays(today, 1);
  const tomorrowLimit = settings.pendingLimit?.from === tomorrow ? settings.pendingLimit.minutes : settings.limitMinutes;
  const blank = (date: DateKey, limitMinutes: number | null) =>
    ({ usage: { date, totalMinutes: 0, nightMinutes: 0 }, taps: { back: 0, extra: 0 }, limitMinutes });
  return {
    v: 1,
    days: {
      [today]: rows(todayRecord ?? blank(today, settings.limitMinutes), heal, settings.extraTapsPerDay),
      [tomorrow]: rows(blank(tomorrow, tomorrowLimit), undefined, settings.extraTapsPerDay),
    },
    text, limit: settings.limitMinutes, rtl, url: 'mkhayakh://',
  };
}

export type MoodIcon = 'Tired' | 'Rotting' | null;

/** The opt-in app icon follows yesterday's final mood (D-060): happy/ok keep the main icon. */
export function moodIconFor(hp: number | undefined): MoodIcon {
  if (hp === undefined) return null;
  const mood = moodFor(hp);
  return mood === 'tired' ? 'Tired' : mood === 'rotting' || mood === 'yogurt' ? 'Rotting' : null;
}
