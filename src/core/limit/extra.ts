/** Extra-time length (D-046): scales with the daily limit and shrinks as the day's extras are used. */

export const LATE_EXTRA_MINUTES = 5;
export type ExtraMinutes = 5 | 10 | 15;

/** Minutes given by the `n`-th paid extra of the day (1-based). */
export function extraMinutes(limitMinutes: number, n: number): ExtraMinutes {
  const first = Math.min(15, Math.max(5, 5 * Math.round(limitMinutes / 4 / 5)));
  const m = Math.max(5, first - 5 * Math.floor((Math.max(1, n) - 1) / 2));
  return m as ExtraMinutes;
}
