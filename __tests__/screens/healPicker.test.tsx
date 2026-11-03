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

test('lists the 4 games with best scores and opens one', async () => {
  const store = createMemoryStore();
  const repo = new HistoryRepo(store);
  repo.saveSettings({ ...defaultSettings(), onboardedAt: '2026-10-28', baselineEndsOn: '2026-11-04' });
  repo.putBest('focus', 17);
  await render(<AppProvider source={new MockUsageSource()} store={store} now={() => new Date(2026, 9, 28, 10)}><HealPicker /></AppProvider>);
  await waitFor(() => expect(screen.getByText(fill(ar.games.best, { n: 17 }))).toBeTruthy());
  expect(screen.getAllByText(ar.games.neverPlayed)).toHaveLength(3);
  await fireEvent.press(screen.getByText(ar.games.names.math));
  expect(mockPush).toHaveBeenCalledWith('/game/math');
});
