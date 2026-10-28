export type DateKey = string; // 'YYYY-MM-DD', device local time

export type Mood = 'happy' | 'ok' | 'tired' | 'rotting' | 'yogurt';

export interface DailyUsage {
  date: DateKey;
  totalMinutes: number;
  minutesByApp?: Record<string, number>;
  nightMinutes: number;
  longestSessionMin?: number;
  opens?: number;
}

export interface ShieldTaps {
  back: number;
  extra: number;
}

export interface DayRecord {
  usage: DailyUsage;
  taps: ShieldTaps;
  limitMinutes: number | null;
  hp: number;
}

export type HistoryMap = Record<DateKey, DayRecord>;

export interface Settings {
  onboardedAt: DateKey | null;
  baselineEndsOn: DateKey | null;
  limitMinutes: number | null;
  limitSetOn: DateKey | null;
  limitIsOverride: boolean;
  extraTapsPerDay: number;
  quietHours: { start: string; end: string };
  notificationsOn: boolean;
  roastOn: boolean;
}

export type TrendDirection = 'up' | 'down' | 'flat' | 'none';
export interface TrendResult {
  direction: TrendDirection;
  diff: number;
}

export type Tone = 'praise' | 'neutral' | 'roast';

export interface InterventionPlan {
  limitMinutes: number | null;
  extraTapsPerDay: number;
  messages: { at50: string[]; at80: string[]; at100: string[]; evening: string[] };
  shield: { title: string; subtitle: string; back: string; extra: string; noExtra: string };
  quietHours: { start: string; end: string };
  notificationsOn: boolean;
}

export type AuthStatus = 'granted' | 'denied' | 'notDetermined';

export interface UsageSource {
  requestAuthorization(): Promise<'granted' | 'denied'>;
  authorizationStatus(): Promise<AuthStatus>;
  /** True once the user has chosen at least one app to track (the picker itself is a screen: app/pick-apps.tsx). */
  hasPickedApps(): Promise<boolean>;
  getUsage(date: DateKey): Promise<DailyUsage>;
  getShieldTaps(date: DateKey): Promise<ShieldTaps>;
  applyPlan(plan: InterventionPlan): Promise<void>;
}
