import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import { fill } from '@/src/core/copy/copy';
import { ar } from '@/src/core/copy/ar-TN';
import { GameFrame } from '@/src/ui/games/GameFrame';
import { useCountdown } from '@/src/ui/games/useCountdown';

test('quit asks first; "no" keeps playing, "yes" quits', async () => {
  const onQuit = jest.fn();
  await render(<GameFrame game="focus" score={3} left={40} total={60} onQuit={onQuit}><Text>x</Text></GameFrame>);
  await fireEvent.press(screen.getByLabelText(ar.games.quit));
  expect(screen.getByText(ar.games.quitConfirm)).toBeTruthy();
  await fireEvent.press(screen.getByText(ar.games.quitNo));
  expect(onQuit).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByLabelText(ar.games.quit));
  await fireEvent.press(screen.getByText(ar.games.quitYes));
  expect(onQuit).toHaveBeenCalled();
});

test('shows score and seconds left', async () => {
  await render(<GameFrame game="focus" score={8} left={34} total={60} onQuit={() => {}}><Text>x</Text></GameFrame>);
  expect(screen.getByText(fill(ar.games.score.focus, { n: 8 }))).toBeTruthy();
  expect(screen.getByText(new RegExp(fill(ar.games.secondsLeft, { n: 34 })))).toBeTruthy();
});

test('the puzzle shows a count-up clock and only its rule, no countdown (D-048)', async () => {
  await render(<GameFrame game="hood" elapsed={75} onQuit={() => {}}><Text>x</Text></GameFrame>);
  expect(screen.getByText('1:15')).toBeTruthy();
  expect(screen.getByText(ar.games.rules.hood)).toBeTruthy();
  expect(screen.queryByText(new RegExp(fill(ar.games.secondsLeft, { n: 0 })))).toBeNull();
});

function Clock({ onEnd }: { onEnd: () => void }) {
  const { left } = useCountdown(3, { onEnd });
  return <Text testID="left">{String(left)}</Text>;
}
test('countdown ticks and ends once', async () => {
  jest.useFakeTimers();
  const onEnd = jest.fn();
  await render(<Clock onEnd={onEnd} />);
  await act(() => { jest.advanceTimersByTime(3200); });
  expect(screen.getByTestId('left').props.children).toBe('0');
  await act(() => { jest.advanceTimersByTime(2000); });
  expect(onEnd).toHaveBeenCalledTimes(1);
  jest.useRealTimers();
});
