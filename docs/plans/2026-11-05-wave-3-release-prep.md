# Wave 3 — release prep — implementation plan

> **For agentic workers (Codex, Claude):** execute task by task, in order. Each task ends with tests passing and a commit. Tick checkboxes (`- [ ]`) as you go. Read `AGENTS.md`, `docs/decisions.md` D-025 – D-029, the spec `docs/specs/2026-11-05-wave-3-release-design.md`, `identity/` and `design/mockups/png/`. Everything here runs on the **simulator** and this Mac: no iPhone or paid Apple account needed. If the plan conflicts with the spec or decisions, stop and ask the owner.

**Goal:** مخيّخ in darija, French and English; settings about group (feedback, Instagram, sources, language, version); a sources screen; an accessibility pass; public pages; every store/brand/social image and listing text in `store/`; a launch checklist for the paid-plan steps.

**Architecture:** Copy stays pure TypeScript in `src/core/copy/` (one file per language, same shape, checked by a parity test). `src/core/copy/index.ts` exports the active `copy`, set once at startup by `src/platform/language.ts` (MMKV key `language`, device locale fallback); a language change saves, flips `I18nManager` and reloads the app with `reloadAppAsync` from `expo`, so no React context is needed. Store assets are produced by Node scripts (`@resvg/resvg-js`, already a dev dependency) from the master SVGs, real simulator captures and generated backgrounds. Public pages are plain HTML in `site/`.

**Tech stack:** existing app; `expo` (`reloadAppAsync`), `expo-localization`, `expo-constants`, `react-native-mmkv` (all installed); `@resvg/resvg-js` for images; Codex's image generator for backgrounds only.

**Spec:** `docs/specs/2026-11-05-wave-3-release-design.md`.

## Global constraints

- Languages: `'ar' | 'fr' | 'en'`; darija is the source of truth for keys and tone; fr/en adapt the humor; D-025 word rules apply to darija only (D-029).
- All user-facing text in `src/core/copy/{ar-TN,fr,en}.ts`; layouts use `start`/`end`; Western digits; theme tokens only.
- `src/core/**` never imports React, React Native, Expo or `src/platform/**`.
- Instagram: DM `https://ig.me/m/ouerfelli_raed`, profile `https://instagram.com/ouerfelli_raed` (D-026). No donation wording or payment link inside the app.
- Public pages: repo `ouerf-man/mkhayakh` (owner's personal account, never `ouerfman`), URL `https://ouerf-man.github.io/mkhayakh/`; no tracking, cookies or third-party scripts; Ba9chich only on the home page (D-028).
- Images: logo/icon only exported from `identity/logo/*.svg`; generated art for backgrounds/promo only, with no generator text; screenshots are real app captures (D-027).
- Store limits: name ≤ 30, subtitle ≤ 30, promotional text ≤ 170, description ≤ 4000, keywords ≤ 100 characters and ≤ 100 UTF-8 bytes; screenshots 1320 × 2868.
- Never create GitHub repos, push, or publish anything without the owner's OK in chat.
- `npm test`, `npm run typecheck`, `npm run lint` pass before every commit.

## File map

```
src/core/copy/ar-TN.ts, fr.ts, en.ts      (Task 0, done) three languages, same keys
src/core/copy/index.ts                    Lang, Copy, LANGS, copy, getCopy, setLanguage, getLanguage, isRtl, langFromLocale
src/core/copy/copy.ts, plan.ts            read `copy` instead of `ar`
src/core/links.ts                         LINKS
src/core/facts.ts                         FACT_SOURCES
src/platform/language.ts                  savedLanguage, deviceLanguage, bootLanguage, chooseLanguage
src/platform/bootLanguage.ts              side-effect import, first line of app/_layout.tsx
src/ui/theme/index.ts                     writingDirection from the language
app/(onboarding)/language.tsx             language choice
app/index.tsx                             redirect to /language when no language saved
app/(tabs)/settings.tsx                   about group
app/sources.tsx                           sources modal
app/_layout.tsx                           boot import, sources route
app.json                                  CFBundleLocalizations ar/fr/en, locales
locales/{ar,fr,en}.json                   CFBundleDisplayName
scripts/export-brand-assets.mjs           store/logo, google-play/icon-512
scripts/compose-store-images.mjs          screenshots, social, og, feature graphic
scripts/check-store.mjs                   listing limits + file sizes
scripts/check-site.mjs                    public pages rules
site/                                     public pages source
store/                                    everything for the stores (spec §7)
docs/qa/wave-3-simulator-checklist.md, docs/qa/launch-checklist.md
```

---

### Task 0: French and English copy (done by Claude, commit `cd9d1ea`)

- [x] `src/core/copy/fr.ts` and `en.ts` (`satisfies typeof ar`), new darija keys (`onboarding.languageTitle/languageCta`, `settings.about…version`, `languageNames`, `sources`, `factFindings`, `a11y`), parity test `__tests__/core/copyParity.test.ts`, ESLint exemption for `src/core/copy/**`.

The files are not wired into the app yet. Don't rewrite their wording; if a key is missing for your task, add it to all three files (darija first) and keep the parity test green.

---

### Task 1: Active language in core

**Files:**
- Create: `src/core/copy/index.ts`
- Test: `__tests__/core/language.test.ts`

**Interfaces:**
- Produces: `type Lang = 'ar' | 'fr' | 'en'`, `type Copy = typeof ar`, `LANGS: readonly Lang[]`, `let copy: Copy` (live binding), `getCopy(lang): Copy`, `setLanguage(lang): void`, `getLanguage(): Lang`, `isRtl(lang): boolean`, `langFromLocale(code: string | null): Lang`.

- [x] **Step 1: Write the failing test** — `__tests__/core/language.test.ts`:

```ts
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
```

- [x] **Step 2: Run** `npx jest __tests__/core/language.test.ts` — expected FAIL: cannot find module `@/src/core/copy`.

- [x] **Step 3: Implement** — `src/core/copy/index.ts`:

```ts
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
```

If ESLint reports `import/no-mutable-exports`, keep the live binding and disable that rule for this one line with a comment saying why (the app reloads on change). Don't replace it with a React context.

- [x] **Step 4: Run** `npx jest __tests__/core/language.test.ts __tests__/core/copyParity.test.ts` — PASS; then `npm test && npm run typecheck && npm run lint`.

- [x] **Step 5: Commit** — `git add -A && git commit -m "feat(copy): active language module"`

---

### Task 2: Every screen reads the active copy; direction follows the language

**Files:**
- Modify: the 24 files that import `ar` (list: `grep -rln "copy/ar-TN'" app src | grep -v "src/core/copy/"`), `src/core/copy/copy.ts`, `src/core/copy/plan.ts`, `src/ui/theme/index.ts`
- Test: `__tests__/screens/languageRender.test.tsx`

**Interfaces:**
- Consumes: `copy`, `getLanguage`, `isRtl`, `setLanguage` from Task 1.
- Produces: `type.*` styles with `writingDirection` = `'rtl'` for darija, `'ltr'` otherwise (computed at module load, after boot).

- [x] **Step 1: Write the failing test** — `__tests__/screens/languageRender.test.tsx`. `copy` is a live binding, so switching the language before rendering is enough for text; the theme computes direction once at module load, so it's checked in an isolated module registry:

```tsx
import { render, screen, waitFor } from '@testing-library/react-native';
import { setLanguage } from '@/src/core/copy';
import { fr } from '@/src/core/copy/fr';
import { createMemoryStore } from '@/src/core/history/store';
import { MockUsageSource } from '@/src/platform/mock/MockUsageSource';
import { AppProvider } from '@/src/state/AppProvider';
import Settings from '@/app/(tabs)/settings';

jest.mock('expo-router', () => ({ useRouter: () => ({ push: jest.fn() }) }));
afterEach(() => setLanguage('ar'));

test('settings renders in French', async () => {
  setLanguage('fr');
  await render(<AppProvider source={new MockUsageSource()} store={createMemoryStore()}><Settings /></AppProvider>);
  await waitFor(() => expect(screen.getByText(fr.settings.title)).toBeTruthy());
});

test('text direction follows the language at load time', () => {
  jest.isolateModules(() => {
    jest.requireActual<typeof import('@/src/core/copy')>('@/src/core/copy').setLanguage('en');
    expect(jest.requireActual<typeof import('@/src/ui/theme')>('@/src/ui/theme').type.body.writingDirection).toBe('ltr');
  });
  jest.isolateModules(() => {
    expect(jest.requireActual<typeof import('@/src/ui/theme')>('@/src/ui/theme').type.body.writingDirection).toBe('rtl');
  });
});
```

- [x] **Step 2: Run** it — expected FAIL: the title is still darija.

- [x] **Step 3: Switch imports** — in every file from the grep list, replace `import { ar } from '@/src/core/copy/ar-TN';` with `import { copy } from '@/src/core/copy';` and every `ar.` with `copy.`. In `src/core/copy/copy.ts` and `plan.ts` use `import { copy } from './index';`. Do **not** change the test files: they keep importing `ar` (darija stays the default in tests).

Rules while switching:
- Read `copy` inside functions/components, never in a module-level constant (the app sets the language before screens load, tests may not). Check with `grep -nE "^(const|export const) .*copy\." -r app src` → no matches.
- `app/(tabs)/index.tsx:47` and `app/(tabs)/stats.tsx:22` already read `months`/`weekdaysLong` per render; just switch to `copy`.

- [x] **Step 4: Theme direction** — `src/ui/theme/index.ts`:

```ts
import { getLanguage, isRtl } from '../../core/copy';
// …
const writingDirection = isRtl(getLanguage()) ? 'rtl' : 'ltr';
const t = (fontFamily: string, fontSize: number, lineHeight: number): TextStyle => ({
  fontFamily, fontSize, lineHeight, color: colors.ink, writingDirection,
});
```

Then check nothing else hardcodes direction: `grep -rnE "'rtl'|'right'|'left'|row-reverse|marginLeft|marginRight|paddingLeft|paddingRight|scaleX: -1" app src` → only the line above.

Test correction: use typed `jest.requireActual` inside `isolateModules` to exercise module-load direction without forbidden `require()` imports in ESLint.

- [x] **Step 5: Run** `npm test && npm run typecheck && npm run lint` — all PASS (existing tests still see darija).

- [x] **Step 6: Commit** — `git add -A && git commit -m "feat(copy): screens read the active language; text direction follows it"`

---

### Task 3: Boot, save and reload the language

**Files:**
- Create: `src/platform/language.ts`, `src/platform/bootLanguage.ts`, `locales/ar.json`, `locales/fr.json`, `locales/en.json`
- Modify: `app/_layout.tsx`, `app.json`
- Test: `__tests__/platform/language.test.ts`

**Interfaces:**
- Consumes: Task 1.
- Produces: `savedLanguage(): Lang | null`, `deviceLanguage(): Lang`, `bootLanguage(): Lang`, `chooseLanguage(lang: Lang): Promise<void>`.

- [x] **Step 1: Write the failing test** — `__tests__/platform/language.test.ts`:

```ts
import { I18nManager } from 'react-native';
import { getLanguage, setLanguage } from '@/src/core/copy';
import { bootLanguage, chooseLanguage, deviceLanguage, savedLanguage } from '@/src/platform/language';

const mockStore = new Map<string, string>();
jest.mock('react-native-mmkv', () => ({
  createMMKV: () => ({
    getString: (k: string) => mockStore.get(k),
    set: (k: string, v: string) => void mockStore.set(k, v),
    remove: (k: string) => mockStore.delete(k),
  }),
}));
const mockReload = jest.fn<Promise<void>, unknown[]>(async () => {});
jest.mock('expo', () => ({ reloadAppAsync: (...a: unknown[]) => mockReload(...a) }));
let mockLocale = 'fr-FR';
jest.mock('expo-localization', () => ({ getLocales: () => [{ languageCode: mockLocale.slice(0, 2), languageTag: mockLocale }] }));


let rtl = true;
beforeEach(() => {
  mockStore.clear(); mockReload.mockClear(); mockLocale = 'fr-FR'; rtl = true; setLanguage('ar');
  Object.defineProperty(I18nManager, 'isRTL', { get: () => rtl, configurable: true });
  jest.spyOn(I18nManager, 'forceRTL').mockImplementation((v: boolean) => { rtl = v; });
  jest.spyOn(I18nManager, 'allowRTL').mockImplementation(() => {});
});

test('nothing saved → device language, not saved yet', () => {
  expect(savedLanguage()).toBeNull();
  expect(deviceLanguage()).toBe('fr');
});

test('boot uses the saved language over the device one', () => {
  mockStore.set('language', 'ar');
  expect(bootLanguage()).toBe('ar');
  expect(getLanguage()).toBe('ar');
  expect(mockReload).not.toHaveBeenCalled();
});

test('boot fixes a direction mismatch with one reload', () => {
  // device French, nothing saved, app started RTL
  expect(bootLanguage()).toBe('fr');
  expect(I18nManager.forceRTL).toHaveBeenCalledWith(false);
  expect(mockReload).toHaveBeenCalledTimes(1);
});

test('boot never reloads twice in a row (no reload loop)', () => {
  bootLanguage();
  rtl = true; // pretend the reload did not flip the direction
  bootLanguage();
  expect(mockReload).toHaveBeenCalledTimes(1);
});

test('choosing a language saves it, flips direction and reloads', async () => {
  rtl = true;
  await chooseLanguage('en');
  expect(mockStore.get('language')).toBe('en');
  expect(getLanguage()).toBe('en');
  expect(I18nManager.forceRTL).toHaveBeenLastCalledWith(false);
  expect(mockReload).toHaveBeenCalledTimes(1);
});

test('choosing the current language in the current direction saves without reloading', async () => {
  setLanguage('ar'); rtl = true;
  await chooseLanguage('ar');
  expect(mockStore.get('language')).toBe('ar');
  expect(mockReload).not.toHaveBeenCalled();
});
```

- [x] **Step 2: Run** it — expected FAIL: module `@/src/platform/language` not found.

- [x] **Step 3: Implement** — `src/platform/language.ts`:

```ts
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
```

`src/platform/bootLanguage.ts`:

```ts
import { bootLanguage } from './language';

// Imported first in app/_layout.tsx so `copy` and the theme direction are set before any screen module loads.
bootLanguage();
```

- [x] **Step 4: Wire it** — `app/_layout.tsx`: make `import '@/src/platform/bootLanguage';` the **first** import line, and delete the two lines `I18nManager.allowRTL(true);` / `I18nManager.forceRTL(true);` and the now-unused `I18nManager` import.

- [x] **Step 5: App name and localizations** — in `app.json` → `expo.ios.infoPlist.CFBundleLocalizations` set `["ar", "fr", "en"]` (keep `CFBundleDevelopmentRegion: "ar"`), set the localization plugin to `forcesRTL: false`, list supported locales `ar/fr/en`, and remove the old native forced-RTL key on config regeneration (do not add an explicit false InfoPlist value: the installed localization module would reapply it on every boot); then add `expo.locales`: `{ "ar": "./locales/ar.json", "fr": "./locales/fr.json", "en": "./locales/en.json" }`. Files:
  - `locales/ar.json`: `{ "CFBundleDisplayName": "مخيّخ" }`
  - `locales/fr.json` and `locales/en.json`: `{ "CFBundleDisplayName": "Mkhayakh" }`

  The home-screen name follows the iPhone language (iOS rule), not the in-app choice; that's expected.

Corrections: type the reload spy’s argument list and keep imports first for TypeScript/ESLint. Disable the old localization plugin’s unconditional forced RTL so French and English can follow the saved choice. Native config requires prebuild regeneration when ios/ already exists. SDK 58 prebuild recreates native folders by default (`--no-clean` is the incremental option); generated ios/ stays uncommitted. The iOS 18.4 simulator Settings app hung during locale setup, so simulator language QA uses iPhone 16 Pro Max / iOS 26.3 instead.

- [x] **Step 6: Run** `npm test && npm run typecheck && npm run lint`; then a native simulator build (`npx expo prebuild --platform ios --no-install` regenerates the generated native config before `npx expo run:ios`; never edit `ios/` by hand). On an iPhone 16 Pro Max simulator set to French with a fresh install, the app opens left-to-right in French **without** a reload loop. If `reloadAppAsync` doesn't flip direction on iOS, the guard stops after one reload: then record it in this plan step and the QA checklist, and show `copy.settings.languageConfirm` asking the user to close and reopen (spec §2.3 fallback).

Verified (2026-11-05): 38 suites / 236 tests, typecheck and lint pass. Final native build: 0 errors, 3 warnings. After promoting French to the primary locale and a clean uninstall/reinstall on the dedicated iPhone 16 Pro Max / iOS 26.3 simulator, welcome renders in French with LTR page dots and no reload loop. Evidence: `.expo/qa/wave3/task3-fr-fresh.png` (copied into final QA evidence in Task 7/12). Simulator must be closed before Expo opens a different device; the CLI otherwise keeps the previously visible window. RTL↔LTR in-app switching is checked in Tasks 5/12.

- [x] **Step 7: Commit** — `git add -A && git commit -m "feat(lang): boot, save and reload the chosen language"`

---

### Task 4: Language screen in onboarding

**Files:**
- Create: `app/(onboarding)/language.tsx`
- Modify: `app/index.tsx`
- Test: add to `__tests__/screens/onboarding.test.tsx`; `__tests__/screens/index.test.tsx` covers missing/saved language, existing onboarding and hydration.

**Interfaces:**
- Consumes: `savedLanguage`, `chooseLanguage` (Task 3), `copy`, `getLanguage`, `LANGS`.

- [x] **Step 1: Write the failing tests** — add to `__tests__/screens/onboarding.test.tsx` (mock the platform module at the top of the file):

```tsx
const mockChoose = jest.fn<Promise<void>, [string]>(async () => {});
jest.mock('@/src/platform/language', () => ({ chooseLanguage: (l: string) => mockChoose(l), savedLanguage: () => null }));
import Language from '@/app/(onboarding)/language';

test('language screen preselects the current language and continues to welcome', async () => {
  await wrap(<Language />);
  expect(screen.getByLabelText(fill(ar.a11y.language, { name: ar.languageNames.ar }))).toBeTruthy();
  await fireEvent.press(screen.getByText(ar.onboarding.languageCta));
  expect(mockChoose).toHaveBeenCalledWith('ar');
  expect(mockPush).toHaveBeenCalledWith('/welcome');
});

test('picking another language saves it (the app then reloads)', async () => {
  await wrap(<Language />);
  await fireEvent.press(screen.getByText('English'));
  await fireEvent.press(screen.getByText(ar.onboarding.languageCta));
  expect(mockChoose).toHaveBeenCalledWith('en');
});
```

(import `fill` from `@/src/core/copy/copy` if the file doesn't yet.)

- [x] **Step 2: Run** `npx jest __tests__/screens/onboarding.test.tsx` — expected FAIL.

- [x] **Step 3: Implement** — `app/(onboarding)/language.tsx`:

```tsx
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { copy, getLanguage, LANGS, type Lang } from '@/src/core/copy';
import { fill } from '@/src/core/copy/copy';
import { chooseLanguage } from '@/src/platform/language';
import { Button } from '@/src/ui/components/Button';
import { Screen } from '@/src/ui/components/Screen';
import { Mascot } from '@/src/ui/mascot/Mascot';
import { colors, type } from '@/src/ui/theme';

export default function LanguageScreen() {
  const router = useRouter();
  const [picked, setPicked] = useState<Lang>(getLanguage());
  return (
    <Screen>
      <View style={{ flex: 1, alignItems: 'center', paddingHorizontal: 28, paddingTop: 48, paddingBottom: 40, gap: 16 }}>
        <Mascot mood="happy" size={160} accessibilityLabel={copy.appName} />
        <Text style={[type.display, { textAlign: 'center' }]}>{copy.onboarding.languageTitle}</Text>
        {LANGS.map((l) => {
          const on = l === picked;
          return (
            <Pressable key={l} accessibilityRole="radio" accessibilityState={{ selected: on }}
              accessibilityLabel={on ? fill(copy.a11y.language, { name: copy.languageNames[l] }) : copy.languageNames[l]}
              onPress={() => setPicked(l)}
              style={{ alignSelf: 'stretch', minHeight: 56, borderRadius: 16, borderWidth: 2, borderColor: on ? colors.blue : colors.border, backgroundColor: on ? colors.blueSoft : colors.card, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={[type.title, { color: on ? colors.blue : colors.ink }]}>{copy.languageNames[l]}</Text>
            </Pressable>
          );
        })}
        <View style={{ flex: 1 }} />
        <Button label={copy.onboarding.languageCta} onPress={async () => { await chooseLanguage(picked); router.push('/welcome'); }} />
      </View>
    </Screen>
  );
}
```

Each language name renders in its own script and direction automatically (the strings are the same in every file). The button text is in the current language; after a reload the app comes back on `/welcome` through `app/index.tsx`.

- [x] **Step 4: Redirect** — `app/index.tsx`:

```tsx
import { savedLanguage } from '@/src/platform/language';
// …
return <Redirect href={onboarded ? '/(tabs)' : savedLanguage() ? '/welcome' : '/language'} />;
```

Test correction: give the async choice spy a `[string]` argument tuple so TypeScript accepts the mock factory’s forwarded language. Tests also cover preselection in all three languages and initial redirects.

- [x] **Step 5: Run** `npm test && npm run typecheck && npm run lint` — PASS.

- [x] **Step 6: Commit** — `git add -A && git commit -m "feat(onboarding): language choice screen"`

---

### Task 5: Settings «مخيّخ و انت» group

**Files:**
- Create: `src/core/links.ts`, `src/platform/openExternalLink.ts` (D-031 link recovery); add link error copy keys in all three languages.
- Modify: `app/(tabs)/settings.tsx`
- Test: add to `__tests__/screens/settings.test.tsx`

**Interfaces:**
- Produces: `LINKS = { feedback, instagram, site }` (strings).
- Consumes: `chooseLanguage` (Task 3), `copy`, `getLanguage`, `LANGS`.

- [x] **Step 1: Links** — `src/core/links.ts`:

```ts
// Owner's Instagram (D-026) and public pages (D-028). No donation or payment links in the app.
export const LINKS = {
  feedback: 'https://ig.me/m/ouerfelli_raed',
  instagram: 'https://instagram.com/ouerfelli_raed',
  site: 'https://ouerf-man.github.io/mkhayakh/',
} as const;
```

- [x] **Step 2: Write the failing tests** — add to `__tests__/screens/settings.test.tsx`. Replace the existing `jest.mock('expo-router', …)` line with one shared `mockPush`, and add:

```tsx
import { ActionSheetIOS, Alert, Linking } from 'react-native';
import { LINKS } from '@/src/core/links';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }) }));
const mockChoose = jest.fn<Promise<void>, [string]>(async () => {});
jest.mock('@/src/platform/language', () => ({ chooseLanguage: (l: string) => mockChoose(l) }));
jest.mock('expo-constants', () => ({ __esModule: true, default: { expoConfig: { version: '1.0.0' } } }));

test('feedback and follow open Instagram', async () => {
  const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
  await setup(60);
  await fireEvent.press(screen.getByText(ar.settings.feedback));
  expect(open).toHaveBeenCalledWith(LINKS.feedback);
  await fireEvent.press(screen.getByText(ar.settings.follow));
  expect(open).toHaveBeenCalledWith(LINKS.instagram);
});

test('sources row opens the sources screen', async () => {
  await setup(60);
  await fireEvent.press(screen.getByText(ar.settings.sources));
  expect(mockPush).toHaveBeenCalledWith('/sources');
});

test('language choice needs separate restart confirmation', async () => {
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  const sheet = jest.spyOn(ActionSheetIOS, 'showActionSheetWithOptions').mockImplementation(() => {});
  await setup(60);
  await fireEvent.press(screen.getByText(ar.settings.language));
  expect(sheet.mock.calls[0]![0].options).toEqual([ar.languageNames.ar, ar.languageNames.fr, ar.languageNames.en, ar.settings.languageConfirmNo]);
  await act(() => { sheet.mock.calls[0]![1](2); });
  expect(mockChoose).not.toHaveBeenCalled();
  const buttons = alert.mock.calls[0]![2]!;
  expect(buttons.map((b) => b.text)).toEqual([ar.settings.languageConfirmNo, ar.settings.languageConfirmYes]);
  await act(() => { buttons[1]!.onPress!(); });
  expect(mockChoose).toHaveBeenCalledWith('en');
});

test('cancelling language selection leaves the current choice alone', async () => {
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  const sheet = jest.spyOn(ActionSheetIOS, 'showActionSheetWithOptions').mockImplementation(() => {});
  await setup(60);
  await fireEvent.press(screen.getByText(ar.settings.language));
  await act(() => { sheet.mock.calls[0]![1](3); });
  expect(alert).not.toHaveBeenCalled();
  expect(mockChoose).not.toHaveBeenCalled();
});

test('shows the app version', async () => {
  await setup(60);
  expect(screen.getByText(fill(ar.settings.version, { v: '1.0.0' }))).toBeTruthy();
});

beforeEach(() => jest.clearAllMocks());


test('a blocked external link shows a recoverable message', async () => {
  jest.spyOn(Linking, 'openURL').mockRejectedValueOnce(new Error('unavailable'));
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  await setup(60);
  await fireEvent.press(screen.getByText(ar.settings.feedback));
  await waitFor(() => expect(alert).toHaveBeenCalledWith(ar.settings.linkErrorTitle, ar.settings.linkErrorBody));
});
```

Settings now imports `src/platform/language` (MMKV + `expo`): add the same `jest.mock('@/src/platform/language', () => ({ chooseLanguage: jest.fn() }))` to `__tests__/screens/languageRender.test.tsx`, and to any other test that renders settings.

- [x] **Step 3: Run** `npx jest __tests__/screens/settings.test.tsx` — expected FAIL.

- [x] **Step 4: Implement** — in `app/(tabs)/settings.tsx` (already on `copy` after Task 2), add imports (`ActionSheetIOS`, `Alert` from `react-native`; `openExternalLink`; `Constants` from `expo-constants`; `LINKS`; `chooseLanguage`; `getLanguage`, `LANGS`), a pressable row, and the group **between** the notifications card and the privacy box:

```tsx
function LinkRow({ title, sub, value, onPress, last }: { title: string; sub?: string; value?: string; onPress: () => void; last?: boolean }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={title} accessibilityHint={sub} onPress={onPress}>
      <Row title={title} sub={sub} last={last}>
        <Text style={[type.bodyStrong, { color: colors.blue }]}>{value ?? (isRtl(getLanguage()) ? '‹' : '›')}</Text>
      </Row>
    </Pressable>
  );
}

function pickLanguage() {
  ActionSheetIOS.showActionSheetWithOptions({
    title: copy.settings.language,
    options: [...LANGS.map((lang) => copy.languageNames[lang]), copy.settings.languageConfirmNo],
    cancelButtonIndex: LANGS.length,
    userInterfaceStyle: 'light',
  }, (index) => {
    const language = LANGS[index];
    if (!language || language === getLanguage()) return;
    Alert.alert(copy.settings.language, copy.settings.languageConfirm, [
      { text: copy.settings.languageConfirmNo, style: 'cancel' },
      { text: copy.settings.languageConfirmYes, onPress: () => void chooseLanguage(language) },
    ]);
  });
}

```

```tsx
<Text style={[type.title, { paddingHorizontal: 24, paddingTop: 20, paddingBottom: 6 }]}>{copy.settings.about}</Text>
<Card style={{ marginHorizontal: 20, paddingVertical: 0 }}>
  <LinkRow title={copy.settings.feedback} sub={copy.settings.feedbackSub} onPress={() => void openExternalLink(LINKS.feedback)} />
  <LinkRow title={copy.settings.follow} sub={copy.settings.followSub} onPress={() => void openExternalLink(LINKS.instagram)} />
  <LinkRow title={copy.settings.sources} onPress={() => router.push('/sources')} />
  <LinkRow title={copy.settings.language} value={copy.languageNames[getLanguage()]} onPress={pickLanguage} last />
</Card>
```

and after the disclaimer:

```tsx
<Text style={[type.micro, { color: colors.ink2, paddingHorizontal: 24, paddingTop: 6, paddingBottom: 24 }]}>
  {fill(copy.settings.version, { v: Constants.expoConfig?.version ?? '' })}
</Text>
```

The `›` glyph: in RTL it should point the other way. Use `isRtl(getLanguage()) ? '‹' : '›'` (both are punctuation, not Arabic letters, so the lint rule allows them).

Owner-approved correction (D-030): offer all three languages in a native action sheet, then show a separate restart confirmation; cancelling either step never saves. Adapt the plan tests to that flow. Installed RN Linking.openURL returns Promise<void>, so test spies resolve undefined. D-031: rejected link opens show localized recovery copy through openExternalLink instead of an unhandled rejection; HTTPS URLs naturally allow a browser fallback when Instagram is absent.

Simulator verified: onboarding picker preselects French; choosing French continues through welcome, permissions, mock picker and baseline. Settings action sheet offers all three languages; cancelling restart preserves French. Confirmed French → English (LTR) → darija (RTL) with saved onboarding intact, no reload loop and no cold-reopen fallback needed. Evidence is staged in `.expo/qa/wave3/` for the final QA checklist.

- [x] **Step 5: Run** `npm test && npm run typecheck && npm run lint` — PASS.

- [x] **Step 6: Commit** — `git add -A && git commit -m "feat(settings): feedback, Instagram, sources, language and version"`

---

### Task 6: Sources screen

**Files:**
- Create: `src/core/facts.ts`, `app/sources.tsx`
- Modify: `app/_layout.tsx` (register the route)
- Test: `__tests__/core/facts.test.ts`, `__tests__/screens/sources.test.tsx`

**Interfaces:**
- Produces: `FACT_SOURCES: readonly { ref: string; url: string }[]` (same order as `copy.facts`).

- [x] **Step 1: Write the failing tests**

`__tests__/core/facts.test.ts`:

```ts
import { ar } from '@/src/core/copy/ar-TN';
import { FACT_SOURCES } from '@/src/core/facts';

test('one source per fact, every url is https', () => {
  expect(FACT_SOURCES).toHaveLength(ar.facts.length);
  for (const s of FACT_SOURCES) expect(s.url).toMatch(/^https:\/\//);
});
```

`__tests__/screens/sources.test.tsx`:

```tsx
import { fireEvent, render, screen } from '@testing-library/react-native';
import { Linking } from 'react-native';
import { ar } from '@/src/core/copy/ar-TN';
import { FACT_SOURCES } from '@/src/core/facts';
import Sources from '@/app/sources';

jest.mock('expo-router', () => ({ useRouter: () => ({ back: jest.fn() }) }));

test('lists every fact with its finding and opens the study', async () => {
  const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
  await render(<Sources />);
  for (const f of ar.facts) expect(screen.getByText(f)).toBeTruthy();
  for (const f of ar.factFindings) expect(screen.getByText(f)).toBeTruthy();
  await fireEvent.press(screen.getByText(FACT_SOURCES[2]!.ref));
  expect(open).toHaveBeenCalledWith(FACT_SOURCES[2]!.url);
});
```

- [x] **Step 2: Run** both — expected FAIL.

- [x] **Step 3: Data** — `src/core/facts.ts` (values from `docs/research.md` → "Block-screen facts"; language-neutral):

```ts
// Reference for each block-screen fact, same order as copy.facts (D-022: a new fact needs its source here first).
export const FACT_SOURCES: readonly { ref: string; url: string }[] = [
  { ref: 'Nguyen et al., Psychological Bulletin, 2025', url: 'https://doi.org/10.1037/bul0000498' },
  { ref: 'Nguyen et al., Psychological Bulletin, 2025', url: 'https://doi.org/10.1037/bul0000498' },
  { ref: 'Stothart, Mitchum & Yehnert, J. Exp. Psychology: HPP, 2015', url: 'https://doi.org/10.1037/xhp0000100' },
  { ref: 'Carter et al., JAMA Pediatrics, 2016', url: 'https://doi.org/10.1001/jamapediatrics.2016.2341' },
  { ref: 'Chang et al., PNAS, 2015', url: 'https://doi.org/10.1073/pnas.1418490112' },
  { ref: 'Gloria Mark, Attention Span, 2023', url: 'https://www.universityofcalifornia.edu/news/how-sharpen-your-attention-and-meet-your-goals-2024' },
  { ref: 'Hunt et al., J. Social & Clinical Psychology, 2018', url: 'https://doi.org/10.1521/jscp.2018.37.10.751' },
  { ref: 'Oxford University Press, Word of the Year 2024', url: 'https://corp.oup.com/news/brain-rot-named-oxford-word-of-the-year-2024/' },
];
```

Open each URL once in a browser and confirm it lands on the right study/page; fix any that don't (and the matching row in `docs/research.md`).

- [x] **Step 4: Screen** — `app/sources.tsx`:

```tsx
import { useRouter } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { copy } from '@/src/core/copy';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { openExternalLink } from '@/src/platform/openExternalLink';
import { FACT_SOURCES } from '@/src/core/facts';
import { Card } from '@/src/ui/components/Card';
import { Screen } from '@/src/ui/components/Screen';
import { colors, type } from '@/src/ui/theme';

export default function Sources() {
  return <SafeAreaProvider><SourcesContent /></SafeAreaProvider>;
}

function SourcesContent() {
  const router = useRouter();
  return (
    <Screen scroll>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 16 }}>
        <Text style={[type.display, { fontSize: 26, lineHeight: 34, flex: 1 }]}>{copy.sources.title}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel={copy.games.close} onPress={() => router.back()} style={{ minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={[type.title, { color: colors.ink2 }]}>✕</Text>
        </Pressable>
      </View>
      <Text style={[type.body, { color: colors.ink2, paddingHorizontal: 20, paddingVertical: 8 }]}>{copy.sources.intro}</Text>
      <Text style={[type.caption, { color: colors.ink2, paddingHorizontal: 20, paddingBottom: 8 }]}>{copy.settings.disclaimer}</Text>
      {copy.facts.map((fact, i) => {
        const src = FACT_SOURCES[i]!;
        return (
          <Card key={i} style={{ marginHorizontal: 20, marginTop: 12, gap: 8 }}>
            <Text style={type.bodyStrong}>{fact}</Text>
            <Text style={[type.caption, { color: colors.ink2 }]}>{copy.factFindings[i]}</Text>
            <Pressable accessibilityRole="link" accessibilityLabel={src.ref} accessibilityHint={copy.sources.open} onPress={() => void openExternalLink(src.url)} style={{ minHeight: 44, justifyContent: 'center' }}>
              <Text style={[type.caption, { color: colors.blue, textDecorationLine: 'underline' }]}>{src.ref}</Text>
            </Pressable>
          </Card>
        );
      })}
      <View style={{ height: 32 }} />
    </Screen>
  );
}
```

`app/_layout.tsx`: add `<Stack.Screen name="sources" options={{ presentation: 'modal' }} />` next to `break`.

Correction: installed RN Linking.openURL resolves void (test updated). Reference links reuse the localized failed-link recovery from Task 5. The Oxford URL now points to the permanent 2024 announcement; the generic year page has moved on. All seven unique links were opened; DOI publisher bot/access restrictions were cross-checked against APA supplements, PubMed records and Guilford publisher metadata.

- [x] **Step 5: Run** `npm test && npm run typecheck && npm run lint` — PASS.

- [x] **Step 6: Commit** — `git add -A && git commit -m "feat: sources screen for the block-screen facts"`

---

### Task 7: Accessibility pass

**Files:**
- Modify: `src/ui/mascot/Mascot.tsx`, `app/(tabs)/index.tsx`, `src/ui/components/HpBadge.tsx`, any screen the audit flags
- Test: `__tests__/ui/contrast.test.ts`, additions to `__tests__/screens/home.test.tsx`

- [x] **Step 1: Contrast test (failing first if any pair is too weak)** — `__tests__/ui/contrast.test.ts`:

```ts
import { colors } from '@/src/ui/theme';

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}
const ratio = (a: string, b: string) => { const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p); return (x! + 0.05) / (y! + 0.05); };

// Text color on background, as used on screens (WCAG AA: 4.5 for body text)
test.each([
  ['ink on bg', colors.ink, colors.bg],
  ['ink2 on bg', colors.ink2, colors.bg],
  ['ink2 on card', colors.ink2, colors.card],
  ['blue on bg', colors.blue, colors.bg],
  ['blue on card', colors.blue, colors.card],
  ['blue on blueSoft', colors.blue, colors.blueSoft],
  ['white on blue (buttons)', '#FFFFFF', colors.blue],
  ['pinkDeep on bg', colors.pinkDeep, colors.bg],
])('%s ≥ 4.5:1', (_, fg, bg) => {
  expect(ratio(fg, bg)).toBeGreaterThanOrEqual(4.5);
});
```

Run it. If a pair fails, darken that token minimally until it passes, and update the same value in `identity/colors.md` in the same commit (say so in the commit message).

- [x] **Step 2: Mascot label = mood + HP** — `Mascot` gets an optional `accessibilityHint?: string` prop passed to its `Pressable`. On home (`app/(tabs)/index.tsx:60`):

```tsx
<Mascot mood={app.mood} size={170}
  accessibilityLabel={fill(copy.a11y.mascot, { mood: copy.moods[app.mood], hp })}
  accessibilityHint={copy.home.tapMascot}
  onPress={() => setTaps((n) => n + 1)} />
```

(use the HP value home already shows). Add a home test: `screen.getByLabelText(fill(ar.a11y.mascot, { mood: ar.moods.happy, hp: … }))` with the HP from the existing home test setup.

- [x] **Step 3: HP number cap** — `HpBadge`: `<Text style={type.hp} maxFontSizeMultiplier={1.25} …>` (64 pt × 1.25 = 80 pt, `identity/typography.md`).

- [x] **Step 4: Audit every screen** (home, stats, settings, language, welcome, permissions, baseline, pick-apps, heal, game ×4 + result, break, sources), in **each** language, using simulator visuals and its accessibility tree. D-032 owner-approved correction: Accessibility Inspector remains a pending launch check after repeated blank reports on both runtimes:
  - every button/control has a label in the active language (no "button" or raw emoji read out);
  - decorative views (backgrounds, the jasmine/scene art) use `accessibilityElementsHidden` + `importantForAccessibility="no-hide-descendants"`;
  - reading order follows the layout top to bottom;
  - with Settings → Accessibility → Larger Text at the largest accessibility size, no text is cut off or overlaps; fix with `flexWrap`, `numberOfLines` removal or scroll, not by shrinking text;
  - every tap target ≥ 44 × 44 pt.
  Fix what fails; write each fix as one line in `docs/qa/wave-3-simulator-checklist.md` (create it now; Task 12 completes it).

Audit fixes in progress: full-screen content scrolls and uses flexGrow so enlarged content can exceed the viewport; action labels grow rather than clip; large text rows/cards stack; calendar entries announce their date and HP. `app.hp` in the original snippet does not exist, so use home's existing computed `hp`. Additional failing regressions cover scroll availability, button growth and calendar labels; installed RNTL 14 does not expose `screen.UNSAFE_getByType`, so query the scroll container by test ID. D-032 permits visual/accessibility-tree checks and keeps Inspector as a launch gate after manual owner click, restart and both installed runtimes returned a blank report. Fixed repeated translated weekday initials as React keys, full weekday labels, static image traits and large text overflow. See the QA checklist; do not treat a blank pane as a pass.

- [x] **Step 5: Run** `npm test && npm run typecheck && npm run lint` — PASS.

- [x] **Step 6: Commit** — `git add -A && git commit -m "fix(a11y): labels, contrast, text size caps and audit fixes"`

---

### Task 8: Brand asset export

**Files:**
- Create: `scripts/export-brand-assets.mjs`, `store/README.md`, `store/logo/**`, `store/google-play/icon-512.png`
- Modify: `package.json` (script `store:logo`), `app.json` (replace Expo template icon with the generated store icon)
- Test: `__tests__/scripts/exportBrandAssets.test.ts`

- [x] **Step 1: Test first** — `__tests__/scripts/exportBrandAssets.test.ts`: run `exportBrandAssets(tmpDir)` twice into two temp folders (`fs.mkdtempSync`), assert every expected file exists, that each icon PNG is square and glyph PNGs preserve the master SVG’s 120:110 aspect ratio (256×235, 512×469, 1024×939), reading width/height from bytes 16–23, that `app-icon-1024-store.png` color type is `2`, and that both runs produce byte-identical files (reproducible). If Jest can't import the `.mjs` directly, call the script with `child_process.execFileSync('node', [script, tmpDir])` instead.


Run `npx jest __tests__/scripts/exportBrandAssets.test.ts` and see the missing-script failure before implementation. Correction: test first per owner instruction; glyph filenames specify width, not a forced square.

- [x] **Step 2: Script** — `scripts/export-brand-assets.mjs` (Node ESM, `@resvg/resvg-js`, no new dependency):
  - reads `identity/logo/app-icon.svg` and `identity/logo/glyph-mono.svg`;
  - copies both SVGs to `store/logo/svg/`;
  - writes `store/logo/png/app-icon-{16,32,64,128,180,256,512,1024}.png` and `glyph-mono-{256,512,1024}.png` with `new Resvg(svg, { fitTo: { mode: 'width', value: size } }).render().asPng()`;
  - writes `store/logo/app-icon-1024-store.png` rendered with `background: '#1D5C9E'` (the icon's own full-bleed color) so it has **no alpha channel** issue; then verify the PNG's color type has no alpha (read byte 25 of the file: `2` = RGB; if resvg outputs RGBA `6`, re-encode by writing a minimal PNG encoder with `node:zlib` that drops alpha, kept in the script);
  - writes `store/logo/favicon/favicon-32.png`, `apple-touch-icon-180.png`, and `favicon.ico` (ICO header + one embedded 32 px PNG entry; ~20 lines with `Buffer`);
  - writes `store/google-play/icon-512.png`;
  - exports `export async function exportBrandAssets(outDir = 'store')` and runs it when called directly.
  Add `"store:logo": "node scripts/export-brand-assets.mjs"` to `package.json` scripts. Visual review found the installed app still configured Expo’s template icon: add a failing config regression, then point `expo.icon` at `./store/logo/app-icon-1024-store.png`. The next native rebuild regenerates the installed icon; never edit `ios/`.

- [x] **Step 3: Generate** — `npm run store:logo`; open a few PNGs to check they look like `identity/logo/`. Never edit them by hand.

- [x] **Step 4: README** — `store/README.md`: the folder tree from spec §7 with one line per file (what, size, how made, command to redo it). Mark not-yet-made files "(Task 10/11)".

- [x] **Step 5: Run** `npm test && npm run typecheck && npm run lint` — PASS.

- [x] **Step 6: Commit** — `git add -A && git commit -m "feat(store): export logo and icons from the master SVGs"`

---

### Task 9: Public pages (`site/`)

**Files:**
- Create: `site/index.html`, `site/privacy/index.html`, `site/support/index.html`, the same under `site/fr/` and `site/en/`, `site/style.css`, `site/assets/` (logo, favicon, mascot PNGs copied from `store/logo/` and `assets/shield/`), `scripts/check-site.mjs`, `__tests__/scripts/checkSite.test.ts`
- Modify: `package.json` (script `site:check`)

- [x] **Step 1: Check script and failing tests first** — create `__tests__/scripts/checkSite.test.ts`, observe missing-script failures, then implement the checker; fixtures pass while the real-site test fails until Step 2. `scripts/check-site.mjs` fails (exit 1, with the file and reason) when:
  - one of the 9 pages is missing, or `lang`/`dir` don't match its folder;
  - any page contains a script, an automatically fetched external asset (including CSS fonts), or any of `facebook`, `fbq(`, `posthog`, `googletagmanager`, `gtag(`, `google-analytics`, `fonts.googleapis`;
  - a privacy or support page contains `ba9chich` (case-insensitive);
  - an internal `href`/`src` points to a file that doesn't exist;
  - any page contains the em dash character `—` (owner's web copy rule).
  Add `"site:check": "node scripts/check-site.mjs"`.


- [x] **Step 2: Pages** — plain HTML5, one shared `style.css`, no Google Fonts link (that's a third-party request): self-host the brand fonts, `BalooBhaijaan2` and `IBMPlexSansArabic` TTFs copied from `node_modules/@expo-google-fonts/*/` into `site/assets/fonts/` with `@font-face`. Colors from `identity/colors.md`. Each page:
  - `<html lang="ar" dir="rtl">` for darija (`site/…`), `lang="fr" dir="ltr"` under `site/fr/`, `lang="en" dir="ltr"` under `site/en/`;
  - a language switcher (three plain links), the logo, `<meta name="viewport">`, a `<title>` and `<meta name="description">`, `og:image` → `assets/og-image-<lang>.png` (made in Task 11; reference it now);
  - works at 375 px width with no horizontal scroll.
  Content per spec §6: home (mascot, 3 points: track TikTok/Instagram time · Brain HP and the mascot · games and breaks to heal; "free, no account, no ads"; App Store button **commented out** until launch; Ba9chich section), privacy (spec §6 list, "last updated" date, contact = Instagram DM link), support (FAQ from spec §6 + Instagram DM link). Write darija with D-025 word rules; French and English adapt.
  - Ba9chich: ask the owner for the exact Ba9chich link before this step. D-033: the owner has no URL yet; leave the whole donation section out (no placeholder link) and note it in the QA checklist.

- [x] **Step 3: Check** — `npm run site:check` → OK. Open each page locally in Safari (`npx serve site` or `python3 -m http.server -d site`) at phone width; Web Inspector → Network shows only same-origin requests. Visually review all nine phone-width screenshots; run `npm test`, `npm run typecheck`, `npm run lint`. Evidence is in the wave 3 QA checklist.

- [x] **Step 4: Commit** — `git add -A && git commit -m "feat(site): public home, privacy and support pages in 3 languages"`

- [x] **Step 5: Publish — owner step, do not run without the owner's OK in chat.** Done 2026-11-19 with the owner's OK: public repo https://github.com/ouerf-man/mkhayakh (committed `site/` only, commits use the account's GitHub no-reply email, `.nojekyll` added), Pages from `main` root; all nine pages, `style.css` and assets return 200 at https://ouerf-man.github.io/mkhayakh/. When the owner says yes: the owner signs in to the **personal** account (`gh auth login`, choose `ouerf-man`; never `ouerfman`), then:
  ```bash
  gh repo create ouerf-man/mkhayakh --public --description "Mkhayakh: public pages"
  ```
  copy `site/` into a fresh clone of that repo, commit, push, and enable Pages from the `main` branch root (`gh api -X POST repos/ouerf-man/mkhayakh/pages -f "source[branch]=main" -f "source[path]=/"`). Check `https://ouerf-man.github.io/mkhayakh/`, `/privacy/`, `/support/` load. Tick this step only after that.

---

### Task 10: Listing texts, review notes, privacy answers

**Files:**
- Create: `store/app-store/{ar,fr,en}/listing.md`, `store/app-store/review-notes.md`, `store/app-store/privacy-answers.md`, `store/app-store/metadata.md`, `scripts/check-store.mjs`, `__tests__/scripts/checkStore.test.ts`
- Modify: `package.json` (script `store:check`)

- [x] **Step 1: Check script and failing tests first** — Write fixture and repository checks first, observe missing-script failures, then implement `scripts/check-store.mjs`. It reads each `listing.md`, splits on `## ` headings and fails when a section is missing or over its limit (name 30, subtitle 30, promotional text 170, description 4000, keywords 100 characters, counted with `[...text].length`; additionally keywords ≤100 UTF-8 bytes per Apple’s platform reference). Add `"store:check": "node scripts/check-store.mjs"`; Task 11 extends it for images. Fixture tests pass before real listings exist; all checks pass after Steps 2–4. Run `npm test`, `npm run typecheck`, `npm run lint`, `npm run site:check`, `npm run store:check` before commit. Corrected the test-first order, byte limit and D-034 metadata/contact decisions in this task.


- [x] **Step 2: `listing.md` format** (same headings in each language, parsed by the check script):

```markdown
## Name
## Subtitle
## Promotional text
## Description
## Keywords
```

Content rules: darija listing in darija (D-025 word rules); French and English say the app speaks Tunisian darija and also offers French/English; free, no account, no ads, nothing leaves the phone; no competitor names, no medical claims ("linked to", HP is a fun estimate); keywords comma-separated without spaces after commas. Starting points the owner can change: name ar «مخيّخ: داوي مخّك», fr «Mkhayakh : stop brain rot», en «Mkhayakh: Beat Brain Rot».

- [x] **Step 3: `review-notes.md`** (English, spec §7.3): why Family Controls (individual authorization, the user picks apps in Apple's picker), what the shield does and both buttons, no login, no data off the device, how to reach the main screens (fresh install shows the baseline week; the reviewer can open stats, settings, games and breaks without usage data), contact = contact@ouerfelli-raed.com plus Instagram (D-034); add the public email to all three support pages, explain voluntary correspondence on privacy pages, and allow explicit mailto links in the site checker.

- [x] **Step 4: `privacy-answers.md`**: App Store Connect → App Privacy → "Data Not Collected", with one line why for each category Apple asks about (usage data stays on device, no identifiers, no diagnostics, no third-party SDKs that collect data). `metadata.md`: category Health & Fitness, price Free, truthful age questionnaire answers and Apple’s calculated rating (D-034; Health or Wellness Topics present, likely 9+ on OS 26+), support URL `https://ouerf-man.github.io/mkhayakh/support/` (fr: `/fr/support/`, en: `/en/support/`), privacy URL the same with `/privacy/`, copyright `2026 Raed Ouerfelli`.

- [x] **Step 5: Commit** — `git add -A && git commit -m "docs(store): listing texts, review notes and privacy answers"`

---

### Task 11: Store, social and web images

**Files:**
- Create: `store/source/prompts.md`, `store/source/backgrounds/*.png`, `store/source/captures/{ar,fr,en}/*.png`, `scripts/compose-store-images.mjs`, `store/app-store/{ar,fr,en}/screenshots/01–05.png`, `store/google-play/feature-graphic-1024x500.png`, `store/social/*.png`, `store/web/og-image-1200x630-{ar,fr,en}.png`; copy the og images to `site/assets/og-image-{ar,fr,en}.png`
- Modify: `scripts/check-store.mjs`, `package.json` (script `store:images`), `app/_layout.tsx`, three copy files (marketing titles), copy-parity and metadata-checker tests.
- Create: `__tests__/scripts/checkStoreImages.test.ts`, `__tests__/platform/storeCapture.test.ts`, `src/platform/mock/storeCapture.ts`, capture provenance README.

- [x] **Step 1: Backgrounds (image generator)** — First write failing image-validation tests, then generate 3 to 5 backgrounds, **no text, no letters, no logos, no people, no mascot** (the mascot always comes from our SVG/PNG): soft flat illustration, warm cream `#FBF6EE` base with Tunisian blue `#1D5C9E` and pink `#F4A6C1` accents, light Sidi Bou Said details (blue door arches, jasmine, sea), plenty of empty space at the top for a title. Sizes: portrait 1320 × 2868 (screenshots), 1080 × 1920 (story), 1080 × 1350 (post), landscape 1200 × 630 and 1024 × 500. The built-in image tool has no size argument: retain its raw dimensions and fit/crop the three originals into these exact output canvases in Step 3. Save raw outputs in `store/source/backgrounds/` and every prompt, date and model in `store/source/prompts.md`. Reject outputs with any text-like marks.

- [x] **Step 2: Captures (simulator)** — iPhone 16 Pro Max simulator (1320 × 2868), mock data, for each language (switch in settings): 01 home with a happy mascot and realistic numbers, 02 stats month calendar, 03 home with «داوي مخّك» fully visible and low HP (at normal text size this device fits the whole card without scrolling), 04 one game mid-play, 05 onboarding welcome. `xcrun simctl io <QA-device> screenshot /tmp/mkhayakh-capture.png`; visually check a clean frame, stop Metro, then copy it into `store/source/captures/<lang>/0N.png`. Writing captures directly into Metro’s watched tree caused refresh banners; retake rather than editing them out. Set a clean status bar first: `xcrun simctl status_bar booted override --time 9:41 --batteryState charged --batteryLevel 100 --cellularBars 4`. Use `EXPO_PUBLIC_STORE_CAPTURE=happy|low|welcome` with the existing development/simulator environment guard, an isolated in-memory store, raw mock usage and the real HP calculation; tests must prove release/real-iPhone refusal. If another needed state cannot be reached, add a dev-only mock scenario behind `__DEV__` (never in release builds) and say so in the commit.

- [x] **Step 3: Compose script** — `scripts/compose-store-images.mjs` builds one SVG per output (background `<image>`, title text, capture `<image>` scaled to ~82 % width with 48 px rounded corners and a soft shadow, mascot PNG from `assets/shield/` or `store/logo/` where useful) and renders it with `Resvg` using `font: { fontFiles: [Baloo + Plex TTF paths from node_modules], loadSystemFonts: false }`. Titles come from `marketing` keys in the three `src/core/copy/` files, imported by the script with Node 22 type stripping (corrected to obey the global copy rule), one per screenshot per language (darija/fr/en; ≤ 30 characters each; darija follows D-025). Arabic titles use `direction="rtl"` and `text-anchor="middle"`. Outputs:
  - `store/app-store/<lang>/screenshots/01–05.png` (1320 × 2868),
  - `store/social/post-1080x1350-<lang>.png`, `story-1080x1920-<lang>.png` (launch: mascot + app name + one line + "App Store" text, no Ba9chich),
  - `store/web/og-image-1200x630-<lang>.png` (copy to `site/assets/og-image-<lang>.png`),
  - `store/google-play/feature-graphic-1024x500.png` (darija).
  Add `"store:images": "node scripts/compose-store-images.mjs"`.

- [x] **Step 4: Check** — extend `scripts/check-store.mjs`: every expected image exists with exact pixel size (PNG bytes 16–23); screenshots have no alpha (color type 2) because App Store Connect rejects transparent screenshots (flatten in the compose script like Task 8). Run `npm run store:images && npm run store:check` → OK, then look at every image: Arabic letters joined and not mirrored, nothing cut off, matches `identity/`.

- [x] **Step 5: Commit** — `git add -A && git commit -m "feat(store): screenshots, social and web images in 3 languages"`

---

### Task 12: Simulator QA, launch checklist and handoff

**Files:**
- Create/complete: `docs/qa/wave-3-simulator-checklist.md`, `docs/qa/launch-checklist.md`
- Modify/test existing state, storage, permission, selection and link recovery paths as the D-031 robustness audit requires (failing regression first, then fix).
- Modify: `docs/decisions.md`, `docs/roadmap.md`, `AGENTS.md`, `store/README.md`

- [x] **Step 1: Simulator checklist** — `docs/qa/wave-3-simulator-checklist.md`, each line ticked with evidence (screenshot in `docs/qa/wave-3-screenshots/`):
  - fresh install with the simulator in Arabic, French, English: language screen preselects darija / Français / English; continue → welcome in that language and direction;
  - change language in settings: darija → English → French → darija; after each reload every screen (home, stats, settings, heal, each game + result, break, sources, onboarding) shows the right language and direction; bars and the calendar fill from the start edge; no reload loop;
  - block-screen texts and notifications: run the mock plan in each language and check `buildInterventionPlan` output strings are in that language (unit test or dev log);
  - feedback and follow open Instagram (app or Safari) on the right account; sources links open the right pages;
  - accessibility audit lines from Task 7; D-032: retain the failed Inspector audit as an explicit pending launch check;
  - D-031 robustness: denied/revoked Screen Time and notifications, cancelled/empty app picking, app/tracked-app reinstall, absent/corrupt local data, async/platform failures and failed links. Write failing regressions for recoverable failures, fix them, and document simulator evidence versus real-device-only checks. Include all remaining device reinstall/token checks in the launch checklist;
  - `npm run site:check`, `npm run store:check`, `npm run store:logo` reproducible.
  Normal native reloads did not need close/reopen; rejected reloads now have a tested fallback. D-031 corrections: validate stored fields/records and source values; cancel superseded refresh writes; reset date/healing at midnight (including failed refreshes); preserve baseline when re-granting; provide picker/permission cancellation and missing-selection/error retry UI. Use the installed library’s `activitySelectionMetadata({ activitySelectionToken })` to check actual app/category counts, not token presence alone. Notification permission helper now returns granted/denied/undefined (skipped/unavailable), preserving optional onboarding while reflecting explicit denial in the switch. The localized-plan test must check language-specific variants without assuming neutral tone at 100%. Native recovery UI uses explicit development/simulator-only in-memory fixtures, not actual Apple permission APIs.

- [x] **Step 2: Launch checklist** — `docs/qa/launch-checklist.md`, unticked, the 7 steps of spec §8, each with the exact place to do it (developer.apple.com page, App Store Connect section) and which `store/` file it uses.

- [x] **Step 3: Owner review** — ask the owner (in chat) to review the French and English lines they care about; Claude can publish a copy review page like D-025's. Apply answers in all three files, keep the parity test green.

- [x] **Step 4: Records** — append to `docs/decisions.md` (next free D-number): "Wave 3 release prep done (simulator)": what shipped, test counts, whether the reload fallback was needed, that store submission waits for the paid plan (launch checklist). In `docs/roadmap.md` update the wave 3 line (prep done; submission pending paid plan). In `AGENTS.md` add `docs/plans/2026-11-05-wave-3-release-prep.md` as done and the launch checklist as current. Make sure `store/README.md` has no "(Task 10/11)" marks left.

- [x] **Step 5: Run** `npm test && npm run typecheck && npm run lint && npm run site:check && npm run store:check` — all PASS.

- [x] **Step 6: Commit** — `git add -A && git commit -m "docs: wave 3 release prep checklist and handoff"`
