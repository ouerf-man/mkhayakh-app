import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { ar } from '@/src/core/copy/ar-TN';
import { fill } from '@/src/core/copy/copy';
import type { PuzzleSpec } from '@/src/core/games/puzzleDaily';
import { createRng } from '@/src/core/games/rng';
import { COFFEE, EMPTY, TEA, generateTea } from '@/src/core/games/tea';
import { TeaGame } from '@/src/ui/games/TeaGame';

beforeEach(() => { jest.useFakeTimers(); jest.clearAllMocks(); });
afterEach(() => jest.useRealTimers());

const spec: PuzzleSpec = { kind: 'daily', number: 4, size: 6, grade: 'easy', seed: 4321 };
const puzzle = generateTea(createRng(spec.seed), spec.size, spec.grade);
const n = spec.size;
const name = (v: number) => (v === TEA ? ar.tea.state.tea : v === COFFEE ? ar.tea.state.coffee : ar.tea.state.empty);
const cellLabel = (i: number, v: number) => new RegExp(`^${fill(ar.tea.cell, { r: Math.floor(i / n) + 1, c: (i % n) + 1, state: name(v) })}`);
const free = puzzle.givens.map((v, i) => (v === EMPTY ? i : -1)).filter((i) => i >= 0);
const locked = puzzle.givens.findIndex((v) => v !== EMPTY);
/** The board is drawn after the first frame (Sunday's 8×8 is slow on old phones). */
const ready = () => act(async () => { jest.advanceTimersByTime(100); });

test('shows a loading state first, then the board', async () => {
  await render(<TeaGame spec={spec} showTip onEnd={jest.fn()} />);
  expect(screen.getByLabelText(ar.tea.loading)).toBeTruthy();
  expect(screen.queryByTestId('tea-board')).toBeNull();
  await ready();
  expect(screen.queryByTestId('tea-loading')).toBeNull();
  expect(screen.getByTestId('tea-board')).toBeTruthy();
});

test('tap cycles empty → tea → coffee → empty; locked cells do not change; undo works', async () => {
  await render(<TeaGame spec={spec} showTip onEnd={jest.fn()} />);
  await ready();
  expect(screen.getByText(`${fill(ar.hood.daily, { n: 4 })} · ${fill(ar.hood.size, { n: 6 })}`)).toBeTruthy();
  const i = free[0]!;
  await fireEvent.press(screen.getByLabelText(cellLabel(i, EMPTY)));
  expect(screen.getByLabelText(cellLabel(i, TEA))).toBeTruthy();
  await fireEvent.press(screen.getByLabelText(cellLabel(i, TEA)));
  expect(screen.getByLabelText(cellLabel(i, COFFEE))).toBeTruthy();
  await fireEvent.press(screen.getByLabelText(ar.hood.undo));
  expect(screen.getByLabelText(cellLabel(i, TEA))).toBeTruthy();
  await fireEvent.press(screen.getByLabelText(cellLabel(locked, puzzle.givens[locked]!)));
  expect(screen.getByLabelText(cellLabel(locked, puzzle.givens[locked]!))).toBeTruthy();
});

test('hint shows a step card with rings', async () => {
  await render(<TeaGame spec={spec} showTip={false} onEnd={jest.fn()} />);
  await ready();
  await fireEvent.press(screen.getByLabelText(ar.hood.hint));
  expect(screen.getAllByTestId('tea-result').length).toBeGreaterThan(0);
});

test('solving ends with finished, time, stars and hints', async () => {
  const onEnd = jest.fn();
  await render(<TeaGame spec={spec} showTip={false} onEnd={onEnd} />);
  await ready();
  for (const i of free) {
    const want = puzzle.solution[i]!;
    await fireEvent.press(screen.getByLabelText(cellLabel(i, EMPTY)));
    if (want === COFFEE) await fireEvent.press(screen.getByLabelText(cellLabel(i, TEA)));
  }
  await act(async () => { jest.advanceTimersByTime(2000); });
  expect(onEnd).toHaveBeenCalledWith(expect.objectContaining({ game: 'tea', finished: true, tea: expect.objectContaining({ spec, solve: expect.objectContaining({ hints: 0 }) }) }));
});
