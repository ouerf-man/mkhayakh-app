import { render, screen } from '@testing-library/react-native';
import { ar } from '@/src/core/copy/ar-TN';
import { fill } from '@/src/core/copy/copy';
import { buildStoryCard } from '@/src/core/share/card';
import { StorySticker } from '@/src/ui/share/StorySticker';
import { StoryBackground } from '@/src/ui/share/StoryBackground';

const input = { date: '2026-11-27', hp: 92, minutes: 18, streak: 6, puzzle: { number: 7, stars: 2 as const }, hideMinutes: false, roastOn: true };

test('sticker shows mascot, mood, HP, line, chips, ask and footer', async () => {
  const card = buildStoryCard(input, ar);
  await render(<StorySticker card={card} rtl />);
  expect(screen.getByTestId('mascot-happy')).toBeTruthy();
  expect(screen.getByText(ar.moods.happy)).toBeTruthy();
  expect(screen.getByText('92 HP')).toBeTruthy();
  expect(screen.getByText(`«${card.line}»`)).toBeTruthy();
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
