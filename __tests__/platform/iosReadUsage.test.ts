import { readDailyUsage, readShieldTaps } from '@/src/platform/ios/readUsage';

const store = (o: Record<string, number>) => (k: string) => o[k];

test('reads minutes and sums the two night windows', () => {
  const get = store({ 'mk.min.2026-10-28': 95, 'mk.nighta.2026-10-28': 20, 'mk.nightb.2026-10-28': 15 });
  expect(readDailyUsage(get, '2026-10-28')).toEqual({ date: '2026-10-28', totalMinutes: 95, nightMinutes: 35 });
});
test('missing counter is unavailable for a past day and zero today', () => {
  expect(readDailyUsage(store({}), '2026-10-28')).toBeNull();
  expect(readDailyUsage(store({}), '2026-10-28', true)).toEqual({ date: '2026-10-28', totalMinutes: 0, nightMinutes: 0 });
});
test('night never exceeds total (different 5-minute rounding)', () => {
  const get = store({ 'mk.min.2026-10-28': 10, 'mk.nightb.2026-10-28': 15 });
  expect(readDailyUsage(get, '2026-10-28')?.nightMinutes).toBe(10);
});
test('shield taps', () => {
  expect(readShieldTaps(store({ 'mk.back.2026-10-28': 2, 'mk.extra.2026-10-28': 1 }), '2026-10-28')).toEqual({ back: 2, extra: 1 });
});
