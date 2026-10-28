import type { DateKey, DayRecord, HistoryMap, Settings } from '../types';
import type { KeyValueStore } from './store';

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
}
