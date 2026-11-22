# Android with iOS parity — design

Date: 2026-11-21 · Status: approved by the owner in chat (D-050), not built yet · Asked by the owner: "add the modules necessary for android to work, we will send it for review asap", "feature parity with ios", "safest option with not heavy on the phone", "make sure you don't do regression for ios"

## Goal

The Android app does what the iOS app does, on real data: track TikTok / Instagram (or any picked apps), turn it into Brain HP, send the 50 / 80 / 100 % and evening notifications, and block the picked apps at the daily limit with the same block screen, «نرجع» and extra-time buttons (D-038, D-043, D-046). Then ship it to Google Play review.

Today Android only runs in development on `MockUsageSource` (`src/platform/index.ts`).

## What Android allows

- `UsageStatsManager` (special access "Usage access", granted by the user in Settings) gives the app-in-front events per app: exact minutes, sessions and opens. Detailed events are kept about 7–10 days.
- Android has no broadcast for "the user switched apps". Without Accessibility, the only way to block promptly is a **foreground service** that reads recent usage events and opens our own screen over the blocked app.
- Opening an activity from the background needs the "Display over other apps" access (`SYSTEM_ALERT_WINDOW`); with it, Android allows the service to start our block screen.
- A foreground service on Android 14+ needs a type. Ours is `specialUse` (no other type fits), which Play Console asks to justify in a declaration (text + short video).

### Approaches considered

| | How | Review risk | Phone load | Chosen |
|---|---|---|---|---|
| A | Foreground service + usage events + our block screen | Low: one `specialUse` declaration | Light with adaptive checks (below) | **Yes** |
| B | AccessibilityService | High: strict Accessibility API review, frequent rejections | Lightest | No |
| C | Periodic checks every 15 min, no service | Lowest | Lightest | No: blocks up to 15 min late, not parity |

The owner asked for "safest option with not heavy on the phone": A with adaptive checks.

## Design

### Parts

| Part | Where | Job |
|---|---|---|
| `usage-android` Expo module (Kotlin) | `modules/usage-android/` (`expo-module.config.json` platforms: `["android"]`) | Permission status + settings intents, launcher-app list with icons, usage events for a day, plan storage, start/stop of the service, shield-tap reads |
| `GuardService` | same module | Foreground service: today's counters, threshold notifications, evening message, block screen, extra-time timers, midnight reset |
| `BlockActivity` | same module | Native block screen drawn from the stored plan: mascot art (`shield-*.png`, same files as iOS), title, subtitle, «نرجع» and extra-time buttons; records taps per day |
| `BootReceiver` | same module | Starts the service again after a reboot or an app update (`BOOT_COMPLETED`, `MY_PACKAGE_REPLACED`) |
| `AndroidUsageSource` | `src/platform/android/AndroidUsageSource.ts` | Implements `UsageSource` |
| `AndroidAppPicker` | `src/platform/android/AndroidAppPicker.tsx` | RN list of launcher apps with icon and checkbox; TikTok (`com.zhiliaoapp.musically`, `com.ss.android.ugc.trill`) and Instagram (`com.instagram.android`) pre-checked when installed |
| `AndroidAppUsageView` | `src/platform/android/AndroidAppUsageView.tsx` | Home card «اليوم حسب التطبيق» drawn in RN from `minutesByApp` (Android gives the real numbers to JS, unlike iOS) |
| Plan builder | `src/platform/android/plan.ts` | Pure TypeScript: `InterventionPlan` → the JSON the service runs (thresholds, notification texts, every block-screen version, extra minutes). Reuses the shared rules in `src/core/limit` |

The module's own `AndroidManifest.xml` declares the service, the activity, the receiver, the permissions and a `<queries>` entry for launcher apps (MAIN / LAUNCHER intent), so no `QUERY_ALL_PACKAGES` and no edit of the generated `android/` folder.

Permissions: `PACKAGE_USAGE_STATS`, `SYSTEM_ALERT_WINDOW`, `POST_NOTIFICATIONS`, `FOREGROUND_SERVICE`, `FOREGROUND_SERVICE_SPECIAL_USE`, `RECEIVE_BOOT_COMPLETED`. No internet use is added (no backend, AGENTS.md).

### Flows

1. **Onboarding permissions.** On Android the permissions screen shows a 2-step checklist instead of iOS's one system dialog: Usage access and Display over other apps (each opens its system page). Status is read again when the app comes back to the front; each done row shows a check, and the main button opens the next missing one. Notifications stay optional like on iOS (D-019): they are asked right after picking apps, with the normal Android 13+ dialog. `requestAuthorization()` resolves `granted` only when both grants are on; it never opens Settings (refresh also calls it). `authorizationStatus()` is `granted`, `denied` once asked, else `notDetermined`. Revoked later → the existing recovery card on home.
2. **Picking apps.** `/pick-apps` renders `AndroidAppPicker`; the picked package names are stored natively. `hasPickedApps()` is true with at least one.
3. **Reading usage.** `getUsage(date)` asks the module for that day's foreground events of the picked apps and computes in TypeScript: `totalMinutes`, `minutesByApp` (keyed by app label), `nightMinutes` (23:00–05:00, same windows as iOS), `longestSessionMin`, `opens`. The last two are the Android-only score fields already in `src/core/score/score.ts`. A day with no events but monitoring on is 0 minutes; a day before onboarding or past the event history is `null` (sync keeps the stored record).
4. **Applying the plan.** `applyPlan()` builds the plan JSON, stores it natively and starts or updates `GuardService`. The service runs only from the stored plan, so it works with the app closed, like the iOS extensions read the App Group.
5. **Guarding.** Screen off → the service sleeps (screen on/off broadcasts). Screen on and under the limit → it reads the last events every 30 s; within 2 minutes of the limit or past it → every 2 s. Each read covers only the time since the last one. Notifications at 50 / 80 / 100 % follow the same texts and once-per-day rule as iOS. Past the limit with a picked app in front → `BlockActivity` opens.
6. **Block screen.** Same versions as iOS (`setup.ts` shields): «نرجع» sends the user to the home screen and pays +2 HP once per block (D-043); extra time unblocks for the D-046 length, then the next version blocks again with one extra less; after the last, only the dearer 5-minute extra (−10 HP). Taps are stored per day and read back by `getShieldTaps(date)`.
7. **Midnight.** The service unblocks, resets today's counters and keeps the plan.
8. **Evening.** The 21:00 message is sent by the service (a timer inside it, no exact-alarm permission; a few minutes late is fine).
9. **Ongoing notification.** The foreground service shows a quiet, low-importance notification (new copy) that opens the app.

### Errors

- A permission is turned off: the service stops blocking, the app shows the recovery card, no crash.
- The service is killed by a phone maker's battery saver: it starts again on boot and every time the app opens; Settings shows a battery tip (copy) on Xiaomi, Oppo, Realme, Vivo, Huawei and Samsung, with a button to the app's battery settings. We do not request `REQUEST_IGNORE_BATTERY_OPTIMIZATIONS` (Play limits it).
- A picked app is uninstalled: it is dropped from the picked list and the plan.

## No iOS regression

Hard rules for every task:

- No edits in `src/platform/ios/`, `targets/`, `modules/activity-report/`, `plugins/withExtensionBuildNumbers.js` or the `ios` block of `app.json`.
- The new module is Android-only (`platforms: ["android"]`), so iOS never compiles or links it.
- Shared code changes are additive: `src/platform/index.ts` gains an Android branch; the permissions screen chooses the Android checklist only when `Platform.OS === 'android'` and keeps the iOS path unchanged. If Android needs a pure function now in `src/platform/ios/setup.ts`, it is moved to `src/core` with the iOS tests passing unchanged (the move is the only allowed change to that file, and only if needed).
- `npm test`, `npm run typecheck` and `npm run lint` pass before every commit.
- Before the first task and after the last: `npx expo prebuild --platform ios --no-install` output compared (Info.plist, entitlements, `project.pbxproj` targets) must be identical; an iOS simulator build runs onboarding → home → the daily puzzle.

## Copy

New strings in `src/core/copy` (ar-TN, fr, en): the 3 permission steps and their buttons, the service notification, the battery tip, the Android picker hint. The agent drafts the darija following D-025; the owner approves the words before release.

## Play release

- Release build: `.aab`, `targetSdk` as set by Expo SDK 58, version 1.0.1 / versionCode 1. Play App Signing; the owner creates and keeps the upload key (no secret in the repo).
- Listing in `store/google-play/<ar|fr|en>/`: title, short and full description, 1024 × 500 feature graphic from `identity/`, phone screenshots from the emulator.
- Data safety: no data collected or shared.
- Declarations: foreground service `specialUse` (agent drafts the text; the owner records the short video showing the block screen); usage access is explained in the listing and onboarding.
- Owner only: Play Console steps. A personal account created after November 2023 must run a closed test with at least 12 testers for 14 days in a row before production review.

## Tests

- Jest: `AndroidUsageSource` with a fake native module (events → minutes, night split across midnight, sessions, opens, null vs zero days, shield taps); `plan.ts` (thresholds, block versions, extra lengths match iOS); `AndroidAppPicker` (pre-checks, empty list); permissions checklist states; Android branch of `createUsageSource`.
- Kotlin stays thin (reads, stores, timers, drawing); its behavior is checked on the emulator with `docs/qa/android-checklist.md` (permissions, picker, minutes vs Android Digital Wellbeing, 50/80/100 %, block, «نرجع», extra time, last extra, midnight, reboot, revoked permission, battery).

## Not in scope

- Accessibility service, Reels-only tracking, the "fake call" (roadmap "Later").
- Android home-screen widget.
- Tablets and foldables layout work.
