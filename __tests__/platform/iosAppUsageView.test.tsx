import { render, screen } from '@testing-library/react-native';
import { View as MockView } from 'react-native';
import * as RNDA from 'react-native-device-activity';
import { createAppUsageView } from '@/src/platform';
import { IosAppUsageView } from '@/src/platform/ios/IosAppUsageView';

jest.mock('react-native-device-activity', () => ({
  DeviceActivitySelectionView: () => null,
  getFamilyActivitySelectionId: jest.fn(() => 'SELECTION'),
  activitySelectionMetadata: jest.fn(() => ({ applicationCount: 2, categoryCount: 0 })),
}));
jest.mock('expo-asset', () => ({ Asset: { fromModule: jest.fn() } }));
jest.mock('@/modules/activity-report', () => ({
  ActivityReportView: (props: object) => <MockView testID="report" {...props} />,
}));

test('real iPhone gets the Screen Time report; the dev mock has none', () => {
  expect(createAppUsageView({ isDev: true, isIosDevice: true })).toBe(IosAppUsageView);
  expect(createAppUsageView({ isDev: true, isIosDevice: false })).toBeNull();
});

test('passes the saved selection and a context with language and theme, one row per app', async () => {
  await render(<IosAppUsageView dark={false} />);
  const report = screen.getByTestId('report');
  expect(report).toHaveProp('familyActivitySelection', 'SELECTION');
  expect(report).toHaveProp('context', 'byApp-ar-light');
  expect(report).toHaveStyle({ height: 80 });
});

test('dark card asks for the dark scene; many apps cap at five rows', async () => {
  jest.mocked(RNDA.activitySelectionMetadata).mockReturnValueOnce({ applicationCount: 9, categoryCount: 1 } as never);
  await render(<IosAppUsageView dark />);
  const report = screen.getByTestId('report');
  expect(report).toHaveProp('context', 'byApp-ar-dark');
  expect(report).toHaveStyle({ height: 200 });
});

test('no saved selection → nothing drawn', async () => {
  jest.mocked(RNDA.getFamilyActivitySelectionId).mockReturnValueOnce(undefined as never);
  await render(<IosAppUsageView dark={false} />);
  expect(screen.queryByTestId('report')).toBeNull();
});
