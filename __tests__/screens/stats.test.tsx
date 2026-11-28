import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { fill } from '@/src/core/copy/copy';
import { ar } from '@/src/core/copy/ar-TN';
import { addDays } from '@/src/core/dates';
import { createMemoryStore } from '@/src/core/history/store';
import { completeOnboarding } from '@/src/core/sync';
import { defaultSettings, HistoryRepo } from '@/src/core/history/repo';
import { MockUsageSource } from '@/src/platform/mock/MockUsageSource';
import { AppProvider } from '@/src/state/AppProvider';
import Stats from '@/app/(tabs)/stats';
import { isolateHp } from '@/src/ui/stats/hpText';

jest.mock('expo-router', () => ({ useRouter: () => ({ push: jest.fn() }) }));

// Every day 60 min with 30 at night → 88 HP under the limit.
// 10-12 has 0 min → 100 HP, the one unique best day.
async function setup() {
  const store = createMemoryStore();
  new HistoryRepo(store).saveSettings({ ...completeOnboarding(defaultSettings(), '2026-10-01', 60), limitReviewDone: true, limitSetOn: '2026-10-28' });
  const source = new MockUsageSource();
  for (let i = 0; i < 28; i++) source.setUsage({ date: addDays('2026-10-01', i), totalMinutes: 60, nightMinutes: 30 });
  source.setUsage({ date: '2026-10-12', totalMinutes: 0, nightMinutes: 0 });
  await render(<AppProvider source={source} store={store} now={() => new Date(2026, 9, 28, 10)}><Stats /></AppProvider>);
}

test('opens on the day tab', async () => {
  await setup();
  await waitFor(() => expect(screen.getByText(isolateHp(fill(ar.stats.receipt.title, { hp: 88 })))).toBeTruthy());
  expect(screen.getByRole('tab', { name: ar.stats.tabs.day })).toBeSelected();
});

test('month tab: average, best day and 31 day cells', async () => {
  await setup();
  await waitFor(() => expect(screen.getByText(ar.stats.tabs.month)).toBeTruthy());
  await fireEvent.press(screen.getByRole('tab', { name: ar.stats.tabs.month }));
  await waitFor(() => expect(screen.getByText(ar.stats.bestDay)).toBeTruthy());
  expect(screen.getByText(isolateHp(fill(ar.stats.dayAndHp, { day: 12, month: ar.months[9]!, hp: 100 })))).toBeTruthy();
  expect(screen.getAllByTestId(/^cal-day-/)).toHaveLength(31);
});

test('all tab shows days since start', async () => {
  await setup();
  await waitFor(() => expect(screen.getByText(ar.stats.tabs.all)).toBeTruthy());
  await fireEvent.press(screen.getByText(ar.stats.tabs.all));
  expect(screen.getByText(ar.stats.sinceStart)).toBeTruthy();
  expect(screen.getByText(isolateHp(fill(ar.stats.daysAndHp, { days: 28, hp: 88 })))).toBeTruthy();
});

test('today tab shows measured minutes and HP including the day-one bonus', async () => {
  const store = createMemoryStore();
  new HistoryRepo(store).saveSettings(completeOnboarding(defaultSettings(), '2026-10-28', 60));
  const source = new MockUsageSource();
  source.setUsage({ date: '2026-10-28', totalMinutes: 60, nightMinutes: 0 });
  await render(<AppProvider source={source} store={store} now={() => new Date(2026, 9, 28, 10)}><Stats /></AppProvider>);
  await fireEvent.press(screen.getByRole('tab', { name: ar.stats.tabs.day }));
  expect(await screen.findByText(fill(ar.stats.todayMinutes, { used: 60 }))).toBeTruthy();
  expect(screen.getByLabelText('95 HP')).toBeTruthy();
});
