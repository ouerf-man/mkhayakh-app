import { fireEvent, render, screen } from '@testing-library/react-native';
import { View as MockView } from 'react-native';
import * as RNDA from 'react-native-device-activity';
import { ar } from '@/src/core/copy/ar-TN';
import { IosAppPicker } from '@/src/platform/ios/IosAppPicker';

jest.mock('react-native-device-activity', () => ({
  DeviceActivitySelectionView: (props: object) => <MockView testID="native-picker" {...props} />,
  getFamilyActivitySelectionId: jest.fn(() => 'EXISTING'),
  activitySelectionMetadata: jest.fn(() => ({ applicationCount: 2, categoryCount: 0 })),
  setFamilyActivitySelectionId: jest.fn(),
}));
beforeEach(() => jest.clearAllMocks());
test('opens with the existing private selection and preserves it until Done', async () => {
  const done = jest.fn(); await render(<IosAppPicker onDone={done} />);
  expect(screen.getByTestId('native-picker')).toHaveProp('familyActivitySelection', 'EXISTING');
  expect(RNDA.setFamilyActivitySelectionId).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByText(ar.picker.done));
  expect(done).toHaveBeenCalledWith(true);
});
test('empty selection never overwrites the previous selection', async () => {
  const done = jest.fn(); await render(<IosAppPicker onDone={done} />);
  await fireEvent(screen.getByTestId('native-picker'), 'selectionChange', { nativeEvent: { familyActivitySelection: 'EMPTY', applicationCount: 0, categoryCount: 0 } });
  await fireEvent.press(screen.getByText(ar.picker.done));
  expect(done).toHaveBeenCalledWith(false);
  expect(RNDA.setFamilyActivitySelectionId).not.toHaveBeenCalled();
});
test('native persistence failure is shown without completing the picker', async () => {
  const done = jest.fn(); await render(<IosAppPicker onDone={done} />);
  jest.mocked(RNDA.setFamilyActivitySelectionId).mockImplementationOnce(() => { throw new Error('app group unavailable'); });
  await fireEvent.press(screen.getByText(ar.picker.done));
  expect(done).not.toHaveBeenCalled();
  expect(screen.getByText(ar.recovery.sync)).toBeTruthy();
});
