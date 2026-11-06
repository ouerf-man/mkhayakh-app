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
    startMonitoring: jest.fn(async () => {}),
    stopMonitoring: jest.fn(),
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
  shield: { title: 'T', subtitle: 'S', fact: 'F', back: ar.shield.back, extra: 'x', noExtra: ar.shield.noExtra },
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

test('applyPlan: shields + actions every time, monitors only when the restart key changes', async () => {
  const s = src();
  await s.applyPlan(plan(60));
  expect(m.updateShieldWithId).toHaveBeenCalledTimes(4);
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
