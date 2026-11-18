import { MockUsageSource } from '@/src/platform/mock/MockUsageSource';

describe('MockUsageSource', () => {
  test('same date → same usage (deterministic)', async () => {
    const s = new MockUsageSource();
    expect(await s.getUsage('2026-10-28')).toEqual(await s.getUsage('2026-10-28'));
  });
  test('night minutes never exceed total', async () => {
    const s = new MockUsageSource({ scenario: 'heavy' });
    const u = await s.getUsage('2026-10-20');
    expect(u).not.toBeNull();
    expect(u!.nightMinutes).toBeLessThanOrEqual(u!.totalMinutes);
  });
  test('setUsage overrides generated data', async () => {
    const s = new MockUsageSource();
    s.setUsage({ date: '2026-10-28', totalMinutes: 5, nightMinutes: 0 });
    expect((await s.getUsage('2026-10-28'))?.totalMinutes).toBe(5);
  });
  test('records the last plan', async () => {
    const s = new MockUsageSource();
    expect(s.lastPlan).toBeNull();
    await s.applyPlan({ limitMinutes: 60 } as never);
    expect(s.lastPlan?.limitMinutes).toBe(60);
  });
});

test('mock reports apps as picked', async () => {
  expect(await new MockUsageSource().hasPickedApps()).toBe(true);
});
