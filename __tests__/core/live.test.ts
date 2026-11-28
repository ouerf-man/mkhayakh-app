import { copy } from '@/src/core/copy';
import { ar } from '@/src/core/copy/ar-TN';
import { en } from '@/src/core/copy/en';
import { fr } from '@/src/core/copy/fr';
import { chipText, liveFrom, livePayload } from '@/src/core/live/live';

test.each([[null, null], [0, null], [1, 1], [5, 4], [60, 48], [61, 49], [120, 96]] as const)(
  'starts at 80 %% of a %s min limit → %s', (limit, from) => expect(liveFrom(limit)).toBe(from),
);

test('switch off or no limit: nothing to show', () => {
  expect(livePayload({ on: false, limitMinutes: 60, text: copy.live }).on).toBe(false);
  expect(livePayload({ on: true, limitMinutes: null, text: copy.live }).on).toBe(false);
  expect(livePayload({ on: true, limitMinutes: 60, text: copy.live })).toMatchObject({ on: true, from: 48 });
});

test('chip text: minutes left, minutes over, never longer than 7 characters', () => {
  const t = { chipLeft: '{n}m', chipOver: '+{n}m' };
  expect(chipText(t, 12)).toBe('12m');
  expect(chipText(t, 0)).toBe('+0m');
  expect(chipText(t, -5)).toBe('+5m');
  expect(chipText(t, -4000)).toBe('+999m');
  expect(chipText(fr.live, -5000)).toBe('+999min');
  for (const lang of [ar.live, fr.live, en.live]) for (const n of [1, 59, 600, -600, -5000]) expect(chipText(lang, n).length).toBeLessThanOrEqual(7);
});
