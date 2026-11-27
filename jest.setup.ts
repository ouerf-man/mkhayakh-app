import { setUpTests } from 'react-native-reanimated';
setUpTests();
jest.mock('react-native-reanimated', () => ({
  __esModule: true,
  ...jest.requireActual('react-native-reanimated'),
  useReducedMotion: () => false,
}));
jest.mock('react-native-safe-area-context', () => jest.requireActual('react-native-safe-area-context/jest/mock').default);

jest.mock('react-native-device-activity', () => ({ DeviceActivitySelectionView: () => null, AuthorizationStatus: { notDetermined: 0, denied: 1, approved: 2 } }));
jest.mock('expo-asset', () => ({ Asset: { fromModule: jest.fn(() => ({ downloadAsync: jest.fn(), localUri: '', uri: '' })) } }));

jest.mock('expo-haptics', () => ({ impactAsync: jest.fn(), notificationAsync: jest.fn(), selectionAsync: jest.fn(), ImpactFeedbackStyle: { Light: 'light' }, NotificationFeedbackType: { Error: 'error', Success: 'success' } }));

jest.mock('@/modules/usage-android', () => ({ mkUsage: () => { throw new Error('MkUsage native module is not available in tests; pass a fake'); } }));

jest.mock('react-native-view-shot', () => ({ captureRef: jest.fn(async () => '/tmp/capture.png') }));

jest.mock('react-native-share', () => ({ __esModule: true, default: { shareSingle: jest.fn(), open: jest.fn(), isPackageInstalled: jest.fn(async () => ({ isInstalled: false })) }, Social: { InstagramStories: 'instagramstories' } }));
