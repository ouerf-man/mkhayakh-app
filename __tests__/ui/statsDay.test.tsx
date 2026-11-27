import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { Text } from 'react-native';
import { fill, formatHp } from '@/src/core/copy/copy';
import { ar } from '@/src/core/copy/ar-TN';
import { createMemoryStore } from '@/src/core/history/store';
import { defaultSettings, HistoryRepo } from '@/src/core/history/repo';
import type { DailyUsage, ShieldTaps } from '@/src/core/types';
import { MockUsageSource } from '@/src/platform/mock/MockUsageSource';
import { AppProvider } from '@/src/state/AppProvider';
import { AppUsageCard } from '@/src/ui/stats/AppUsageCard';
import { DayView } from '@/src/ui/stats/DayView';
import { isolateHp } from '@/src/ui/stats/hpText';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }) }));

const FakeUsage = () => <Text>fake-report</Text>;

async function setup(usage: Partial<DailyUsage>, taps: ShieldTaps = { back: 0, extra: 0 }, AppUsageView: typeof FakeUsage | null = FakeUsage) {
  const store = createMemoryStore();
  new HistoryRepo(store).saveSettings({ ...defaultSettings(), onboardedAt: '2026-11-01', baselineEndsOn: '2026-11-08', limitMinutes: 60, limitSetOn: '2026-11-01', limitReviewDone: true });
  const source = new MockUsageSource();
  source.setUsage({ date: '2026-11-22', totalMinutes: 40, nightMinutes: 0, ...usage });
  source.setTaps('2026-11-22', taps);
  await render(<AppProvider source={source} store={store} now={() => new Date(2026, 10, 22, 10)}><DayView AppUsageView={AppUsageView} large={false} /></AppProvider>);
  await waitFor(() => expect(screen.getByText(fill(ar.stats.todayMinutes, { used: usage.totalMinutes ?? 40 }))).toBeTruthy());
}

describe('AppUsageCard', () => {
  test('renders the platform view under the title', async () => {
    await render(<AppUsageCard View={FakeUsage} />);
    expect(screen.getByTestId('app-usage')).toBeTruthy();
    expect(screen.getByText(ar.home.byApp)).toBeTruthy();
    expect(screen.getByText('fake-report')).toBeTruthy();
  });

  test('hides without a platform view or with empty per-app minutes', async () => {
    await render(<AppUsageCard View={null} />);
    expect(screen.queryByTestId('app-usage')).toBeNull();
    await render(<AppUsageCard View={FakeUsage} byApp={{}} />);
    expect(screen.queryByTestId('app-usage')).toBeNull();
  });
});

describe('DayView', () => {
  test('share button opens the share screen', async () => {
    await setup({ totalMinutes: 40 });
    await fireEvent.press(screen.getByText(ar.share.homeButton));
    expect(mockPush).toHaveBeenCalledWith('/share-day');
  });

  test('per-app card, HP receipt and a tip', async () => {
    // 40 min under a 60 limit: 100 − 10 + 10 = 100.
    await setup({ totalMinutes: 40 });
    expect(screen.getByText('fake-report')).toBeTruthy();
    expect(screen.getByText(isolateHp(fill(ar.stats.receipt.title, { hp: 100 })))).toBeTruthy();
    expect(screen.getByText(fill(ar.stats.receipt.minutes, { n: 40 }))).toBeTruthy();
    expect(screen.getByText(formatHp(ar.stats.receipt.minus, { n: 10 }))).toBeTruthy();
    expect(screen.getByText(ar.stats.receipt.underLimit)).toBeTruthy();
    expect(screen.getByText(formatHp(ar.stats.receipt.plus, { n: 10 }))).toBeTruthy();
    expect(screen.getByText(isolateHp(fill(ar.stats.receipt.totalValue, { hp: 100 })))).toBeTruthy();
    expect(screen.getByText(ar.stats.tipTitle)).toBeTruthy();
    expect(screen.getByText(formatHp(ar.stats.tips.steady))).toBeTruthy();
  });

  test('chips stay hidden at zero; Android fields add the opens chip and receipt lines', async () => {
    await setup({ totalMinutes: 40 });
    expect(screen.queryByText(ar.stats.chips.shield)).toBeNull();
    expect(screen.queryByText(ar.stats.chips.night)).toBeNull();
    expect(screen.queryByText(ar.stats.chips.opens)).toBeNull();

    await setup({ totalMinutes: 80, nightMinutes: 20, opens: 14, longestSessionMin: 35, minutesByApp: { 'com.zhiliaoapp.musically': 80 } }, { back: 2, extra: 1 });
    expect(screen.getByText(fill(ar.stats.chips.shieldValue, { back: 2, extra: 1 }))).toBeTruthy();
    expect(screen.getByText(fill(ar.stats.chips.nightValue, { n: 20 }))).toBeTruthy();
    expect(screen.getByText(fill(ar.stats.chips.opensValue, { opens: 14, m: 35 }))).toBeTruthy();
    expect(screen.getByText(ar.stats.receipt.longSession)).toBeTruthy();
    expect(screen.getByText(fill(ar.stats.receipt.opens, { n: 14 }))).toBeTruthy();
    expect(screen.getByText(fill(ar.stats.receipt.back, { n: 2 }))).toBeTruthy();
    expect(screen.getByText(fill(ar.stats.receipt.extra, { n: 1 }))).toBeTruthy();
  });

  test('empty per-app minutes hide the card', async () => {
    await setup({ totalMinutes: 0, minutesByApp: {} });
    expect(screen.queryByTestId('app-usage')).toBeNull();
  });

  test('a low day suggests healing', async () => {
    await setup({ totalMinutes: 200 });
    expect(screen.getByText(ar.stats.tips.heal)).toBeTruthy();
  });
});

test('isolateHp keeps unsigned HP runs together on one line and leaves signed ones alone', async () => {
  const [before, after] = ar.stats.receipt.title.split('{hp} HP');
  expect(isolateHp(fill(ar.stats.receipt.title, { hp: 96 }))).toBe(`${before}⁦96\u00A0HP⁩${after}`);
  expect(isolateHp('+10 HP')).toBe('+10 HP');
  expect(isolateHp(isolateHp('96 HP'))).toBe('⁦96\u00A0HP⁩');
});
