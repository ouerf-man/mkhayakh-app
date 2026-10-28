import { Asset } from 'expo-asset';
import { copyFile, getAppGroupFileDirectory } from 'react-native-device-activity';
import { installShieldIcons } from '@/src/platform/ios/shieldIcons';

jest.mock('expo-asset', () => ({ Asset: { fromModule: jest.fn(() => ({ downloadAsync: jest.fn(async () => {}), localUri: 'file:///cached/mascot.png', uri: 'file:///bundled/mascot.png' })) } }));
jest.mock('react-native-device-activity', () => ({ copyFile: jest.fn(), getAppGroupFileDirectory: jest.fn(() => 'file:///shared/') }));
beforeEach(() => jest.clearAllMocks());

test('downloads each asset and copies it to the prepared shield paths', async () => {
  await installShieldIcons();
  expect(Asset.fromModule).toHaveBeenCalledTimes(3);
  for (const mood of ['tired', 'rotting', 'yogurt']) {
    expect(copyFile).toHaveBeenCalledWith('file:///cached/mascot.png', `file:///shared/shield-${mood}.png`, true);
  }
});
test('missing App Group directory leaves assets alone', async () => {
  jest.mocked(getAppGroupFileDirectory).mockReturnValueOnce('');
  await installShieldIcons();
  expect(copyFile).not.toHaveBeenCalled();
  expect(Asset.fromModule).not.toHaveBeenCalled();
});
