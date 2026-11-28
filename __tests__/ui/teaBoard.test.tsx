import { fireEvent, render, screen } from '@testing-library/react-native';
import { ar } from '@/src/core/copy/ar-TN';
import { fill } from '@/src/core/copy/copy';
import { COFFEE, EMPTY, TEA, type Cell, type TeaPuzzle } from '@/src/core/games/tea';
import { TeaBoard } from '@/src/ui/games/TeaBoard';

const puzzle: TeaPuzzle = {
  size: 4,
  solution: [TEA, COFFEE, TEA, COFFEE, COFFEE, TEA, COFFEE, TEA, TEA, TEA, COFFEE, COFFEE, COFFEE, COFFEE, TEA, TEA],
  givens: [TEA, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY],
  marks: [{ a: 1, b: 2, same: false }],
};
const board: Cell[] = [...puzzle.givens];
board[5] = TEA;

test('labels: drink, locked, marks; taps report the cell', async () => {
  const onTap = jest.fn();
  await render(<TeaBoard puzzle={puzzle} board={board} conflicts={new Set()} mark={null} celebrate={false} onTap={onTap} />);
  expect(screen.getByLabelText(`${fill(ar.tea.cell, { r: 1, c: 1, state: ar.tea.state.tea })} · ${ar.tea.locked}`)).toBeTruthy();
  expect(screen.getByLabelText(fill(ar.tea.cell, { r: 2, c: 2, state: ar.tea.state.tea }))).toBeTruthy();
  const marked = `${fill(ar.tea.cell, { r: 1, c: 2, state: ar.tea.state.empty })} · ${fill(ar.tea.mark.diff, { r: 1, c: 3 })}`;
  await fireEvent.press(screen.getByLabelText(marked));
  expect(onTap).toHaveBeenCalledWith(1);
});

test('hint rings: blue for why, yellow for the answer, pink for a wrong cell', async () => {
  const { rerender } = await render(<TeaBoard puzzle={puzzle} board={board} conflicts={new Set()} celebrate={false} onTap={jest.fn()}
    mark={{ cells: [2], unit: [0, 1, 2, 3], because: [0], tone: 'step' }} />);
  expect(screen.getAllByTestId('tea-reason')).toHaveLength(1);
  expect(screen.getAllByTestId('tea-result')).toHaveLength(1);
  await rerender(<TeaBoard puzzle={puzzle} board={board} conflicts={new Set([5])} celebrate={false} onTap={jest.fn()} mark={null} />);
  expect(screen.getAllByTestId('tea-wrong')).toHaveLength(1);
  expect(screen.getByLabelText(`${fill(ar.tea.cell, { r: 2, c: 2, state: ar.tea.state.tea })} · ${ar.tea.conflictCell}`)).toBeTruthy();
});
