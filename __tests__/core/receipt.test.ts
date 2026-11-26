import { computeHp, hpParts, hpReceipt } from '@/src/core/score/score';
import type { DailyUsage, HealLog, ShieldTaps } from '@/src/core/types';

const usage = (over: Partial<DailyUsage> = {}): DailyUsage => ({ date: '2026-11-22', totalMinutes: 0, nightMinutes: 0, ...over });
const taps = (back = 0, extra = 0): ShieldTaps => ({ back, extra });
const sum = (xs: { points: number }[]) => xs.reduce((a, x) => a + x.points, 0);
const part = (parts: ReturnType<typeof hpParts>, key: string) => parts.find((p) => p.key === key);

describe('hpParts', () => {
  test('lists every part with its count', () => {
    const parts = hpParts(usage({ totalMinutes: 60, nightMinutes: 20, longestSessionMin: 40, opens: 16 }), taps(3, 1), 60, { games: 1, breaks: 1 }, 3);
    expect(part(parts, 'minutes')).toEqual({ key: 'minutes', points: -15, count: 60 });
    expect(part(parts, 'night')).toEqual({ key: 'night', points: -5, count: 20 });
    expect(part(parts, 'longSession')).toEqual({ key: 'longSession', points: -5, count: 40 });
    expect(part(parts, 'opens')).toEqual({ key: 'opens', points: -3, count: 16 });
    expect(part(parts, 'underLimit')).toEqual({ key: 'underLimit', points: 10 });
    expect(part(parts, 'back')).toEqual({ key: 'back', points: 4, count: 2 });
    expect(part(parts, 'extra')).toEqual({ key: 'extra', points: -5, count: 1 });
    expect(part(parts, 'heal')).toEqual({ key: 'heal', points: 8 });
  });

  test('iOS-shaped usage has no long-session or opens part', () => {
    const parts = hpParts(usage({ totalMinutes: 30 }), taps(), 60);
    expect(part(parts, 'longSession')).toBeUndefined();
    expect(part(parts, 'opens')).toBeUndefined();
  });

  test('extras after the allowance cost 10 each', () => {
    expect(part(hpParts(usage(), taps(0, 4), 60, undefined, 2), 'extra')!.points).toBe(-30);
  });

  test('computeHp clamps the scrolling parts, then adds healing and clamps again (D-061)', () => {
    const heals: (HealLog | undefined)[] = [undefined, { games: 3, breaks: 2 }];
    for (const total of [0, 13, 45, 61, 200, 500]) for (const night of [0, 7]) for (const t of [taps(), taps(2, 1), taps(5, 5)]) for (const heal of heals) {
      const u = usage({ totalMinutes: total, nightMinutes: Math.min(night, total), opens: total > 100 ? 33 : undefined });
      const parts = hpParts(u, t, 60, heal, 3);
      const healed = sum(parts.filter((p) => p.key === 'heal'));
      const base = Math.min(100, Math.max(0, 100 + sum(parts) - healed));
      expect(computeHp(u, t, 60, heal, 3)).toBe(Math.min(100, Math.max(0, Math.round(base + healed))));
    }
  });
});

describe('hpReceipt', () => {
  const receipt = (u: DailyUsage, t: ShieldTaps, limit: number | null, heal?: HealLog) => {
    const hp = computeHp(u, t, limit, heal, 3);
    return { hp, lines: hpReceipt(hpParts(u, t, limit, heal, 3), hp) };
  };

  test('drops zero lines and adds up to the HP', () => {
    const { hp, lines } = receipt(usage({ totalMinutes: 60 }), taps(), 60);
    expect(lines.map((l) => l.key)).toEqual(['minutes', 'underLimit']);
    expect(100 + sum(lines)).toBe(hp);
  });

  test('a rounding gap goes into the minutes line', () => {
    // 100 − 15 − 7.5 = 77.5 → 78; lines −15 and −8 (round) would give 77.
    const { hp, lines } = receipt(usage({ totalMinutes: 60, nightMinutes: 30 }), taps(), null);
    expect(hp).toBe(78);
    expect(100 + sum(lines)).toBe(hp);
    expect(lines.every((l) => Number.isInteger(l.points))).toBe(true);
  });

  test('a cap line when the raw score passes 100', () => {
    const { hp, lines } = receipt(usage({ totalMinutes: 4 }), taps(1, 0), 60, { games: 3, breaks: 0 });
    expect(hp).toBe(100);
    expect(lines[lines.length - 1]).toEqual({ key: 'capTop', points: -26 });
    expect(100 + sum(lines)).toBe(100);
  });

  test('a floor line when the raw score goes under 0', () => {
    const { hp, lines } = receipt(usage({ totalMinutes: 400, nightMinutes: 100 }), taps(0, 5), 60);
    expect(hp).toBe(0);
    expect(lines[lines.length - 1]!.key).toBe('capBottom');
    expect(100 + sum(lines)).toBe(0);
  });

  test('when scrolling goes under 0, the floor line comes before the heal line (D-061)', () => {
    const { hp, lines } = receipt(usage({ totalMinutes: 600 }), taps(), 60, { games: 1, breaks: 0 });
    expect(hp).toBe(5);
    expect(lines.map((l) => l.key)).toEqual(['minutes', 'capBottom', 'heal']);
    expect(lines).toEqual([{ key: 'minutes', points: -150, count: 600 }, { key: 'capBottom', points: 50 }, { key: 'heal', points: 5 }]);
    expect(100 + sum(lines)).toBe(hp);
  });

  test('the floor line before healing absorbs rounding too', () => {
    const { hp, lines } = receipt(usage({ totalMinutes: 450, nightMinutes: 31 }), taps(0, 2), 60, { games: 3, breaks: 2 });
    expect(hp).toBe(15);
    expect(lines.slice(-2).map((l) => l.key)).toEqual(['capBottom', 'heal']);
    expect(100 + sum(lines)).toBe(hp);
    expect(lines.every((l) => Number.isInteger(l.points))).toBe(true);
  });
});
