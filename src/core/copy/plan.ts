import type { DateKey, InterventionPlan, Settings, TrendResult } from '../types';
import { copy } from './index';
import { fill, formatHp, pickTone, pickVariant } from './copy';

/**
 * `streak`: days in a row under the limit before today (D-052); ≥ 3 turns the 80 % alert into a streak line.
 * `lowHpMinutes`: where today's HP drops below 40 while the puzzle is unsolved (D-059).
 */
export function buildInterventionPlan(o: {
  settings: Settings; trend: TrendResult; today: DateKey; streak?: number; lowHpMinutes?: number | null;
}): InterventionPlan {
  const { settings, trend, today, streak = 0, lowHpMinutes = null } = o;
  const tone = (pctOfLimit: number) => pickTone({ trend: trend.direction, pctOfLimit, roastOn: settings.roastOn });
  const shieldTone = tone(100); // the shield only appears at 100%
  const eveningTone = trend.direction === 'up' ? 'praise' : trend.direction === 'down' && settings.roastOn ? 'roast' : 'neutral';
  return {
    limitMinutes: settings.limitMinutes,
    extraTapsPerDay: settings.extraTapsPerDay,
    messages: {
      at50: [...copy.messages.at50[tone(50)]],
      at80: streak >= 3
        ? copy.nudges.streakRisk.map((s) => fill(s, { n: streak }))
        : [...copy.messages.at80[tone(80)]],
      at100: [...copy.messages.at100[tone(100)]],
      evening: [...copy.messages.evening[eveningTone]], // static text: the iOS extension can't insert today's minutes (D-017)
      puzzle: [...copy.nudges.puzzle[tone(80)]],
      over30: copy.nudges.over.map((s) => fill(s, { n: 30 })),
      over60: copy.nudges.over.map((s) => fill(s, { n: 60 })),
    },
    lowHpMinutes,
    day: today,
    at80ForDay: streak >= 3,
    shield: {
      fact: fill(copy.shield.factLine, { fact: pickVariant(copy.facts, `${today}:fact`) }),
      // one variant per day (seeded), so the shield doesn't change text between taps
      title: pickVariant(copy.shield.title[shieldTone], `${today}:shield:title`),
      subtitle: pickVariant(copy.shield.subtitle[shieldTone], `${today}:shield:subtitle`),
      back: formatHp(copy.shield.back),
      extra: formatHp(copy.shield.extra, { left: settings.extraTapsPerDay }), // wave 2 refills {left} per tap
      backPaid: copy.shield.backPaid,
      extraLate: formatHp(copy.shield.extraLate),
      noExtra: formatHp(copy.shield.noExtra),
    },
    quietHours: settings.quietHours,
    notificationsOn: settings.notificationsOn,
  };
}
