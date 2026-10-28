import { addDays, daysBetween, fromDateKey, monthOf, toDateKey } from '@/src/core/dates';

describe('dates', () => {
  test('toDateKey pads month and day', () => {
    expect(toDateKey(new Date(2026, 0, 5))).toBe('2026-01-05');
  });
  test('fromDateKey round-trips', () => {
    expect(toDateKey(fromDateKey('2026-10-28'))).toBe('2026-10-28');
  });
  test('addDays crosses month and year ends', () => {
    expect(addDays('2026-10-31', 1)).toBe('2026-11-01');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
  });
  test('daysBetween is b minus a', () => {
    expect(daysBetween('2026-10-01', '2026-10-08')).toBe(7);
    expect(daysBetween('2026-10-08', '2026-10-01')).toBe(-7);
    expect(daysBetween('2026-10-28', '2026-10-28')).toBe(0);
  });
  test('monthOf', () => {
    expect(monthOf('2026-10-28')).toBe('2026-10');
  });
});
