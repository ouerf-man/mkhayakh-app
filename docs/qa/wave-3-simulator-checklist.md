# Wave 3 simulator checklist

Status: simulator release preparation complete, 2026-11-06 (D-035). Tasks 1–12 are prepared locally; publishing remains the owner-only Task 9.5. Accessibility Inspector remains an explicit launch gate under D-032. This is not a release or real-device sign-off.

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

## Final release-preparation verification

- [x] Fresh install preselection in Arabic, French and English.
- [x] Full language/reload and RTL/LTR screen matrix.
- [x] Shield and notification plan output in all three languages (unit verification; actual Screen Time awaits a paid team/iPhone).
- [x] D-031 permission, selection, storage, reinstall and asynchronous-failure regressions and simulator recovery.
- [x] Site and store checks, reproducible brand export and final visual checks.
- [x] Owner French/English copy review.
- [x] Launch checklist, with all paid-team/device/publishing steps left open.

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

## Final simulator and recovery evidence (Task 12)

- [x] Clean reinstall in each **actual simulator OS language**: French, English and Arabic. Preselected Français/English/تونسي, then continued to the matching welcome/direction. Evidence pairs: [French choice](wave-3-screenshots/fresh-fr-language.png), [welcome](wave-3-screenshots/fresh-fr-welcome.png); [English choice](wave-3-screenshots/fresh-en-language.png), [welcome](wave-3-screenshots/fresh-en-welcome.png); [Arabic choice](wave-3-screenshots/fresh-ar-language.png), [welcome](wave-3-screenshots/fresh-ar-welcome.png). Matching `.txt` files contain the accessibility trees. Settings’ language ordering was changed through the simulator UI; no preference files were edited.
- [x] Completed fresh darija onboarding through permission/mock picking/baseline/Home. Settings language/restart checks from Tasks 5, 7 and 11 retain onboarding and flip direction without a loop; the full three-language route matrix above covers every game/result/break/source/onboarding route. Native store captures additionally show normal-size Home, Stats, healing, a played game and welcome in each language.
- [x] Unit `localizedPlan.test.ts` checks shield titles/facts/buttons and every scheduled notification payload against the chosen dictionary in ar/fr/en. The test correctly accepts the appropriate tone variant, including the existing roast-at-100% rule; no tone rule changed. Real notification/shield delivery remains a phone gate.
- [x] No Instagram app installed: follow opens `instagram.com/ouerfelli_raed`; feedback opens the correct DM path and redirects to Instagram login. No login or message sent. Sources opens Oxford’s exact permanent 2024 URL. Evidence: [profile URL](wave-3-screenshots/follow-browser-url.png), [DM redirect](wave-3-screenshots/feedback-browser-url.png), [source URL](wave-3-screenshots/source-browser-url.png), matching trees. Unit tests cover all fact URLs and rejected-link alerts.
- [x] Current French/English app, marketing and listing wording accepted by the owner in chat: “Keep the current wording” (2026-11-06). Copy key/placeholder parity remains checked.

| Case | Verified behavior | Evidence / limits |
|---|---|---|
| Screen Time denied/revoked | Banner + re-grant action; unknown usage does not display an invented 100 HP. Existing users can close the permission screen. | [native denied fixture](wave-3-screenshots/recovery-denied.png), [retry](wave-3-screenshots/recovery-denied-retry.png), state/screen regressions. Actual Apple prompt/re-grant remains a phone gate. |
| Re-grant for an existing user | Picker returns Home; never calls baseline completion or resets onboarding date/limit. | Failing-then-passing onboarding/picker regressions; native denial/cancel round trip. |
| Missing or empty app selection | Repick action; no fabricated zero-use record. Native picker restores the saved token; empty/cancelled changes do not overwrite it; persistence failures show an error. | [native missing fixture](wave-3-screenshots/recovery-missing-apps.png), repick/cancel tree, `iosAppPicker.test.tsx`, `iosUsageSource.test.ts`. Opaque token validity after tracked-app reinstall is unproven on simulator. |
| Notification denied/revoked | Denial continues onboarding with app notifications off. Settings reads OS status on entry/foreground without prompting, and offers Settings when enabling is denied; provisional permission stays usable. | Permission/settings/picker unit tests. Mock simulator flow intentionally skips OS prompts; actual delivery/block independence is a phone gate. |
| API rejection / overlapping refreshes | Ready error + Retry; no unhandled rejection or stuck loading. Superseded reads cannot overwrite revocation, save stale records or initiate a stale plan; operations already handed to Apple remain part of the device gates. | [native API-failure fixture](wave-3-screenshots/recovery-api-failure.png), retry tree, state regressions; restoring the mock API passes recovery tests. |
| Missing/damaged local data | Selectively skip bad day records; default damaged setting fields; preserve healthy history/preferences; reject invalid dates, counts, usage and personal bests. Storage write failures do not grant healing or records. | History/sync/state regressions. Clean simulator reinstall resets local onboarding as expected. App Group survival/restore behavior on the phone remains open. |
| Midnight / changed clock | Clear yesterday from today on access loss; refresh when the local day rolls over even with Home open; reset visible daily healing on a failed new-day refresh; future-dated records cannot prevent today’s sync. | Failing-then-passing state/sync regressions with controlled local clock. Physical midnight/background counting remains a wave 2 gate. |
| Language reload/storage failure | Guard prevents a loop; a rejected reload preserves the saved choice, restores current-session copy/direction and asks for close/reopen. A failed save leaves active language unchanged. | Language regressions. Normal native ar/fr/en reloads **did not need** the fallback; the error fallback was exercised by unit simulation only. |

Recovery screenshots use explicit `denied`, `missing` and `failure` fixtures in a dev-only simulator session; they do not claim real Apple permission/token behavior. Fixtures use isolated memory, their usage/history never writes the normal MMKV store or uses a release fixture. Language choice still uses the normal language key as designed. The normal development source is restored after QA. All native QA used only the disposable iPhone 16 Pro Max; the user’s default simulator was not reset.

- [x] Site/store validation and brand regeneration pass; brand-export test verifies byte-for-byte reproducibility. Source screenshots and image reviews are retained with the project.
- [x] [Launch checklist](launch-checklist.md) contains all seven launch steps plus Inspector, real-device reinstall/token and public-publishing gates, **all unticked**. Wave 2 device work remains open. No repo creation, push, publishing, upload or submission performed.

Final run (2026-11-06): **50 suites / 347 tests PASS**, `npm run typecheck` PASS, `npm run lint` PASS, `npm run site:check` PASS, `npm run store:check` PASS. `npm run store:logo` regenerated the canonical assets with no differences. Normal development source restored, capture flags absent and status-bar override cleared; [final Home accessibility tree](wave-3-screenshots/restored-normal-home.txt).
