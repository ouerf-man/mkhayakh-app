import * as Device from 'expo-device';
import { Platform } from 'react-native';

export function platformEnv(): { isDev: boolean; isIosDevice: boolean } {
  return { isDev: __DEV__, isIosDevice: Platform.OS === 'ios' && Device.isDevice };
}
