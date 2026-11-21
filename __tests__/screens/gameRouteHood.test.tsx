import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { Share } from 'react-native';
import { formatHp } from '@/src/core/copy/copy';
import { ar } from '@/src/core/copy/ar-TN';
import type { GameResult } from '@/src/core/games/rules';
import { createMemoryStore } from '@/src/core/history/store';
import { defaultSettings, HistoryRepo } from '@/src/core/history/repo';
import { MockUsageSource } from '@/src/platform/mock/MockUsageSource';
import { AppProvider } from '@/src/state/AppProvider';
import GameRoute from '@/app/game/[id]';

let mockEnd: ((r: GameResult) => void) | null = null;
let mockSpec: unknown = null;
jest.mock('expo-router', () => ({ useRouter: () => ({ replace: jest.fn(), back: jest.fn(), dismissTo: jest.fn() }), useLocalSearchParams: () => ({ id: 'hood' }), Stack: { Screen: () => null } }));
jest.mock('@/src/ui/games/HoodGame', () => {
  const React = jest.requireActual<typeof import('react')>('react');
  const actual = jest.requireActual<typeof import('@/src/ui/games/HoodGame')>('@/src/ui/games/HoodGame');
  return { ...actual, HoodGame: ({ onEnd, spec }: { onEnd: typeof mockEnd; spec: unknown }) => {
    React.useEffect(() => { mockEnd = onEnd; mockSpec = spec; }, [onEnd, spec]);
    return null;
  } };
});
beforeEach(() => { mockEnd = null; mockSpec = null; });

test('first play is the starter; solving it heals, saves progress and can be shared', async () => {
  const store = createMemoryStore();
  new HistoryRepo(store).saveSettings({ ...defaultSettings(), onboardedAt: '2026-10-28', baselineEndsOn: '2026-11-04' });
  const share = jest.spyOn(Share, 'share').mockResolvedValue({ action: 'sharedAction', activityType: undefined });
  await render(<AppProvider source={new MockUsageSource()} store={store} now={() => new Date(2026, 10, 23, 10)}><GameRoute /></AppProvider>);
  await waitFor(() => expect(mockEnd).not.toBeNull());
  expect(mockSpec).toMatchObject({ kind: 'starter', size: 5 });
  const solve = { seconds: 50, stars: 3 as const, hints: 0 };
  await act(async () => { mockEnd!({ game: 'hood', score: 50, finished: true, hood: { spec: mockSpec as never, solve } }); });
  await waitFor(() => expect(screen.getByText(formatHp('+5 HP'))).toBeTruthy());
  expect(new HistoryRepo(store).getHood('2026-11-23').solved).toBe(1);
  expect(new HistoryRepo(store).getHeal('2026-11-23')).toEqual({ games: 1, breaks: 0 });
  await fireEvent.press(screen.getByText(ar.hood.share));
  expect(share).toHaveBeenCalledWith({ message: expect.stringContaining('★★★') });
  // "again" now offers today's numbered daily puzzle
  await fireEvent.press(screen.getByText(new RegExp(ar.hood.again.split(' (')[0]!)));
  await waitFor(() => expect(mockSpec).toMatchObject({ kind: 'daily', number: 3, size: 5 }));
});
