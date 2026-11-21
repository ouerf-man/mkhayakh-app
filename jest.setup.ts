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
