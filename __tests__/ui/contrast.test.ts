import { colors } from '@/src/ui/theme';

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}
const ratio = (a: string, b: string) => { const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p); return (x! + 0.05) / (y! + 0.05); };

// Text color on background, as used on screens (WCAG AA: 4.5 for body text)
test.each([
  ['ink on bg', colors.ink, colors.bg],
  ['ink2 on bg', colors.ink2, colors.bg],
  ['ink2 on card', colors.ink2, colors.card],
  ['blue on bg', colors.blue, colors.bg],
  ['blue on card', colors.blue, colors.card],
  ['blue on blueSoft', colors.blue, colors.blueSoft],
  ['white on blue (buttons)', '#FFFFFF', colors.blue],
  ['pinkDeep on bg', colors.pinkDeep, colors.bg],
])('%s ≥ 4.5:1', (_, fg, bg) => {
  expect(ratio(fg, bg)).toBeGreaterThanOrEqual(4.5);
});
