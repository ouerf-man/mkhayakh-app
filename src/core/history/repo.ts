import type { Settings } from '../types';

export function defaultSettings(): Settings {
  return {
    onboardedAt: null,
    baselineEndsOn: null,
    limitMinutes: null,
    limitSetOn: null,
    limitIsOverride: false,
    extraTapsPerDay: 3,
    quietHours: { start: '23:00', end: '07:00' },
    notificationsOn: true,
    roastOn: true,
  };
}
