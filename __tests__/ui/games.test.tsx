import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { fill } from '@/src/core/copy/copy';
import * as Haptics from 'expo-haptics';
import { ar } from '@/src/core/copy/ar-TN';
import { createRng } from '@/src/core/games/rng';
import { focusRound } from '@/src/core/games/focus';
import { mathRound } from '@/src/core/games/math';
import { FocusGame } from '@/src/ui/games/FocusGame';
import { MathGame } from '@/src/ui/games/MathGame';
import { MemoryGame } from '@/src/ui/games/MemoryGame';
import { OddGame } from '@/src/ui/games/OddGame';

beforeEach(() => { jest.useFakeTimers(); jest.clearAllMocks(); });
afterEach(() => jest.useRealTimers());

test('focus: right ink scores, timer end reports finished', async () => {
  const onEnd = jest.fn();
  await render(<FocusGame seed={1} seconds={5} onEnd={onEnd} />);
  const first = focusRound(createRng(1));
  await fireEvent.press(screen.getByLabelText(ar.games.colors[first.ink]));
  expect(screen.getByText(fill(ar.games.score.focus, { n: 1 }))).toBeTruthy();
  expect(Haptics.impactAsync).toHaveBeenCalledWith(Haptics.ImpactFeedbackStyle.Light);
  await act(() => { jest.advanceTimersByTime(6000); });
  expect(onEnd).toHaveBeenCalledWith({ game: 'focus', score: 1, finished: true });
});

test('math: right answer scores', async () => {
  await render(<MathGame seed={2} seconds={60} onEnd={jest.fn()} />);
  const first = mathRound(createRng(2), 0);
  await fireEvent.press(screen.getByLabelText(String(first.answer)));
  expect(screen.getByText(fill(ar.games.score.focus, { n: 1 }))).toBeTruthy();
});

test('memory: wrong tile ends the game with rounds completed', async () => {
  const onEnd = jest.fn();
  await render(<MemoryGame seed={3} seconds={60} onEnd={onEnd} />);
  await act(() => { jest.advanceTimersByTime(5000); }); // let the sequence play
  // press tiles until one is wrong: pressing the same tile twice is always wrong (no repeats in a row)
  await fireEvent.press(screen.getByLabelText(fill(ar.games.tile, { n: 1 })));
  await fireEvent.press(screen.getByLabelText(fill(ar.games.tile, { n: 1 })));
  expect(onEnd).toHaveBeenCalledWith(expect.objectContaining({ game: 'memory', score: 0, finished: true }));
  expect(Haptics.notificationAsync).toHaveBeenCalledWith(Haptics.NotificationFeedbackType.Error);
});

test('odd: quitting reports not finished', async () => {
  const onEnd = jest.fn();
  await render(<OddGame seed={4} seconds={60} onEnd={onEnd} />);
  await fireEvent.press(screen.getByLabelText(ar.games.quit));
  await fireEvent.press(screen.getByText(ar.games.quitYes));
  expect(onEnd).toHaveBeenCalledWith({ game: 'odd', score: 0, finished: false });
});

test.each([
  ['focus', FocusGame], ['math', MathGame], ['memory', MemoryGame], ['odd', OddGame],
] as const)('%s reports quit only once even if its timer later expires', async (game, Game) => {
  const onEnd = jest.fn();
  await render(<Game seed={4} seconds={5} onEnd={onEnd} />);
  await fireEvent.press(screen.getByLabelText(ar.games.quit));
  await fireEvent.press(screen.getByText(ar.games.quitYes));
  await act(() => { jest.advanceTimersByTime(6000); });
  expect(onEnd).toHaveBeenCalledTimes(1);
  expect(onEnd).toHaveBeenCalledWith({ game, score: 0, finished: false });
});
