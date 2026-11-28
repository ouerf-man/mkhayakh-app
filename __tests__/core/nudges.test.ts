import { computeHp } from '@/src/core/score/score';
import { lowHpMinute } from '@/src/core/nudges/lowHp';
import { planNudges, usualMinute, type NudgeCopy } from '@/src/core/nudges/plan';
import { placePuzzleMinute, readPuzzleMark } from '@/src/core/nudges/puzzleMark';
import { createMemoryStore } from '@/src/core/history/store';
import type { DailyUsage } from '@/src/core/types';

const usage = (totalMinutes: number, nightMinutes = 0): DailyUsage => ({ date: '2026-11-26', totalMinutes, nightMinutes });
const none = { back: 0, extra: 0 };

describe('lowHpMinute', () => {
  test('first 5-minute step where HP drops below 40', () => {
    // Over the limit the +10 is gone: 100 − 0.25m < 40 → m > 240.
    const m = lowHpMinute({ usage: usage(30), taps: none, limitMinutes: 60 })!;
    expect(m).toBe(245);
    expect(computeHp(usage(m), none, 60)).toBeLessThan(40);
    expect(computeHp(usage(m - 5), none, 60)).toBeGreaterThanOrEqual(40);
  });

  test('counts taps and healing already earned today', () => {
    const plain = lowHpMinute({ usage: usage(0), taps: none, limitMinutes: 60 })!;
    expect(lowHpMinute({ usage: usage(0), taps: { back: 0, extra: 2 }, limitMinutes: 60 })!).toBeLessThan(plain);
    expect(lowHpMinute({ usage: usage(0), taps: none, limitMinutes: 60, heal: { games: 2, breaks: 0 } })!).toBeGreaterThan(plain);
  });

  test('null when HP is already below 40 or never gets there', () => {
    expect(lowHpMinute({ usage: usage(300), taps: none, limitMinutes: 60 })).toBeNull();
    expect(lowHpMinute({ usage: usage(0), taps: none, limitMinutes: 60, max: 100 })).toBeNull();
  });

  test('always after the current minutes', () => {
    expect(lowHpMinute({ usage: usage(238), taps: none, limitMinutes: 60 })).toBe(245);
  });
});

const at = (iso: string) => new Date(iso);
const C: NudgeCopy = {
  checkin: ['check A', 'check B', 'check C'],
  comeback: ['{days} days A', '{days} days B', '{days} days C'],
  lastCall: ['bye A', 'bye B', 'bye C'],
};

describe('usualMinute', () => {
  test('19:00 with fewer than 3 opens', () => {
    expect(usualMinute([at('2026-11-25T08:00:00')])).toBe(19 * 60);
  });
  test('median of the last 7 first opens, clamped to 09:00–21:30', () => {
    const opens = ['10:00', '11:00', '12:30'].map((t, i) => at(`2026-11-2${i}T${t}:00`));
    expect(usualMinute(opens)).toBe(11 * 60);
    expect(usualMinute(['06:00', '06:10', '06:20'].map((t, i) => at(`2026-11-2${i}T${t}:00`)))).toBe(9 * 60);
    expect(usualMinute(['23:00', '23:10', '23:20'].map((t, i) => at(`2026-11-2${i}T${t}:00`)))).toBe(21 * 60 + 30);
  });
});

describe('planNudges', () => {
  const now = at('2026-11-26T10:00:00');
  const opens = ['10:00', '10:00', '10:00'].map((t, i) => at(`2026-11-2${4 + i}T${t}:00`));

  test('check-in tomorrow, comeback on days 2 and 3, last call on day 4', () => {
    const list = planNudges({ now, opens, on: true, copy: C });
    expect(list.map((n) => n.kind)).toEqual(['checkin', 'comeback', 'comeback', 'lastCall']);
    expect(list.map((n) => n.fireAt.toString())).toEqual(
      ['2026-11-27', '2026-11-28', '2026-11-29', '2026-11-30'].map((d) => at(`${d}T10:00:00`).toString()),
    );
    expect(list[1]!.body).toMatch(/^2 days/);
    expect(list[2]!.body).toMatch(/^3 days/);
    expect(new Set(list.map((n) => n.id)).size).toBe(4);
    expect(list.every((n) => n.id.startsWith('nudge.') && n.url === '/')).toBe(true);
  });

  test('nothing when reminders are off', () => {
    expect(planNudges({ now, opens, on: false, copy: C })).toEqual([]);
  });

  test('the same day gives the same text', () => {
    expect(planNudges({ now, opens, on: true, copy: C })).toEqual(planNudges({ now: at('2026-11-26T18:00:00'), opens, on: true, copy: C }));
  });
});

describe('planNudges near the evening notification', () => {
  const now = at('2026-11-26T10:00:00');
  const opensAt = (t: string) => [0, 1, 2].map((i) => at(`2026-11-2${3 + i}T${t}:00`));

  test.each(['20:30', '20:45', '21:00', '21:30'])('a usual %s open fires at 20:30, before the 21:00 evening line', (t) => {
    const list = planNudges({ now, opens: opensAt(t), on: true, copy: C });
    expect(list.every((n) => n.fireAt.getHours() === 20 && n.fireAt.getMinutes() === 30)).toBe(true);
  });

  test('earlier opens keep their minute', () => {
    const [first] = planNudges({ now, opens: opensAt('20:25'), on: true, copy: C });
    expect([first!.fireAt.getHours(), first!.fireAt.getMinutes()]).toEqual([20, 25]);
  });
});

describe('placePuzzleMinute', () => {
  test('saves the placed minute and blocks a second alert once it is reached today', () => {
    const kv = createMemoryStore();
    expect(placePuzzleMinute(kv, { today: '2026-11-26', totalMinutes: 30, next: 245 })).toBe(245);
    expect(readPuzzleMark(kv)).toEqual({ date: '2026-11-26', minute: 245 });
    expect(placePuzzleMinute(kv, { today: '2026-11-26', totalMinutes: 200, next: 230 })).toBe(230); // still ahead: may move
    expect(placePuzzleMinute(kv, { today: '2026-11-26', totalMinutes: 235, next: 270 })).toBeNull();
  });

  test('yesterday’s mark does not block today', () => {
    const kv = createMemoryStore();
    placePuzzleMinute(kv, { today: '2026-11-25', totalMinutes: 30, next: 100 });
    expect(placePuzzleMinute(kv, { today: '2026-11-26', totalMinutes: 150, next: 245 })).toBe(245);
  });
});
