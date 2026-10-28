import { buildMonthCells } from '@/src/core/trend/calendar';

describe('buildMonthCells', () => {
  // 2026-10-01 is a Thursday → 3 blanks before it in a Monday-first week.
  const cells = buildMonthCells('2026-10', {
    '2026-10-01': { usage: { date: '2026-10-01', totalMinutes: 0, nightMinutes: 0 }, taps: { back: 0, extra: 0 }, limitMinutes: null, hp: 85 },
  }, '2026-10-28');

  test('Monday-first blanks', () => {
    expect(cells.slice(0, 3).every((c) => c.kind === 'blank')).toBe(true);
    expect(cells[3]).toMatchObject({ kind: 'day', day: 1, hp: 85, mood: 'happy' });
  });
  test('31 day cells', () => {
    expect(cells.filter((c) => c.kind === 'day')).toHaveLength(31);
  });
  test('today and future flags', () => {
    const day28 = cells.find((c) => c.kind === 'day' && c.day === 28);
    const day29 = cells.find((c) => c.kind === 'day' && c.day === 29);
    expect(day28).toMatchObject({ isToday: true, isFuture: false, hp: null, mood: null });
    expect(day29).toMatchObject({ isToday: false, isFuture: true });
  });
});
