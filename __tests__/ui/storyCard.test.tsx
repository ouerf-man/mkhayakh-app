import { render, screen } from '@testing-library/react-native';
import { ar } from '@/src/core/copy/ar-TN';
import { fill } from '@/src/core/copy/copy';
import { buildStoryCard } from '@/src/core/share/card';
import { StorySticker, keepWawWithNext } from '@/src/ui/share/StorySticker';
import { StyleSheet } from 'react-native';
import { STORY_SIZE, StoryBackground } from '@/src/ui/share/StoryBackground';

const input = { date: '2026-11-27', hp: 92, minutes: 18, streak: 6, puzzle: { number: 7, stars: 2 as const }, hideMinutes: false, roastOn: true };

// First test in the file: React Native warns only once per process.
test('background does not use the deprecated ImageBackground', async () => {
  const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
  await render(<StoryBackground card={buildStoryCard(input, ar)} />);
  expect(warn.mock.calls.some((c) => String(c[0]).includes('ImageBackground'))).toBe(false);
  warn.mockRestore();
});

test('sticker shows mascot, mood, HP, line, chips, ask and footer', async () => {
  const card = buildStoryCard(input, ar);
  await render(<StorySticker card={card} rtl />);
  expect(screen.getByTestId('mascot-happy')).toBeTruthy();
  expect(screen.getByText(ar.moods.happy)).toBeTruthy();
  expect(screen.getByText('92 HP')).toBeTruthy();
  expect(screen.getByText(fill(ar.share.quote, { line: card.line }))).toBeTruthy();
  expect(screen.getByText(fill(ar.share.minutes, { n: 18 }))).toBeTruthy();
  expect(screen.getByText(fill(ar.share.streak, { n: 6 }))).toBeTruthy();
  expect(screen.getByText(fill(ar.share.puzzle, { n: 7 }))).toBeTruthy();
  expect(screen.getAllByTestId('star-on')).toHaveLength(2);
  expect(screen.getAllByTestId('star-off')).toHaveLength(1);
  expect(screen.getByText(ar.share.ask)).toBeTruthy();
  expect(screen.getByText(ar.appName)).toBeTruthy();
  expect(screen.getByText(ar.share.stores)).toBeTruthy();
});

test('yogurt sticker with no chips still renders', async () => {
  await render(<StorySticker card={buildStoryCard({ ...input, hp: 5, hideMinutes: true, streak: 0, puzzle: null }, ar)} rtl />);
  expect(screen.getByTestId('mascot-yogurt')).toBeTruthy();
  expect(screen.queryByText(new RegExp(fill(ar.share.minutes, { n: '' }).trim()))).toBeNull();
});

test('background uses the scene of the mood', async () => {
  await render(<StoryBackground card={buildStoryCard({ ...input, hp: 28 }, ar)} />);
  expect(screen.getByTestId('story-bg-night')).toBeTruthy();
});

test('background image is sized to the frame, not to the asset (a require gives 1080×1920)', async () => {
  await render(<StoryBackground card={buildStoryCard(input, ar)} />);
  const style = StyleSheet.flatten(screen.getByTestId('story-bg-day').props.style);
  expect(style).toMatchObject({ position: 'absolute', top: 0, width: STORY_SIZE.width, height: STORY_SIZE.height });
});

test('mood name and HP wrap instead of overflowing the card (long French/English mood names)', async () => {
  await render(<StorySticker card={buildStoryCard(input, ar)} rtl={false} />);
  expect(StyleSheet.flatten(screen.getByTestId('story-head').props.style)).toMatchObject({ flexWrap: 'wrap', justifyContent: 'center' });
});

test('the sticker sets its own layout direction and uses plain rows, so RTL is not flipped twice', async () => {
  await render(<StorySticker card={buildStoryCard(input, ar)} rtl />);
  expect(StyleSheet.flatten(screen.getByTestId('story-sticker').props.style)).toMatchObject({ direction: 'rtl' });
  expect(StyleSheet.flatten(screen.getByTestId('story-head').props.style).flexDirection).toBe('row');
  await render(<StorySticker card={buildStoryCard(input, ar)} rtl={false} />);
  expect(StyleSheet.flatten(screen.getByTestId('story-sticker').props.style)).toMatchObject({ direction: 'ltr' });
});

test('mood name keeps Baloo native line metrics so iOS does not clip the shadda', async () => {
  await render(<StorySticker card={buildStoryCard(input, ar)} rtl />);
  expect(StyleSheet.flatten(screen.getByText(ar.moods.happy).props.style).lineHeight).toBeUndefined();
});

test('the line is quoted the way each language quotes', async () => {
  const { en } = jest.requireActual('@/src/core/copy/en') as typeof import('@/src/core/copy/en');
  const card = buildStoryCard(input, en);
  await render(<StorySticker card={card} rtl={false} />);
  expect(screen.getByText(`“${card.line}”`)).toBeTruthy();
});

test('waw stays on the line of the word it joins (no-break space after it)', () => {
  const W = String.fromCharCode(0x648), NB = '\u00A0';
  expect(keepWawWithNext(`a, ${W} b c`)).toBe(`a, ${W}${NB}b c`);
  expect(keepWawWithNext(`${W} b`)).toBe(`${W}${NB}b`);
  expect(keepWawWithNext(`«${W} b`)).toBe(`«${W}${NB}b`);
  expect(keepWawWithNext(`${W}x ${W} b`)).toBe(`${W}x ${W}${NB}b`);
});
