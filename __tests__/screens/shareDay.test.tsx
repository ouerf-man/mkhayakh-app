import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { ar } from '@/src/core/copy/ar-TN';
import { fill } from '@/src/core/copy/copy';
import { createMemoryStore } from '@/src/core/history/store';
import { defaultSettings, HistoryRepo } from '@/src/core/history/repo';
import { MockUsageSource } from '@/src/platform/mock/MockUsageSource';
import { MockStoryShare } from '@/src/platform/share/MockStoryShare';
import { AppProvider } from '@/src/state/AppProvider';
import ShareDay from '@/app/share-day';
import { dailyNumber } from '@/src/core/games/hoodDaily';
import { dayNumber } from '@/src/core/games/puzzleDaily';
import { TEA } from '@/src/core/games/teaDaily';

const mockShare = new MockStoryShare({ instagram: true });
jest.mock('@/src/platform/StoryShare', () => ({ getStoryShare: () => mockShare }));
jest.mock('expo-router', () => ({ useRouter: () => ({ back: jest.fn(), push: jest.fn() }) }));
jest.mock('expo-asset', () => ({ Asset: { fromModule: jest.fn(() => ({ downloadAsync: jest.fn(async () => undefined), localUri: '/tmp/scene.png', uri: '' })) } }));

const minutesChip = fill(ar.share.minutes, { n: 18 });

type Solve = { seconds: number; stars: 1 | 2 | 3; hints: number };
async function setup(o: { minutes?: number; auth?: 'granted' | 'denied'; hour?: number; instagram?: boolean; hood?: Solve; tea?: Solve } = {}) {
  mockShare.calls = []; mockShare.storyResult = true; mockShare.instagram = o.instagram ?? true;
  const store = createMemoryStore();
  new HistoryRepo(store).saveSettings({ ...defaultSettings(), onboardedAt: '2026-11-01', baselineEndsOn: '2026-11-08', limitMinutes: 60, limitSetOn: '2026-11-08' });
  const repo = new HistoryRepo(store);
  if (o.hood) repo.putHood({ day: { date: '2026-11-27', daily: o.hood, extras: 0 }, solved: 1 });
  if (o.tea) repo.putTea({ day: { date: '2026-11-27', daily: o.tea, extras: 0 }, solved: 1 });
  const source = new MockUsageSource(o.auth ? { auth: o.auth } : {});
  source.setUsage({ date: '2026-11-27', totalMinutes: o.minutes ?? 18, nightMinutes: 0 });
  await render(<AppProvider source={source} store={store} now={() => new Date(2026, 10, 27, o.hour ?? 22)}><ShareDay /></AppProvider>);
  return store;
}

test('evening: title, preview and both buttons', async () => {
  await setup();
  await waitFor(() => expect(screen.getByText(ar.share.title)).toBeTruthy());
  expect(screen.getByText(ar.share.toStory)).toBeTruthy();
  expect(screen.getByText(ar.share.send)).toBeTruthy();
  expect(screen.getAllByTestId('mascot-happy').length).toBeGreaterThan(0);
});

test('before 21:00 the title says so far', async () => {
  await setup({ hour: 15 });
  await waitFor(() => expect(screen.getByText(ar.share.titleEarly)).toBeTruthy());
});

test('story button sends scene and captured sticker to Instagram', async () => {
  await setup();
  await waitFor(() => expect(screen.getByText(ar.share.toStory)).toBeTruthy());
  await act(async () => { await fireEvent.press(screen.getByText(ar.share.toStory)); });
  expect(mockShare.calls[0]).toEqual({ method: 'shareToInstagramStory', args: { backgroundUri: '/tmp/scene.png', stickerUri: '/tmp/capture.png', topColor: expect.any(String), bottomColor: expect.any(String) } });
});

test('send button shares the flattened picture with the ask and site link', async () => {
  await setup();
  await waitFor(() => expect(screen.getByText(ar.share.send)).toBeTruthy());
  await act(async () => { await fireEvent.press(screen.getByText(ar.share.send)); });
  expect(mockShare.calls[0]).toEqual({ method: 'shareImage', args: { uri: '/tmp/capture.png', message: expect.stringContaining('https://') } });
});

test('without Instagram only the send button shows', async () => {
  await setup({ instagram: false });
  await waitFor(() => expect(screen.getByText(ar.share.send)).toBeTruthy());
  expect(screen.queryByText(ar.share.toStory)).toBeNull();
});

test('hide minutes removes the chip and is remembered', async () => {
  const store = await setup();
  await waitFor(() => expect(screen.getAllByText(minutesChip).length).toBeGreaterThan(0));
  await act(async () => { await fireEvent(screen.getByLabelText(ar.share.hideMinutes), 'valueChange', true); });
  await waitFor(() => expect(screen.queryByText(minutesChip)).toBeNull());
  expect(new HistoryRepo(store).getSettings().shareHideMinutes).toBe(true);
});

test('capture failing twice shows the retry message', async () => {
  const { captureRef } = jest.requireMock('react-native-view-shot') as { captureRef: jest.Mock };
  captureRef.mockRejectedValueOnce(new Error('x')).mockRejectedValueOnce(new Error('x'));
  await setup();
  await waitFor(() => expect(screen.getByText(ar.share.send)).toBeTruthy());
  await act(async () => { await fireEvent.press(screen.getByText(ar.share.send)); });
  await waitFor(() => expect(screen.getByText(ar.share.captureFailed)).toBeTruthy());
  expect(mockShare.calls).toEqual([]);
});

test('unknown usage shows no card and no share buttons', async () => {
  await setup({ auth: 'denied' });
  await waitFor(() => expect(screen.getByText(ar.share.title)).toBeTruthy());
  await waitFor(() => expect(screen.queryByText(ar.share.send)).toBeNull());
  expect(screen.queryByText(ar.share.toStory)).toBeNull();
  expect(screen.getByTestId('share-no-card')).toBeTruthy();
  expect(screen.getByText(ar.stats.noData)).toBeTruthy();
});

const teaChip = () => fill(ar.share.puzzleTea, { n: dayNumber(TEA, '2026-11-27') });

test('only tea solved: the chip shows the tea puzzle', async () => {
  await setup({ tea: { seconds: 60, stars: 2, hints: 0 } });
  await waitFor(() => expect(screen.getAllByText(teaChip()).length).toBeGreaterThan(0));
});

test('both solved: the better stars win', async () => {
  await setup({ hood: { seconds: 60, stars: 1, hints: 2 }, tea: { seconds: 60, stars: 3, hints: 0 } });
  await waitFor(() => expect(screen.getAllByText(teaChip()).length).toBeGreaterThan(0));
});

test('both solved with equal stars: the hood puzzle stays', async () => {
  await setup({ hood: { seconds: 60, stars: 2, hints: 0 }, tea: { seconds: 60, stars: 2, hints: 0 } });
  await waitFor(() => expect(screen.getAllByText(fill(ar.share.puzzle, { n: dailyNumber('2026-11-27') })).length).toBeGreaterThan(0));
  expect(screen.queryByText(teaChip())).toBeNull();
});

test('preview scales the story around its center, so RTL layout cannot shift it', async () => {
  await setup();
  const frame = await screen.findByTestId('story-preview');
  expect(frame.props.style).toMatchObject({ alignItems: 'center', justifyContent: 'center' });
  const scaled = screen.getByTestId('story-preview-scale');
  expect(scaled.props.style.transformOrigin).toBeUndefined();
  expect(scaled.props.style.transform).toEqual([{ scale: 0.62 }]);
});

test('iOS capture sizes are in points, so the picture comes out 1080 px wide whatever the screen scale', async () => {
  const { PixelRatio, Platform } = jest.requireActual('react-native') as typeof import('react-native');
  expect(Platform.OS).toBe('ios');
  const ratio = jest.spyOn(PixelRatio, 'get').mockReturnValue(3);
  const { captureRef } = jest.requireMock('react-native-view-shot') as { captureRef: jest.Mock };
  captureRef.mockClear();
  await setup();
  fireEvent.press(await screen.findByText(ar.share.send));
  await waitFor(() => expect(mockShare.calls.length).toBe(1));
  expect(captureRef.mock.calls[0][1]).toMatchObject({ width: 360, height: 640, result: 'tmpfile' });
  captureRef.mockClear();
  fireEvent.press(screen.getByText(ar.share.toStory));
  await waitFor(() => expect(mockShare.calls.length).toBe(2));
  expect(captureRef.mock.calls[0][1]).toMatchObject({ width: 264 });
  ratio.mockRestore();
});

test('Android capture sizes are pixels: story 1080×1920, sticker 3× its laid-out size', async () => {
  const { PixelRatio, Platform } = jest.requireActual('react-native') as typeof import('react-native');
  const os = Platform.OS;
  Platform.OS = 'android';
  const ratio = jest.spyOn(PixelRatio, 'get').mockReturnValue(2.625);
  const { captureRef } = jest.requireMock('react-native-view-shot') as { captureRef: jest.Mock };
  try {
    captureRef.mockClear();
    await setup();
    fireEvent.press(await screen.findByText(ar.share.send));
    await waitFor(() => expect(mockShare.calls.length).toBe(1));
    expect(captureRef.mock.calls[0][1]).toMatchObject({ width: 1080, height: 1920, result: 'data-uri' });
    await act(async () => { await new Promise((r) => setTimeout(r, 20)); }); // let the busy guard release
    await act(async () => { await fireEvent(screen.getByTestId('sticker-capture', { hidden: true }), 'layout', { nativeEvent: { layout: { x: 0, y: 0, width: 264, height: 363 } } }); });
    captureRef.mockClear();
    fireEvent.press(screen.getByText(ar.share.toStory));
    await waitFor(() => expect(mockShare.calls.length).toBe(2));
    expect(captureRef.mock.calls[0][1]).toMatchObject({ width: 792, height: 1089 });
  } finally {
    Platform.OS = os;
    ratio.mockRestore();
  }
});

test('the off-screen capture views are hidden from screen readers', async () => {
  await setup();
  const wrapper = await screen.findByTestId('capture-wrapper', { hidden: true });
  expect(wrapper.props.accessibilityElementsHidden).toBe(true);
  expect(wrapper.props.importantForAccessibility).toBe('no-hide-descendants');
});

test('Instagram refusing the story shows the retry message', async () => {
  await setup();
  mockShare.storyResult = false;
  fireEvent.press(await screen.findByText(ar.share.toStory));
  await waitFor(() => expect(screen.getByText(ar.share.captureFailed)).toBeTruthy());
});

test('a quick double tap starts one share only', async () => {
  await setup();
  const btn = await screen.findByText(ar.share.send);
  await act(async () => { fireEvent.press(btn); fireEvent.press(btn); });
  await waitFor(() => expect(mockShare.calls.length).toBe(1));
  await act(async () => { await new Promise((r) => setTimeout(r, 50)); });
  expect(mockShare.calls.length).toBe(1);
});
