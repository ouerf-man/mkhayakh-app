import { MERGE_GAP_MS, sessionsFrom, summarize, type UsageEvent } from '@/src/platform/android/usageMath';

const D = '2026-11-21';
const at = (h: number, m = 0, s = 0) => new Date(2026, 10, 21, h, m, s).getTime();
const TT = 'com.zhiliaoapp.musically';
const IG = 'com.instagram.android';
const picked = new Set([TT, IG]);
const fg = (pkg: string, t: number, cls = 'Main'): UsageEvent => ({ pkg, cls, kind: 'fg', t });
const bg = (pkg: string, t: number, cls = 'Main'): UsageEvent => ({ pkg, cls, kind: 'bg', t });
const off = (t: number): UsageEvent => ({ pkg: 'android', cls: '', kind: 'off', t });

test('one foreground span of a picked app', () => {
  const s = sessionsFrom([fg(TT, at(10)), bg(TT, at(10, 20))], picked, at(0), at(24));
  expect(s).toEqual([{ pkg: TT, start: at(10), end: at(10, 20) }]);
});

test('apps that are not picked are ignored, but they end a picked session', () => {
  const s = sessionsFrom([fg(TT, at(10)), fg('com.whatsapp', at(10, 5)), bg(TT, at(10, 6))], picked, at(0), at(24));
  expect(s).toEqual([{ pkg: TT, start: at(10), end: at(10, 5) }]);
});

test('moving between two activities of the same app keeps one session', () => {
  const ev = [fg(TT, at(10), 'A'), fg(TT, at(10, 1), 'B'), bg(TT, at(10, 1, 1), 'A'), bg(TT, at(10, 9), 'B')];
  expect(sessionsFrom(ev, picked, at(0), at(24))).toEqual([{ pkg: TT, start: at(10), end: at(10, 9) }]);
});

test('screen off ends the session; a span still open ends at `to`', () => {
  expect(sessionsFrom([fg(TT, at(10)), off(at(10, 3))], picked, at(0), at(24))).toEqual([{ pkg: TT, start: at(10), end: at(10, 3) }]);
  expect(sessionsFrom([fg(IG, at(23, 50))], picked, at(0), at(23, 55))).toEqual([{ pkg: IG, start: at(23, 50), end: at(23, 55) }]);
});

test('spans are clipped to [from, to)', () => {
  const s = sessionsFrom([fg(TT, at(9)), bg(TT, at(11))], picked, at(10), at(24));
  expect(s).toEqual([{ pkg: TT, start: at(10), end: at(11) }]);
});

test('re-opening the same app within 30 s merges into one session', () => {
  const ev = [fg(TT, at(10)), bg(TT, at(10, 5)), fg(TT, at(10, 5) + MERGE_GAP_MS), bg(TT, at(10, 10))];
  expect(sessionsFrom(ev, picked, at(0), at(24))).toEqual([{ pkg: TT, start: at(10), end: at(10, 10) }]);
});

test('re-opening after more than 30 s is a new session', () => {
  const ev = [fg(TT, at(10)), bg(TT, at(10, 5)), fg(TT, at(10, 6)), bg(TT, at(10, 10))];
  expect(sessionsFrom(ev, picked, at(0), at(24))).toHaveLength(2);
});

test('events arrive out of order: sorted first', () => {
  const s = sessionsFrom([bg(TT, at(10, 20)), fg(TT, at(10))], picked, at(0), at(24));
  expect(s).toEqual([{ pkg: TT, start: at(10), end: at(10, 20) }]);
});

test('summary: total, per app, longest, opens', () => {
  const u = summarize(D, [
    { pkg: TT, start: at(10), end: at(10, 40) },
    { pkg: IG, start: at(12), end: at(12, 10) },
    { pkg: TT, start: at(15), end: at(15, 5) },
  ]);
  expect(u).toEqual({ date: D, totalMinutes: 55, minutesByApp: { [TT]: 45, [IG]: 10 }, nightMinutes: 0, longestSessionMin: 40, opens: 3 });
});

test('night minutes: 00:00–05:00 and 23:00–24:00 of the same date', () => {
  const u = summarize(D, [
    { pkg: TT, start: at(4, 50), end: at(5, 10) },   // 10 night
    { pkg: IG, start: at(22, 45), end: at(23, 15) }, // 15 night
  ]);
  expect(u.nightMinutes).toBe(25);
  expect(u.totalMinutes).toBe(50);
});

test('a day with no sessions is zero, not missing', () => {
  expect(summarize(D, [])).toEqual({ date: D, totalMinutes: 0, minutesByApp: {}, nightMinutes: 0, longestSessionMin: 0, opens: 0 });
});

test('per-app minutes never exceed the total (history validation)', () => {
  const u = summarize(D, [{ pkg: TT, start: at(10), end: at(10, 0, 40) }, { pkg: IG, start: at(11), end: at(11, 0, 40) }]);
  for (const n of Object.values(u.minutesByApp!)) expect(n).toBeLessThanOrEqual(u.totalMinutes);
});
