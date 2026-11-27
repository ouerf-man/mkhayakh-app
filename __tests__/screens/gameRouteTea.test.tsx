import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { Share } from 'react-native';
import { fill, formatHp } from '@/src/core/copy/copy';
import { ar } from '@/src/core/copy/ar-TN';
import type { GameResult } from '@/src/core/games/rules';
import { createMemoryStore } from '@/src/core/history/store';
import { defaultSettings, HistoryRepo } from '@/src/core/history/repo';
import { MockUsageSource } from '@/src/platform/mock/MockUsageSource';
import { AppProvider } from '@/src/state/AppProvider';
import GameRoute from '@/app/game/[id]';

let mockEnd: ((r: GameResult) => void) | null = null;
let mockSpec: unknown = null;
jest.mock('expo-router', () => ({ useRouter: () => ({ replace: jest.fn(), back: jest.fn(), dismissTo: jest.fn() }), useLocalSearchParams: () => ({ id: 'tea' }), Stack: { Screen: () => null } }));
jest.mock('@/src/ui/games/TeaGame', () => {
  const React = jest.requireActual<typeof import('react')>('react');
  const actual = jest.requireActual<typeof import('@/src/ui/games/TeaGame')>('@/src/ui/games/TeaGame');
  return { ...actual, TeaGame: ({ onEnd, spec }: { onEnd: typeof mockEnd; spec: unknown }) => {
    React.useEffect(() => { mockEnd = onEnd; mockSpec = spec; }, [onEnd, spec]);
    return null;
  } };
});
beforeEach(() => { mockEnd = null; mockSpec = null; });

test('tea: first play is learning puzzle 1; solving it heals, saves tea progress only, can be shared and leads to puzzle 2', async () => {
  const store = createMemoryStore();
  new HistoryRepo(store).saveSettings({ ...defaultSettings(), onboardedAt: '2026-10-28', baselineEndsOn: '2026-11-04' });
  const share = jest.spyOn(Share, 'share').mockResolvedValue({ action: 'sharedAction', activityType: undefined });
  await render(<AppProvider source={new MockUsageSource()} store={store} now={() => new Date(2026, 10, 23, 10)}><GameRoute /></AppProvider>);
  await waitFor(() => expect(mockEnd).not.toBeNull());
  expect(mockSpec).toMatchObject({ kind: 'starter', lesson: 1, size: 4, grade: 'easy' });
  const solve = { seconds: 30, stars: 3 as const, hints: 0 };
  await act(async () => { mockEnd!({ game: 'tea', score: 30, finished: true, tea: { spec: mockSpec as never, solve } }); });
  await waitFor(() => expect(screen.getByText(formatHp('+5 HP'))).toBeTruthy());
  expect(new HistoryRepo(store).getTea('2026-11-23').solved).toBe(1);
  expect(new HistoryRepo(store).getHood('2026-11-23').solved).toBe(0);
  expect(new HistoryRepo(store).getHeal('2026-11-23')).toEqual({ games: 1, breaks: 0 });
  await fireEvent.press(screen.getByText(ar.hood.share));
  expect(share).toHaveBeenCalledWith({ message: expect.stringContaining('★★★') });
  expect(share).toHaveBeenCalledWith({ message: expect.stringContaining(ar.games.names.tea) });
  // "again" now offers the next learning puzzle (D-051)
  await fireEvent.press(screen.getByText(fill(ar.hood.starter, { n: 2, total: 3 })));
  await waitFor(() => expect(mockSpec).toMatchObject({ kind: 'starter', lesson: 2, size: 6, grade: 'gentle' }));
});
