import Share from 'react-native-share';
import { Linking, Platform } from 'react-native';
import { NativeStoryShare } from '@/src/platform/share/NativeStoryShare';
import { MockStoryShare } from '@/src/platform/share/MockStoryShare';

jest.mock('react-native-share', () => ({
  __esModule: true,
  default: { shareSingle: jest.fn(async () => ({ success: true })), open: jest.fn(async () => ({ success: true })), isPackageInstalled: jest.fn(async () => ({ isInstalled: true })) },
  Social: { InstagramStories: 'instagramstories' },
}));

beforeEach(() => jest.clearAllMocks());

test('no Meta App ID means no Instagram Stories', async () => {
  expect(await new NativeStoryShare('').canShareToInstagram()).toBe(false);
});

test('iOS checks the instagram-stories scheme', async () => {
  Platform.OS = 'ios';
  jest.spyOn(Linking, 'canOpenURL').mockResolvedValueOnce(true);
  expect(await new NativeStoryShare('123').canShareToInstagram()).toBe(true);
  expect(Linking.canOpenURL).toHaveBeenCalledWith('instagram-stories://share');
});

test('Android checks the Instagram package', async () => {
  Platform.OS = 'android';
  expect(await new NativeStoryShare('123').canShareToInstagram()).toBe(true);
  expect(Share.isPackageInstalled).toHaveBeenCalledWith('com.instagram.android');
});

test('story share passes the App ID, both layers as file URIs and the colors', async () => {
  const ok = await new NativeStoryShare('123').shareToInstagramStory({ backgroundUri: '/tmp/bg.png', stickerUri: 'file:///tmp/st.png', topColor: '#CFE3F5', bottomColor: '#F3EDE4' });
  expect(ok).toBe(true);
  expect(Share.shareSingle).toHaveBeenCalledWith({
    social: 'instagramstories', appId: '123', backgroundImage: 'file:///tmp/bg.png', stickerImage: 'file:///tmp/st.png',
    backgroundTopColor: '#CFE3F5', backgroundBottomColor: '#F3EDE4',
  });
});

test('a cancelled share sheet is not an error', async () => {
  (Share.open as jest.Mock).mockRejectedValueOnce(new Error('User did not share'));
  expect(await new NativeStoryShare('123').shareImage({ uri: '/tmp/x.png', message: 'hi' })).toBe(false);
});

test('mock records calls', async () => {
  const m = new MockStoryShare({ instagram: false });
  expect(await m.canShareToInstagram()).toBe(false);
  await m.shareImage({ uri: 'a', message: 'b' });
  expect(m.calls).toEqual([{ method: 'shareImage', args: { uri: 'a', message: 'b' } }]);
});
