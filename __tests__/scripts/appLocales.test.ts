import { readFileSync } from 'node:fs';

// app.json "locales": top-level keys go to BOTH platforms. On Android every key becomes a
// values-b+<lang> string, and release lint (lintVitalRelease) fails on a translation that the
// default values/strings.xml lacks (ExtraTranslation). So iOS keys stay under "ios" and Android
// translates only app_name, which Expo always writes to the default strings (D-050).
test.each(['ar', 'fr', 'en'])('locales/%s.json keeps platform keys apart', (lang) => {
  const json = JSON.parse(readFileSync(`locales/${lang}.json`, 'utf8'));
  expect(Object.keys(json).sort()).toEqual(['android', 'ios']);
  expect(Object.keys(json.android)).toEqual(['app_name']);
  expect(json.ios.CFBundleDisplayName).toBe(json.android.app_name);
});
