import { ar } from '@/src/core/copy/ar-TN';
import { fill, formatHp, pickBubbles, pickTone, pickVariant } from '@/src/core/copy/copy';
import { buildInterventionPlan } from '@/src/core/copy/plan';
import { defaultSettings } from '@/src/core/history/repo';

describe('pickBubbles (D-007)', () => {
  test('good moods keep their own lines', () => {
    expect(pickBubbles({ mood: 'happy', trend: 'down', roastOn: true })).toBe(ar.bubble.happy);
    expect(pickBubbles({ mood: 'ok', trend: 'up', roastOn: false })).toBe(ar.bubble.ok);
  });
  test('never roasts someone improving', () => {
    expect(pickBubbles({ mood: 'yogurt', trend: 'up', roastOn: true })).toBe(ar.bubbleImproving);
  });
  test('gentle lines when roast is off', () => {
    expect(pickBubbles({ mood: 'rotting', trend: 'down', roastOn: false })).toBe(ar.bubbleGentle);
  });
  test('roast lines otherwise', () => {
    expect(pickBubbles({ mood: 'rotting', trend: 'down', roastOn: true })).toBe(ar.bubble.rotting);
    expect(pickBubbles({ mood: 'tired', trend: 'none', roastOn: true })).toBe(ar.bubble.tired);
  });
});

describe('fill', () => {
  test('replaces every placeholder', () => {
    expect(fill('Used {used} of {limit}', { used: 34, limit: 60 })).toBe('Used 34 of 60');
  });
  test('leaves unknown placeholders alone', () => {
    expect(fill('{a} {b}', { a: 1 })).toBe('1 {b}');
  });
});

describe('pickTone', () => {
  test('never roasts someone improving', () => {
    expect(pickTone({ trend: 'up', pctOfLimit: 150, roastOn: true })).toBe('praise');
  });
  test('roast at ≥80% when not improving', () => {
    expect(pickTone({ trend: 'down', pctOfLimit: 80, roastOn: true })).toBe('roast');
    expect(pickTone({ trend: 'none', pctOfLimit: 100, roastOn: true })).toBe('roast');
  });
  test('neutral when roast is off or under 80%', () => {
    expect(pickTone({ trend: 'down', pctOfLimit: 100, roastOn: false })).toBe('neutral');
    expect(pickTone({ trend: 'flat', pctOfLimit: 50, roastOn: true })).toBe('neutral');
  });
});

describe('pickVariant', () => {
  test('same seed → same pick', () => {
    const list = ['a', 'b', 'c'];
    expect(pickVariant(list, '2026-10-28:bubble')).toBe(pickVariant(list, '2026-10-28:bubble'));
  });
  test('always returns a list item', () => {
    for (const seed of ['x', 'y', 'z', '2026-01-01']) expect(['a', 'b', 'c']).toContain(pickVariant(['a', 'b', 'c'], seed));
  });
});

describe('buildInterventionPlan', () => {
  const base = { ...defaultSettings(), onboardedAt: '2026-10-01', baselineEndsOn: '2026-10-08', limitMinutes: 60, limitSetOn: '2026-10-08' };
  test('roast at 80/100 when trend is down', () => {
    const plan = buildInterventionPlan({ settings: base, trend: { direction: 'down', diff: -5 }, today: '2026-10-28' });
    expect(plan.messages.at80).toEqual(ar.messages.at80.roast);
    expect(plan.messages.at100).toEqual(ar.messages.at100.roast);
    expect(plan.messages.at50).toEqual(ar.messages.at50.neutral);
    expect(plan.messages.evening).toEqual(ar.messages.evening.roast);
    expect(plan.limitMinutes).toBe(60);
  });
  test('praise everywhere when trend is up', () => {
    const plan = buildInterventionPlan({ settings: base, trend: { direction: 'up', diff: 5 }, today: '2026-10-28' });
    expect(plan.messages.at100).toEqual(ar.messages.at100.praise);
    expect(plan.messages.evening).toEqual(ar.messages.evening.praise);
  });
  test('a chosen limit is active during the measuring week', () => {
    const plan = buildInterventionPlan({ settings: base, trend: { direction: 'none', diff: 0 }, today: '2026-10-03' });
    expect(plan.limitMinutes).toBe(60);
  });
  test('missing legacy limit stays unset until the user picks one', () => {
    const plan = buildInterventionPlan({ settings: { ...base, limitMinutes: null }, trend: { direction: 'none', diff: 0 }, today: '2026-10-03' });
    expect(plan.limitMinutes).toBeNull();
  });
  test('shield strings fill the remaining taps', () => {
    const plan = buildInterventionPlan({ settings: base, trend: { direction: 'flat', diff: 0 }, today: '2026-10-28' });
    expect(plan.shield.extra).toContain('3');
  });
  test('shield title and subtitle follow the tone; buttons stay fixed', () => {
    const down = buildInterventionPlan({ settings: base, trend: { direction: 'down', diff: -5 }, today: '2026-10-28' });
    expect(ar.shield.title.roast).toContain(down.shield.title);
    expect(ar.shield.subtitle.roast).toContain(down.shield.subtitle);
    const up = buildInterventionPlan({ settings: base, trend: { direction: 'up', diff: 5 }, today: '2026-10-28' });
    expect(ar.shield.title.praise).toContain(up.shield.title);
    expect(up.shield.back).toBe(formatHp(ar.shield.back));
  });
  test('same day → same shield title', () => {
    const a = buildInterventionPlan({ settings: base, trend: { direction: 'flat', diff: 0 }, today: '2026-10-28' });
    const b = buildInterventionPlan({ settings: base, trend: { direction: 'flat', diff: 0 }, today: '2026-10-28' });
    expect(a.shield.title).toBe(b.shield.title);
  });
});

test('evening notifications are static: no live-number placeholders', () => {
  for (const variants of Object.values(ar.messages.evening)) {
    for (const line of variants) expect(line).not.toMatch(/\{[^}]+\}/);
  }
});

describe('block-screen facts (D-022)', () => {
  test('every fact is short enough for the shield', () => {
    for (const f of ar.facts) expect(f.length).toBeLessThanOrEqual(100);
  });
  test('plan carries one fact per day', () => {
    const settings = { ...defaultSettings(), onboardedAt: '2026-10-01', baselineEndsOn: '2026-10-08', limitMinutes: 60, limitSetOn: '2026-10-08' };
    const a = buildInterventionPlan({ settings, trend: { direction: 'flat', diff: 0 }, today: '2026-11-03' });
    const b = buildInterventionPlan({ settings, trend: { direction: 'down', diff: -5 }, today: '2026-11-03' });
    const fact = ar.facts.find((f) => a.shield.fact === fill(ar.shield.factLine, { fact: f }));
    expect(fact).toBeDefined();
    expect(b.shield.fact).toBe(a.shield.fact);
  });
});

describe('D-059 plan lines', () => {
  const settings = { ...defaultSettings(), limitMinutes: 60 };
  test('a streak of 3+ turns the 80 % alert into a streak line', () => {
    const p = buildInterventionPlan({ settings, trend: { direction: 'flat', diff: 0 }, today: '2026-10-28', streak: 4 });
    expect(p.messages.at80).toEqual(ar.nudges.streakRisk.map((s) => s.replace('{n}', '4')));
    expect(buildInterventionPlan({ settings, trend: { direction: 'flat', diff: 0 }, today: '2026-10-28', streak: 2 }).messages.at80)
      .toEqual([...ar.messages.at80.roast]);
  });
  test('puzzle, over-limit lines and the low-HP minute', () => {
    const p = buildInterventionPlan({ settings, trend: { direction: 'up', diff: 3 }, today: '2026-10-28', lowHpMinutes: 245 });
    expect(p.lowHpMinutes).toBe(245);
    expect(p.messages.puzzle).toEqual([...ar.nudges.puzzle.praise]);
    expect(p.messages.over30!.every((s) => s.includes('30'))).toBe(true);
    expect(p.messages.over60!.every((s) => s.includes('60'))).toBe(true);
  });
});
