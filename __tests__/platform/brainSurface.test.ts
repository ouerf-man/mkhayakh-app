import * as RNDA from 'react-native-device-activity';
import * as report from '@/modules/activity-report';
import { mkUsage } from '@/modules/usage-android';
import { createBrainSurface } from '@/src/platform/brainSurface';
import type { WidgetPayload } from '@/src/core/widget/table';

jest.mock('react-native-device-activity', () => ({ userDefaultsSet: jest.fn() }));
jest.mock('@/modules/activity-report', () => ({ reloadWidgets: jest.fn(), syncLive: jest.fn(async () => undefined) }));
jest.mock('@/modules/usage-android', () => { const setWidget = jest.fn(); return { mkUsage: () => ({ setWidget }) }; });

const payload = { v: 1, days: {}, live: { on: true, from: 48 } } as unknown as WidgetPayload;
beforeEach(() => jest.clearAllMocks());

test('iOS: writes the table, reloads the widget and syncs the Live Activity (D-064)', () => {
  createBrainSurface({ isIosDevice: true }).publish(payload);
  expect(RNDA.userDefaultsSet).toHaveBeenCalledWith('mk.widget', JSON.stringify(payload));
  expect(report.reloadWidgets).toHaveBeenCalled();
  expect(report.syncLive).toHaveBeenCalled();
  expect(mkUsage().setWidget).not.toHaveBeenCalled();
});

test('Android: hands the same table to the module (widget and guard notification)', () => {
  createBrainSurface({ isIosDevice: false, isAndroid: true }).publish(payload);
  expect(mkUsage().setWidget).toHaveBeenCalledWith(JSON.stringify(payload));
  expect(report.syncLive).not.toHaveBeenCalled();
});

test('a failing Live Activity never breaks the refresh', async () => {
  (report.syncLive as jest.Mock).mockRejectedValueOnce(new Error('denied'));
  expect(() => createBrainSurface({ isIosDevice: true }).publish(payload)).not.toThrow();
  await Promise.resolve();
});

test('dev simulator: same as iOS, plus today\'s mock minutes; never on a real device', () => {
  createBrainSurface({ isIosDevice: false, isIosSimDev: true }).publish(payload, { date: '2026-11-27', minutes: 50 });
  expect(RNDA.userDefaultsSet).toHaveBeenCalledWith('mk.min.2026-11-27', 50);
  expect(report.syncLive).toHaveBeenCalled();
  jest.clearAllMocks();
  createBrainSurface({ isIosDevice: true }).publish(payload, { date: '2026-11-27', minutes: 50 });
  expect(RNDA.userDefaultsSet).not.toHaveBeenCalledWith('mk.min.2026-11-27', 50);
});
