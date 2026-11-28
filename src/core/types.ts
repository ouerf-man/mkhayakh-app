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
  heal?: HealLog;
  limitMinutes: number | null;
  hp: number;
}

export type HistoryMap = Record<DateKey, DayRecord>;

export interface Settings {
  onboardedAt: DateKey | null;
  baselineEndsOn: DateKey | null;
  limitMinutes: number | null;
  limitReviewDone: boolean;
  limitSetOn: DateKey | null;
  limitIsOverride: boolean;
  /** An accepted day-8 suggestion waiting for its first day (D-040). */
  pendingLimit: { minutes: number; from: DateKey } | null;
  extraTapsPerDay: number;
  quietHours: { start: string; end: string };
  notificationsOn: boolean;
  roastOn: boolean;
  /** Daily check-in / comeback / last-call reminders (D-059). */
  nudgesOn: boolean;
  /** iOS app icon follows yesterday's mood (D-060), opt-in. */
  moodIcon: boolean;
  /** مخيّخ next to the camera from 80 % of the limit: iOS Live Activity, Android Live Update (D-064). On by default. */
  liveOn: boolean;
  /** «خبّي الدقايق» on the «نهارك» story (D-068). */
  shareHideMinutes: boolean;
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
  messages: {
    at50: string[]; at80: string[]; at100: string[]; evening: string[];
    /** Low-HP puzzle nudge and over-limit alerts (D-059); absent = none. */
    puzzle?: string[]; over30?: string[]; over60?: string[];
  };
  /** Tracked minutes where HP drops below 40 today (D-059); null/absent = no puzzle nudge. */
  lowHpMinutes?: number | null;
  /** The day this plan was built for. Day-bound alerts (puzzle, streak line) stay quiet on other days. */
  day?: DateKey;
  /** True when `messages.at80` is the streak line, which names that day's streak (D-052). */
  at80ForDay?: boolean;
  shield: { title: string; subtitle: string; fact: string; back: string; backPaid: string; extra: string; extraLate: string; noExtra: string };
  quietHours: { start: string; end: string };
  notificationsOn: boolean;
}

export type AuthStatus = 'granted' | 'denied' | 'notDetermined';

export interface UsageSource {
  requestAuthorization(): Promise<'granted' | 'denied'>;
  authorizationStatus(): Promise<AuthStatus>;
  /** True once the user has chosen at least one app to track (the picker itself is a screen: app/pick-apps.tsx). */
  hasPickedApps(): Promise<boolean>;
  /** Null means no data for the date. A measured day with zero minutes is still usage data. */
  getUsage(date: DateKey): Promise<DailyUsage | null>;
  getShieldTaps(date: DateKey): Promise<ShieldTaps>;
  applyPlan(plan: InterventionPlan): Promise<void>;
}

export type GameId = 'focus' | 'memory' | 'odd' | 'hood' | 'tea';

/** Healing earned today (D-020, D-021). Stored per day in HistoryRepo under `heal.<date>`. */
export interface HealLog {
  games: number;
  breaks: number;
}
