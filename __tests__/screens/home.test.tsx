import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { addDays } from '@/src/core/dates';
import { fill } from '@/src/core/copy/copy';
import { ar } from '@/src/core/copy/ar-TN';
import { createMemoryStore } from '@/src/core/history/store';
import { defaultSettings, HistoryRepo } from '@/src/core/history/repo';
import { MockUsageSource } from '@/src/platform/mock/MockUsageSource';
import { AppProvider } from '@/src/state/AppProvider';
import Home from '@/app/(tabs)/index';

const mockRedirect = jest.fn<void, [{ href: string }]>();
const mockPush = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }), Redirect: (props: { href: string }) => { mockRedirect(props); return null; } }));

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
  new HistoryRepo(store).saveSettings({ ...defaultSettings(), onboardedAt: '2026-10-28', baselineEndsOn: '2026-11-04', limitMinutes: 60, limitSetOn: '2026-10-28' });
  const source = new MockUsageSource();
  source.setUsage({ date: '2026-10-28', totalMinutes: 10, nightMinutes: 0 });
  await render(<AppProvider source={source} store={store} now={() => new Date(2026, 9, 28, 10)}><Home /></AppProvider>);
  await waitFor(() => expect(screen.getByTestId('mascot-happy')).toBeTruthy());
  expect(screen.getByLabelText(fill(ar.a11y.mascot, { mood: ar.moods.happy, hp: 100 }))).toHaveProp('accessibilityHint', ar.home.tapMascot);
  expect(screen.getByTestId('hp-value')).toHaveProp('maxFontSizeMultiplier', 1.25);
  expect(screen.getByText(fill(ar.home.measuringDay, { day: 1 }))).toBeTruthy();
  expect(screen.getByText(fill(ar.home.usageOf, { used: 10, limit: 60 }))).toBeTruthy();
  const before = ar.bubble.happy.filter((l) => screen.queryByText(l));
  expect(before).toHaveLength(1);
  await act(async () => { await fireEvent.press(screen.getByLabelText(fill(ar.a11y.mascot, { mood: ar.moods.happy, hp: 100 }))); });
  const after = ar.bubble.happy.filter((l) => screen.queryByText(l));
  expect(after).toHaveLength(1);
  expect(after[0]).not.toBe(before[0]);
});

test('low HP: mascot asks for help and the card is shown', async () => {
  const store = createMemoryStore();
  new HistoryRepo(store).saveSettings({ ...defaultSettings(), onboardedAt: '2026-10-28', baselineEndsOn: '2026-11-04', limitMinutes: 60, limitSetOn: '2026-10-28' });
  const source = new MockUsageSource();
  source.setUsage({ date: '2026-10-28', totalMinutes: 200, nightMinutes: 0 }); // 50 HP
  await render(<AppProvider source={source} store={store} now={() => new Date(2026, 9, 28, 10)}><Home /></AppProvider>);
  await waitFor(() => expect(screen.getByTestId('heal-card')).toBeTruthy());
  expect(ar.heal.ask.some((l) => screen.queryByText(l))).toBe(true);
});

test('unknown usage after revocation never presents a perfect HP score', async () => {
  const store = createMemoryStore();
  new HistoryRepo(store).saveSettings({ ...defaultSettings(), onboardedAt: '2026-10-28', baselineEndsOn: '2026-11-04', limitMinutes: 60, limitSetOn: '2026-10-28' });
  await render(<AppProvider source={new MockUsageSource({ auth: 'denied' })} store={store} now={() => new Date(2026, 9, 28)}><Home /></AppProvider>);
  await waitFor(() => expect(screen.getByText(ar.home.accessLost)).toBeTruthy());
  expect(screen.queryByTestId('hp-value')).toBeNull();
  expect(screen.getByTestId('heal-card')).toBeTruthy();
});

function reviewSetup(withData: boolean, limitMinutes: number | null = 60) {
  const store = createMemoryStore(); const repo = new HistoryRepo(store);
  repo.saveSettings({ ...defaultSettings(), onboardedAt: '2026-10-28', baselineEndsOn: '2026-11-04',
    limitMinutes, limitSetOn: limitMinutes === null ? null : '2026-10-28' });
  const source = new MockUsageSource();
  for (let i = 0; i < 7; i++) {
    const date = addDays('2026-10-28', i);
    if (withData) source.setUsage({ date, totalMinutes: 40, nightMinutes: 0 });
    else source.setMissingUsage(date);
  }
  source.setUsage({ date: '2026-11-04', totalMinutes: 20, nightMinutes: 0 });
  const ui = <AppProvider source={source} store={store} now={() => new Date(2026, 10, 4, 10)}><Home /></AppProvider>;
  return { repo, source, ui };
}

test.each([true, false])('the day-8 speech bubble can be answered (accept=%s)', async accept => {
  const { repo, source, ui } = reviewSetup(true);
  await render(ui);
  expect(await screen.findByText(fill(ar.home.limitReview, { n: 35 }))).toBeTruthy();
  expect(screen.queryByText(fill(ar.home.measuringDay, { day: 7 }))).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: accept ? ar.home.limitAccept : ar.home.limitKeep }));
  await waitFor(() => expect(screen.queryByText(fill(ar.home.limitReview, { n: 35 }))).toBeNull());
  // D-040: an accepted limit starts tomorrow; today keeps 60 everywhere.
  expect(repo.getSettings()).toMatchObject(accept
    ? { limitMinutes: 60, pendingLimit: { minutes: 35, from: '2026-11-05' }, limitReviewDone: true, limitSetOn: '2026-11-05' }
    : { limitMinutes: 60, pendingLimit: null, limitReviewDone: true, limitSetOn: '2026-11-04' });
  expect(source.lastPlan?.limitMinutes).toBe(60);
  expect(screen.getByText(fill(ar.home.usageOf, { used: 20, limit: 60 }))).toBeTruthy();
  if (accept) expect(screen.getByText(fill(ar.home.limitFromTomorrow, { n: 35 }))).toBeTruthy();
  else expect(screen.queryByText(fill(ar.home.limitFromTomorrow, { n: 35 }))).toBeNull();
});

test('day 8 with no data keeps the limit and never displays a suggestion', async () => {
  const { repo, ui } = reviewSetup(false);
  await render(ui);
  expect(await screen.findByText(fill(ar.home.usageOf, { used: 20, limit: 60 }))).toBeTruthy();
  expect(screen.queryByRole('button', { name: ar.home.limitAccept })).toBeNull();
  expect(repo.getSettings()).toMatchObject({ limitMinutes: 60, limitReviewDone: true, limitSetOn: '2026-11-04' });
});

test('a legacy install without a limit opens the picker', async () => {
  mockRedirect.mockClear();
  const { ui } = reviewSetup(true, null);
  await render(ui);
  await waitFor(() => expect(mockRedirect).toHaveBeenCalledWith({ href: '/baseline' }));
});

test('share button opens the share screen; evening card shows from 21:00', async () => {
  const store = createMemoryStore();
  new HistoryRepo(store).saveSettings({ ...defaultSettings(), onboardedAt: '2026-10-28', baselineEndsOn: '2026-11-04', limitMinutes: 60, limitSetOn: '2026-10-28' });
  const source = new MockUsageSource();
  source.setUsage({ date: '2026-10-28', totalMinutes: 10, nightMinutes: 0 });
  await render(<AppProvider source={source} store={store} now={() => new Date(2026, 9, 28, 21, 5)}><Home /></AppProvider>);
  await waitFor(() => expect(screen.getByText(ar.share.eveningTitle)).toBeTruthy());
  await act(async () => { await fireEvent.press(screen.getByText(ar.share.homeButton)); });
  expect(mockPush).toHaveBeenCalledWith('/share-day');
});

test('no evening card before 21:00 and no share button with unknown usage', async () => {
  const store = createMemoryStore();
  new HistoryRepo(store).saveSettings({ ...defaultSettings(), onboardedAt: '2026-10-28', baselineEndsOn: '2026-11-04', limitMinutes: 60, limitSetOn: '2026-10-28' });
  await render(<AppProvider source={new MockUsageSource({ auth: 'denied' })} store={store} now={() => new Date(2026, 9, 28, 22)}><Home /></AppProvider>);
  await waitFor(() => expect(screen.getByText(ar.home.accessLost)).toBeTruthy());
  expect(screen.queryByText(ar.share.homeButton)).toBeNull();
  expect(screen.queryByText(ar.share.eveningTitle)).toBeNull();
});

test('evening card uses the night palette on a rotting or yogurt day', async () => {
  const { StyleSheet } = jest.requireActual('react-native') as typeof import('react-native');
  const { night } = jest.requireActual('@/src/ui/theme') as typeof import('@/src/ui/theme');
  const store = createMemoryStore();
  new HistoryRepo(store).saveSettings({ ...defaultSettings(), onboardedAt: '2026-10-28', baselineEndsOn: '2026-11-04', limitMinutes: 60, limitSetOn: '2026-10-28' });
  const source = new MockUsageSource();
  source.setUsage({ date: '2026-10-28', totalMinutes: 400, nightMinutes: 0 });
  await render(<AppProvider source={source} store={store} now={() => new Date(2026, 9, 28, 21, 5)}><Home /></AppProvider>);
  const card = await screen.findByTestId('evening-card');
  expect(StyleSheet.flatten(card.props.style)).toMatchObject({ backgroundColor: night.card, borderColor: night.border });
  expect(StyleSheet.flatten(screen.getByText(ar.share.eveningTitle).props.style).color).toBe(night.ink);
});
