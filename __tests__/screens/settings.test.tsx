import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { fill } from '@/src/core/copy/copy';
import { ar } from '@/src/core/copy/ar-TN';
import { createMemoryStore } from '@/src/core/history/store';
import { defaultSettings, HistoryRepo } from '@/src/core/history/repo';
import { MockUsageSource } from '@/src/platform/mock/MockUsageSource';
import { AppProvider } from '@/src/state/AppProvider';
import Settings from '@/app/(tabs)/settings';

async function setup(limitMinutes: number | null) {
  const store = createMemoryStore();
  const repo = new HistoryRepo(store);
  repo.saveSettings({ ...defaultSettings(), onboardedAt: '2026-10-01', baselineEndsOn: '2026-10-08', limitMinutes, limitSetOn: '2026-10-22' });
  await render(<AppProvider source={new MockUsageSource()} store={store} now={() => new Date(2026, 9, 28, 10)}><Settings /></AppProvider>);
  return repo;
}

test('limit stepper changes the limit and marks it as override', async () => {
  const repo = await setup(60);
  await waitFor(() => expect(screen.getByText(fill(ar.settings.limitValue, { n: 60 }))).toBeTruthy());
  await act(async () => { await fireEvent.press(screen.getByLabelText(ar.settings.minus)); });
  expect(repo.getSettings()).toMatchObject({ limitMinutes: 55, limitIsOverride: true });
  expect(screen.getByText(fill(ar.settings.limitValue, { n: 55 }))).toBeTruthy();
});

test('shows next week preview', async () => {
  await setup(60);
  await waitFor(() => expect(screen.getByText(new RegExp(fill(ar.settings.nextWeek, { n: 50 })))).toBeTruthy());
});

test('roast toggle saves', async () => {
  const repo = await setup(60);
  await waitFor(() => expect(screen.getByLabelText(ar.settings.roast)).toBeTruthy());
  await act(async () => { await fireEvent(screen.getByLabelText(ar.settings.roast), 'valueChange', false); });
  expect(repo.getSettings().roastOn).toBe(false);
});

jest.mock('expo-router', () => ({ useRouter: () => ({ push: jest.fn() }) }));

test('quiet hours are absent on iOS while stored settings stay compatible', async () => {
  const repo = await setup(60);
  expect(screen.queryByText('23:00 – 07:00')).toBeNull();
  expect(repo.getSettings().quietHours).toEqual({ start: '23:00', end: '07:00' });
});
