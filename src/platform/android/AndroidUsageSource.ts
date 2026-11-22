import { mkUsage, type MkUsageNative } from '../../../modules/usage-android';
import { getLanguage, isRtl } from '../../core/copy';
import { addDays, daysBetween, fromDateKey, toDateKey } from '../../core/dates';
import type { AuthStatus, DailyUsage, DateKey, InterventionPlan, ShieldTaps, UsageSource } from '../../core/types';
import { buildGuardPlan } from './plan';
import { sessionsFrom, summarize } from './usageMath';

/** Android keeps detailed usage events for about a week; older days keep their stored record (sync). */
const HISTORY_DAYS = 6;
/** Reads a little before midnight so a session already open at 00:00 is seen. */
const LOOKBACK_MS = 3 * 60 * 60_000;

export class AndroidUsageSource implements UsageSource {
  private native: () => MkUsageNative;
  private now: () => Date;

  constructor(o: { native?: () => MkUsageNative; now?: () => Date } = {}) {
    this.native = o.native ?? mkUsage;
    this.now = o.now ?? (() => new Date());
  }

  private granted(): boolean {
    const n = this.native();
    return n.hasUsageAccess() && n.canDrawOverlays();
  }

  /** The two grants live in Settings pages opened by the permissions screen; this never navigates (it also runs from refresh). */
  async requestAuthorization(): Promise<'granted' | 'denied'> {
    this.native().markAsked();
    return this.granted() ? 'granted' : 'denied';
  }

  async authorizationStatus(): Promise<AuthStatus> {
    if (this.granted()) return 'granted';
    return this.native().wasAsked() ? 'denied' : 'notDetermined';
  }

  async hasPickedApps(): Promise<boolean> {
    return this.native().getPickedApps().length > 0;
  }

  async getUsage(date: DateKey): Promise<DailyUsage | null> {
    const n = this.native();
    const now = this.now();
    const today = toDateKey(now);
    const since = n.monitoringSince();
    if (!since || date < since || date > today || daysBetween(date, today) > HISTORY_DAYS) return null;
    const from = fromDateKey(date).getTime();
    const to = date === today ? now.getTime() : fromDateKey(addDays(date, 1)).getTime();
    const picked = new Set(n.getPickedApps().map((a) => a.packageName));
    return summarize(date, sessionsFrom(n.queryEvents(from - LOOKBACK_MS, to), picked, from, to));
  }

  async getShieldTaps(date: DateKey): Promise<ShieldTaps> {
    return this.native().getTaps(date);
  }

  async applyPlan(plan: InterventionPlan): Promise<void> {
    const guard = buildGuardPlan(plan, isRtl(getLanguage()));
    if (guard) this.native().setPlan(JSON.stringify(guard));
  }
}
