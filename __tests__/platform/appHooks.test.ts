import * as RNDA from 'react-native-device-activity';
import { setAlternateAppIcon } from 'expo-alternate-app-icons';
import { defaultSettings } from '@/src/core/history/repo';
import { createAppHooks } from '@/src/platform/appHooks';
import type { DayRecord } from '@/src/core/types';

jest.mock('react-native-device-activity', () => ({ userDefaultsSet: jest.fn() }));
jest.mock('expo-alternate-app-icons', () => ({ supportsAlternateIcons: true, getAppIconName: jest.fn(() => null), setAlternateAppIcon: jest.fn(async () => null) }));
jest.mock('../../modules/activity-report', () => ({ reloadWidgets: jest.fn() }));
jest.mock('expo-notifications', () => ({ AndroidImportance: { DEFAULT: 3 }, SchedulableTriggerInputTypes: { DATE: 'date' } }));

const day = (date: string, hp: number): DayRecord => ({ usage: { date, totalMinutes: 0, nightMinutes: 0 }, taps: { back: 0, extra: 0 }, limitMinutes: 60, hp });
const run = (moodIcon: boolean) => createAppHooks({ isIosDevice: true, isAndroid: false, isDev: false } as never).afterRefresh!({
  today: '2026-11-26', settings: { ...defaultSettings(), limitMinutes: 60, moodIcon },
  history: { '2026-11-25': day('2026-11-25', 30), '2026-11-26': day('2026-11-26', 90) }, heal: { games: 0, breaks: 0 }, mood: 'happy',
});

beforeEach(() => jest.clearAllMocks());

test('iOS writes the widget table to the App Group', async () => {
  await run(false);
  const [key, json] = (RNDA.userDefaultsSet as jest.Mock).mock.calls[0]!;
  expect(key).toBe('mk.widget');
  expect(Object.keys(JSON.parse(json).days)).toEqual(['2026-11-26', '2026-11-27']);
});

test('mood icon follows yesterday only when switched on', async () => {
  await run(true);
  expect(setAlternateAppIcon).toHaveBeenCalledWith('Rotting');
  (setAlternateAppIcon as jest.Mock).mockClear();
  await run(false);
  expect(setAlternateAppIcon).not.toHaveBeenCalled(); // already the main icon
});
