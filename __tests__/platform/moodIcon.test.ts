import { setAlternateAppIcon, getAppIconName } from 'expo-alternate-app-icons';
import { defaultSettings } from '@/src/core/history/repo';
import { moodIconFor } from '@/src/core/icon/moodIcon';
import { createAppHooks } from '@/src/platform/appHooks';
import type { DayRecord } from '@/src/core/types';

jest.mock('expo-alternate-app-icons', () => ({ supportsAlternateIcons: true, getAppIconName: jest.fn(() => null), setAlternateAppIcon: jest.fn(async () => null) }));

test.each([[undefined, null], [100, null], [60, null], [59, 'Tired'], [40, 'Tired'], [39, 'Rotting'], [0, 'Rotting']] as const)(
  'mood icon for HP %s → %s', (hp, icon) => expect(moodIconFor(hp)).toBe(icon),
);

const day = (date: string, hp: number): DayRecord => ({ usage: { date, totalMinutes: 0, nightMinutes: 0 }, taps: { back: 0, extra: 0 }, limitMinutes: 60, hp });
const run = (moodIcon: boolean, isIosDevice = true) => createAppHooks({ isIosDevice, isAndroid: !isIosDevice, isDev: false } as never).afterRefresh!({
  today: '2026-11-26', settings: { ...defaultSettings(), limitMinutes: 60, moodIcon },
  history: { '2026-11-25': day('2026-11-25', 30), '2026-11-26': day('2026-11-26', 90) }, heal: { games: 0, breaks: 0 },
});

beforeEach(() => jest.clearAllMocks());

test('switched on: the icon follows yesterday', async () => {
  await run(true);
  expect(setAlternateAppIcon).toHaveBeenCalledWith('Rotting');
});

test('no change when the icon is already right, and never on Android', async () => {
  await run(false);
  expect(setAlternateAppIcon).not.toHaveBeenCalled();
  (getAppIconName as jest.Mock).mockReturnValueOnce('Rotting');
  await run(true);
  expect(setAlternateAppIcon).not.toHaveBeenCalled();
  await run(true, false);
  expect(setAlternateAppIcon).not.toHaveBeenCalled();
});

test('switched off after a change: back to the main icon', async () => {
  (getAppIconName as jest.Mock).mockReturnValueOnce('Tired');
  await run(false);
  expect(setAlternateAppIcon).toHaveBeenCalledWith(null);
});
