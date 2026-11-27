import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { fill } from '@/src/core/copy/copy';
import { ar } from '@/src/core/copy/ar-TN';
import { createMemoryStore } from '@/src/core/history/store';
import { defaultSettings, HistoryRepo } from '@/src/core/history/repo';
import { MockUsageSource } from '@/src/platform/mock/MockUsageSource';
import { AppProvider } from '@/src/state/AppProvider';
import HealPicker from '@/app/heal';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush, back: jest.fn() }), Stack: { Screen: () => null } }));

test('lists the daily puzzle first, then the 3 games with best scores, and opens one', async () => {
  const store = createMemoryStore();
  const repo = new HistoryRepo(store);
  repo.saveSettings({ ...defaultSettings(), onboardedAt: '2026-10-28', baselineEndsOn: '2026-11-04' });
  repo.putBest('focus', 17);
  await render(<AppProvider source={new MockUsageSource()} store={store} now={() => new Date(2026, 9, 28, 10)}><HealPicker /></AppProvider>);
  await waitFor(() => expect(screen.getByText(fill(ar.games.best, { n: 17 }))).toBeTruthy());
  expect(screen.getAllByText(ar.games.neverPlayed)).toHaveLength(2);
  expect(screen.getByText(`${fill(ar.hood.starter, { n: 1, total: 3 })} · ${fill(ar.hood.size, { n: 5 })}`)).toBeTruthy();
  await fireEvent.press(screen.getByText(ar.games.names.hood));
  expect(mockPush).toHaveBeenCalledWith('/game/hood');
});

test('the tea card opens the tea puzzle and shows its first learning puzzle (D-067)', async () => {
  const store = createMemoryStore();
  new HistoryRepo(store).saveSettings({ ...defaultSettings(), onboardedAt: '2026-10-28', baselineEndsOn: '2026-11-04' });
  await render(<AppProvider source={new MockUsageSource()} store={store} now={() => new Date(2026, 9, 28, 10)}><HealPicker /></AppProvider>);
  await waitFor(() => expect(screen.getByText(`${fill(ar.hood.starter, { n: 1, total: 3 })} · ${fill(ar.hood.size, { n: 4 })}`)).toBeTruthy());
  mockPush.mockClear();
  await fireEvent.press(screen.getByText(ar.games.names.tea));
  expect(mockPush).toHaveBeenCalledWith('/game/tea');
});

function seeded(extras: number) {
  const store = createMemoryStore();
  const repo = new HistoryRepo(store);
  repo.saveSettings({ ...defaultSettings(), onboardedAt: '2026-10-28', baselineEndsOn: '2026-11-04' });
  repo.putHood({ day: { date: '2026-11-23', daily: { seconds: 70, stars: 2, hints: 0 }, extras }, solved: 4 + extras });
  return store;
}

test('after today\'s puzzle: stars and the extras left (D-048)', async () => {
  await render(<AppProvider source={new MockUsageSource()} store={seeded(1)} now={() => new Date(2026, 10, 23, 10)}><HealPicker /></AppProvider>);
  await waitFor(() => expect(screen.getByText(ar.hood.extrasOne)).toBeTruthy());
  expect(screen.getByLabelText(fill(ar.hood.stars, { n: 2 }))).toBeTruthy();
});

test('after the extras: come back tomorrow, and the card is off', async () => {
  await render(<AppProvider source={new MockUsageSource()} store={seeded(2)} now={() => new Date(2026, 10, 23, 10)}><HealPicker /></AppProvider>);
  await waitFor(() => expect(screen.getByText(new RegExp(ar.hood.comeBack.split(':')[0]!))).toBeTruthy());
  mockPush.mockClear();
  await fireEvent.press(screen.getByText(ar.games.names.hood));
  expect(mockPush).not.toHaveBeenCalled();
});

test('before today\'s puzzle: the numbered daily badge', async () => {
  const store = createMemoryStore();
  const repo = new HistoryRepo(store);
  repo.saveSettings({ ...defaultSettings(), onboardedAt: '2026-10-28', baselineEndsOn: '2026-11-04' });
  repo.putHood({ day: { date: '2026-11-22', daily: null, extras: 0 }, solved: 3 });
  await render(<AppProvider source={new MockUsageSource()} store={store} now={() => new Date(2026, 10, 23, 10)}><HealPicker /></AppProvider>);
  await waitFor(() => expect(screen.getByText(fill(ar.hood.daily, { n: 3 }))).toBeTruthy());
  expect(screen.getByText(fill(ar.hood.size, { n: 5 }))).toBeTruthy();
});
