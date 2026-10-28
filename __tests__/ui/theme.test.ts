import { colors, moodColors } from '@/src/ui/theme';

test('core colors match identity/colors.md', () => {
  expect(colors).toMatchObject({
    bg: '#FBF6EE', card: '#FFFFFF', ink: '#24161D', ink2: '#6B5A62', border: '#E9DFD3',
    blue: '#1D5C9E', blueSoft: '#DCE8F6', pinkDeep: '#B8386E', sun: '#F2B33D',
  });
});

test('mood colors match D-008', () => {
  expect(moodColors.happy).toEqual({ fill: '#F4A6C1', stroke: '#B34A72' });
  expect(moodColors.yogurt).toEqual({ fill: '#A6B373', stroke: '#5E6A2E' });
});
