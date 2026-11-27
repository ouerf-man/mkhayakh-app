import { fireEvent, render, screen } from '@testing-library/react-native';
import { Mascot } from '@/src/ui/mascot/Mascot';
import type { Mood } from '@/src/core/types';

describe('Mascot', () => {
  test.each<Mood>(['happy', 'ok', 'tired', 'rotting', 'yogurt'])('renders %s', async (mood) => {
    await render(<Mascot mood={mood} size={120} accessibilityLabel="m" />);
    expect(screen.getByTestId(`mascot-${mood}`)).toBeTruthy();
  });
  test('calls onPress', async () => {
    const onPress = jest.fn();
    await render(<Mascot mood="happy" size={120} onPress={onPress} accessibilityLabel="tap" />);
    await fireEvent.press(screen.getByLabelText('tap'));
    expect(onPress).toHaveBeenCalledTimes(1);
  });
});

test('a static mascot is an image without a disabled-control trait', async () => {
  await render(<Mascot mood="happy" size={170} accessibilityLabel="mascot" />);
  expect(screen.getByRole('image', { name: 'mascot' })).not.toHaveProp('accessibilityState', { disabled: true });
  expect(screen.queryByRole('button')).toBeNull();
});

test('still mascot renders without the breathing animation', async () => {
  await render(<Mascot mood="happy" size={120} accessibilityLabel="x" still />);
  expect(screen.getByTestId('mascot-happy')).toBeTruthy();
});
