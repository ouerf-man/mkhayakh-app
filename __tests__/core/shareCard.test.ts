import { ar } from '@/src/core/copy/ar-TN';
import { en } from '@/src/core/copy/en';
import { fill } from '@/src/core/copy/copy';
import { buildStoryCard, sceneFor } from '@/src/core/share/card';

const base = { date: '2026-11-27', hp: 92, minutes: 18, streak: 6, puzzle: { number: 7, stars: 3 as const }, hideMinutes: false, roastOn: true };

test('scene follows the mood band', () => {
  expect(sceneFor('happy')).toBe('day');
  expect(sceneFor('ok')).toBe('day');
  expect(sceneFor('tired')).toBe('tired');
  expect(sceneFor('rotting')).toBe('night');
  expect(sceneFor('yogurt')).toBe('yogurt');
  expect(buildStoryCard({ ...base, hp: 47 }, ar).scene).toBe('tired');
});

test('good day: mood, line from the mood list, all three chips in order', () => {
  const card = buildStoryCard(base, ar);
  expect(card.mood).toBe('happy');
  expect(card.moodName).toBe(ar.moods.happy);
  expect(ar.share.lines.happy).toContain(card.line);
  expect(card.chips.map((x) => x.kind)).toEqual(['minutes', 'streak', 'puzzle']);
  expect(card.chips[0]).toEqual({ kind: 'minutes', text: fill(ar.share.minutes, { n: 18 }) });
  expect(card.chips[2]).toEqual({ kind: 'puzzle', text: fill(ar.share.puzzle, { n: 7 }), stars: 3 });
  expect(card.ask).toBe(ar.share.ask);
});

test('hide minutes, zero streak and no puzzle drop those chips', () => {
  const card = buildStoryCard({ ...base, hideMinutes: true, streak: 0, puzzle: null }, ar);
  expect(card.chips).toEqual([]);
});

test('roast off: bad days use the gentle list, good days keep theirs', () => {
  expect(ar.share.linesGentle).toContain(buildStoryCard({ ...base, hp: 9, roastOn: false }, ar).line);
  expect(ar.share.lines.yogurt).toContain(buildStoryCard({ ...base, hp: 9, roastOn: true }, ar).line);
  expect(ar.share.lines.happy).toContain(buildStoryCard({ ...base, roastOn: false }, ar).line);
});

test('same line all day, different seed on another date', () => {
  const a = buildStoryCard(base, ar).line;
  expect(buildStoryCard(base, ar).line).toBe(a);
  const lines = new Set(['2026-11-27', '2026-11-28', '2026-11-29', '2026-11-30', '2026-12-01'].map((date) => buildStoryCard({ ...base, date }, ar).line));
  expect(lines.size).toBeGreaterThan(1);
});

test('works in English', () => {
  const card = buildStoryCard(base, en);
  expect(card.chips[0]).toEqual({ kind: 'minutes', text: fill(en.share.minutes, { n: 18 }) });
  expect(en.share.lines.happy).toContain(card.line);
});
