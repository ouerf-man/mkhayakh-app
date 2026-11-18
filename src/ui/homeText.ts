import { copy } from '../core/copy';
import { fill } from '../core/copy/copy';
import { baselineDay, isInBaseline } from '../core/limit/limit';
import type { DateKey, DayRecord, Settings, TrendResult } from '../core/types';

export function homeText(o: { record: DayRecord | null; settings: Settings; trend: TrendResult; today: DateKey }) {
  const used = o.record?.usage.totalMinutes ?? 0;
  const limit = o.settings.limitMinutes;
  let usageLine: string;
  let over = false;
  let pct = 0;
  let limitMark: number | null = null;
  if (isInBaseline(o.settings, o.today) || limit === null) {
    usageLine = fill(copy.home.baselineDay, { day: baselineDay(o.settings, o.today) });
  } else {
    over = used > limit;
    if (over) limitMark = 100 * limit / used;
    pct = Math.min(100, Math.round((used / limit) * 100));
    usageLine = over ? fill(copy.home.overBy, { over: used - limit }) : fill(copy.home.usageOf, { used, limit });
  }
  const d = o.trend.direction;
  const trendLine =
    d === 'up' ? fill(copy.home.trendUp, { diff: o.trend.diff })
    : d === 'down' ? fill(copy.home.trendDown, { diff: Math.abs(o.trend.diff) })
    : d === 'flat' ? copy.home.trendFlat
    : copy.home.trendNone;
  return { usageLine, over, pct, limitMark, trendLine, trendUp: d === 'up' ? true : d === 'down' ? false : null };
}
