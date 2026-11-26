import * as RNDA from 'react-native-device-activity';
import { toDateKey } from '../../core/dates';
import type { AuthStatus, DailyUsage, DateKey, InterventionPlan, ShieldTaps, UsageSource } from '../../core/types';
import { readDailyUsage, readShieldTaps } from './readUsage';
import { ACT, buildMonitoringSetup, SELECTION_ID } from './setup';
import { installShieldIcons } from './shieldIcons';

type ShieldActions = Parameters<typeof RNDA.updateShieldWithId>[1];
type ActionConfig = Parameters<typeof RNDA.configureActions>[0];

const RESTART_KEY = 'mk.restartKey';
const QUIET_KEY = 'mk.quietUntil';
const CATCH_UP_QUIET_MS = 2 * 60_000;

const num = (k: string): number | undefined => {
  const v = RNDA.userDefaultsGet<number>(k);
  return typeof v === 'number' ? v : undefined;
};

export class IosUsageSource implements UsageSource {
  private now: () => Date;
  private sleep: (ms: number) => Promise<void>;
  private iconsInstalled = false;
  private pendingPlan = Promise.resolve();

  constructor(o: { now?: () => Date; sleep?: (ms: number) => Promise<void> } = {}) {
    this.now = o.now ?? (() => new Date());
    this.sleep = o.sleep ?? ((ms) => new Promise((r) => setTimeout(r, ms)));
  }

  async requestAuthorization(): Promise<'granted' | 'denied'> {
    try { await RNDA.requestAuthorization('individual'); } catch { return 'denied'; }
    return (await this.authorizationStatus()) === 'granted' ? 'granted' : 'denied';
  }

  /** The status can read notDetermined for a moment after the user answers (library README), so poll briefly. */
  async authorizationStatus(): Promise<AuthStatus> {
    for (let i = 0; i < 4; i++) {
      const s = RNDA.getAuthorizationStatus();
      if (s === RNDA.AuthorizationStatus.approved) return 'granted';
      if (s === RNDA.AuthorizationStatus.denied) return 'denied';
      await this.sleep(250);
    }
    return 'notDetermined';
  }

  async hasPickedApps(): Promise<boolean> {
    const token = RNDA.getFamilyActivitySelectionId(SELECTION_ID);
    if (!token) return false;
    const metadata = RNDA.activitySelectionMetadata({ activitySelectionToken: token });
    return !!metadata && metadata.applicationCount + metadata.categoryCount > 0;
  }

  async getUsage(date: DateKey): Promise<DailyUsage | null> {
    // Below the first threshold today is measured as zero. A missing past counter
    // cannot tell us whether monitoring ran, so let sync preserve any existing record.
    return readDailyUsage(num, date, date === toDateKey(this.now()));
  }

  async getShieldTaps(date: DateKey): Promise<ShieldTaps> {
    return readShieldTaps(num, date);
  }

  applyPlan(plan: InterventionPlan): Promise<void> {
    const pending = this.pendingPlan.then(() => this.installPlan(plan));
    this.pendingPlan = pending.catch(() => {});
    return pending;
  }

  private async installPlan(plan: InterventionPlan): Promise<void> {
    const selection = RNDA.getFamilyActivitySelectionId(SELECTION_ID);
    if (!selection) return;
    if (!this.iconsInstalled) { await installShieldIcons(); this.iconsInstalled = true; }

    const now = this.now();
    const today = toDateKey(now);
    const { restartKey } = buildMonitoringSetup({ plan, selection, today });
    // Restarting resets Apple's counting window, so only restart when the limit or the apps changed.
    const restart = RNDA.userDefaultsGet<string>(RESTART_KEY) !== restartKey;
    if (restart) RNDA.userDefaultsSet(QUIET_KEY, now.getTime() + CATCH_UP_QUIET_MS);
    const quietMs = num(QUIET_KEY);
    const quietUntil = quietMs === undefined ? undefined : new Date(quietMs);

    // Actions go in before the restart: the replayed past-use events fire as soon as monitoring starts.
    const setup = buildMonitoringSetup({ plan, selection, today, quietUntil });
    // Our extension copies (targets/) also run the mkExtra* actions (D-046), which the library types don't list.
    for (const s of setup.shields) RNDA.updateShieldWithId(s.config, s.actions as unknown as ShieldActions, s.id);
    // The D-059 alerts sit on `m` events whose minute changes from plan to plan: drop the old ones first.
    RNDA.userDefaultsClearWithPrefix(`actions_for_${ACT.day}_eventDidReachThreshold_m`);
    for (const a of setup.actions) RNDA.configureActions(a as unknown as ActionConfig);

    if (restart) {
      // A new app list must not leave old apps blocked (D-058). If today is already over the limit,
      // the replayed l100 event blocks the new list again.
      RNDA.resetBlocks('mk.restart');
      RNDA.stopMonitoring(setup.activities.map((a) => a.name));
      for (const a of setup.activities) await RNDA.startMonitoring(a.name, a.schedule, a.events);
      RNDA.userDefaultsSet(RESTART_KEY, setup.restartKey);
    }
  }
}
