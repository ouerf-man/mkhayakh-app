import { formatHp } from '@/src/core/copy/copy';
import { ar } from '@/src/core/copy/ar-TN';
import { buildInterventionPlan } from '@/src/core/copy/plan';
import { defaultSettings } from '@/src/core/history/repo';
import { completeOnboarding } from '@/src/core/sync';
import { buildMonitoringSetup } from '@/src/platform/ios/setup';
import type { InterventionPlan } from '@/src/core/types';

const plan = (over: Partial<InterventionPlan> = {}): InterventionPlan => ({
  limitMinutes: 65,
  extraTapsPerDay: 3,
  messages: { at50: ['a', 'b', 'c'], at80: ['d', 'e', 'f'], at100: ['g', 'h', 'i'], evening: ['j', 'k', 'l'] },
  shield: { title: 'T', subtitle: 'S', fact: 'F', back: ar.shield.back, backPaid: 'BACK', extra: 'unused', extraLate: 'LATE', noExtra: ar.shield.noExtra },
  quietHours: { start: '23:00', end: '07:00' },
  notificationsOn: true,
  ...over,
});
const build = (p = plan()) => buildMonitoringSetup({ plan: p, selection: 'TOKEN', today: '2026-10-28' });
const act = (s: ReturnType<typeof build>, name: string) => s.activities.find((a) => a.name === name)!;
const shield = (s: ReturnType<typeof build>, id: string) => s.shields.find((x) => x.id === id)!;
const actionsFor = (s: ReturnType<typeof build>, activityName: string, callbackName: string, eventName?: string) =>
  s.actions.find((a) => a.activityName === activityName && a.callbackName === callbackName && a.eventName === eventName)?.actions ?? [];

test('4 repeating monitors with the right windows', () => {
  const s = build();
  expect(s.activities.map((a) => a.name)).toEqual(['mkday', 'mknighta', 'mknightb', 'mkeve']);
  expect(act(s, 'mkday').schedule).toEqual({ intervalStart: { hour: 0, minute: 0 }, intervalEnd: { hour: 23, minute: 59 }, repeats: true });
  expect(act(s, 'mknightb').schedule.intervalEnd).toEqual({ hour: 4, minute: 59 });
  expect(act(s, 'mkeve').schedule).toEqual({ intervalStart: { hour: 21, minute: 0 }, intervalEnd: { hour: 21, minute: 15 }, repeats: true });
});

test('day monitor: 120 five-minute events + 3 limit events, past activity included', () => {
  const day = act(build(), 'mkday');
  const minuteEvents = day.events.filter((e) => e.eventName.startsWith('m'));
  expect(minuteEvents).toHaveLength(120);
  expect(minuteEvents[0]).toEqual({ eventName: 'm5', familyActivitySelection: 'TOKEN', threshold: { hour: 0, minute: 5 }, includesPastActivity: true });
  expect(minuteEvents[119]!.threshold).toEqual({ hour: 10, minute: 0 });
  expect(day.events.filter((e) => e.eventName.startsWith('l')).map((e) => [e.eventName, e.threshold])).toEqual([
    ['l50', { hour: 0, minute: 33 }], ['l80', { hour: 0, minute: 52 }], ['l100', { hour: 1, minute: 5 }],
  ]);
});

test('night monitors: 12 and 60 events', () => {
  const s = build();
  expect(act(s, 'mknighta').events).toHaveLength(12);
  expect(act(s, 'mknightb').events).toHaveLength(60);
  expect(act(s, 'mknightb').events[0]!.eventName).toBe('n5');
});

test('a legacy install without a chosen limit has no limit events or blocking', () => {
  const s = build(plan({ limitMinutes: null }));
  expect(act(s, 'mkday').events.some((e) => e.eventName.startsWith('l'))).toBe(false);
  expect(s.actions.flatMap((a) => a.actions).some((x) => x.type === 'blockSelection')).toBe(false);
});

test.each([
  [5, [{ hour: 0, minute: 3 }, { hour: 0, minute: 4 }, { hour: 0, minute: 5 }], true],
  [60, [{ hour: 0, minute: 30 }, { hour: 0, minute: 48 }, { hour: 1, minute: 0 }], true],
  [600, [{ hour: 5, minute: 0 }, { hour: 8, minute: 0 }, { hour: 10, minute: 0 }], false],
] as const)('onboarding with %i minutes activates the limit events on day one', (minutes, thresholds, notificationsOn) => {
  const today = '2026-10-28';
  const settings = completeOnboarding({ ...defaultSettings(), notificationsOn }, today, minutes);
  const s = build(buildInterventionPlan({ settings, trend: { direction: 'none', diff: 0 }, today }));
  const events = act(s, 'mkday').events.filter((e) => e.eventName.startsWith('l'));
  expect(events.map(e => e.eventName)).toEqual(['l50', 'l80', 'l100']);
  expect(events.map(e => e.threshold)).toEqual(thresholds);
  expect(events.every(e => e.includesPastActivity)).toBe(true);
  for (const event of events) {
    expect(actionsFor(s, 'mkday', 'eventDidReachThreshold', event.eventName).some(a => a.type === 'sendNotification')).toBe(notificationsOn);
  }
  expect(actionsFor(s, 'mkday', 'eventDidReachThreshold', 'l100')).toContainEqual(
    { type: 'blockSelection', familyActivitySelectionId: 'tracked', shieldId: 's3' },
  );
});

test('limit actions: notify at 50/80, notify + block with shield s3 at 100', () => {
  const s = build();
  expect(actionsFor(s, 'mkday', 'eventDidReachThreshold', 'l50')).toEqual([
    { type: 'sendNotification', payload: { title: ar.appName, body: expect.stringMatching(/^[abc]$/) } },
  ]);
  const at100 = actionsFor(s, 'mkday', 'eventDidReachThreshold', 'l100');
  expect(at100.map((a) => a.type)).toEqual(['sendNotification', 'blockSelection']);
  expect(at100[1]).toEqual({ type: 'blockSelection', familyActivitySelectionId: 'tracked', shieldId: 's3' });
});

test('midnight clears every block, also apps no longer in the list; evening notifies', () => {
  const s = build();
  expect(actionsFor(s, 'mkday', 'intervalDidStart')).toEqual([{ type: 'resetBlocks' }]);
  expect(actionsFor(s, 'mkeve', 'intervalDidStart')[0]).toMatchObject({ type: 'sendNotification' });
});

test('notifications off → no sendNotification, blocking stays', () => {
  const s = build(plan({ notificationsOn: false }));
  expect(JSON.stringify(s.actions)).not.toContain('sendNotification');
  expect(actionsFor(s, 'mkday', 'eventDidReachThreshold', 'l100')).toEqual([
    { type: 'blockSelection', familyActivitySelectionId: 'tracked', shieldId: 's3' },
  ]);
});

test('4 shields s3→s0, each with a paid-back twin; extra button re-blocks with the next shield after its length', () => {
  const s = build();
  expect(s.shields.map((x) => x.id)).toEqual(['s3', 's3b', 's2', 's2b', 's1', 's1b', 's0', 's0b']);
  const s3 = shield(s, 's3');
  expect(s3.config.secondaryButtonLabel).toBe(formatHp(ar.shield.extra, { left: 3, dur: ar.shield.duration[15] }));
  expect(s3.config.iconAppGroupRelativePath).toBe('shield-tired.png');
  expect(s3.actions.secondary).toEqual({
    behavior: 'defer',
    actions: [
      { type: 'resetBlocks' },
      { type: 'mkExtraStart', nextShieldId: 's2', delayMs: 15 * 60_000 },
    ],
  });
  const s0 = shield(s, 's0');
  expect(s0.config.subtitle).toBe(ar.shield.noExtra);
  expect(s0.config.iconAppGroupRelativePath).toBe('shield-yogurt.png');
});

test('the last shield keeps a dearer extra that re-blocks with itself, so apps never lock until midnight', () => {
  const s0 = shield(build(), 's0');
  expect(s0.config.secondaryButtonLabel).toBe('LATE');
  expect(s0.actions.secondary).toEqual({
    behavior: 'defer',
    actions: [
      { type: 'resetBlocks' },
      { type: 'mkExtraStart', nextShieldId: 's0', delayMs: 5 * 60_000 },
    ],
  });
  // With no daily extras the only shield still offers the dearer one.
  const none = build(plan({ extraTapsPerDay: 0 }));
  expect(none.shields.map((x) => x.id)).toEqual(['s0', 's0b']);
  expect(shield(none, 's0').config.secondaryButtonLabel).toBe('LATE');
});

test('extra-time re-blocks rotate through 5 timer slots, so a running timer is never restarted (D-046)', () => {
  const s = build();
  for (let slot = 0; slot < 5; slot++) {
    expect(actionsFor(s, `mkxp${slot}`, 'intervalDidStart')).toEqual([{ type: 'mkExtraReblock', slot, familyActivitySelectionId: 'tracked' }]);
  }
  expect(actionsFor(s, 'mkxp5', 'intervalDidStart')).toEqual([]);
  expect(s.actions.some((a) => /^mkx\d/.test(a.activityName))).toBe(false);
});

test('extra length follows the limit and drops every 2 extras (D-046)', () => {
  const lengths = (limitMinutes: number) => {
    const s = build(plan({ limitMinutes }));
    return ['s3', 's2', 's1', 's0'].map((id) => {
      const step = shield(s, id).actions.secondary!.actions!.find((a) => a.type === 'mkExtraStart');
      return step && step.type === 'mkExtraStart' ? step.delayMs / 60_000 : null;
    });
  };
  expect(lengths(20)).toEqual([5, 5, 5, 5]);
  expect(lengths(30)).toEqual([10, 10, 5, 5]);
  expect(lengths(45)).toEqual([10, 10, 5, 5]);
  expect(lengths(60)).toEqual([15, 15, 10, 5]);
  expect(shield(build(plan({ limitMinutes: 30 })), 's2').config.secondaryButtonLabel).toBe(formatHp(ar.shield.extra, { left: 2, dur: ar.shield.duration[10] }));
});

test('restartKey changes only with limit or selection', () => {
  const a = build();
  expect(build(plan({ messages: { at50: ['x'], at80: ['y'], at100: ['z'], evening: ['w'] } })).restartKey).toBe(a.restartKey);
  expect(build(plan({ limitMinutes: 60 })).restartKey).not.toBe(a.restartKey);
  expect(buildMonitoringSetup({ plan: plan(), selection: 'OTHER', today: '2026-10-28' }).restartKey).not.toBe(a.restartKey);
});

test('names never contain underscores (library parses keys on _)', () => {
  const s = build();
  const names = [...s.activities.map((a) => a.name), ...s.activities.flatMap((a) => a.events.map((e) => e.eventName)), ...s.shields.map((x) => x.id)];
  expect(names.some((n) => n.includes('_'))).toBe(false);
});

test('first block of the day shows the fact; later shields keep the tone subtitle', () => {
  const s = build();
  expect(shield(s, 's3').config.subtitle).toBe('F');
  expect(shield(s, 's3b').config.subtitle).toBe('F');
  expect(shield(s, 's2').config.subtitle).toBe('S');
  expect(shield(s, 's0').config.subtitle).toBe(ar.shield.noExtra);
});

test('shields force a light blur so dark mode keeps the cream look', () => {
  for (const s of build().shields) expect(s.config.backgroundBlurStyle).toBe(0);
});

test('catch-up quiet window mutes only the 50% and 80% alerts', () => {
  const quietUntil = new Date(2026, 9, 28, 10, 2);
  const s = buildMonitoringSetup({ plan: plan(), selection: 'TOKEN', today: '2026-10-28', quietUntil });
  expect(actionsFor(s, 'mkday', 'eventDidReachThreshold', 'l50')[0]).toMatchObject({ type: 'sendNotification', neverTriggerBefore: quietUntil });
  expect(actionsFor(s, 'mkday', 'eventDidReachThreshold', 'l80')[0]).toMatchObject({ neverTriggerBefore: quietUntil });
  expect(actionsFor(s, 'mkday', 'eventDidReachThreshold', 'l100')[0]).not.toHaveProperty('neverTriggerBefore');
  expect(actionsFor(build(), 'mkday', 'eventDidReachThreshold', 'l50')[0]).not.toHaveProperty('neverTriggerBefore');
});

test('the first back tap of a block swaps to its twin, which no longer promises +2 HP', () => {
  const s = build();
  for (const left of [3, 2, 1, 0]) {
    const fresh = shield(s, `s${left}`);
    const paid = shield(s, `s${left}b`);
    expect(fresh.config.primaryButtonLabel).toBe(formatHp(ar.shield.back));
    expect(fresh.actions.primary).toEqual({ behavior: 'close', actions: [{ type: 'blockSelection', familyActivitySelectionId: 'tracked', shieldId: `s${left}b` }] });
    expect(paid.config.primaryButtonLabel).toBe('BACK');
    expect(paid.actions.primary).toEqual({ behavior: 'close' });
    // Same extra button and next step as the fresh shield.
    expect(paid.config.secondaryButtonLabel).toBe(fresh.config.secondaryButtonLabel);
    expect(paid.actions.secondary).toEqual(fresh.actions.secondary);
  }
});

describe('D-059 alerts on minute events', () => {
  const p = plan({ limitMinutes: 60, lowHpMinutes: 245, messages: { ...plan().messages, puzzle: ['P'], over30: ['O30'], over60: ['O60'] } });
  const body = (s: ReturnType<typeof build>, ev: string) =>
    actionsFor(s, 'mkday', 'eventDidReachThreshold', ev).map((a) => (a.type === 'sendNotification' ? a.payload.body : a.type));

  test('puzzle at the low-HP minute, over-limit alerts at limit + 30 and + 60', () => {
    const s = build(p);
    expect(body(s, 'm245')).toEqual(['P']);
    expect(body(s, 'm90')).toEqual(['O30']);
    expect(body(s, 'm120')).toEqual(['O60']);
  });

  test('two alerts on one minute are merged, not overwritten', () => {
    expect(body(build({ ...p, lowHpMinutes: 90 }), 'm90')).toEqual(['P', 'O30']);
  });

  test('no puzzle without a low-HP minute; nothing with notifications off', () => {
    expect(body(build({ ...p, lowHpMinutes: null }), 'm245')).toEqual([]);
    const off = build({ ...p, notificationsOn: false });
    expect(off.actions.filter((a) => a.eventName?.startsWith('m'))).toEqual([]);
  });

  test('the monitors do not restart for a new low-HP minute', () => {
    expect(build(p).restartKey).toBe(build({ ...p, lowHpMinutes: 100 }).restartKey);
  });

  test('day-bound alerts carry the plan day, so the extension skips them on other days', () => {
    const puzzle = actionsFor(build({ ...p, day: '2026-10-28' }), 'mkday', 'eventDidReachThreshold', 'm245')[0]!;
    expect(puzzle).toMatchObject({ type: 'sendNotification', mkOnlyOn: '2026-10-28' });
    const over = actionsFor(build(p), 'mkday', 'eventDidReachThreshold', 'm90')[0]!;
    expect(over).not.toHaveProperty('mkOnlyOn');
    // The 80 % alert is day-bound only when it carries the streak line.
    expect(actionsFor(build({ ...p, at80ForDay: true }), 'mkday', 'eventDidReachThreshold', 'l80')[0]).toMatchObject({ mkOnlyOn: '2026-10-28' });
    expect(actionsFor(build(p), 'mkday', 'eventDidReachThreshold', 'l80')[0]).not.toHaveProperty('mkOnlyOn');
  });
});
