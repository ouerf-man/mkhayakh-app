import { reloadAppAsync } from 'expo';
import { getLocales } from 'expo-localization';
import { Alert, I18nManager, Platform } from 'react-native';
import { createMMKV } from 'react-native-mmkv';
import { copy, getLanguage, isRtl, LANGS, langFromLocale, setLanguage, setPlatformCopy, type Lang } from '../core/copy';

const KEY = 'language';
// Set just before a direction reload, cleared on the next boot, so a reload that
// didn't flip the direction can never loop (spec §2.3 fallback).
const RELOAD_KEY = 'language.reloading';
const mmkv = () => createMMKV({ id: 'mkhayakh' });

export function savedLanguage(): Lang | null {
  try {
    const v = mmkv().getString(KEY);
    return (LANGS as readonly string[]).includes(v ?? '') ? (v as Lang) : null;
  } catch { return null; }
}

export function deviceLanguage(): Lang {
  try { return langFromLocale(getLocales()[0]?.languageCode ?? null); } catch { return 'en'; }
}

async function reload(reason: string, previous = getLanguage()): Promise<boolean> {
  try {
    mmkv().set(RELOAD_KEY, '1');
    await reloadAppAsync(reason);
    return true;
  } catch {
    try { mmkv().remove(RELOAD_KEY); } catch { /* unavailable storage must not cause another rejection */ }
    setLanguage(previous); I18nManager.forceRTL(isRtl(previous));
    Alert.alert(copy.recovery.title, copy.recovery.reopen);
    return false;
  }
}

/** Runs before anything renders: picks the language and makes sure the layout direction matches it. */
export function bootLanguage(): Lang {
  const lang = savedLanguage() ?? deviceLanguage();
  if (Platform.OS === 'android') setPlatformCopy('android');
  setLanguage(lang);
  I18nManager.allowRTL(true);
  let justReloaded = true;
  try { justReloaded = mmkv().getString(RELOAD_KEY) === '1'; mmkv().remove(RELOAD_KEY); } catch { /* avoid a reload loop if the guard cannot persist */ }
  if (I18nManager.isRTL !== isRtl(lang)) {
    I18nManager.forceRTL(isRtl(lang));
    if (!justReloaded) void reload('language direction');
    else Alert.alert(copy.recovery.title, copy.recovery.reopen);
  }
  return lang;
}

/** Saves the user's choice; reloads when the text or the direction must change. */
export async function chooseLanguage(lang: Lang): Promise<boolean> {
  try { mmkv().set(KEY, lang); } catch {
    Alert.alert(copy.recovery.title, copy.recovery.languageSave); return false;
  }
  const previous = getLanguage();
  const needsReload = lang !== getLanguage() || I18nManager.isRTL !== isRtl(lang);
  setLanguage(lang);
  I18nManager.forceRTL(isRtl(lang));
  return needsReload ? await reload('language changed', previous) : true;
}
