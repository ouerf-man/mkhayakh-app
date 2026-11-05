import { ar } from './ar-TN';
import { en } from './en';
import { fr } from './fr';

export type Lang = 'ar' | 'fr' | 'en';
export type Copy = typeof ar;

export const LANGS: readonly Lang[] = ['ar', 'fr', 'en'];
const COPIES: Record<Lang, Copy> = { ar, fr, en };

let current: Lang = 'ar';
/** The active language's copy. Set once at startup (src/platform/bootLanguage.ts); a change reloads the app (D-029). */
export let copy: Copy = ar;

export function getCopy(lang: Lang): Copy {
  return COPIES[lang];
}

export function setLanguage(lang: Lang): void {
  current = lang;
  copy = COPIES[lang];
}

export function getLanguage(): Lang {
  return current;
}

export function isRtl(lang: Lang): boolean {
  return lang === 'ar';
}

/** iPhone locale → app language: Arabic → darija, French → French, anything else → English (spec §2.1). */
export function langFromLocale(code: string | null): Lang {
  if (code?.toLowerCase().startsWith('ar')) return 'ar';
  if (code?.toLowerCase().startsWith('fr')) return 'fr';
  return 'en';
}
