# مخيّخ wave 3 — release prep design spec

- Date: 2026-11-05
- Status: approved in chat by the owner (sections 1–3), written spec pending owner review
- Decisions: D-025 (copy review), D-026 (Instagram), D-027 (store images), D-028 (GitHub Pages), D-029 (three languages)
- Builds on `2026-10-28-mkhayakh-mvp-design.md` and `2026-11-03-healing-design.md`; where this spec changes them, the section is named.

## 1. Goal

Make مخيّخ ready for the App Store and for the owner's followers, without new core features:

1. The app speaks Tunisian darija, French and English.
2. Settings gains feedback, Instagram, sources, language and version rows.
3. A sources screen lists the studies behind the block-screen facts.
4. Accessibility pass on every screen.
5. Public pages (home, privacy, support) on GitHub Pages.
6. One `store/` folder with every store, brand and social image and the listing texts.
7. A launch checklist for the steps that wait for the paid Apple plan.

Everything here runs on the simulator. Not in this wave: anything that needs the paid plan (wave 2 device gates, Family Controls Distribution, TestFlight, submission). Those stay in the launch checklist (§8).

## 2. Languages (changes MVP spec: D-005 → D-029)

### 2.1 Choice

| Where | Behavior |
|---|---|
| First launch | New first onboarding screen `app/(onboarding)/language.tsx`, before `welcome`. Three large buttons, each written in its own language: «تونسي» · «Français» · «English». Preselected from the iPhone language via `expo-localization` (`ar*` → darija, `fr*` → French, anything else → English). Button «يلّا» / «Continuer» / «Continue» in the preselected language. |
| Settings | Row "Language" in the about group (§3), showing the current language. Tap → action sheet with the three options → confirm alert ("the app restarts") → save → reload. |

Stored in MMKV (id `mkhayakh`) under its own key `language`: `'ar' | 'fr' | 'en'`, outside the settings JSON so it can be read synchronously before anything renders. Missing value = not chosen yet: onboarding shows the language screen; screens use the device default meanwhile.

### 2.2 Copy files

```
src/core/copy/
  ar-TN.ts   darija, source of truth for keys and tone (exists)
  fr.ts      French
  en.ts      English
  index.ts   type Copy, getCopy(lang), the active `copy`
```

- `type Copy` is `typeof ar` with string literals widened to `string` (arrays keep their length rules from `satisfies Variants`). `fr` and `en` are declared `satisfies Copy`, so a missing or extra key fails typecheck.
- `index.ts` reads `settings.language` once at startup and exports `copy`. Every current `import { ar }` (24 files) becomes `import { copy }`. Because a language change reloads the app, a module-level constant is enough: no React context, no re-render logic.
- French and English adapt the humor; they are not word-for-word. D-025 word rules apply to darija only. Western digits everywhere.
- Facts keep the same meaning and "linked to" wording in every language (D-022).
- Language-specific data that is not plain text also lives in the copy files: month and weekday names, color names in «ركّز» (the ink colors and hex values stay the same), mood names.
- `ar.appName` stays «مخيّخ»; `fr`/`en` use «Mkhayakh».

### 2.3 Direction and reload

- `app/_layout.tsx`: `I18nManager.allowRTL(true)` and `I18nManager.forceRTL(language === 'ar')` before the first render.
- Changing language: save, `forceRTL(...)`, then reload with `reloadAppAsync()` from `expo` in both development and release builds (owner confirmed, D-030). If `reloadAppAsync` turns out not to flip direction on iOS without a cold start, fall back to an alert asking the user to close and reopen the app, and record it in the plan.
- After reload, `applyPlan` runs as usual, so shields and notifications (built from `copy` in `plan.ts` / `setup.ts`) switch language too.
- Layouts already use `start`/`end`; bars and charts fill from the start edge. Check each screen in LTR (§7).

### 2.4 Fonts

Baloo Bhaijaan 2 and IBM Plex Sans Arabic both include Latin glyphs: same fonts in all three languages. `identity/typography.md` rules hold; letter-spacing stays 0 everywhere for simplicity.

### 2.5 Checks

- Test: `ar`, `fr`, `en` have the same key paths, the same array lengths and the same `{placeholder}` names per string.
- ESLint: the Arabic-literal rule's exemption moves from `ar-TN.ts` to the whole `src/core/copy/` folder.
- Owner review: a copy review page (like D-025's) for the French and English lines. Owner reviews what they want; the rest is accepted.

## 3. Settings additions

New group at the bottom of `app/(tabs)/settings.tsx`, title «مخيّخ و انت» (fr «Mkhayakh et toi», en «Mkhayakh and you»):

| Row | Action |
|---|---|
| «قلّنا رأيك» | `Linking.openURL('https://ig.me/m/ouerfelli_raed')` (Instagram app if installed, otherwise Safari) — D-026 |
| «تابع مخيّخ» | `Linking.openURL('https://instagram.com/ouerfelli_raed')` |
| «من وين جبنا المعلومات» | push `/sources` |
| Language | §2.1 |
| Version | small text, from `expo-application` `nativeApplicationVersion` (or `expo-constants`) |

URLs live in one constants file (`src/core/links.ts`), not in screens. The existing privacy and disclaimer lines stay. No donation wording or payment link (D-026, rule 3.1.1).

## 4. Sources screen

- Route `/sources`, presented as a modal like `/heal`.
- Top: one line that HP is an estimate for motivation, not a medical measure (reuse `settings.disclaimer`).
- One card per fact, in the same order as `copy.facts`: the fact, a one-line "what the study found" (`copy.factFindings[i]`, translated), and the reference.
- Reference data is language-neutral, in `src/core/facts.ts`: `{ ref: string; url: string }[]` with the same length as `copy.facts` (test checks it). Tapping the reference opens `url` in Safari. Values come from `docs/research.md` → "Block-screen facts" (DOI links where they exist).
- Rule from D-022 stays: a new fact needs its row in `research.md` and in `facts.ts` before it ships.

## 5. Accessibility pass

- VoiceOver: every button, card, mascot and number has an `accessibilityLabel` in the active language; the mascot reads mood + HP (e.g. «مخيّخ فرحان، 82 HP»); reading order is top to bottom; decorative images are hidden from VoiceOver.
- Dynamic Type: layouts hold up to accessibility XL; the HP number caps at 80 pt (`maxFontSizeMultiplier`), per `identity/typography.md`.
- Contrast ≥ 4.5:1 for text against its background (check the brand tokens; fix tokens in `identity/colors.md` and the theme together if one fails). Tap targets ≥ 44 pt.
- Reduce Motion behavior from the healing release is kept.
- Check simulator visuals and accessibility trees in all three languages; results in the QA checklist. D-032: the owner approved continuing after Accessibility Inspector produced blank reports on both installed runtimes. A working Inspector audit remains a pending launch check; a blank report is not a pass.

## 6. Public pages (D-028)

- Separate public repo `ouerf-man/mkhayakh` on the owner's personal account, served at `https://ouerf-man.github.io/mkhayakh/`. Never on the `ouerfman` work account.
- Plain static HTML + one CSS file; brand colors and fonts from `identity/`; logo from `store/logo/`. No JavaScript needed except an optional language switcher link. No tracking, no cookies, no third-party scripts.
- Pages, each in darija (`/`), French (`/fr/`) and English (`/en/`):

| Page | Content |
|---|---|
| `index.html` | Mascot, what the app does in 3 points, App Store button (hidden until the app is live); Ba9chich deferred until the owner supplies the link (D-033) |
| `privacy/` | No data leaves the phone; no account, server, ads, analytics or tracking; Screen Time data stays in Apple's system and the app only receives thresholds; local storage can be erased by deleting the app; contact via Instagram |
| `support/` | FAQ (why Screen Time permission, why pick the apps myself, what HP means, how to change the limit, how healing works, how to change language) + Instagram DM link + public email contact@ouerfelli-raed.com (D-034) |

- Ba9chich only on the home page, never on privacy or support (those URLs go into the store listing).
- The source of the pages is written in `site/` in the app repo first, so Claude and Codex can review it here; publishing copies it to the public repo. Creating the repo, signing in to `ouerf-man` and turning on Pages are owner steps (owner OK required).

## 7. `store/` folder (D-027)

```
store/
  README.md              what each file is, its size, how it was made, how to redo it
  logo/                  exported from identity/logo/*.svg by scripts/export-brand-assets.mjs
    svg/                 app-icon.svg, glyph-mono.svg
    png/                 app-icon-{16,32,64,128,180,256,512,1024}.png, glyph-mono-{256,512,1024}.png
    app-icon-1024-store.png   1024×1024, no alpha (App Store Connect)
    favicon/             favicon.ico, favicon-32.png, apple-touch-icon-180.png
  app-store/
    ar/ fr/ en/
      listing.md         name (≤30), subtitle (≤30), promotional text (≤170), description (≤4000), keywords (≤100 characters and ≤100 UTF-8 bytes, comma-separated)
      screenshots/       01–05.png, 1320×2868 (6.9")
    review-notes.md      notes for App Review (§7.3)
    privacy-answers.md   App Store Connect App Privacy answers: "Data Not Collected"
    metadata.md          category Health & Fitness, price free, age rating from truthful Apple questionnaire answers (D-034; Health or Wellness Topics present, likely 9+ on OS 26+), support and privacy URLs, copyright
  google-play/
    icon-512.png         from the SVG
    feature-graphic-1024x500.png
  social/
    post-1080x1350-{ar,fr,en}.png   launch post
    story-1080x1920-{ar,fr,en}.png  launch story
  web/
    og-image-1200x630-{ar,fr,en}.png
  source/
    prompts.md           every image-generator prompt used, with date and model
    backgrounds/         raw generated art (no text)
scripts/export-brand-assets.mjs   regenerates store/logo/ and google-play/icon-512.png from the SVGs
```

### 7.1 Image rules (D-027)

- Logo and icon: exported from the master SVGs only, never redrawn or generated.
- Generated art (Codex image generator): backgrounds, promo and social visuals only; colors and mascot look from `identity/`; the generator adds no text. All text is placed afterwards by us, in the matching language.
- Screenshots: real simulator captures of the app in that language, placed on a generated background with one short title line. Five per language: home (happy mascot), stats month calendar, «داوي مخّك» card, one game, onboarding. The block screen cannot be captured on the simulator (Screen Time); it is added as screenshot 06 after the wave 2 device gates.
- Mock data on the screenshots must look realistic (no impossible HP or minutes).

### 7.2 Listing

- Arabic listing in darija; French and English listings say the app speaks Tunisian darija (and offers French/English).
- Keywords per language, no competitor names.
- Support URL: `https://ouerf-man.github.io/mkhayakh/support/` (per language path); privacy URL: `.../privacy/`.

### 7.3 Review notes

Why the app asks for Screen Time (Family Controls, individual authorization), that the user picks the apps, what the shield does and that it can be dismissed («نرجع» / «5 دقايق زادة»), no account or login, no data leaves the device, how to reach the main screens without real usage (the baseline week starts empty). In English. Public review/support contact: contact@ouerfelli-raed.com (D-034); retain Instagram too.

## 8. Launch checklist (waits for the paid Apple plan)

Written as `docs/qa/launch-checklist.md`, unticked:

1. Paid team Team ID in `app.json` (D-018).
2. Family Controls (Distribution) request for the 4 App IDs.
3. Wave 2 device gates (wave 2 plan Tasks 1.5, 2, 3.4, 8.5b, 9, 10); add screenshot 06 (block screen) in 3 languages.
4. App Store Connect app record: name, bundle ID, languages ar/fr/en, listing from `store/app-store/`, privacy answers, URLs.
5. Release build upload; TestFlight to 10–20 followers; collect copy feedback via Instagram (D-025, D-026).
6. Submit for review with `review-notes.md`.
7. After approval: show the App Store button on the public home page.

## 9. Testing

- Unit: copy key/placeholder parity; `getCopy`; language default from locale; `facts.ts` length = `copy.facts` length; links constants.
- Component: language screen preselection and continue; settings about rows (Linking called with the right URL, sources route, language action sheet + confirm); sources screen renders all facts and opens the URL.
- Simulator checklist `docs/qa/wave-3-simulator-checklist.md`: onboarding in each language from a fresh install; switch language from settings both ways (RTL ↔ LTR) and check every screen, game, break and notification text; VoiceOver and largest text size on home, stats, settings, heal, a game, break, sources; screenshots taken for `store/`.
- `scripts/export-brand-assets.mjs` run is reproducible (same output twice).
- Public pages: open locally in Safari at phone width in all three languages; check no third-party requests in the network tab.
