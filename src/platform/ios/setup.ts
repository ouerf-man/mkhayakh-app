import { copy } from '../../core/copy';
import { formatHp, pickVariant } from '../../core/copy/copy';
import { extraMinutes, LATE_EXTRA_MINUTES } from '../../core/limit/extra';
import { DEFAULT_LIMIT } from '../../core/limit/limit';
import type { DateKey, InterventionPlan } from '../../core/types';

export const SELECTION_ID = 'tracked';
export const ACT = { day: 'mkday', nightA: 'mknighta', nightB: 'mknightb', evening: 'mkeve' } as const;

const STEP = 5;
const DAY_MAX = 600;      // 10 h of tracked use per day
const NIGHT_A_MAX = 60;   // 23:00–23:59
const NIGHT_B_MAX = 300;  // 00:00–04:59
// Extra-time re-block timers rotate (D-046): iOS drops a timer restarted while it still runs.
export const EXTRA_SLOTS = 5;
// UIBlurEffect.Style.extraLight. Without a style iOS picks a dark material in dark mode and hides the ink title.
const LIGHT_BLUR = 0 as const;

type DC = { hour: number; minute: number };
type RGB = { red: number; green: number; blue: number; alpha?: number };

export interface EventSpec { eventName: string; familyActivitySelection: string; threshold: DC; includesPastActivity?: boolean }
export interface ActivitySpec { name: string; schedule: { intervalStart: DC; intervalEnd: DC; repeats: boolean }; events: EventSpec[] }
export type ActionSpecItem =
  // `mkOnlyOn` (date key): our extension copy (targets/ActivityMonitorExtension) skips the alert on any other day.
  | { type: 'sendNotification'; payload: { title: string; body: string }; neverTriggerBefore?: Date; mkOnlyOn?: DateKey }
  | { type: 'blockSelection'; familyActivitySelectionId: string; shieldId: string }
  | { type: 'resetBlocks' }
  | { type: 'startMonitoring'; activityName: string; deviceActivityEvents: EventSpec[]; intervalStartDelayMs: number; intervalEndDelayMs: number }
  | { type: 'mkExtraStart'; nextShieldId: string; delayMs: number }
  | { type: 'mkExtraReblock'; slot: number; familyActivitySelectionId: string };
export interface ActionSpec { activityName: string; callbackName: 'intervalDidStart' | 'eventDidReachThreshold'; eventName?: string; actions: ActionSpecItem[] }
export interface ShieldButton { behavior: 'close' | 'defer'; actions?: ActionSpecItem[] }
export interface ShieldSpec {
  id: string;
  config: {
    title: string; subtitle: string; iconAppGroupRelativePath: string;
    backgroundBlurStyle: typeof LIGHT_BLUR; backgroundColor: RGB; titleColor: RGB; subtitleColor: RGB;
    primaryButtonLabel: string; primaryButtonLabelColor: RGB; primaryButtonBackgroundColor: RGB;
    secondaryButtonLabel?: string; secondaryButtonLabelColor?: RGB;
  };
  actions: { primary: ShieldButton; secondary?: ShieldButton };
}
export interface MonitoringSetup { activities: ActivitySpec[]; actions: ActionSpec[]; shields: ShieldSpec[]; restartKey: string }

// identity/colors.md
const C = {
  bg: { red: 251, green: 246, blue: 238 }, ink: { red: 36, green: 22, blue: 29 }, ink2: { red: 107, green: 90, blue: 98 },
  blue: { red: 29, green: 92, blue: 158 }, white: { red: 255, green: 255, blue: 255 },
};

// Unblock clears the whole saved block list, not only the apps in today's list: an app removed from
// the list after a block would otherwise stay blocked for good (D-058).
const UNBLOCK: ActionSpecItem = { type: 'resetBlocks' };

const dc = (m: number): DC => ({ hour: Math.floor(m / 60), minute: m % 60 });

function steps(prefix: string, max: number, selection: string): EventSpec[] {
  const out: EventSpec[] = [];
  for (let m = STEP; m <= max; m += STEP) {
    out.push({ eventName: `${prefix}${m}`, familyActivitySelection: selection, threshold: dc(m), includesPastActivity: true });
  }
  return out;
}

function hash(s: string): string {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
  return String(Math.abs(h));
}

// `b` = the same block after its paid «نرجع»: the button no longer promises +2 HP (D-043).
const shieldId = (left: number, backPaid = false) => `s${left}${backPaid ? 'b' : ''}`;
const extraSlot = (slot: number) => `mkxp${slot}`;
const iconFor = (left: number, total: number) =>
  left === 0 ? 'shield-yogurt.png' : left === total ? 'shield-tired.png' : 'shield-rotting.png';

/**
 * `quietUntil`: after a monitor restart iOS replays today's past use at once (includesPastActivity),
 * so the 50% and 80% alerts are muted until then and only the 100% alert speaks.
 */
export function buildMonitoringSetup(o: { plan: InterventionPlan; selection: string; today: DateKey; quietUntil?: Date }): MonitoringSetup {
  const { plan, selection, today, quietUntil } = o;
  const limit = plan.limitMinutes;
  const total = plan.extraTapsPerDay;
  // Actions outlive the day they were placed for (until the next app open), so day-bound texts carry their day.
  const day = plan.day ?? today;
  const notify = (list: string[], slot: string, quiet?: Date, onlyToday = false): ActionSpecItem[] =>
    plan.notificationsOn && list.length
      ? [{
          type: 'sendNotification', payload: { title: copy.appName, body: pickVariant(list, `${today}:${slot}`) },
          ...(quiet ? { neverTriggerBefore: quiet } : {}),
          ...(onlyToday ? { mkOnlyOn: day } : {}),
        }]
      : [];
  const block = (left: number, backPaid = false): ActionSpecItem =>
    ({ type: 'blockSelection', familyActivitySelectionId: SELECTION_ID, shieldId: shieldId(left, backPaid) });

  const dayEvents = steps('m', DAY_MAX, selection);
  const actions: ActionSpec[] = [
    { activityName: ACT.day, callbackName: 'intervalDidStart', actions: [UNBLOCK] },
    { activityName: ACT.evening, callbackName: 'intervalDidStart', actions: notify(plan.messages.evening, 'evening') },
  ];

  if (limit !== null) {
    const at = (pct: number) => Math.max(1, Math.ceil(limit * pct));
    dayEvents.push(
      { eventName: 'l50', familyActivitySelection: selection, threshold: dc(at(0.5)), includesPastActivity: true },
      { eventName: 'l80', familyActivitySelection: selection, threshold: dc(at(0.8)), includesPastActivity: true },
      { eventName: 'l100', familyActivitySelection: selection, threshold: dc(limit), includesPastActivity: true },
    );
    actions.push(
      { activityName: ACT.day, callbackName: 'eventDidReachThreshold', eventName: 'l50', actions: notify(plan.messages.at50, 'at50', quietUntil) },
      { activityName: ACT.day, callbackName: 'eventDidReachThreshold', eventName: 'l80', actions: notify(plan.messages.at80, 'at80', quietUntil, !!plan.at80ForDay) },
      { activityName: ACT.day, callbackName: 'eventDidReachThreshold', eventName: 'l100', actions: [...notify(plan.messages.at100, 'at100'), block(total)] },
    );
    // Each extra-time tap (native mkExtraStart) takes the next timer slot and stores the shield that comes back;
    // the slot's start re-blocks with it. The last shield keeps a dearer extra, so apps never lock until midnight (D-043).
    for (let slot = 0; slot < EXTRA_SLOTS; slot++) {
      actions.push({ activityName: extraSlot(slot), callbackName: 'intervalDidStart', actions: [{ type: 'mkExtraReblock', slot, familyActivitySelectionId: SELECTION_ID }] });
    }
  }

  // D-059 alerts ride on the 5-minute `m` events, so a new minute only needs new actions, never a monitor restart
  // (which would reset Apple's counting). IosUsageSource clears the `m` actions of earlier plans.
  const onMinute = new Map<number, ActionSpecItem[]>();
  const at = (m: number | null | undefined, items: ActionSpecItem[]) => {
    if (m === null || m === undefined || m % STEP !== 0 || m < STEP || m > DAY_MAX || !items.length) return;
    onMinute.set(m, [...(onMinute.get(m) ?? []), ...items]);
  };
  at(plan.lowHpMinutes, notify(plan.messages.puzzle ?? [], 'puzzle', quietUntil, true));
  if (limit !== null) {
    at(limit + 30, notify(plan.messages.over30 ?? [], 'over30', quietUntil));
    at(limit + 60, notify(plan.messages.over60 ?? [], 'over60', quietUntil));
  }
  for (const [m, items] of [...onMinute].sort((a, b) => a[0] - b[0])) {
    actions.push({ activityName: ACT.day, callbackName: 'eventDidReachThreshold', eventName: `m${m}`, actions: items });
  }

  // Extra length (D-046): shield s{left} offers the day's paid extra number total − left + 1; s0 offers the dearer 5 minutes.
  const minutesAt = (left: number) => (left > 0 ? extraMinutes(limit ?? DEFAULT_LIMIT, total - left + 1) : LATE_EXTRA_MINUTES);
  const shields: ShieldSpec[] = [];
  for (let left = total; left >= 0; left--) for (const backPaid of [false, true]) {
    shields.push({
      id: shieldId(left, backPaid),
      config: {
        title: plan.shield.title,
        subtitle: left === 0 ? plan.shield.noExtra : left === total ? plan.shield.fact : plan.shield.subtitle,
        iconAppGroupRelativePath: iconFor(left, total),
        backgroundBlurStyle: LIGHT_BLUR, backgroundColor: C.bg, titleColor: C.ink, subtitleColor: C.ink2,
        primaryButtonLabel: backPaid ? plan.shield.backPaid : formatHp(plan.shield.back), primaryButtonLabelColor: C.white, primaryButtonBackgroundColor: C.blue,
        secondaryButtonLabel: left > 0 ? formatHp(copy.shield.extra, { left, dur: copy.shield.duration[minutesAt(left)] }) : plan.shield.extraLate, secondaryButtonLabelColor: C.blue,
      },
      actions: {
        // Only one «نرجع» per block pays; after it the block swaps to its twin without «+2 HP».
        primary: backPaid ? { behavior: 'close' } : { behavior: 'close', actions: [block(left, true)] },
        secondary: { behavior: 'defer', actions: [
          UNBLOCK,
          { type: 'mkExtraStart', nextShieldId: shieldId(Math.max(0, left - 1)), delayMs: minutesAt(left) * 60_000 },
        ] },
      },
    });
  }

  const daily = { intervalStart: dc(0), intervalEnd: { hour: 23, minute: 59 }, repeats: true };
  const activities: ActivitySpec[] = [
    { name: ACT.day, schedule: daily, events: dayEvents },
    { name: ACT.nightA, schedule: { intervalStart: { hour: 23, minute: 0 }, intervalEnd: { hour: 23, minute: 59 }, repeats: true }, events: steps('n', NIGHT_A_MAX, selection) },
    { name: ACT.nightB, schedule: { intervalStart: dc(0), intervalEnd: { hour: 4, minute: 59 }, repeats: true }, events: steps('n', NIGHT_B_MAX, selection) },
    { name: ACT.evening, schedule: { intervalStart: { hour: 21, minute: 0 }, intervalEnd: { hour: 21, minute: 15 }, repeats: true }, events: [] },
  ];

  return { activities, actions, shields, restartKey: hash(JSON.stringify({ limit, selection })) };
}
