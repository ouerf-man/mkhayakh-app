import { render, screen } from '@testing-library/react-native';
import { ar } from '@/src/core/copy/ar-TN';
import { fill, formatHp } from '@/src/core/copy/copy';
import { GameResultView } from '@/src/ui/games/GameResultView';

const props = { result: { game: 'focus' as const, score: 14, finished: true }, gained: 5, capped: false, best: 14, isNewBest: true, healedToday: 5, onHome: jest.fn(), onAgain: jest.fn() };
test('healed result shows real grant and new record', async () => {
  await render(<GameResultView {...props} gained={4} healedToday={15} />);
  expect(screen.getByText(formatHp(ar.games.result.plus, { n: 4 }))).toBeTruthy();
  expect(screen.getByText(ar.games.result.newBest)).toBeTruthy();
  expect(screen.getByText(formatHp(ar.heal.progress, { n: 15 }))).toBeTruthy();
});
test('below minimum reports threshold', async () => {
  await render(<GameResultView {...props} gained={0} isNewBest={false} />);
  expect(screen.getByText(fill(ar.games.result.belowMin, { n: 10 }))).toBeTruthy();
});
test('capped result reports no more healing', async () => {
  await render(<GameResultView {...props} gained={0} capped />);
  expect(screen.getByText(ar.games.result.capped)).toBeTruthy();
});
