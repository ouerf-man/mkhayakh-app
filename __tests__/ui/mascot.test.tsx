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
