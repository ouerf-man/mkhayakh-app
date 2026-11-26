import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { fill, formatHp } from '@/src/core/copy/copy';
import { ar } from '@/src/core/copy/ar-TN';
import { createMemoryStore } from '@/src/core/history/store';
import { defaultSettings, HistoryRepo } from '@/src/core/history/repo';
import { MockUsageSource } from '@/src/platform/mock/MockUsageSource';
import { AppProvider } from '@/src/state/AppProvider';
import GameRoute from '@/app/game/[id]';

const mockDismissTo = jest.fn();
let mockEnd: ((r: { game: string; score: number; finished: boolean }) => void) | null = null;
jest.mock('expo-router', () => ({ useRouter: () => ({ replace: jest.fn(), back: jest.fn(), dismissTo: mockDismissTo }), useLocalSearchParams: () => ({ id: 'focus' }), Stack: { Screen: () => null } }));
jest.mock('@/src/ui/games/FocusGame', () => {
  const React = jest.requireActual<typeof import('react')>('react');
  return { FocusGame: ({ onEnd }: { onEnd: typeof mockEnd }) => { React.useEffect(() => { mockEnd = onEnd; }, [onEnd]); return null; } };
});
beforeEach(() => { mockEnd = null; });

test('a finished game over the threshold heals +5 and saves the best score', async () => {
  const store = createMemoryStore();
  new HistoryRepo(store).saveSettings({ ...defaultSettings(), onboardedAt: '2026-10-28', baselineEndsOn: '2026-11-04' });
  await render(<AppProvider source={new MockUsageSource()} store={store} now={() => new Date(2026, 9, 28, 10)}><GameRoute /></AppProvider>);
  await waitFor(() => expect(mockEnd).not.toBeNull());
  await act(async () => { mockEnd!({ game: 'focus', score: 14, finished: true }); });
  await waitFor(() => expect(screen.getByText(formatHp('+5 HP'))).toBeTruthy());
  expect(screen.getByText(ar.games.result.newBest)).toBeTruthy();
  expect(new HistoryRepo(store).getHeal('2026-10-28')).toEqual({ games: 1, breaks: 0 });
  await fireEvent.press(screen.getByText(ar.games.result.home));
  expect(mockDismissTo).toHaveBeenCalledWith('/(tabs)');
});

test('below the threshold: no HP', async () => {
  const store = createMemoryStore();
  new HistoryRepo(store).saveSettings({ ...defaultSettings(), onboardedAt: '2026-10-28', baselineEndsOn: '2026-11-04' });
  await render(<AppProvider source={new MockUsageSource()} store={store} now={() => new Date(2026, 9, 28, 10)}><GameRoute /></AppProvider>);
  await waitFor(() => expect(mockEnd).not.toBeNull());
  await act(async () => { mockEnd!({ game: 'focus', score: 4, finished: true }); });
  await waitFor(() => expect(screen.getByText(fill(ar.games.result.belowMin, { n: 10 }))).toBeTruthy());
});

test('a duplicate finish callback cannot award healing twice', async () => {
  const store = createMemoryStore();
  new HistoryRepo(store).saveSettings({ ...defaultSettings(), onboardedAt: '2026-10-28', baselineEndsOn: '2026-11-04' });
  await render(<AppProvider source={new MockUsageSource()} store={store} now={() => new Date(2026, 9, 28, 10)}><GameRoute /></AppProvider>);
  await waitFor(() => expect(mockEnd).not.toBeNull());
  await act(async () => {
    const callback = mockEnd!;
    await Promise.all([callback({ game: 'focus', score: 14, finished: true }), callback({ game: 'focus', score: 14, finished: true })]);
  });
  expect(new HistoryRepo(store).getHeal('2026-10-28').games).toBe(1);
});

test('at 100 HP a good game grants nothing and says the brain is full (D-061)', async () => {
  const store = createMemoryStore();
  new HistoryRepo(store).saveSettings({ ...defaultSettings(), onboardedAt: '2026-10-28', baselineEndsOn: '2026-11-04' });
  const source = new MockUsageSource();
  source.setUsage({ date: '2026-10-28', totalMinutes: 0, nightMinutes: 0 });
  await render(<AppProvider source={source} store={store} now={() => new Date(2026, 9, 28, 10)}><GameRoute /></AppProvider>);
  await waitFor(() => expect(mockEnd).not.toBeNull());
  await act(async () => { mockEnd!({ game: 'focus', score: 14, finished: true }); });
  await waitFor(() => expect(screen.getByText(ar.heal.full)).toBeTruthy());
  expect(screen.queryByText(formatHp('+5 HP'))).toBeNull();
  expect(screen.queryByText(ar.games.result.healedTitle)).toBeNull();
  expect(new HistoryRepo(store).getHeal('2026-10-28')).toEqual({ games: 0, breaks: 0 });
});
