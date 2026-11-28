// StoryShare.ts — opens Instagram Stories or the share sheet with the «نهارك» pictures (D-068, spec §4.1).
// Holds the interface and the app's singleton (one file: `storyShare.ts` would collide with this name on macOS).
import Constants from 'expo-constants';
import { NativeStoryShare } from './share/NativeStoryShare';

export interface StoryShare {
  canShareToInstagram(): Promise<boolean>;
  /** Resolves false when the user backs out. Paths may be plain paths, file:// or data: URIs (Android captures data URIs). */
  shareToInstagramStory(o: { backgroundUri: string; stickerUri: string; topColor: string; bottomColor: string }): Promise<boolean>;
  shareImage(o: { uri: string; message: string }): Promise<boolean>;
}

let instance: StoryShare | null = null;
/** Tests replace this module with jest.mock('@/src/platform/StoryShare'). */
export function getStoryShare(): StoryShare {
  if (!instance) instance = new NativeStoryShare(String(Constants.expoConfig?.extra?.metaAppId ?? ''));
  return instance;
}
