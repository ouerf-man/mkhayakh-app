import { render, screen } from '@testing-library/react-native';
import { fill } from '@/src/core/copy/copy';
import { ar } from '@/src/core/copy/ar-TN';
import { TrendLine } from '@/src/ui/components/TrendLine';
import { isolateHp } from '@/src/ui/stats/hpText';

test('keeps N HP together left-to-right inside the RTL week line (home showed it reversed)', async () => {
  const text = fill(ar.home.trendUp, { diff: 12 });
  await render(<TrendLine text={text} up />);
  expect(screen.getByText(isolateHp(text))).toBeTruthy();
});

test('does not isolate twice when the caller already did', async () => {
  const text = isolateHp(fill(ar.home.trendDown, { diff: 7 }));
  await render(<TrendLine text={text} up={false} />);
  expect(screen.getByText(text)).toBeTruthy();
});
