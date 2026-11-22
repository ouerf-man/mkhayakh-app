import { render, screen, waitFor } from '@testing-library/react-native';
import { Platform } from 'react-native';
import { ar } from '@/src/core/copy/ar-TN';
import { createMemoryStore } from '@/src/core/history/store';
import { defaultSettings, HistoryRepo } from '@/src/core/history/repo';
import { MockUsageSource } from '@/src/platform/mock/MockUsageSource';
import { AppProvider } from '@/src/state/AppProvider';
import Home from '@/app/(tabs)/index';

jest.mock('expo-router', () => ({ useRouter: () => ({ push: jest.fn() }), Redirect: () => null }));
jest.mock('@/src/platform', () => ({
  ...jest.requireActual('@/src/platform'),
  createAppUsageView: () => function Card() { const { Text: T } = jest.requireActual('react-native'); return <T>card</T>; },
}));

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

test('Android without per-app minutes shows no per-app card', async () => {
  Platform.OS = 'android';
  await renderHome();
  expect(screen.queryByText(ar.home.byApp)).toBeNull();
});

test('Android with per-app minutes shows the card', async () => {
  Platform.OS = 'android';
  await renderHome({ 'com.zhiliaoapp.musically': 10 });
  expect(screen.getByText(ar.home.byApp)).toBeTruthy();
});

test('iOS shows the card whenever the report view exists', async () => {
  Platform.OS = 'ios';
  await renderHome();
  expect(screen.getByText(ar.home.byApp)).toBeTruthy();
});
