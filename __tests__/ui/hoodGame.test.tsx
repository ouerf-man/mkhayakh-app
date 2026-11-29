import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { Dimensions } from 'react-native';
import * as Haptics from 'expo-haptics';
import { ar } from '@/src/core/copy/ar-TN';
import { fill } from '@/src/core/copy/copy';
import { EMPTY, generateHood, hint } from '@/src/core/games/hood';
import type { HoodSpec } from '@/src/core/games/hoodDaily';
import { createRng } from '@/src/core/games/rng';
import { HoodGame } from '@/src/ui/games/HoodGame';

beforeEach(() => { jest.useFakeTimers(); jest.clearAllMocks(); });
afterEach(() => jest.useRealTimers());

const spec: HoodSpec = { kind: 'daily', number: 3, size: 5, grade: 'easy', seed: 1234 };
const puzzle = generateHood(createRng(spec.seed), spec.size, spec.grade);
const n = spec.size;
const label = (i: number, state: 'empty' | 'dot' | 'brain') =>
  fill(ar.hood.cell, { r: Math.floor(i / n) + 1, c: (i % n) + 1, h: puzzle.houses[i]! + 1, state: ar.hood.state[state] });
const solution = puzzle.solution.map((c, r) => r * n + c);

async function brainAt(i: number) {
  await fireEvent.press(screen.getByLabelText(label(i, 'empty')));
  await fireEvent.press(screen.getByLabelText(label(i, 'dot')));
}

test('tap cycles empty → dot → brain → empty, and undo goes back', async () => {
  await render(<HoodGame spec={spec} showTip onEnd={jest.fn()} />);
  expect(screen.getByText(`${fill(ar.hood.daily, { n: 3 })} · ${fill(ar.hood.size, { n: 5 })}`)).toBeTruthy();
  expect(screen.getByText(ar.hood.tip)).toBeTruthy();
  await brainAt(0);
  expect(screen.getByLabelText(label(0, 'brain'))).toBeTruthy();
  expect(Haptics.selectionAsync).toHaveBeenCalled();
  await fireEvent.press(screen.getByLabelText(ar.hood.undo));
  expect(screen.getByLabelText(label(0, 'dot'))).toBeTruthy();
  await fireEvent.press(screen.getByLabelText(label(0, 'dot')));
  await fireEvent.press(screen.getByLabelText(label(0, 'brain')));
  expect(screen.getByLabelText(label(0, 'empty'))).toBeTruthy();
});

test('the board is the puzzle of the spec\'s grade (D-051)', async () => {
  await render(<HoodGame spec={spec} showTip={false} onEnd={jest.fn()} />);
  for (let i = 0; i < n * n; i++) expect(screen.getByLabelText(label(i, 'empty'))).toBeTruthy();
});

test('a learning puzzle shows its number and the tip for its new step (D-051)', async () => {
  const lesson: HoodSpec = { kind: 'starter', number: 0, size: 5, grade: 'gentle', seed: 77, lesson: 2 };
  await render(<HoodGame spec={lesson} showTip onEnd={jest.fn()} />);
  expect(screen.getByText(`${fill(ar.hood.starter, { n: 2, total: 3 })} · ${fill(ar.hood.size, { n: 5 })}`)).toBeTruthy();
  expect(screen.getByText(`${ar.hood.tip}\n${ar.hood.lessonTips[1]}`)).toBeTruthy();
});

test('two brains in a row show the conflict note and an error haptic', async () => {
  await render(<HoodGame spec={spec} showTip={false} onEnd={jest.fn()} />);
  await brainAt(0);
  await brainAt(2);
  expect(screen.getByText(ar.hood.conflict)).toBeTruthy();
  expect(Haptics.notificationAsync).toHaveBeenCalledWith(Haptics.NotificationFeedbackType.Error);
});

test('solving with no help ends finished with 3 stars and a success haptic', async () => {
  const onEnd = jest.fn();
  await render(<HoodGame spec={spec} showTip={false} onEnd={onEnd} />);
  for (const i of solution) await brainAt(i);
  expect(Haptics.notificationAsync).toHaveBeenCalledWith(Haptics.NotificationFeedbackType.Success);
  expect(onEnd).not.toHaveBeenCalled();
  await act(() => { jest.advanceTimersByTime(2000); });
  expect(onEnd).toHaveBeenCalledTimes(1);
  expect(onEnd).toHaveBeenCalledWith(expect.objectContaining({
    game: 'hood', finished: true, hood: { spec, solve: { seconds: expect.any(Number), stars: 3, hints: 0 } },
  }));
});

test('a hint explains one step and costs the no-help stars', async () => {
  const onEnd = jest.fn();
  await render(<HoodGame spec={spec} showTip={false} onEnd={onEnd} />);
  await fireEvent.press(screen.getByLabelText(ar.hood.hint));
  const reasons = Object.values(ar.hood.why);
  expect(reasons.some((text) => screen.queryByText(text))).toBe(true);
  for (const i of solution) await brainAt(i);
  await act(() => { jest.advanceTimersByTime(2000); });
  expect(onEnd).toHaveBeenCalledWith(expect.objectContaining({ hood: { spec, solve: expect.objectContaining({ stars: 1, hints: 1 }) } }));
});

test('a wrong brain is pointed out by the hint', async () => {
  await render(<HoodGame spec={spec} showTip={false} onEnd={jest.fn()} />);
  const wrong = solution[0] === 0 ? 1 : 0;
  await brainAt(wrong);
  await fireEvent.press(screen.getByLabelText(ar.hood.hint));
  expect(screen.getByText(ar.hood.why.wrongBrain)).toBeTruthy();
});

test('quitting reports not finished, once', async () => {
  const onEnd = jest.fn();
  await render(<HoodGame spec={spec} showTip={false} onEnd={onEnd} />);
  await fireEvent.press(screen.getByLabelText(ar.games.quit));
  await fireEvent.press(screen.getByText(ar.games.quitYes));
  expect(onEnd).toHaveBeenCalledTimes(1);
  expect(onEnd).toHaveBeenCalledWith({ game: 'hood', score: 0, finished: false });
});

describe('board touches (the board owns the finger, so the screen never scrolls under a drag)', () => {
  const cellSize = (Math.min(Dimensions.get('window').width - 40, 380) - 8) / n;
  const at = (i: number) => ({ nativeEvent: { pageX: 4 + ((i % n) + 0.5) * cellSize, pageY: 4 + (Math.floor(i / n) + 0.5) * cellSize } });

  test('claims the touch at once and blocks the native scroll', async () => {
    await render(<HoodGame spec={spec} showTip={false} onEnd={jest.fn()} />);
    const board = screen.getByTestId('hood-board');
    expect(board.props.onStartShouldSetResponderCapture(at(0))).toBe(true);
    expect(board.props.onMoveShouldSetResponderCapture(at(0))).toBe(true);
    let blocks: unknown;
    await act(() => { blocks = board.props.onResponderGrant(at(0)); });
    expect(blocks).toBe(true);
    expect(board.props.onResponderTerminationRequest()).toBe(false);
  });

  test('turns the screen scroll off while a finger is on the board (iOS native pan would win otherwise)', async () => {
    await render(<HoodGame spec={spec} showTip={false} onEnd={jest.fn()} />);
    const board = screen.getByTestId('hood-board');
    expect(screen.getByTestId('screen-scroll').props.scrollEnabled).toBe(true);
    await act(() => { board.props.onTouchStart(at(0)); });
    expect(screen.getByTestId('screen-scroll').props.scrollEnabled).toBe(false);
    await act(() => { board.props.onTouchEnd(at(0)); });
    expect(screen.getByTestId('screen-scroll').props.scrollEnabled).toBe(true);
    await act(() => { board.props.onTouchStart(at(0)); board.props.onTouchCancel(at(0)); });
    expect(screen.getByTestId('screen-scroll').props.scrollEnabled).toBe(true);
  });

  test('a touch that does not move is a tap', async () => {
    await render(<HoodGame spec={spec} showTip={false} onEnd={jest.fn()} />);
    const board = screen.getByTestId('hood-board');
    await act(() => { board.props.onResponderGrant(at(0)); board.props.onResponderRelease(at(0)); });
    expect(screen.getByLabelText(label(0, 'dot'))).toBeTruthy();
  });

  test('a drag paints dots on the cells it crosses, and a drag from a dot erases', async () => {
    await render(<HoodGame spec={spec} showTip={false} onEnd={jest.fn()} />);
    const board = screen.getByTestId('hood-board');
    await act(() => {
      board.props.onResponderGrant(at(0));
      board.props.onResponderMove(at(1));
      board.props.onResponderMove(at(2));
      board.props.onResponderRelease(at(2));
    });
    for (const i of [0, 1, 2]) expect(screen.getByLabelText(label(i, 'dot'))).toBeTruthy();
    await act(() => {
      board.props.onResponderGrant(at(1));
      board.props.onResponderMove(at(2));
      board.props.onResponderRelease(at(2));
    });
    expect(screen.getByLabelText(label(0, 'dot'))).toBeTruthy();
    for (const i of [1, 2]) expect(screen.getByLabelText(label(i, 'empty'))).toBeTruthy();
  });
});

test('a logic hint circles its reason in blue and its result in yellow', async () => {
  await render(<HoodGame spec={spec} showTip={false} onEnd={jest.fn()} />);
  const expected = hint(puzzle, Array(n * n).fill(EMPTY));
  if (expected?.kind !== 'step') throw new Error('expected a logic step on an empty board');
  await fireEvent.press(screen.getByLabelText(ar.hood.hint));
  expect(screen.getByText(ar.hood.why[expected.step.reason])).toBeTruthy();
  expect(screen.queryAllByTestId('hood-result')).toHaveLength(expected.step.cells.length);
  expect(screen.queryAllByTestId('hood-reason')).toHaveLength(expected.step.because.filter((i) => !expected.step.cells.includes(i)).length);
});
