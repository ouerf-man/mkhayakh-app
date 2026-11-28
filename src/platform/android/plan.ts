// src/platform/android/plan.ts
import { copy } from '../../core/copy';
import { formatHp } from '../../core/copy/copy';
import { extraMinutes, LATE_EXTRA_MINUTES } from '../../core/limit/extra';
import type { InterventionPlan } from '../../core/types';

export interface GuardShield {
  id: string; title: string; subtitle: string; mood: 'tired' | 'rotting' | 'yogurt';
  back: string; extra: string; extraMinutes: number; nextId: string; backTwin: string | null;
}
export interface GuardPlan {
  v: 1; rtl: boolean; appName: string; limitMinutes: number; at50: number; at80: number;
  /** D-059: minutes where HP drops below 40 (puzzle nudge), or null. */
  lowHp: number | null;
  /** The day the plan was built for; GuardService skips the puzzle and a day-bound at80 (streak line) on other days. */
  day: string | null; at80ForDay: boolean;
  messages: { at50: string[]; at80: string[]; at100: string[]; evening: string[]; puzzle: string[]; over30: string[]; over60: string[] };
  firstShieldId: string; shields: GuardShield[]; ongoing: { title: string; body: string };
}

// Same ids and texts as src/platform/ios/setup.ts (kept separate so iOS code is never edited for Android, D-050).
const shieldId = (left: number, backPaid = false) => `s${left}${backPaid ? 'b' : ''}`;
const moodFor = (left: number, total: number): GuardShield['mood'] => (left === 0 ? 'yogurt' : left === total ? 'tired' : 'rotting');

/** The plan GuardService runs (modules/usage-android GuardPlan.kt). Null without a limit: nothing to guard. */
export function buildGuardPlan(plan: InterventionPlan, rtl: boolean): GuardPlan | null {
  const limit = plan.limitMinutes;
  if (limit === null) return null;
  const total = plan.extraTapsPerDay;
  const texts = (list: string[]) => (plan.notificationsOn ? [...list] : []);
  const minutesAt = (left: number) => (left > 0 ? extraMinutes(limit, total - left + 1) : LATE_EXTRA_MINUTES);
  const shields: GuardShield[] = [];
  for (let left = total; left >= 0; left--) for (const backPaid of [false, true]) {
    shields.push({
      id: shieldId(left, backPaid),
      title: plan.shield.title,
      subtitle: left === 0 ? plan.shield.noExtra : left === total ? plan.shield.fact : plan.shield.subtitle,
      mood: moodFor(left, total),
      back: backPaid ? plan.shield.backPaid : formatHp(plan.shield.back),
      extra: left > 0 ? formatHp(copy.shield.extra, { left, dur: copy.shield.duration[minutesAt(left)] }) : plan.shield.extraLate,
      extraMinutes: minutesAt(left),
      nextId: shieldId(Math.max(0, left - 1)),
      backTwin: backPaid ? null : shieldId(left, true),
    });
  }
  return {
    v: 1, rtl, appName: copy.appName, limitMinutes: limit,
    at50: Math.max(1, Math.ceil(limit * 0.5)), at80: Math.max(1, Math.ceil(limit * 0.8)),
    lowHp: plan.lowHpMinutes ?? null,
    day: plan.day ?? null, at80ForDay: !!plan.at80ForDay,
    messages: {
      at50: texts(plan.messages.at50), at80: texts(plan.messages.at80), at100: texts(plan.messages.at100), evening: texts(plan.messages.evening),
      puzzle: texts(plan.messages.puzzle ?? []), over30: texts(plan.messages.over30 ?? []), over60: texts(plan.messages.over60 ?? []),
    },
    firstShieldId: shieldId(total), shields,
    ongoing: { title: copy.android.ongoingTitle, body: copy.android.ongoingBody },
  };
}
