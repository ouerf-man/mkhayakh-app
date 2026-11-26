import { getCopy, setLanguage } from '@/src/core/copy';
import { fill, formatHp } from '@/src/core/copy/copy';
import { buildInterventionPlan } from '@/src/core/copy/plan';
import { defaultSettings } from '@/src/core/history/repo';
import { buildMonitoringSetup } from '@/src/platform/ios/setup';

afterEach(() => setLanguage('ar'));
test.each(['ar', 'fr', 'en'] as const)('%s shields and notifications use the selected app language', lang => {
  setLanguage(lang); const c = getCopy(lang);
  const plan = buildInterventionPlan({ settings: { ...defaultSettings(), limitMinutes: 60 }, trend: { direction: 'flat', diff: 0 }, today: '2026-11-06' });
  const setup = buildMonitoringSetup({ plan, selection: 'TOKEN', today: '2026-11-06' });
  expect(Object.values(c.shield.title).flat()).toContain(plan.shield.title);
  expect(c.facts.map((fact) => fill(c.shield.factLine, { fact }))).toContain(setup.shields[0]!.config.subtitle);
  expect(setup.shields[0]!.config.primaryButtonLabel).toBe(formatHp(c.shield.back));
  const messages = [...plan.messages.at50, ...plan.messages.at80, ...plan.messages.at100, ...plan.messages.evening,
    ...plan.messages.puzzle ?? [], ...plan.messages.over30 ?? [], ...plan.messages.over60 ?? []];
  for (const action of setup.actions.flatMap(entry => entry.actions)) {
    if (action.type === 'sendNotification') {
      expect(action.payload.title).toBe(c.appName); expect(messages).toContain(action.payload.body);
    }
  }
});
