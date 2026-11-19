import { buildInterventionPlan } from '@/src/core/copy/plan';
import { formatHp } from '@/src/core/copy/copy';
import { getCopy, LANGS, setLanguage } from '@/src/core/copy';
import { defaultSettings } from '@/src/core/history/repo';
import { buildMonitoringSetup } from '@/src/platform/ios/setup';

afterEach(() => setLanguage('ar'));

test.each(LANGS)('%s isolates complete signed HP runs and preserves surrounding copy', (lang) => {
  const c = getCopy(lang);
  const cases = [
    [c.heal.progress, { n: 0 }, '+0 / 15 HP'],
    [c.games.pickerLine, { n: 2 }, '+5 HP'],
    [c.games.result.plus, { n: 5 }, '+5 HP'],
    [c.breaks.done, {}, '+3 HP'],
    [c.settings.extraCost, {}, '−5 HP'],
    [c.settings.extraCost, {}, '−10 HP'],
  ] as const;
  for (const [template, vars, token] of cases) {
    const formatted = formatHp(template, vars);
    expect(formatted).toContain(`\u2066${token}\u2069`);
    expect(formatHp(formatted)).toBe(formatted);
  }
  expect(formatHp('64 HP · 3')).toBe('64 HP · 3');
});

test.each(LANGS)('%s isolates the HP in the persisted iOS shield buttons', (lang) => {
  setLanguage(lang);
  const today = '2026-11-18';
  const plan = buildInterventionPlan({ settings: defaultSettings(), trend: { direction: 'none', diff: 0 }, today });
  const { shields } = buildMonitoringSetup({ plan, selection: 'test', today });
  expect(plan.shield.back).toContain('\u2066+2 HP\u2069');
  expect(plan.shield.extra).toContain('\u2066−5 HP\u2069');
  expect(shields[0]?.config.primaryButtonLabel).toContain('\u2066+2 HP\u2069');
  expect(shields[0]?.config.secondaryButtonLabel).toContain('\u2066−5 HP\u2069');
  expect(shields.at(-1)?.config.secondaryButtonLabel).toContain('\u2066−10 HP\u2069');
  expect(shields.at(-1)?.config.subtitle).toContain('\u2066−10 HP\u2069');
});
