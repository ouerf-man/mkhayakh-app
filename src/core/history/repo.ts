import { emptyHeal } from '../heal/heal';
import type { DateKey, DayRecord, GameId, HealLog, HistoryMap, Settings } from '../types';
import type { KeyValueStore } from './store';

const HEAL_PREFIX = 'heal.';
const BEST_PREFIX = 'best.';


const DAY_PREFIX = 'day.';
const SETTINGS_KEY = 'settings';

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

export class HistoryRepo {
  constructor(private readonly kv: KeyValueStore) {}

  getAll(): HistoryMap {
    const out: HistoryMap = {};
    for (const key of this.kv.getAllKeys()) {
      if (!key.startsWith(DAY_PREFIX)) continue;
      const raw = this.kv.getString(key);
      if (raw) out[key.slice(DAY_PREFIX.length)] = JSON.parse(raw) as DayRecord;
    }
    return out;
  }

  get(date: DateKey): DayRecord | undefined {
    const raw = this.kv.getString(DAY_PREFIX + date);
    return raw ? (JSON.parse(raw) as DayRecord) : undefined;
  }

  put(r: DayRecord): void {
    this.kv.set(DAY_PREFIX + r.usage.date, JSON.stringify(r));
  }

  getSettings(): Settings {
    const raw = this.kv.getString(SETTINGS_KEY);
    return { ...defaultSettings(), ...(raw ? (JSON.parse(raw) as Partial<Settings>) : {}) };
  }

  saveSettings(s: Settings): void {
    this.kv.set(SETTINGS_KEY, JSON.stringify(s));
  }
  getHeal(date: DateKey): HealLog {
    const raw = this.kv.getString(HEAL_PREFIX + date);
    return raw ? { ...emptyHeal(), ...(JSON.parse(raw) as Partial<HealLog>) } : emptyHeal();
  }

  putHeal(date: DateKey, log: HealLog): void {
    this.kv.set(HEAL_PREFIX + date, JSON.stringify(log));
  }

  getBest(game: GameId): number | null {
    const raw = this.kv.getString(BEST_PREFIX + game);
    return raw === undefined ? null : Number(raw);
  }

  /** Saves the score if it beats the record; returns true for a new record. */
  putBest(game: GameId, score: number): boolean {
    const best = this.getBest(game);
    if (best !== null && score <= best) return false;
    this.kv.set(BEST_PREFIX + game, String(score));
    return true;
  }
}
