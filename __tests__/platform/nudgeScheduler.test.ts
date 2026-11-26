import { createNudgeScheduler } from '@/src/platform/nudgeScheduler';
import type { Nudge } from '@/src/core/nudges/plan';

jest.mock('expo-notifications', () => ({
  AndroidImportance: { DEFAULT: 3 },
  SchedulableTriggerInputTypes: { DATE: 'date' },
}));

const api = () => ({
  getAllScheduledNotificationsAsync: jest.fn(async () => [{ identifier: 'nudge.checkin.1' }, { identifier: 'other' }] as never),
  cancelScheduledNotificationAsync: jest.fn(async () => {}),
  scheduleNotificationAsync: jest.fn(async (_req: unknown) => "id"),
  setNotificationChannelAsync: jest.fn(async () => null as never),
});
const nudge = (id: string, ms: number): Nudge => ({ id, kind: 'checkin', fireAt: new Date(Date.now() + ms), body: 'B', url: '/' });

test('replaces only our pending reminders and skips past ones', async () => {
  const a = api();
  await createNudgeScheduler({ isIosDevice: true }, a as never).schedule([nudge('nudge.checkin.1', 60_000), nudge('nudge.lastCall.4', -1)]);
  expect(a.cancelScheduledNotificationAsync.mock.calls).toEqual([['nudge.checkin.1']]);
  expect(a.scheduleNotificationAsync).toHaveBeenCalledTimes(1);
  expect(a.scheduleNotificationAsync.mock.calls[0]![0]).toMatchObject({ identifier: 'nudge.checkin.1', content: { body: 'B', data: { url: '/' } }, trigger: { type: 'date' } });
  expect(a.setNotificationChannelAsync).not.toHaveBeenCalled();
});

test('Android gets its own channel once', async () => {
  const a = api();
  const s = createNudgeScheduler({ isIosDevice: false, isAndroid: true }, a as never);
  await s.schedule([nudge('nudge.checkin.1', 60_000)]);
  await s.schedule([]);
  expect(a.setNotificationChannelAsync).toHaveBeenCalledTimes(1);
  expect(a.scheduleNotificationAsync.mock.calls[0]![0]).toMatchObject({ trigger: { channelId: 'mk.nudges' } });
});

test('does nothing in the simulator mock and never throws', async () => {
  const a = api();
  await createNudgeScheduler({ isIosDevice: false }, a as never).schedule([nudge('nudge.checkin.1', 60_000)]);
  expect(a.getAllScheduledNotificationsAsync).not.toHaveBeenCalled();
  a.getAllScheduledNotificationsAsync.mockRejectedValueOnce(new Error('x'));
  await expect(createNudgeScheduler({ isIosDevice: true }, a as never).schedule([])).resolves.toBeUndefined();
});
