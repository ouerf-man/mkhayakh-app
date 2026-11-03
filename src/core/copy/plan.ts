import { isInBaseline } from '../limit/limit';
import type { DateKey, InterventionPlan, Settings, TrendResult } from '../types';
import { ar } from './ar-TN';
import { fill, pickTone, pickVariant } from './copy';

export function buildInterventionPlan(o: { settings: Settings; trend: TrendResult; today: DateKey }): InterventionPlan {
  const { settings, trend, today } = o;
  const tone = (pctOfLimit: number) => pickTone({ trend: trend.direction, pctOfLimit, roastOn: settings.roastOn });
  const shieldTone = tone(100); // the shield only appears at 100%
  const eveningTone = trend.direction === 'up' ? 'praise' : trend.direction === 'down' && settings.roastOn ? 'roast' : 'neutral';
  return {
    limitMinutes: isInBaseline(settings, today) ? null : settings.limitMinutes,
    extraTapsPerDay: settings.extraTapsPerDay,
    messages: {
      at50: [...ar.messages.at50[tone(50)]],
      at80: [...ar.messages.at80[tone(80)]],
      at100: [...ar.messages.at100[tone(100)]],
      evening: [...ar.messages.evening[eveningTone]], // static text: the iOS extension can't insert today's minutes (D-017)
    },
    shield: {
      fact: pickVariant(ar.facts, `${today}:fact`),
      // one variant per day (seeded), so the shield doesn't change text between taps
      title: pickVariant(ar.shield.title[shieldTone], `${today}:shield:title`),
      subtitle: pickVariant(ar.shield.subtitle[shieldTone], `${today}:shield:subtitle`),
      back: ar.shield.back,
      extra: fill(ar.shield.extra, { left: settings.extraTapsPerDay }), // wave 2 refills {left} per tap
      noExtra: ar.shield.noExtra,
    },
    quietHours: settings.quietHours,
    notificationsOn: settings.notificationsOn,
  };
}
