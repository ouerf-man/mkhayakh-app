import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { formatHp } from '@/src/core/copy/copy';
import { ar } from '@/src/core/copy/ar-TN';
import { createMemoryStore } from '@/src/core/history/store';
import { defaultSettings, HistoryRepo } from '@/src/core/history/repo';
import { MockUsageSource } from '@/src/platform/mock/MockUsageSource';
import { AppProvider } from '@/src/state/AppProvider';
import BreakScreen from '@/app/break';

jest.mock('expo-router', () => ({ useRouter: () => ({ back: jest.fn(), replace: jest.fn() }), Stack: { Screen: () => null } }));

afterEach(() => jest.useRealTimers());

test('locked for 10 s, then +3 HP once', async () => {
  jest.useFakeTimers();
  const store = createMemoryStore();
  new HistoryRepo(store).saveSettings({ ...defaultSettings(), onboardedAt: '2026-10-28', baselineEndsOn: '2026-11-04' });
  await render(<AppProvider source={new MockUsageSource()} store={store} now={() => new Date(2026, 9, 28, 10)}><BreakScreen /></AppProvider>);
  await waitFor(() => expect(screen.getByText(formatHp(ar.breaks.done))).toBeTruthy());
  expect(screen.getByLabelText(formatHp(ar.breaks.done))).toBeDisabled();
  await act(() => { jest.advanceTimersByTime(5000); });
  await fireEvent.press(screen.getByText(ar.breaks.swap));
  await act(() => { jest.advanceTimersByTime(9500); });
  expect(screen.getByLabelText(formatHp(ar.breaks.done))).toBeDisabled();
  await act(() => { jest.advanceTimersByTime(1000); });
  await act(async () => { await fireEvent.press(screen.getByText(formatHp(ar.breaks.done))); });
  await waitFor(() => expect(screen.getByText(ar.breaks.thanks)).toBeTruthy());
  expect(new HistoryRepo(store).getHeal('2026-10-28')).toEqual({ games: 0, breaks: 1 });
  jest.useRealTimers();
});


test('a double confirmation awards only one break', async () => {
  jest.useFakeTimers();
  const store = createMemoryStore();
  const repo = new HistoryRepo(store);
  repo.saveSettings({ ...defaultSettings(), onboardedAt: '2026-10-28', baselineEndsOn: '2026-11-04' });
  await render(<AppProvider source={new MockUsageSource()} store={store} now={() => new Date(2026, 9, 28, 10)}><BreakScreen /></AppProvider>);
  await act(() => { jest.advanceTimersByTime(10_500); });
  // RNTL 14 exposes host nodes; capture the Pressable callback to deliver two taps before a render.
  let owner = screen.getByLabelText(formatHp(ar.breaks.done)).unstable_fiber;
  while (owner && typeof owner.memoizedProps?.onPress !== 'function') owner = owner.return;
  const confirm = owner!.memoizedProps.onPress;
  await act(async () => { await Promise.all([confirm(), confirm()]); });
  expect(repo.getHeal('2026-10-28')).toEqual({ games: 0, breaks: 1 });
});

test('a third break shows the cap without awarding more HP', async () => {
  jest.useFakeTimers();
  const store = createMemoryStore();
  const repo = new HistoryRepo(store);
  repo.saveSettings({ ...defaultSettings(), onboardedAt: '2026-10-28', baselineEndsOn: '2026-11-04' });
  repo.putHeal('2026-10-28', { games: 0, breaks: 2 });
  await render(<AppProvider source={new MockUsageSource()} store={store} now={() => new Date(2026, 9, 28, 10)}><BreakScreen /></AppProvider>);
  await act(() => { jest.advanceTimersByTime(10_500); });
  await fireEvent.press(screen.getByLabelText(formatHp(ar.breaks.done)));
  expect(screen.getByText(ar.breaks.capped)).toBeTruthy();
  expect(repo.getHeal('2026-10-28')).toEqual({ games: 0, breaks: 2 });
});

test('at 100 HP the button promises no HP and a break grants nothing (D-061)', async () => {
  jest.useFakeTimers();
  const store = createMemoryStore();
  const repo = new HistoryRepo(store);
  repo.saveSettings({ ...defaultSettings(), onboardedAt: '2026-10-28', baselineEndsOn: '2026-11-04' });
  const source = new MockUsageSource();
  source.setUsage({ date: '2026-10-28', totalMinutes: 0, nightMinutes: 0 });
  await render(<AppProvider source={source} store={store} now={() => new Date(2026, 9, 28, 10)}><BreakScreen /></AppProvider>);
  await waitFor(() => expect(screen.getByText(ar.breaks.doneFull)).toBeTruthy());
  expect(screen.queryByText(formatHp(ar.breaks.done))).toBeNull();
  await act(() => { jest.advanceTimersByTime(10_500); });
  await act(async () => { await fireEvent.press(screen.getByText(ar.breaks.doneFull)); });
  await waitFor(() => expect(screen.getByText(ar.heal.full)).toBeTruthy());
  expect(repo.getHeal('2026-10-28')).toEqual({ games: 0, breaks: 0 });
});
