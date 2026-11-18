import { fireEvent, render, screen } from '@testing-library/react-native';
import { ar } from '@/src/core/copy/ar-TN';
import { HealCard } from '@/src/ui/heal/HealCard';
import { formatHp } from '@/src/core/copy/copy';
import { colors } from '@/src/ui/theme';

const noop = () => {};

test('normal: progress and two buttons', async () => {
  const onPlay = jest.fn(), onRest = jest.fn();
  await render(<HealCard log={{ games: 1, breaks: 0 }} low={false} onPlay={onPlay} onRest={onRest} />);
  expect(screen.getByText(formatHp(ar.heal.total, { n: 5 }))).toBeTruthy();
  await fireEvent.press(screen.getByText(ar.heal.play));
  await fireEvent.press(screen.getByText(ar.heal.rest));
  expect(onPlay).toHaveBeenCalled();
  expect(onRest).toHaveBeenCalled();
});

test('low HP: blue outline', async () => {
  await render(<HealCard log={{ games: 0, breaks: 0 }} low onPlay={noop} onRest={noop} />);
  expect(screen.getByTestId('heal-play-ring')).toHaveStyle({ borderColor: colors.blue, borderWidth: 2 });
});

test('done: message, no buttons', async () => {
  await render(<HealCard log={{ games: 3, breaks: 0 }} low={false} onPlay={noop} onRest={noop} />);
  expect(screen.getByText(ar.heal.done)).toBeTruthy();
  expect(screen.queryByText(ar.heal.play)).toBeNull();
});
