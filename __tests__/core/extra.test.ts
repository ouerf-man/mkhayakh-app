import { extraMinutes } from '@/src/core/limit/extra';

test('first extra is a quarter of the limit, rounded to 5, between 5 and 15 minutes', () => {
  expect([5, 15, 20, 30, 45, 50, 60, 120, 600].map((l) => extraMinutes(l, 1))).toEqual([5, 5, 5, 10, 10, 15, 15, 15, 15]);
});

test('drops 5 minutes every 2 extras, never under 5', () => {
  expect([1, 2, 3, 4, 5, 6].map((n) => extraMinutes(60, n))).toEqual([15, 15, 10, 10, 5, 5]);
  expect([1, 2, 3].map((n) => extraMinutes(30, n))).toEqual([10, 10, 5]);
  expect(extraMinutes(20, 3)).toBe(5);
});
