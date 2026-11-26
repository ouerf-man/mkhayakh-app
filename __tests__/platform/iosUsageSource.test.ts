import * as RNDA from 'react-native-device-activity';
import { IosUsageSource } from '@/src/platform/ios/IosUsageSource';
import type { InterventionPlan } from '@/src/core/types';
import { ar } from '@/src/core/copy/ar-TN';

jest.mock('react-native-device-activity', () => {
  const store: Record<string, unknown> = {};
  return {
    AuthorizationStatus: { notDetermined: 0, denied: 1, approved: 2 },
    requestAuthorization: jest.fn(async () => {}),
    getAuthorizationStatus: jest.fn(() => 2),
    getFamilyActivitySelectionId: jest.fn(() => 'TOKEN'),
    activitySelectionMetadata: jest.fn(() => ({ applicationCount: 2, categoryCount: 0 })),
    userDefaultsGet: jest.fn((k: string) => store[k]),
    userDefaultsSet: jest.fn((k: string, v: unknown) => { store[k] = v; }),
    updateShieldWithId: jest.fn(),
    configureActions: jest.fn(),
    userDefaultsClearWithPrefix: jest.fn(),
    startMonitoring: jest.fn(async () => {}),
    stopMonitoring: jest.fn(),
    resetBlocks: jest.fn(),
    getAppGroupFileDirectory: jest.fn(() => ''),
    copyFile: jest.fn(),
    __store: store,
  };
});
jest.mock('@/src/platform/ios/shieldIcons', () => ({ installShieldIcons: jest.fn(async () => {}) }));

const m = RNDA as unknown as Record<string, jest.Mock> & { __store: Record<string, unknown> };
const plan = (limitMinutes: number | null = 60): InterventionPlan => ({
  limitMinutes, extraTapsPerDay: 3,
  messages: { at50: ['a'], at80: ['b'], at100: ['c'], evening: ['d'] },
  shield: { title: 'T', subtitle: 'S', fact: 'F', back: ar.shield.back, backPaid: 'b', extra: 'x', extraLate: 'y', noExtra: ar.shield.noExtra },
  quietHours: { start: '23:00', end: '07:00' }, notificationsOn: true,
});
const src = () => new IosUsageSource({ now: () => new Date(2026, 9, 28, 10), sleep: async () => {} });

beforeEach(() => { jest.clearAllMocks(); for (const k of Object.keys(m.__store)) delete m.__store[k]; });

test('authorization: approved → granted; thrown request → denied', async () => {
  expect(await src().authorizationStatus()).toBe('granted');
  m.requestAuthorization!.mockRejectedValueOnce(new Error('denied'));
  m.getAuthorizationStatus!.mockReturnValue(1);
  expect(await src().requestAuthorization()).toBe('denied');
  m.getAuthorizationStatus!.mockReturnValue(2);
});

test('authorization: briefly notDetermined is re-polled', async () => {
  m.getAuthorizationStatus!.mockReturnValueOnce(0).mockReturnValueOnce(2);
  expect(await src().authorizationStatus()).toBe('granted');
});

test('reads usage and taps from the counters', async () => {
  Object.assign(m.__store, { 'mk.min.2026-10-27': 45, 'mk.nightb.2026-10-27': 10, 'mk.extra.2026-10-27': 2 });
  expect(await src().getUsage('2026-10-27')).toEqual({ date: '2026-10-27', totalMinutes: 45, nightMinutes: 10 });
  expect(await src().getShieldTaps('2026-10-27')).toEqual({ back: 0, extra: 2 });
});

test('missing past usage is unavailable, while today and explicit zero counters can be measured as zero', async () => {
  const source = src();
  expect(await source.getUsage('2026-10-26')).toBeNull();
  expect(await source.getUsage('2026-10-28')).toMatchObject({ totalMinutes: 0, nightMinutes: 0 });
  m.__store['mk.min.2026-10-27'] = 0;
  expect(await source.getUsage('2026-10-27')).toMatchObject({ totalMinutes: 0, nightMinutes: 0 });
});

test('overlapping limit changes configure and restart monitors in request order', async () => {
  const source = src();
  let release!: () => void;
  let started!: () => void;
  const firstStarted = new Promise<void>(resolve => { started = resolve; });
  m.startMonitoring!.mockImplementationOnce(() => new Promise<void>(resolve => {
    release = resolve;
    started();
  }));
  const first = source.applyPlan(plan(60));
  await firstStarted;
  const second = source.applyPlan(plan(45));
  await Promise.resolve();
  expect(m.stopMonitoring).toHaveBeenCalledTimes(1);
  release();
  await Promise.all([first, second]);
  const dayEvents = m.startMonitoring!.mock.calls.filter(([name]) => name === 'mkday').map(([, , events]) => events.at(-1).threshold);
  expect(dayEvents).toEqual([{ hour: 1, minute: 0 }, { hour: 0, minute: 45 }]);
  jest.clearAllMocks();
  await source.applyPlan(plan(45));
  expect(m.startMonitoring).not.toHaveBeenCalled();
});

test('applyPlan: shields + actions every time, monitors only when the restart key changes', async () => {
  const s = src();
  await s.applyPlan(plan(60));
  expect(m.updateShieldWithId).toHaveBeenCalledTimes(8);
  expect(m.startMonitoring).toHaveBeenCalledTimes(4);
  expect(m.stopMonitoring).toHaveBeenCalledWith(['mkday', 'mknighta', 'mknightb', 'mkeve']);

  jest.clearAllMocks();
  await s.applyPlan(plan(60));
  expect(m.configureActions).toHaveBeenCalled();
  expect(m.startMonitoring).not.toHaveBeenCalled();

  await s.applyPlan(plan(55));
  expect(m.startMonitoring).toHaveBeenCalledTimes(4);
});

test('applyPlan without a picked selection does nothing', async () => {
  m.getFamilyActivitySelectionId!.mockReturnValueOnce(undefined);
  await src().applyPlan(plan());
  expect(m.startMonitoring).not.toHaveBeenCalled();
});

test('hasPickedApps', async () => {
  expect(await src().hasPickedApps()).toBe(true);
  m.getFamilyActivitySelectionId!.mockReturnValueOnce(undefined);
  expect(await src().hasPickedApps()).toBe(false);
});

test('an empty or invalid saved selection is not considered tracked apps', async () => {
  m.activitySelectionMetadata!.mockReturnValueOnce({ applicationCount: 0, categoryCount: 0 });
  expect(await src().hasPickedApps()).toBe(false);
});

test('a monitor restart mutes catch-up 50/80% alerts for 2 minutes and keeps that window on later syncs', async () => {
  const s = src();
  await s.applyPlan(plan(60));
  const quiet = new Date(2026, 9, 28, 10, 2);
  const l50 = () => m.configureActions!.mock.calls.map(([a]) => a).filter((a) => a.eventName === 'l50').at(-1).actions[0];
  expect(l50().neverTriggerBefore).toEqual(quiet);
  jest.clearAllMocks();
  await s.applyPlan(plan(60));
  expect(m.startMonitoring).not.toHaveBeenCalled();
  expect(l50().neverTriggerBefore).toEqual(quiet);
});

test('a new app list or limit clears old blocks before monitors restart, so a removed app is never left blocked', async () => {
  const s = src();
  await s.applyPlan(plan(60));
  expect(m.resetBlocks).toHaveBeenCalledTimes(1);
  expect(m.resetBlocks!.mock.invocationCallOrder[0]).toBeLessThan(m.startMonitoring!.mock.invocationCallOrder[0]!);

  jest.clearAllMocks();
  await s.applyPlan(plan(60));
  expect(m.resetBlocks).not.toHaveBeenCalled();

  m.getFamilyActivitySelectionId!.mockReturnValue('OTHER');
  await s.applyPlan(plan(60));
  expect(m.resetBlocks).toHaveBeenCalledTimes(1);
  m.getFamilyActivitySelectionId!.mockReturnValue('TOKEN');
});

test('old minute alerts are cleared before the new plan is configured (D-059)', async () => {
  m.userDefaultsClearWithPrefix!.mockClear(); m.configureActions!.mockClear();
  await new IosUsageSource({ sleep: async () => {} }).applyPlan({ ...plan(60), lowHpMinutes: 200, messages: { ...plan(60).messages, puzzle: ['p'] } });
  expect(m.userDefaultsClearWithPrefix).toHaveBeenCalledWith('actions_for_mkday_eventDidReachThreshold_m');
  const clearAt = m.userDefaultsClearWithPrefix!.mock.invocationCallOrder[0]!;
  expect(m.configureActions!.mock.invocationCallOrder.every((o) => o > clearAt)).toBe(true);
  expect(m.configureActions!.mock.calls.some(([a]) => a.eventName === 'm200')).toBe(true);
});
