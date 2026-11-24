import { render, screen, waitFor } from '@testing-library/react-native';
import { fill } from '@/src/core/copy/copy';
import { ar } from '@/src/core/copy/ar-TN';
import { CaptureAppUsageView } from '@/src/platform/mock/CaptureAppUsageView';

const mockToday = { usage: { minutesByApp: { tiktok: 30, instagram: 20 } } };
jest.mock('@/src/state/AppProvider', () => ({ useApp: () => ({ todayRecord: mockToday }) }));
jest.mock('@/modules/usage-android', () => ({ mkUsage: () => { throw new Error('native module must not be read'); } }));

test('draws the Android per-app rows from the fixture minutes, without the native module', async () => {
  await render(<CaptureAppUsageView dark={false} />);
  await waitFor(() => expect(screen.getByText(fill(ar.home.appUsage, { n: 30, app: ar.home.appTiktok }))).toBeTruthy());
  expect(screen.getByText(fill(ar.home.appUsage, { n: 20, app: ar.home.appInstagram }))).toBeTruthy();
});
