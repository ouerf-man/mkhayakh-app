import { ar } from '@/src/core/copy/ar-TN';
import { en } from '@/src/core/copy/en';
import { fr } from '@/src/core/copy/fr';
import * as lang from '@/src/core/copy';

afterEach(() => lang.setLanguage('ar'));

test('darija by default', () => {
  expect(lang.getLanguage()).toBe('ar');
  expect(lang.copy).toBe(ar);
});

test('setLanguage switches the live copy binding', () => {
  lang.setLanguage('fr');
  expect(lang.copy).toBe(fr);
  expect(lang.getLanguage()).toBe('fr');
  lang.setLanguage('en');
  expect(lang.copy.settings.title).toBe(en.settings.title);
});

test('getCopy does not change the active language', () => {
  expect(lang.getCopy('en')).toBe(en);
  expect(lang.getLanguage()).toBe('ar');
});

test('only darija is right-to-left', () => {
  expect(lang.LANGS.map(lang.isRtl)).toEqual([true, false, false]);
});

test.each([
  ['ar', 'ar'], ['ar-TN', 'ar'], ['fr', 'fr'], ['fr-CA', 'fr'], ['en', 'en'], ['de', 'en'], [null, 'en'],
] as const)('locale %s → %s', (code, expected) => {
  expect(lang.langFromLocale(code)).toBe(expected);
});
