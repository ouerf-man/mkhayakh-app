import type { ExpoConfig } from 'expo/config';
import { ar } from './src/core/copy/ar-TN.ts';
export default ({ config }: { config: ExpoConfig }): ExpoConfig => ({ ...config, name: ar.appName });
