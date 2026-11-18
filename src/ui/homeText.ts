import { copy } from '../core/copy';
import { fill } from '../core/copy/copy';
import { baselineDay, isInBaseline } from '../core/limit/limit';
import type { DateKey, DayRecord, Settings, TrendResult } from '../core/types';

export function homeText(o: { record: DayRecord | null; settings: Settings; trend: TrendResult; today: DateKey }) {
  const used = o.record?.usage.totalMinutes ?? 0;
  const limit = o.settings.limitMinutes;
  const over = limit !== null && used > limit;
  const pct = limit === null ? 0 : Math.min(100, Math.round((used / limit) * 100));
  const limitMark = over ? 100 * limit / used : null;
  const usageLine = limit === null ? fill(copy.home.minutesToday, { used })
    : over ? fill(copy.home.overBy, { over: used - limit }) : fill(copy.home.usageOf, { used, limit });
  const limitLabel = over ? fill(copy.home.limitSummary, { n: limit }) : undefined;
  const measuringDay = limit !== null && isInBaseline(o.settings, o.today)
    ? fill(copy.home.measuringDay, { day: baselineDay(o.settings, o.today) }) : undefined;
  const d = o.trend.direction;
  const trendLine =
    d === 'up' ? fill(copy.home.trendUp, { diff: o.trend.diff })
    : d === 'down' ? fill(copy.home.trendDown, { diff: Math.abs(o.trend.diff) })
    : d === 'flat' ? copy.home.trendFlat
    : copy.home.trendNone;
  return { usageLine, over, pct, limitMark, limitLabel, measuringDay, trendLine, trendUp: d === 'up' ? true : d === 'down' ? false : null };
}
