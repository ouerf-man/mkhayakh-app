// NativeStoryShare.ts — StoryShare on react-native-share (Meta "Sharing to Stories" API). No Facebook SDK.
import { Linking, Platform } from 'react-native';
import Share, { Social } from 'react-native-share';
import type { StoryShare } from '../StoryShare';

const fileUri = (p: string) => (p.startsWith('file://') || p.startsWith('content://') || p.startsWith('http') ? p : `file://${p}`);

export class NativeStoryShare implements StoryShare {
  constructor(private readonly appId: string) {}

  async canShareToInstagram(): Promise<boolean> {
    if (!this.appId) return false;
    try {
      if (Platform.OS === 'ios') return await Linking.canOpenURL('instagram-stories://share');
      return (await Share.isPackageInstalled('com.instagram.android')).isInstalled;
    } catch {
      return false;
    }
  }

  async shareToInstagramStory(o: { backgroundUri: string; stickerUri: string; topColor: string; bottomColor: string }): Promise<boolean> {
    try {
      await Share.shareSingle({
        social: Social.InstagramStories,
        appId: this.appId,
        backgroundImage: fileUri(o.backgroundUri),
        stickerImage: fileUri(o.stickerUri),
        backgroundTopColor: o.topColor,
        backgroundBottomColor: o.bottomColor,
      });
      return true;
    } catch {
      return false;
    }
  }

  async shareImage(o: { uri: string; message: string }): Promise<boolean> {
    try {
      await Share.open({ url: fileUri(o.uri), type: 'image/png', message: o.message, failOnCancel: true });
      return true;
    } catch {
      return false;
    }
  }
}
