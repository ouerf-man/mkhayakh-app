# Brain widget and camera bar: real-device checklist (D-060, D-064)

Branch `claude/brain-widget-island-b2985a`. Spec: `docs/specs/2026-11-27-mood-live-activity-design.md`.

A simulator or emulator can't fire Screen Time or usage events, and the Dynamic Island only shows in the simulator for app-driven updates. So every step below needs a real phone running a dev or TestFlight build. Tick each step and write the date and device next to it.

## 0. Nothing built yet (2026-11-27)

What was checked on the Mac:
- `npm test`, `npm run typecheck`, `npm run lint` and `npm run test:swift` (Live Activity rules plus the MkCounters guard).
- The widget target and the app-side Live Activity Swift were typechecked with `swiftc` for iOS 16.4 (simulator SDK). The Expo module files were not checked, because ExpoModulesCore is needed.
- The Android API names were checked against the android-37 platform jar.

Simulator (2026-11-27, iPhone 17 Pro sim, iOS 26.3, dev build, mock usage 55 min / 30 min limit): prebuild and the Debug build succeed. The Live Activity starts on open and shows in the Dynamic Island (compact: face + «85 HP» in pink, over the limit), expanded (HP bar, «فات الحدّ», «تحدّث 6:35 PM») and on the Lock Screen (with iOS's own «Allow Live Activities?» prompt). Screenshots in `docs/qa/live-activity-screenshots/`. Fixed on the way: the time read backwards in the Arabic line, the first digit was cut by the island corner, and the over-limit HP was too light on the Lock Screen. Not seen in the simulator: the stale look, background refresh, the home-screen widget.

Not run yet: Gradle, `LiveNoteTest.kt`. The disk was under 15 GB free and two release builds were running. Do these first:
- [x] `npx expo prebuild --clean` (simulator, 2026-11-27). The `BrainWidget` target holds both the widget and `BrainLiveActivity`. Check the app's Info.plist has `NSSupportsLiveActivities`, `UIBackgroundModes` = `fetch`, and `BGTaskSchedulerPermittedIdentifiers` = `com.raedouerfelli.mkhayakh.live`. Check `MkLiveAppDelegate` is in `ExpoModulesProvider.swift`.
- [x] The iOS build compiles (Debug, simulator, 2026-11-27): the app, `BrainWidget` (WidgetKit + ActivityKit), and the `MkActivityReport` pod.
- [ ] `cd android && ./gradlew :usage-android:testDebugUnitTest` (runs `LiveNoteTest`) and the release build compile.
- [ ] The Android manifest has `POST_PROMOTED_NOTIFICATIONS` and `LiveDismissReceiver`, and no new launcher entries.

## 1. Brain widget (D-060)

- [ ] iOS: add the small home-screen widget and both lock-screen widgets. The mood, HP and «باقيلك n د» match the app.
- [ ] iOS: while you scroll TikTok, the widget changes mood when a band is crossed, without opening the app (MkCounters reload).
- [ ] iOS 16.x phone (if available): the widget shows. The lock-screen widgets need iOS 16+.
- [ ] Android: add the 2×2 widget. It follows HP while you scroll, and a tap opens the app.
- [ ] Midnight: the widget resets to a fresh day.
- [ ] The widget gallery name and description read right in darija, French and English (owner review).

## 2. iOS Live Activity (D-064)

Set a limit of 10 min, so 80 % = 8 min. Settings → «مخيّخ قدّام الكاميرا» is on (the default).

| # | Device | Step | Expected |
|---|---|---|---|
| 1 | iPhone 14 Pro or later | Scroll 5 min, open Mkhayakh | No Live Activity (under 80 %) |
| 2 | same | Scroll to 8+ min, open Mkhayakh | Live Activity starts: the island shows the face on the left and «HP» on the right; long press shows the expanded view with the HP bar, «باقيلك n د» and «تحدّث hh:mm» |
| 3 | same | Lock the phone | The Lock Screen view: face, HP, line, cream background |
| 4 | same | Scroll past the limit, open Mkhayakh | The line reads «فات الحدّ»; the HP is pink; the mood face changes |
| 5 | same | Leave it 30+ min without opening the app | Stale look: grey face, «–» instead of HP, «حلّ باش نحدّث» |
| 6 | same | Tap the activity | Mkhayakh opens; the activity updates (fresh time, colour back) |
| 7 | same | Leave the app in the background for a few hours | Note whether a background refresh updated it (the time changes without an open). Best effort: OK if it doesn't |
| 8 | same | Open the app after midnight | Yesterday's activity is gone. A new one starts only at ≥ 80 % of today |
| 9 | same | Turn the switch off in Mkhayakh settings | The activity ends at once and doesn't come back |
| 10 | same | iOS Settings → Mkhayakh → Live Activities off, then open at ≥ 80 % | Nothing shows, no crash |
| 11 | iPhone without island (SE, 11–14, 16e) | Repeat step 2 | Start banner, then the Lock Screen view only |
| 12 | iPhone on iOS 16.4–16.7 (iPhone 8/X if available) | Repeat steps 2–5 | Same as 11. No crash on 16.x |
| 13 | Paired Apple Watch (watchOS 11+) | During step 2 | The Smart Stack shows the activity (mirrored by iOS). Readable? |
| 14 | any | Switch the language to French and English | Lines and «Mis à jour»/«Updated» follow the language after the next app open |
| 15 | any | Pick a new limit while the activity runs (under 80 % of the new limit) | The activity ends |

## 3. Android guard notification and Live Update (D-064)

| # | Device | Step | Expected |
|---|---|---|---|
| 1 | Android ≤ 15 (API 24–35) | Limit 10 min, scroll 3 min | The guard notification shows the mood icon, «مخيّخ: n HP» and «باقيلك n د». No chip |
| 2 | same | Scroll past bands | The icon and text change within ~30 s (2 s near the limit) with the screen on |
| 3 | Android 14+ | Swipe the notification away | It doesn't come back today (still on the lock screen per Android rules). Back the next day |
| 4 | Pixel on Android 16 QPR1+ (API 36) | Scroll to 8 min | It becomes a Live Update: a status-bar chip with the mood icon and «2د», a progress bar with the mascot, at the top of the shade |
| 5 | same | Pass the limit | Chip «+n د», bar pink |
| 6 | same | Long press → turn off Live Updates for Mkhayakh | It falls back to the plain mood notification. No crash, no prompt |
| 7 | Samsung on One UI 8 | Step 4 | Note whether the Now Bar shows it (not promised) |
| 8 | any | Turn the switch off in Mkhayakh | The plain «Mkhayakh يراقب» notification within ~30 s |
| 9 | API 33+, notifications denied | Run the guard | No notification, blocking still works (D-050) |
| 10 | any | Midnight | A fresh day: the mood is happy again, no chip until 80 % |

## 4. Owner review

- [x] (owner, 2026-11-27, D-065) Darija (D-025): `live.title` «مخيّخ: {hp} HP», `live.stale` «حلّ باش نحدّث», `live.updated` «تحدّث», chips «{n}د» / «+{n}د», settings row «مخيّخ قدّام الكاميرا» and its two bodies. French and English too.
- [x] (owner, 2026-11-27, D-065) Android status-bar icons `identity/logo/notify-<mood>.svg` (preview `docs/qa/img/android-notify-moods.png`). At 24 dp the faces are small: check that the moods are readable in the real status bar.
- [ ] The island art: the 32 pt `island-<mood>` images (from `npm run widget:art`) are sharp in the compact view.
