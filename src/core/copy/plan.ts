import { isInBaseline } from '../limit/limit';
import type { DateKey, InterventionPlan, Settings, TrendResult } from '../types';
import { copy } from './index';
import { formatHp, pickTone, pickVariant } from './copy';

export function buildInterventionPlan(o: { settings: Settings; trend: TrendResult; today: DateKey }): InterventionPlan {
  const { settings, trend, today } = o;
  const tone = (pctOfLimit: number) => pickTone({ trend: trend.direction, pctOfLimit, roastOn: settings.roastOn });
  const shieldTone = tone(100); // the shield only appears at 100%
  const eveningTone = trend.direction === 'up' ? 'praise' : trend.direction === 'down' && settings.roastOn ? 'roast' : 'neutral';
  return {
    limitMinutes: isInBaseline(settings, today) ? null : settings.limitMinutes,
    extraTapsPerDay: settings.extraTapsPerDay,
    messages: {
      at50: [...copy.messages.at50[tone(50)]],
      at80: [...copy.messages.at80[tone(80)]],
      at100: [...copy.messages.at100[tone(100)]],
      evening: [...copy.messages.evening[eveningTone]], // static text: the iOS extension can't insert today's minutes (D-017)
    },
    shield: {
      fact: pickVariant(copy.facts, `${today}:fact`),
      // one variant per day (seeded), so the shield doesn't change text between taps
      title: pickVariant(copy.shield.title[shieldTone], `${today}:shield:title`),
      subtitle: pickVariant(copy.shield.subtitle[shieldTone], `${today}:shield:subtitle`),
      back: formatHp(copy.shield.back),
      extra: formatHp(copy.shield.extra, { left: settings.extraTapsPerDay }), // wave 2 refills {left} per tap
      noExtra: copy.shield.noExtra,
    },
    quietHours: settings.quietHours,
    notificationsOn: settings.notificationsOn,
  };
}
