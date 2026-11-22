import { copy, setLanguage, setPlatformCopy } from '@/src/core/copy';
import { ar } from '@/src/core/copy/ar-TN';
import { fr } from '@/src/core/copy/fr';

afterEach(() => { setPlatformCopy('ios'); setLanguage('ar'); });

test('iOS copy is untouched by default', () => {
  setLanguage('ar');
  expect(copy).toBe(ar);
});

test('Android swaps the iOS-specific recovery lines and the picker hint', () => {
  setPlatformCopy('android');
  expect(copy.recovery.settings).toBe(ar.android.recovery.settings);
  expect(copy.recovery.sync).toBe(ar.android.recovery.sync);
  expect(copy.recovery.notification).toBe(ar.android.recovery.notification);
  expect(copy.picker.hint).toBe(ar.android.pickerHint);
  expect(copy.recovery.retry).toBe(ar.recovery.retry);
});

test('a language change keeps the Android overrides', () => {
  setPlatformCopy('android');
  setLanguage('fr');
  expect(copy.recovery.settings).toBe(fr.android.recovery.settings);
});

test('no Android text mentions iOS or Apple', () => {
  for (const s of JSON.stringify([ar.android, fr.android]).match(/iOS|Apple|آبل/g) ?? []) throw new Error(`found ${s}`);
});
