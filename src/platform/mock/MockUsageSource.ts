import type { AuthStatus, DailyUsage, DateKey, InterventionPlan, ShieldTaps, UsageSource } from '../../core/types';

type Scenario = 'random' | 'heavy' | 'light';
const RANGE: Record<Scenario, [number, number]> = { random: [10, 200], heavy: [120, 300], light: [5, 45] };

function hash(s: string): number {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

/** Fake, deterministic usage for the simulator, tests and demos. Never used in release builds. */
export class MockUsageSource implements UsageSource {
  lastPlan: InterventionPlan | null = null;
  private usage = new Map<DateKey, DailyUsage | null>();
  private taps = new Map<DateKey, ShieldTaps>();
  private auth: AuthStatus;
  private scenario: Scenario;

  constructor(opts: { scenario?: Scenario; auth?: AuthStatus } = {}) {
    this.scenario = opts.scenario ?? 'random';
    this.auth = opts.auth ?? 'granted';
  }

  setUsage(u: DailyUsage) { this.usage.set(u.date, u); }
  setMissingUsage(date: DateKey) { this.usage.set(date, null); }
  setTaps(date: DateKey, t: ShieldTaps) { this.taps.set(date, t); }
  setAuth(a: AuthStatus) { this.auth = a; }

  async requestAuthorization() {
    if (this.auth === 'notDetermined') this.auth = 'granted';
    return this.auth === 'granted' ? 'granted' : 'denied';
  }
  async authorizationStatus() { return this.auth; }
  async hasPickedApps() { return true; }

  async getUsage(date: DateKey): Promise<DailyUsage | null> {
    const set = this.usage.get(date);
    if (set !== undefined) return set;
    const [min, max] = RANGE[this.scenario];
    const total = min + (hash(date) % (max - min + 1));
    const totalMinutes = 5 * Math.round(total / 5); // iOS reports in 5-minute steps
    const night = 5 * Math.round((totalMinutes * (hash(date + 'n') % 30)) / 100 / 5);
    return {
      date, totalMinutes, nightMinutes: Math.min(night, totalMinutes),
      minutesByApp: { tiktok: Math.round(totalMinutes * 0.65), instagram: totalMinutes - Math.round(totalMinutes * 0.65) },
    };
  }

  async getShieldTaps(date: DateKey): Promise<ShieldTaps> {
    return this.taps.get(date) ?? { back: 0, extra: 0 };
  }

  async applyPlan(plan: InterventionPlan) { this.lastPlan = plan; }
}
