import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { fill } from '@/src/core/copy/copy';
import { ar } from '@/src/core/copy/ar-TN';
import { createMemoryStore } from '@/src/core/history/store';
import { defaultSettings, HistoryRepo } from '@/src/core/history/repo';
import { MockUsageSource } from '@/src/platform/mock/MockUsageSource';
import { AppProvider } from '@/src/state/AppProvider';
import Home from '@/app/(tabs)/index';

jest.mock('expo-router', () => ({ useRouter: () => ({ push: jest.fn() }) }));

test('shows over-limit state with the rotting mascot', async () => {
  const store = createMemoryStore();
  new HistoryRepo(store).saveSettings({ ...defaultSettings(), onboardedAt: '2026-10-01', baselineEndsOn: '2026-10-08', limitMinutes: 60, limitSetOn: '2026-10-22' });
  const source = new MockUsageSource();
  source.setUsage({ date: '2026-10-28', totalMinutes: 400, nightMinutes: 0 }); // 100 − 100 = 0 HP
  await render(<AppProvider source={source} store={store} now={() => new Date(2026, 9, 28, 10)}><Home /></AppProvider>);
  await waitFor(() => expect(screen.getByText(fill(ar.home.overBy, { over: 340 }))).toBeTruthy());
  expect(screen.getByTestId('mascot-yogurt')).toBeTruthy();
  expect(screen.getByText(ar.moods.yogurt)).toBeTruthy();
});

test('tapping the mascot changes the speech bubble line within the mood', async () => {
  const store = createMemoryStore();
  new HistoryRepo(store).saveSettings({ ...defaultSettings(), onboardedAt: '2026-10-28', baselineEndsOn: '2026-11-04' });
  const source = new MockUsageSource();
  source.setUsage({ date: '2026-10-28', totalMinutes: 10, nightMinutes: 0 });
  await render(<AppProvider source={source} store={store} now={() => new Date(2026, 9, 28, 10)}><Home /></AppProvider>);
  await waitFor(() => expect(screen.getByTestId('mascot-happy')).toBeTruthy());
  expect(screen.getByLabelText(fill(ar.a11y.mascot, { mood: ar.moods.happy, hp: 98 }))).toHaveProp('accessibilityHint', ar.home.tapMascot);
  expect(screen.getByTestId('hp-value')).toHaveProp('maxFontSizeMultiplier', 1.25);
  const before = ar.bubble.happy.filter((l) => screen.queryByText(l));
  expect(before).toHaveLength(1);
  await act(async () => { await fireEvent.press(screen.getByLabelText(fill(ar.a11y.mascot, { mood: ar.moods.happy, hp: 98 }))); });
  const after = ar.bubble.happy.filter((l) => screen.queryByText(l));
  expect(after).toHaveLength(1);
  expect(after[0]).not.toBe(before[0]);
});

test('low HP: mascot asks for help and the card is shown', async () => {
  const store = createMemoryStore();
  new HistoryRepo(store).saveSettings({ ...defaultSettings(), onboardedAt: '2026-10-28', baselineEndsOn: '2026-11-04' });
  const source = new MockUsageSource();
  source.setUsage({ date: '2026-10-28', totalMinutes: 200, nightMinutes: 0 }); // 50 HP
  await render(<AppProvider source={source} store={store} now={() => new Date(2026, 9, 28, 10)}><Home /></AppProvider>);
  await waitFor(() => expect(screen.getByTestId('heal-card')).toBeTruthy());
  expect(ar.heal.ask.some((l) => screen.queryByText(l))).toBe(true);
});

test('unknown usage after revocation never presents a perfect HP score', async () => {
  const store = createMemoryStore();
  new HistoryRepo(store).saveSettings({ ...defaultSettings(), onboardedAt: '2026-10-28', baselineEndsOn: '2026-11-04' });
  await render(<AppProvider source={new MockUsageSource({ auth: 'denied' })} store={store} now={() => new Date(2026, 9, 28)}><Home /></AppProvider>);
  await waitFor(() => expect(screen.getByText(ar.home.accessLost)).toBeTruthy());
  expect(screen.queryByTestId('hp-value')).toBeNull();
  expect(screen.getByTestId('heal-card')).toBeTruthy();
});
