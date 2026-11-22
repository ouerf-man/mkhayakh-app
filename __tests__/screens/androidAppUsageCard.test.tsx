import { render, screen, waitFor } from '@testing-library/react-native';
import { Platform, Text } from 'react-native';
import { fill } from '@/src/core/copy/copy';
import { ar } from '@/src/core/copy/ar-TN';
import { createMemoryStore } from '@/src/core/history/store';
import { defaultSettings, HistoryRepo } from '@/src/core/history/repo';
import { MockUsageSource } from '@/src/platform/mock/MockUsageSource';
import { AppProvider } from '@/src/state/AppProvider';
import { AppUsageCard } from '@/src/ui/stats/AppUsageCard';
import Home from '@/app/(tabs)/index';

jest.mock('expo-router', () => ({ useRouter: () => ({ push: jest.fn() }), Redirect: () => null }));

const FakeUsage = () => <Text>fake-report</Text>;

async function renderHome(minutesByApp?: Record<string, number>) {
  const store = createMemoryStore();
  new HistoryRepo(store).saveSettings({ ...defaultSettings(), onboardedAt: '2026-10-28', baselineEndsOn: '2026-11-04', limitMinutes: 60, limitSetOn: '2026-10-28' });
  const source = new MockUsageSource();
  source.setUsage({ date: '2026-10-28', totalMinutes: 10, nightMinutes: 0, minutesByApp });
  await render(<AppProvider source={source} store={store} now={() => new Date(2026, 9, 28, 10)}><Home /></AppProvider>);
  await waitFor(() => expect(screen.getByTestId('mascot-happy')).toBeTruthy());
}

const original = Platform.OS;
afterEach(() => { Platform.OS = original; });

test('Android home shows no TikTok/Instagram breakdown (per-app minutes live in Stats, D-052)', async () => {
  Platform.OS = 'android';
  await renderHome({ TikTok: 10 });
  expect(screen.queryByText(fill(ar.home.appUsage, { n: 0, app: ar.home.appTiktok }))).toBeNull();
  expect(screen.queryByText(ar.home.byApp)).toBeNull();
});

test('Android per-app card hides when the day has no per-app minutes', async () => {
  Platform.OS = 'android';
  await render(<AppUsageCard View={FakeUsage} />);
  expect(screen.queryByTestId('app-usage')).toBeNull();
});

test('Android per-app card shows with per-app minutes', async () => {
  Platform.OS = 'android';
  await render(<AppUsageCard View={FakeUsage} byApp={{ TikTok: 10 }} />);
  expect(screen.getByText(ar.home.byApp)).toBeTruthy();
});

test('iOS per-app card shows whenever the report view exists', async () => {
  Platform.OS = 'ios';
  await render(<AppUsageCard View={FakeUsage} />);
  expect(screen.getByText('fake-report')).toBeTruthy();
});
