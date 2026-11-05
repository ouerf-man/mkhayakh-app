import { reloadAppAsync } from 'expo';
import { getLocales } from 'expo-localization';
import { I18nManager } from 'react-native';
import { createMMKV } from 'react-native-mmkv';
import { getLanguage, isRtl, LANGS, langFromLocale, setLanguage, type Lang } from '../core/copy';

const KEY = 'language';
// Set just before a direction reload, cleared on the next boot, so a reload that
// didn't flip the direction can never loop (spec §2.3 fallback).
const RELOAD_KEY = 'language.reloading';
const mmkv = () => createMMKV({ id: 'mkhayakh' });

export function savedLanguage(): Lang | null {
  const v = mmkv().getString(KEY);
  return (LANGS as readonly string[]).includes(v ?? '') ? (v as Lang) : null;
}

export function deviceLanguage(): Lang {
  return langFromLocale(getLocales()[0]?.languageCode ?? null);
}

function reload(reason: string): void {
  mmkv().set(RELOAD_KEY, '1');
  void reloadAppAsync(reason);
}

/** Runs before anything renders: picks the language and makes sure the layout direction matches it. */
export function bootLanguage(): Lang {
  const lang = savedLanguage() ?? deviceLanguage();
  setLanguage(lang);
  I18nManager.allowRTL(true);
  const justReloaded = mmkv().getString(RELOAD_KEY) === '1';
  mmkv().remove(RELOAD_KEY);
  if (I18nManager.isRTL !== isRtl(lang)) {
    I18nManager.forceRTL(isRtl(lang));
    if (!justReloaded) reload('language direction');
  }
  return lang;
}

/** Saves the user's choice; reloads when the text or the direction must change. */
export async function chooseLanguage(lang: Lang): Promise<void> {
  mmkv().set(KEY, lang);
  const needsReload = lang !== getLanguage() || I18nManager.isRTL !== isRtl(lang);
  setLanguage(lang);
  I18nManager.forceRTL(isRtl(lang));
  if (needsReload) reload('language changed');
}
