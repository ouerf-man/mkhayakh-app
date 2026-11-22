import { render, screen, waitFor } from '@testing-library/react-native';
import { fill } from '@/src/core/copy/copy';
import { ar } from '@/src/core/copy/ar-TN';
import { addDays } from '@/src/core/dates';
import { createMemoryStore } from '@/src/core/history/store';
import { defaultSettings, HistoryRepo } from '@/src/core/history/repo';
import type { DailyUsage, DateKey, ShieldTaps } from '@/src/core/types';
import { MockUsageSource } from '@/src/platform/mock/MockUsageSource';
import { AppProvider } from '@/src/state/AppProvider';
import { AllView } from '@/src/ui/stats/AllView';

const TODAY = '2026-11-22';

/** Days from `start` through today; `usage(date, i)` and `taps(date, i)` shape each one. Limit 60 from day 1. */
async function setup(start: DateKey, usage: (d: DateKey, i: number) => Partial<DailyUsage>, taps?: (d: DateKey, i: number) => ShieldTaps) {
  const store = createMemoryStore();
  new HistoryRepo(store).saveSettings({ ...defaultSettings(), onboardedAt: start, baselineEndsOn: addDays(start, 7), limitMinutes: 60, limitSetOn: start, limitReviewDone: true });
  const source = new MockUsageSource();
  for (let i = 0, d = start; d <= TODAY; i++, d = addDays(d, 1)) {
    source.setUsage({ date: d, totalMinutes: 30, nightMinutes: 0, ...usage(d, i) });
    if (taps) source.setTaps(d, taps(d, i));
  }
  await render(<AppProvider source={source} store={store} now={() => new Date(2026, 10, 22, 10)}><AllView large={false} /></AppProvider>);
  await waitFor(() => expect(screen.getByText(ar.stats.streak)).toBeTruthy());
}

test('a few days: streak and tips only', async () => {
  await setup('2026-11-20', () => ({}));
  expect(screen.getByText(fill(ar.stats.streakValue, { current: 3, best: 3 }))).toBeTruthy();
  expect(screen.queryByText(ar.stats.wonBack)).toBeNull();
  expect(screen.queryByText(ar.stats.weeks.title)).toBeNull();
  expect(screen.queryByText(ar.stats.outcome.title)).toBeNull();
  expect(screen.queryByText(ar.stats.hardestDay)).toBeNull();
  expect(screen.getByText(ar.stats.tipsTitle)).toBeTruthy();
  expect(screen.getByText(fill(ar.stats.tips.streak, { n: 3 }))).toBeTruthy();
});

test('four weeks of data show every block', async () => {
  // Measuring week at 100 min, then 40 min a day; Fridays at 90 min; 2 «نرجع» and 1 extra each Saturday.
  await setup('2026-10-25', (d, i) => {
    const friday = new Date(`${d}T12:00`).getDay() === 5;
    return { totalMinutes: i < 7 ? 100 : friday ? 90 : 40 };
  }, (d) => (new Date(`${d}T12:00`).getDay() === 6 ? { back: 2, extra: 1 } : { back: 0, extra: 0 }));
  // 21 finished days after the measuring week: 18 × 60 + 3 × 10 = 1110 min → 19 h.
  expect(screen.getByText(fill(ar.stats.wonBackHours, { n: 19 }))).toBeTruthy();
  expect(screen.getByText(ar.stats.wonBackNote)).toBeTruthy();
  expect(screen.getByText(ar.stats.weeks.title)).toBeTruthy();
  for (const label of ar.stats.weeks.labels) expect(screen.getByText(label)).toBeTruthy();
  expect(screen.getByText(ar.stats.outcome.title)).toBeTruthy();
  expect(screen.getByText(fill(ar.stats.outcome.back, { pct: 67 }))).toBeTruthy();
  expect(screen.getByText(ar.stats.hardestDay)).toBeTruthy();
  expect(screen.getByText(new RegExp(`^${ar.weekdaysLong[5]} · \u2066\\d+ HP\u2069$`))).toBeTruthy();
});

test('more minutes than the measuring week says not yet', async () => {
  await setup('2026-11-10', (_, i) => ({ totalMinutes: i < 7 ? 20 : 50 }));
  expect(screen.getByText(ar.stats.wonBackNone)).toBeTruthy();
  expect(screen.getByText(fill(ar.stats.tips.streak, { n: 13 }))).toBeTruthy();
});
