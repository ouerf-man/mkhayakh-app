import { addDays } from '../dates';
import { computeHp } from '../score/score';
import { livePayload, type LivePayload, type LiveText } from '../live/live';
import type { DateKey, DayRecord, HealLog, Settings } from '../types';

export interface WidgetText { hp: string; left: string; over: string; empty: string }
export interface WidgetPayload {
  v: 1; days: Record<DateKey, [number, number][]>; text: WidgetText;
  /** Today's limit. Older native readers use only this. */
  limit: number | null;
  /** Each day's own limit (a taper's pendingLimit starts tomorrow); readers fall back to `limit`. */
  limits: Record<DateKey, number | null>;
  rtl: boolean; url: string;
  /** Camera bar (D-064): iOS Live Activity and Android Live Update read the same table. */
  live: LivePayload;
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
  today: DateKey; settings: Settings; todayRecord: DayRecord | null; heal?: HealLog; text: WidgetText; liveText: LiveText; rtl: boolean;
}): WidgetPayload {
  const { today, settings, todayRecord, heal, text, liveText, rtl } = o;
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
    text, limit: settings.limitMinutes, limits: { [today]: settings.limitMinutes, [tomorrow]: tomorrowLimit }, rtl, url: 'mkhayakh://',
    live: livePayload({ on: settings.liveOn, limitMinutes: settings.limitMinutes, text: liveText }),
  };
}

