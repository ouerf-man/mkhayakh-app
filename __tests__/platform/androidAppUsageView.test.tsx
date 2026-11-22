import { render, screen, waitFor } from '@testing-library/react-native';
import type { MkUsageNative } from '@/modules/usage-android';
import { fill } from '@/src/core/copy/copy';
import { ar } from '@/src/core/copy/ar-TN';
import { AndroidAppUsageView } from '@/src/platform/android/AndroidAppUsageView';

const mockToday = { usage: { minutesByApp: { 'com.instagram.android': 12, 'com.zhiliaoapp.musically': 40 } } };
jest.mock('@/src/state/AppProvider', () => ({ useApp: () => ({ todayRecord: mockToday }) }));

const n = {
  getPickedApps: () => [{ packageName: 'com.zhiliaoapp.musically', label: 'TikTok' }, { packageName: 'com.instagram.android', label: 'Instagram' }],
  getApps: async () => [],
} as unknown as MkUsageNative;

test('lists picked apps by minutes, most first, with their labels', async () => {
  await render(<AndroidAppUsageView dark={false} native={() => n} />);
  await waitFor(() => expect(screen.getByText(fill(ar.home.appUsage, { n: 40, app: 'TikTok' }))).toBeTruthy());
  const rows = screen.getAllByText(/د ·/).map((t) => t.props.children);
  expect(rows).toEqual([fill(ar.home.appUsage, { n: 40, app: 'TikTok' }), fill(ar.home.appUsage, { n: 12, app: 'Instagram' })]);
});
