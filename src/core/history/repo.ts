import { addDays, daysBetween } from '../dates';
import { MAX_LIMIT, MIN_LIMIT } from '../limit/limit';
import { countIn, dateKey, object, parse, safeHeal, validDay } from './validation';
import { TEA } from '../games/teaDaily';
import { HOOD, type HoodProgress } from '../games/hoodDaily';
import { parsePuzzleDay, type PuzzleProgress, type PuzzleSchedule } from '../games/puzzleDaily';
import type { DateKey, DayRecord, GameId, HealLog, HistoryMap, Settings } from '../types';
import type { KeyValueStore } from './store';

const HEAL_PREFIX = 'heal.';
const BEST_PREFIX = 'best.';
const OPENS_KEY = 'nudge.opens';
const MAX_OPENS = 14;


const DAY_PREFIX = 'day.';
const SETTINGS_KEY = 'settings';

export function defaultSettings(): Settings {
  return {
    onboardedAt: null,
    baselineEndsOn: null,
    limitMinutes: null,
    limitReviewDone: false,
    limitSetOn: null,
    limitIsOverride: false,
    pendingLimit: null,
    extraTapsPerDay: 3,
    quietHours: { start: '23:00', end: '07:00' },
    notificationsOn: true,
    roastOn: true,
    nudgesOn: true,
    moodIcon: true, // D-070: on by default
    liveOn: true,
    shareHideMinutes: false,
  };
}

export class HistoryRepo {
  constructor(private readonly kv: KeyValueStore) {}

  getAll(): HistoryMap {
    const out: HistoryMap = {};
    for (const key of this.kv.getAllKeys()) {
      if (!key.startsWith(DAY_PREFIX)) continue;
      const date = key.slice(DAY_PREFIX.length);
      const record = this.get(date);
      if (record) out[date] = record;
    }
    return out;
  }

  get(date: DateKey): DayRecord | undefined {
    const raw = this.kv.getString(DAY_PREFIX + date);
    const record = parse(raw);
    return validDay(record, date) ? { ...record, ...(record.heal === undefined ? {} : { heal: safeHeal(record.heal) }) } : undefined;
  }

  put(r: DayRecord): void {
    this.kv.set(DAY_PREFIX + r.usage.date, JSON.stringify(r));
  }

  getSettings(): Settings {
    const raw = this.kv.getString(SETTINGS_KEY);
    const value = object(parse(raw)); const defaults = defaultSettings();
    if (!value) return defaults;
    const onboardedAt = dateKey(value.onboardedAt) ? value.onboardedAt : null;
    const baselineEndsOn = onboardedAt
      ? dateKey(value.baselineEndsOn) && daysBetween(onboardedAt, value.baselineEndsOn) === 7 ? value.baselineEndsOn : addDays(onboardedAt, 7) : null;
    const limitMinutes = onboardedAt && countIn(value.limitMinutes, MIN_LIMIT, MAX_LIMIT) ? value.limitMinutes : null;
    const pending = object(value.pendingLimit);
    const pendingLimit = limitMinutes !== null && pending && countIn(pending.minutes, MIN_LIMIT, MAX_LIMIT) && dateKey(pending.from)
      ? { minutes: pending.minutes, from: pending.from } : null;
    const quiet = object(value.quietHours);
    const time = (v: unknown): v is string => typeof v === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(v);
    return { onboardedAt, baselineEndsOn, limitMinutes,
      // Older installs with a limit already began tapering under D-011.
      limitReviewDone: limitMinutes !== null && (value.limitReviewDone === undefined || value.limitReviewDone === true),
      limitSetOn: limitMinutes === null ? null : dateKey(value.limitSetOn) ? value.limitSetOn : baselineEndsOn,
      limitIsOverride: typeof value.limitIsOverride === 'boolean' ? value.limitIsOverride : defaults.limitIsOverride,
      pendingLimit,
      extraTapsPerDay: countIn(value.extraTapsPerDay, 0, 3) ? value.extraTapsPerDay : defaults.extraTapsPerDay,
      notificationsOn: typeof value.notificationsOn === 'boolean' ? value.notificationsOn : defaults.notificationsOn,
      roastOn: typeof value.roastOn === 'boolean' ? value.roastOn : defaults.roastOn,
      nudgesOn: typeof value.nudgesOn === 'boolean' ? value.nudgesOn : defaults.nudgesOn,
      moodIcon: typeof value.moodIcon === 'boolean' ? value.moodIcon : defaults.moodIcon,
      liveOn: typeof value.liveOn === 'boolean' ? value.liveOn : defaults.liveOn,
      shareHideMinutes: typeof value.shareHideMinutes === 'boolean' ? value.shareHideMinutes : defaults.shareHideMinutes,
      quietHours: quiet && time(quiet.start) && time(quiet.end) ? { start: quiet.start, end: quiet.end } : defaults.quietHours,
    };
  }

  saveSettings(s: Settings): void {
    this.kv.set(SETTINGS_KEY, JSON.stringify(s));
  }
  getHeal(date: DateKey): HealLog {
    const raw = this.kv.getString(HEAL_PREFIX + date);
    return safeHeal(parse(raw));
  }

  putHeal(date: DateKey, log: HealLog): void {
    this.kv.set(HEAL_PREFIX + date, JSON.stringify(log));
  }

  getBest(game: GameId): number | null {
    const raw = this.kv.getString(BEST_PREFIX + game);
    const score = raw === undefined || raw.trim() === '' ? NaN : Number(raw);
    return countIn(score, 0, Number.MAX_SAFE_INTEGER) ? score : null;
  }

  /** A daily puzzle's progress for `today` (D-048, D-067); broken values fall back to a fresh day (D-031).
   *  Keys: `<id>.day` and `<id>.solved` (hood: `hood.day`, `hood.solved`, unchanged). */
  getPuzzle(s: PuzzleSchedule, today: DateKey): PuzzleProgress {
    const raw = this.kv.getString(`${s.id}.solved`);
    const solved = raw === undefined || raw.trim() === '' ? NaN : Number(raw);
    return { day: parsePuzzleDay(s, parse(this.kv.getString(`${s.id}.day`)), today), solved: countIn(solved, 0, Number.MAX_SAFE_INTEGER) ? solved : 0 };
  }

  putPuzzle(s: PuzzleSchedule, p: PuzzleProgress): void {
    this.kv.set(`${s.id}.day`, JSON.stringify(p.day));
    this.kv.set(`${s.id}.solved`, String(p.solved));
  }

  getHood(today: DateKey): HoodProgress { return this.getPuzzle(HOOD, today); }
  putHood(p: HoodProgress): void { this.putPuzzle(HOOD, p); }
  getTea(today: DateKey): PuzzleProgress { return this.getPuzzle(TEA, today); }
  putTea(p: PuzzleProgress): void { this.putPuzzle(TEA, p); }

  /** First app open of each recent day (D-059 reminder hour), oldest first. Broken entries are dropped. */
  getFirstOpens(): Date[] {
    const list = parse(this.kv.getString(OPENS_KEY));
    if (!Array.isArray(list)) return [];
    return list.filter((v): v is number => typeof v === 'number' && Number.isFinite(v)).map((t) => new Date(t)).slice(-MAX_OPENS);
  }

  /** Records `now` if it is the first open of its local day; returns the updated list. */
  recordOpen(now: Date): Date[] {
    const opens = this.getFirstOpens();
    const last = opens[opens.length - 1];
    if (last && last.toDateString() === now.toDateString()) return opens;
    const next = [...opens.filter((d) => d.getTime() < now.getTime()), now].slice(-MAX_OPENS);
    this.kv.set(OPENS_KEY, JSON.stringify(next.map((d) => d.getTime())));
    return next;
  }

  /** Saves the score if it beats the record; returns true for a new record. */
  putBest(game: GameId, score: number): boolean {
    if (!countIn(score, 0, Number.MAX_SAFE_INTEGER)) return false;
    const best = this.getBest(game);
    if (best !== null && score <= best) return false;
    this.kv.set(BEST_PREFIX + game, String(score));
    return true;
  }
}
