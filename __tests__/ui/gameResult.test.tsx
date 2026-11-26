import { fireEvent, render, screen } from '@testing-library/react-native';
import { ar } from '@/src/core/copy/ar-TN';
import { fill, formatHp } from '@/src/core/copy/copy';
import { GameResultView } from '@/src/ui/games/GameResultView';

const props = { result: { game: 'focus' as const, score: 14, finished: true }, gained: 5, capped: false, best: 14, isNewBest: true, healedToday: 5, onHome: jest.fn(), onAgain: jest.fn() };
test('healed result shows real grant and new record', async () => {
  await render(<GameResultView {...props} gained={4} healedToday={15} />);
  expect(screen.getByText(formatHp(ar.games.result.plus, { n: 4 }))).toBeTruthy();
  expect(screen.getByText(ar.games.result.newBest)).toBeTruthy();
  expect(screen.getByText(formatHp(ar.heal.total, { n: 15 }))).toBeTruthy();
});
test('below minimum reports threshold', async () => {
  await render(<GameResultView {...props} gained={0} isNewBest={false} />);
  expect(screen.getByText(fill(ar.games.result.belowMin, { n: 10 }))).toBeTruthy();
});
test('capped result reports no more healing', async () => {
  await render(<GameResultView {...props} gained={0} capped />);
  expect(screen.getByText(ar.games.result.capped)).toBeTruthy();
});

const wait = fill(ar.hood.inTime, { h: 7, m: 12 });
const hoodResult = { game: 'hood' as const, score: 118, finished: true,
  hood: { spec: { kind: 'daily' as const, number: 3, size: 6, grade: 'medium' as const, seed: 1 }, solve: { seconds: 118, stars: 2 as const, hints: 0 } } };
test('puzzle result: stars, time, share and extras (D-048)', async () => {
  const onShare = jest.fn(); const onAgain = jest.fn();
  await render(<GameResultView {...props} result={hoodResult} best={null} isNewBest={false} onAgain={onAgain}
    hood={{ againLabel: fill(ar.hood.again, { n: 2 }), nextIn: wait, onShare }} />);
  expect(screen.getByLabelText(fill(ar.hood.stars, { n: 2 }))).toBeTruthy();
  expect(screen.getByText(ar.hood.time)).toBeTruthy();
  expect(screen.getByText(`${fill(ar.hood.daily, { n: 3 })} · ${fill(ar.games.result.line.hood, { n: '1:58' })} · ${ar.hood.noHint}`)).toBeTruthy();
  await fireEvent.press(screen.getByText(ar.hood.share));
  expect(onShare).toHaveBeenCalled();
  await fireEvent.press(screen.getByText(fill(ar.hood.again, { n: 2 })));
  expect(onAgain).toHaveBeenCalled();
  expect(screen.queryByText(ar.games.result.newBest)).toBeNull();
});
test('puzzle result with no extras left says come back tomorrow', async () => {
  await render(<GameResultView {...props} result={hoodResult} best={null} isNewBest={false} hood={{ againLabel: null, nextIn: wait, onShare: jest.fn() }} />);
  expect(screen.getByText(fill(ar.hood.comeBack, { t: wait }))).toBeTruthy();
  expect(screen.queryByText(fill(ar.hood.again, { n: 0 }))).toBeNull();
});

test('at 100 HP the result says the brain is full, never +HP (D-061)', async () => {
  await render(<GameResultView {...props} gained={0} full />);
  expect(screen.getByText(ar.heal.full)).toBeTruthy();
  expect(screen.queryByText(ar.games.result.healedTitle)).toBeNull();
  expect(screen.queryByText(formatHp(ar.games.result.plus, { n: 5 }))).toBeNull();
});
