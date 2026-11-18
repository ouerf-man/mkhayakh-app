# Terrace UI refresh · iOS simulator QA

2026-11-18 · iPhone 16 Pro, iOS 18.4 · 402 × 874 pt (1206 × 2622 px) · light system appearance. Screenshots are unmodified simulator output. The mood and history examples use local mock Screen Time data. Approval and scope are recorded in [D-036](../decisions.md#d-036--ui-refresh-sidi-bou-terrace-v3--critique-fixes-v2).

## Board comparison

| Screen | Observed | Simulator captures |
|---|---|---|
| Home | Day art is shared by happy and ok, dusk is used for tired, and the two dark moods each have their own night art and Tunis night controls. The mascot rests on the ledge. The HP meter fills from the right in darija. Over-limit usage shows a separate excess segment and a limit mark. The low-score game button has a ring and the capped state shows the mechmoum. | [Happy](ui-refresh-screenshots/home-happy.png) · [OK](ui-refresh-screenshots/home-ok.png) · [Tired](ui-refresh-screenshots/home-tired.png) · [Rotting](ui-refresh-screenshots/home-rotting.png) · [Yogurt](ui-refresh-screenshots/home-yogurt.png) |
| Onboarding | The welcome terrace, lock chip, short terrace strips, permission cards and seven jasmine buds match the v3 layouts. The mock flow reached baseline through permissions and app selection, then reached Home. | [Welcome](ui-refresh-screenshots/welcome.png) · [Permissions](ui-refresh-screenshots/permissions.png) · [Baseline](ui-refresh-screenshots/baseline.png) |
| Break | Terrace, hourglass, tip card and signed reward match the board. The iOS page sheet keeps the close control and swipe-to-dismiss gesture. The reward stays unavailable during the ten-second timer, swapping the tip restarts it, and confirming awards +3 HP. | [Ready](ui-refresh-screenshots/break.png) · [Waiting](ui-refresh-screenshots/break-timer.png) · [Claimed](ui-refresh-screenshots/break-claimed.png) |
| Game picker | The native sheet dims the actual Home terrace. The suggested game, four native previews and saved records are visible. | [Picker](ui-refresh-screenshots/picker.png) |
| Game result | Completed Quick Math rounds showed a new record, granted +5 HP and displayed daily healing in the mechmoum chip. | [Darija result](ui-refresh-screenshots/result.png) · [English result](ui-refresh-screenshots/en-result.png) |
| Stats | The v3 average sticker, trend and two sticker chips sit around the v2 calendar. The calendar gives HP the bigger type, with date in the corner and a border for today. | [Stats](ui-refresh-screenshots/stats.png) |
| Settings | Three inset groups show native tinted switches, limit stepper, group footers and the existing sources, language and feedback controls. | [Settings](ui-refresh-screenshots/settings.png) · [Lower rows](ui-refresh-screenshots/settings-lower.png) |

## Accessibility and localization

- [x] At the largest iOS Dynamic Type category, long text wraps and action groups stack. Home content and the game result are vertically scrollable. The calendar can scroll horizontally to display each column at a legible size. The Home score caps at 80 pt. [Home score](ui-refresh-screenshots/ar-large-home-score.png) · [Home actions](ui-refresh-screenshots/ar-large-home-bottom.png) · [Calendar](ui-refresh-screenshots/ar-large-stats-calendar.png) · [Calendar scrolled](ui-refresh-screenshots/ar-large-stats-calendar-scrolled.png) · [Settings](ui-refresh-screenshots/ar-large-settings.png) · [Baseline actions](ui-refresh-screenshots/ar-large-baseline-actions.png) · [Picker](ui-refresh-screenshots/ar-large-picker.png) · [Result actions](ui-refresh-screenshots/en-large-result-actions.png)
- [x] Selected French and English through the app's Settings and confirmed each restart. Reviewed the Home dashboard, onboarding flow, picker, break, Stats and Settings in both LTR languages. Long labels wrap and lower footers can be reached by scrolling. [French Home](ui-refresh-screenshots/fr-home.png) · [French picker](ui-refresh-screenshots/fr-picker.png) · [French settings](ui-refresh-screenshots/fr-settings-lower.png) · [English Home](ui-refresh-screenshots/en-home.png) · [English picker](ui-refresh-screenshots/en-picker.png) · [English settings](ui-refresh-screenshots/en-settings.png)
- [x] Enabled Reduce Motion in the simulator's iOS Settings and relaunched. Three mascot-region captures had identical pixels across idle time and a tap. The tap still changed the speech bubble. The Settings stepper moved the limit from 160 to 165 minutes and the live Home scene switched from tired to ok. The scene animation is configured for 250 ms with Reduce Motion and 500 ms at the standard setting. [Reduce Motion capture](ui-refresh-screenshots/motion-after.png) · [Tired before limit change](ui-refresh-screenshots/motion-scene-before.png) · [OK after limit change](ui-refresh-screenshots/motion-scene-after.png)
- [x] Checked RTL signed HP on the visible reward and progress labels, and checked all three locale formats in unit tests. A local Swift check verified new and previously persisted shield text. Live shield rendering and notification delivery remain real-device checks. The unsigned simulator reported Expo’s Keychain entitlement warning for push registration. [Launch checklist](launch-checklist.md)

## Follow-up: clipped text and denied Screen Time access

- [x] Rechecked Home, all onboarding screens, the app picker, Stats, Settings, Sources, break, game picker, and all four games in darija at standard and maximum iOS text sizes. Also ran a game to its result and claimed a break reward. Native Baloo line metrics restore Arabic marks that had been clipped even at standard size. At maximum size, the Settings and Stats headings fit without splitting words. [Before, cropped from simulator](ui-refresh-screenshots/title-clipping-before.png) · [After, cropped from simulator](ui-refresh-screenshots/title-clipping-after.png)
- [x] Forced denied Screen Time access in the simulator. Home provides a recovery button and hides the unknown usage score. A denied request shows why access is needed and offers Retry and Open Settings at standard and maximum text size. Open Settings reached iOS Settings. The onboarding regression verifies the accessibility announcement, Settings handoff, and continuing to the picker after a successful retry. The real iPhone denial and re-grant remain device checks.
- The temporary blue Expo refresh banner could also obscure the top of text during development. The final visual checks used a Metro session without live refresh.

## Validation

- [x] `npm test` (51 suites, 353 tests), `npm run typecheck` and `npm run lint`.
- [x] Native arm64 Debug simulator build, including the ShieldConfiguration extension.
- [x] Regenerated the UI artwork and compared the outputs byte for byte. The JS bundle references the exported assets.
