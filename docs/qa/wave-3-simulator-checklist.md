# Wave 3 simulator checklist

Status: in progress. Tasks 1–6 are committed; Task 7 simulator checks are complete under D-032. This is not a release or real-device sign-off.

## Language boot and settings

- [x] French fresh install uses French/LTR and the onboarding language choice. Native simulator build: 0 errors, 3 warnings. The native RTL override must be absent so the saved app choice controls direction (Task 3).
- [x] French onboarding: language → welcome → permissions → mock app picking → baseline → home (Task 5).
- [x] Settings offers all three languages, followed by a separate restart confirmation. Cancel keeps French; confirm French → English → darija changes LTR/RTL, retains onboarding, and does not loop (Task 5). No close-and-reopen fallback was needed.
- [x] Feedback/follow URL calls and rejected-link recovery have component coverage. Reference data has one entry per fact; sources render findings and open the expected URL (Task 6).

## Accessibility work (Task 7)

- [x] All eight specified contrast pairs pass ≥4.5:1 without changing brand colors.
- [x] Home mascot reads translated mood + actual HP; tapping retains the existing hint/bubble behavior. Regression failed before the change and passes afterwards.
- [x] HP number caps at 1.25× (80 pt).
- [x] Replaced fixed action-button heights with minimum heights and padding so enlarged labels can wrap.
- [x] Full-screen flows use a scrollable body and growing content so large labels can extend past the viewport. Regression failed before the change and passes afterwards.
- [x] Home usage, healing and HP rows stack at large sizes; speech text moves below the scene to avoid covering the mascot. Jasmine/scene art is hidden from accessibility. [Darija home at accessibility text size](wave-3-screenshots/ar-home-large.png).
- [x] Calendar days expose a translated date + HP (or no-data label), with an expanding grid and horizontal scrolling instead of clipping enlarged numbers.
- [x] Stats selectors meet 44 pt; settings rows stack, game picker cards expand to full width, game answer buttons and quit controls grow with labels, and results/breaks can scroll.
- [x] Visited every route in darija, French and English at maximum preferred text size: home, stats, settings, language, welcome, permissions, baseline, mock pick-apps, healing picker, all four games, result, break and sources. Controls below the viewport were focused and activated through the simulator accessibility tree, which scrolls them into view. Temporary development routing to revisit onboarding and a scroll-size probe were removed; normal routing is restored.
- [ ] **Launch gate (D-032):** complete Xcode Accessibility Inspector audit. Owner manually clicked Run Audit; the pane remained blank. Restarted Inspector and reselected the process, then repeated on iOS 26.3 and iOS 18.4, with the same blank result. Inspector opens and lists Simulator → Mkhayakh, but Run Audit/Options leave a blank results pane; coordinate input on its dialog returns `noWindowsAvailable`, and its slider's AX value change does not persist to iOS. Simulator's Features → Increase Preferred Text Size does change real app rendering. Do not interpret the blank pane as a clean audit.

- [x] Fixed repeated weekday initials as React keys (French M/M and English T/T, S/S); regressions failed before the index-key fix. Weekday accessibility labels use full localized names; date cells are text with date + HP labels.
- [x] Static mascots are images without disabled-button traits (regression failed first); tappable mascots retain button role. Close/stepper glyphs keep icon size while their translated labels remain available.
- [x] Suggested game badges join normal layout at large text sizes; app usage labels wrap within the card; permissions step badges grow with type size; switches have an expanded hit area and all app-owned tap targets meet 44 pt.
- [x] All stored viewport screenshots were visually reviewed in contact sheets. iOS system grip/dismiss labels follow the simulator's French OS locale; app-owned labels follow the selected language. Store screenshots will use normal type size and clean native captures.

### Route evidence

JPEGs are unmodified window captures; the matching `.txt` files contain accessibility trees. These show scrollable viewports, so lower content may be outside the current image.

| Screen | Darija | French | English |
|---|---|---|---|
| Home | [view](wave-3-screenshots/ar-home-max.jpg) | [view](wave-3-screenshots/fr-home-max.jpg) | [view](wave-3-screenshots/en-home-max.jpg) |
| Stats | [view](wave-3-screenshots/ar-stats-max.jpg) | [view](wave-3-screenshots/fr-stats-max.jpg) | [view](wave-3-screenshots/en-stats-max.jpg) |
| Settings | [view](wave-3-screenshots/ar-settings-max.jpg) | [view](wave-3-screenshots/fr-settings-max.jpg) | [view](wave-3-screenshots/en-settings-max.jpg) |
| Language | [view](wave-3-screenshots/ar-language-max.jpg) | [view](wave-3-screenshots/fr-language-max.jpg) | [view](wave-3-screenshots/en-language-max.jpg) |
| Welcome | [view](wave-3-screenshots/ar-welcome-max.jpg) | [view](wave-3-screenshots/fr-welcome-max.jpg) | [view](wave-3-screenshots/en-welcome-max.jpg) |
| Permissions | [view](wave-3-screenshots/ar-permissions-max.jpg) | [view](wave-3-screenshots/fr-permissions-max.jpg) | [view](wave-3-screenshots/en-permissions-max.jpg) |
| Baseline | [view](wave-3-screenshots/ar-baseline-max.jpg) | [view](wave-3-screenshots/fr-baseline-max.jpg) | [view](wave-3-screenshots/en-baseline-max.jpg) |
| App picking (mock) | [view](wave-3-screenshots/ar-picker-max.jpg) | [view](wave-3-screenshots/fr-picker-max.jpg) | [view](wave-3-screenshots/en-picker-max.jpg) |
| Healing picker | [view](wave-3-screenshots/ar-heal-max.jpg) | [view](wave-3-screenshots/fr-heal-max.jpg) | [view](wave-3-screenshots/en-heal-max.jpg) |
| Focus | [view](wave-3-screenshots/ar-focus-max.jpg) | [view](wave-3-screenshots/fr-focus-max.jpg) | [view](wave-3-screenshots/en-focus-max.jpg) |
| Math | [view](wave-3-screenshots/ar-math-max.jpg) | [view](wave-3-screenshots/fr-math-max.jpg) | [view](wave-3-screenshots/en-math-max.jpg) |
| Memory | [view](wave-3-screenshots/ar-memory-max.jpg) | [view](wave-3-screenshots/fr-memory-max.jpg) | [view](wave-3-screenshots/en-memory-max.jpg) |
| Odd one out | [view](wave-3-screenshots/ar-odd-max.jpg) | [view](wave-3-screenshots/fr-odd-max.jpg) | [view](wave-3-screenshots/en-odd-max.jpg) |
| Game result | [view](wave-3-screenshots/ar-result-max.jpg) | [view](wave-3-screenshots/fr-result-max.jpg) | [view](wave-3-screenshots/en-result-max.jpg) |
| Break | [view](wave-3-screenshots/ar-break-max.jpg) | [view](wave-3-screenshots/fr-break-max.jpg) | [view](wave-3-screenshots/en-break-max.jpg) |
| Sources | [view](wave-3-screenshots/ar-sources-max.jpg) | [view](wave-3-screenshots/fr-sources-max.jpg) | [view](wave-3-screenshots/en-sources-max.jpg) |

- [x] Task 8: master icon and glyph exports are reproducible; store icon is RGB without alpha. App config now uses the generated icon instead of Expo’s template.
- [x] Task 11 native rebuild: installed master brain icon visually verified in iOS Spotlight; [native evidence](wave-3-screenshots/installed-brand-icon.png). Build succeeded with 0 errors and 3 warnings.

## Remaining release preparation

- [ ] Fresh install preselection in Arabic, French and English.
- [ ] Full language/reload and RTL/LTR screen matrix.
- [ ] Shield and notification plan output in all three languages (unit verification; actual Screen Time awaits a paid team/iPhone).
- [ ] D-031 permission, selection, storage, reinstall and asynchronous-failure regressions and simulator recovery.
- [ ] Site and store checks, reproducible brand export and final visual checks.
- [ ] Owner French/English copy review.
- [ ] Launch checklist, with all paid-team/device/publishing steps left open.

## Public pages (Task 9)

- [x] Nine static pages: darija RTL, French/English LTR; header/footer language links preserve the route, including under a GitHub Pages project prefix. All fonts and automatic resources are local; no JavaScript.
- [x] Safari Responsive Design Mode at 375 × 812: all nine pages load and wrap without horizontal overflow. Reviewed every screenshot. Evidence: `wave-3-screenshots/site-{ar,fr,en}-{home,privacy,support}.{jpg,txt}`.
- [x] Safari Web Inspector Network: one domain (`127.0.0.1`), zero redirects, including the font loads after reload; navigated all language/page combinations. Evidence: [network](wave-3-screenshots/site-network.jpg), [tree](wave-3-screenshots/site-network.txt), [subsequent navigation](wave-3-screenshots/site-network-all-pages.txt).
- [x] Checker tests failed before implementation, fixture checks passed before pages existed, then all 11 checks passed. Rejects wrong language/direction, scripts/trackers, remote automatic resources, missing HTML/CSS assets, donations on privacy/support and em dashes.
- [x] D-033: owner has no Ba9chich URL; the entire donation section is omitted in all three languages. App Store button remains commented out until launch.
- [ ] Publishing: separate public repo and Pages require owner approval (D-028); no repo created, push or publishing performed.

Task 9 validation: 45 suites / 281 tests passed; typecheck, lint and site check passed. Publishing remains unticked.

## Store metadata (Task 10)

- [x] Three localized listings, English review walkthrough, category/URL metadata and privacy-answer rationale prepared locally.
- [x] D-034: truthful age questionnaire (wellness topics present; Apple assigns final rating) and approved public email on all support pages. Privacy pages explain voluntary support correspondence.
- [x] Test-first metadata checker covers missing/empty/duplicate fields, all field limits, Unicode code points and the UTF-8 keyword byte limit; mailto contact regression failed before the site-checker correction.
- [x] 46 suites / 295 tests, typecheck, lint, site and store checks all pass. No App Store Connect entries or submissions made.

## Store images (Task 11)

- [x] Three text-free backgrounds generated with the built-in image tool. Originals, dimensions, prompts, date and model-availability note recorded in `store/source/prompts.md`.
- [x] 15 unmodified 1320 × 2868 simulator captures: five states per language, actual HP calculations from raw mock usage. The capture fixture is isolated in memory and refused in release/on real iPhones (regressions failed before implementation). See `store/source/captures/README.md` for reproduction.
- [x] 15 RGB App Store screenshots, 6 social exports, 3 Open Graph images plus site copies and 1 future Android feature graphic composed with local fonts and master artwork. All titles are in the copy files and ≤30 code points.
- [x] Every export visually reviewed: joined Arabic, correct direction, readable text and no clipping. Review caught five development-refresh banners; retook those outside Metro’s watched folder and verified all replacements before recomposing. No screenshot UI was repainted or generated.
- [x] Exact dimensions, PNG signature and screenshot RGB/no-alpha validation covered by failing-then-passing tests. Background generation has no size parameter; the plan now distinguishes raw outputs from exact composed sizes.

Task 11 validation: 48 suites / 304 tests pass; typecheck, lint, site and store checks pass. Full final image review complete after clean retakes.
