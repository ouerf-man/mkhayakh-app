import type { AppInfo, MkUsageNative, NativeEvent } from '@/modules/usage-android';
import { buildInterventionPlan } from '@/src/core/copy/plan';
import { defaultSettings } from '@/src/core/history/repo';
import { AndroidUsageSource } from '@/src/platform/android/AndroidUsageSource';

const TT = 'com.zhiliaoapp.musically';
const at = (d: number, h: number, m = 0) => new Date(2026, 10, d, h, m).getTime();

function fake(over: Partial<MkUsageNative> = {}): MkUsageNative & { plans: string[] } {
  const plans: string[] = [];
  let asked = false;
  const picked: AppInfo[] = [{ packageName: TT, label: 'TikTok' }];
  const events: NativeEvent[] = [
    { pkg: TT, cls: 'M', kind: 'fg', t: at(20, 23, 50) }, { pkg: TT, cls: 'M', kind: 'bg', t: at(21, 0, 20) },
    { pkg: TT, cls: 'M', kind: 'fg', t: at(21, 10) }, { pkg: TT, cls: 'M', kind: 'bg', t: at(21, 10, 30) },
  ];
  return {
    plans,
    hasUsageAccess: () => true, canDrawOverlays: () => true,
    openUsageAccessSettings: jest.fn(), openOverlaySettings: jest.fn(), openBatterySettings: jest.fn(),
    wasAsked: () => asked, markAsked: () => { asked = true; },
    listLauncherApps: async () => picked, getApps: async () => picked,
    getPickedApps: () => picked, setPickedApps: jest.fn(), monitoringSince: () => '2026-11-15',
    queryEvents: (from, to) => events.filter((e) => e.t >= from && e.t < to),
    setPlan: (json) => { plans.push(json); },
    getTaps: () => ({ back: 1, extra: 2 }),
    setWidget: jest.fn(),
    ...over,
  };
}
const source = (n: MkUsageNative, now = new Date(2026, 10, 21, 12)) => new AndroidUsageSource({ native: () => n, now: () => now });

test('granted only with usage access and overlay', async () => {
  expect(await source(fake()).authorizationStatus()).toBe('granted');
  expect(await source(fake({ canDrawOverlays: () => false })).authorizationStatus()).toBe('notDetermined');
});

test('asked once and still missing → denied; requestAuthorization never opens Settings', async () => {
  const n = fake({ hasUsageAccess: () => false });
  expect(await source(n).requestAuthorization()).toBe('denied');
  expect(n.openUsageAccessSettings).not.toHaveBeenCalled();
  expect(await source(n).authorizationStatus()).toBe('denied');
});

test('picked apps', async () => {
  expect(await source(fake()).hasPickedApps()).toBe(true);
  expect(await source(fake({ getPickedApps: () => [] })).hasPickedApps()).toBe(false);
});

test('a session that crosses midnight counts on each day; today stops at now', async () => {
  const s = source(fake());
  expect((await s.getUsage('2026-11-21'))!.totalMinutes).toBe(50); // 00:00–00:20 + 10:00–10:30
  expect((await s.getUsage('2026-11-21'))!.nightMinutes).toBe(20);
  expect((await s.getUsage('2026-11-21'))!.minutesByApp).toEqual({ [TT]: 50 });
  expect((await s.getUsage('2026-11-20'))!.totalMinutes).toBe(10);
});

test('no data before monitoring started, in the future, or past the event history', async () => {
  const s = source(fake());
  expect(await s.getUsage('2026-11-14')).toBeNull();
  expect(await s.getUsage('2026-11-22')).toBeNull();
  expect(await source(fake({ monitoringSince: () => '2026-11-01' })).getUsage('2026-11-10')).toBeNull();
  expect(await source(fake({ monitoringSince: () => null })).getUsage('2026-11-21')).toBeNull();
});

test('a monitored day without use is zero', async () => {
  expect((await source(fake()).getUsage('2026-11-18'))!.totalMinutes).toBe(0);
});

test('shield taps come from the native store', async () => {
  expect(await source(fake()).getShieldTaps('2026-11-21')).toEqual({ back: 1, extra: 2 });
});

test('applyPlan stores the guard plan JSON; no limit → nothing stored', async () => {
  const n = fake();
  const plan = (limitMinutes: number | null) => buildInterventionPlan({
    settings: { ...defaultSettings(), onboardedAt: '2026-11-15', limitMinutes }, trend: { direction: 'flat', diff: 0 }, today: '2026-11-21',
  });
  await source(n).applyPlan(plan(null));
  expect(n.plans).toHaveLength(0);
  await source(n).applyPlan(plan(45));
  expect(JSON.parse(n.plans[0]!).limitMinutes).toBe(45);
});

test('the global mock intercepts the native module (no fake passed)', async () => {
  await expect(new AndroidUsageSource().hasPickedApps()).rejects.toThrow('not available in tests');
});
