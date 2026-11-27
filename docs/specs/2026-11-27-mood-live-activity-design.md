# مخيّخ in the camera bar — design

- Date: 2026-11-27 · Status: **approved by the owner in chat (2026-11-27), D-064**
- Builds on: D-001 (no backend), D-004 (`UsageSource`, platform code behind interfaces), D-050 (Android guard service and its ongoing notification), D-056 (iOS 16.4 minimum), D-060 (brain widget and its minutes→HP table), D-025 (darija words).
- Facts checked on 2026-11-27 against Apple's ActivityKit docs and HIG «Live Activities», Apple forum threads 761577 and 735382, Android's «Live Updates» guide, and the androidx core release notes. Sources at the end.

## Goal

When مخيّخ's mood changes, show it next to the camera: in the Dynamic Island on iPhones that have one, on the Lock Screen on other iPhones, and in the status bar on Android. Every OS version the app supports gets a defined behaviour, even if that behaviour is "nothing".

## What the platforms allow

### iOS (Live Activities, ActivityKit)

- **Live Activities exist from iOS 16.1**, so they work on every iOS version we support (16.4+, D-056). The `ActivityContent` and `staleDate` API we need is from 16.2.
- **Dynamic Island**: iPhone 14 Pro/Pro Max, all iPhone 15, iPhone 16/16 Plus/16 Pro/16 Pro Max, iPhone 17/17 Pro/17 Pro Max, and iPhone Air. These have **no Dynamic Island**: iPhone 8, X, XR, XS, 11, 12, 13, 14/14 Plus, SE 2/3, 16e, and probably 17e (notch). Those show only the Lock Screen view, plus a banner when the activity starts.
- **Start**: only while the app is in the foreground. Push-to-start (iOS 17.2) needs a server, and we have none (D-001).
- **Update/end**: the app can do this from the background too, but **not the DeviceActivityMonitor extension**. Extensions don't see the app's activities (`Activity.activities` comes back empty there), and Apple DTS's answer for that case is "use `staleDate` or push" (thread 761577). So the brain in the island can only change when **our app process runs**: on an app open, on a background refresh (iOS decides when; often hours apart, sometimes never), or from a button in the activity (`LiveActivityIntent`, iOS 17+, runs in the app process).
- **Self-updating parts without an update**: `Text(timerInterval:)` counts down by the wall clock, and `staleDate` switches the view to a "stale" look at a set time. Our minutes left only drop while TikTok/Instagram is open, so a wall-clock countdown would be wrong. We use only `staleDate`.
- **Limits**: 8 h in the island, then up to 4 h more on the Lock Screen (12 h at most). At most 4 KB of data. Images must not be larger than the presentation (compact view about 36 pt high). Users can turn Live Activities off per app in Settings (`areActivitiesEnabled`). Activities also mirror on their own to the Apple Watch Smart Stack (watchOS 11+), CarPlay and the Mac menu bar.
- **Review**: the HIG says Live Activities are for "tasks and events that have a defined beginning and end", with no ads and few alerts. Guideline 4.5.3 bans spam through them. An all-day "your brain" display is ambient and could be questioned. A bounded window ("the last stretch before your limit, until midnight") is easier to defend.

### Android

- **Android 16 QPR1+ (API 36, from September 2025 on Pixel)**: "Live Updates", also called promoted ongoing notifications. They show as a **status-bar chip** (the small icon plus up to ~7 characters from `setShortCriticalText`), at the top of the shade, and on the lock screen. Requirements: the `POST_PROMOTED_NOTIFICATIONS` permission (normal, granted at install), `setRequestPromotedOngoing(true)`, ongoing, a content title, and a standard, BigText or `ProgressStyle` notification. Not allowed: custom views, colorized notifications, or `IMPORTANCE_MIN`. Google's rule is "ongoing, user-initiated, time-sensitive", and ambient information is not allowed. The user can demote it, and `canPostPromotedNotifications()` says whether it is promoted. Samsung's Now Bar (One UI 8) reads the same API but in practice shows only allow-listed apps, so we don't count on it.
- **API 24–35**: no chip for normal apps. Our guard service already keeps an ongoing notification (D-050). On Android 14+ the user can swipe it away; it stays on the lock screen. The small icon can change on each re-post (white on transparent, tinted by the system).
- **OEM features** (Xiaomi HyperOS focus notifications, Oppo/OnePlus Live Alerts, Honor): private APIs or allow-lists. Not used.

## Proposal

### iOS: «مخيّخ ملاوح» Live Activity — the last stretch before the limit

**When it starts.** The app starts it on an app open when **all** of these hold:
1. A limit is set, the switch in settings is on, and Live Activities are allowed (`areActivitiesEnabled`).
2. Today's tracked minutes are at **≥ 80 % of the limit**, or today is already over it.
3. No activity is running yet today.

80 % is the moment the existing 80 % alert already fires («قربت توصل للحدّ») and the moment the user is most likely to open the app. Bounding it to the end of the day keeps it a task with an end («the rest of today»), not an ambient display.

**When it ends.** On the first app run after midnight (an open or a background refresh), when the user turns the switch off, when a new limit puts today under 80 % again, or when iOS ends it (8 h / 12 h caps). The app can't run at midnight itself, so `staleDate` is capped at midnight: from then until the next app run it shows the stale look, never yesterday's number as if fresh.

**What it shows.** The data is the same minutes→HP table as the widget. The state holds `hp`, `mood`, `minutesLeft` (negative when over), `updatedAt` and the texts.
- **Compact (island, two sides):** leading: مخيّخ's face in today's mood (the widget art, 36 pt). Trailing: `72` + `HP` small; red-pink when over.
- **Minimal (island shared with another app):** the mood face alone.
- **Expanded (long press):** the face (large) and HP with an HP bar, plus the line «باقيلك 12 د» or «فات الحدّ». Bottom: «تحدّث {time}» (the time it was last updated, `Text(date, style: .time)`).
- **Lock Screen and banner (every iPhone, and the watch):** the same as expanded, on the widget's cream background.
- **Stale (`staleDate` = last update + 30 min):** no update for 30 min means the number may be old. The face and HP turn grey and the line becomes «حلّ باش نحدّث». It never shows an old number as if it were fresh.
- **Tap:** opens the app (`mkhayakh://`), which refreshes and updates the activity.

**How it updates (no backend).**
- On every app refresh (`afterRefresh`, already called after each open and sync), the app recomputes the state and calls `update` only if HP, mood or the minutes line changed. The home widget is published at the same moment from the same payload.
- **Background refresh (`BGAppRefreshTask`, best effort)**: when iOS wakes the app, it reads `mk.min.<today>` from the App Group, looks up the HP in the table, and updates the activity. No promise on timing; `staleDate` covers the gaps.
- **Not done:** updates from the monitor extension (not possible), a wall-clock countdown (wrong for tracked time), and push (needs a server).

### Android: the guard notification becomes مخيّخ's face

The guard service (D-050) already runs while tracking and already keeps an ongoing notification. It already wakes every 30 s (every 2 s near the limit) with the screen on, so on Android the mood is **live**.

| Android | What the user sees |
|---|---|
| **API 36+ (16 QPR1+), at ≥ 80 % of the limit or over** | A **Live Update**: a promoted `ProgressStyle` notification (progress = minutes used out of the limit, capped at the limit). Chip: the mood face as the small icon + short text `12د` (minutes left) or `+5د` when over (≤ 7 characters). Title «مخيّخ: 72 HP», text «باقيلك 12 د» / «فات الحدّ». |
| **API 36+, under 80 %** | The plain guard notification, with the mood face icon and «مخيّخ: 92 HP · باقيلك 40 د». Not promoted, because Google's rule is time-sensitive only. |
| **API 36+, user demoted it or turned it off** | The plain guard notification as above. We never ask again. |
| **API 26–35** | The plain guard notification with the mood icon and the HP/minutes line, on the existing low-importance channel. No chip. |
| **API 24–25** | Same (no channels; Notification.Builder without a channel). |
| **Notifications denied (API 33+)** | Nothing is shown. The service still runs (D-050 already handles this). |
| **User swiped it away (API 34+)** | We stop changing it for the rest of the day, so we don't re-post a dismissed notification. It comes back the next day or when the service restarts. |

The notification is re-posted only when what it shows changes: the mood band, the HP, or the minutes line. That is the same rule as `BrainWidget.update`, so at most once a minute, and only with the screen on.

### Every version gets a defined behaviour

| Platform / version | Behaviour |
|---|---|
| iOS 16.4–16.x, iPhone 14 Pro / 14 Pro Max (island) | Live Activity in the island + Lock Screen, updated on open and background refresh |
| iOS 16.4–16.x, any other iPhone | Lock Screen view + start banner only |
| iOS 17.x–26.x, island iPhones | Same as 16.x island. Also mirrored to the Watch Smart Stack (watchOS 11+) and CarPlay by iOS itself |
| iOS 17.x–26.x, no-island iPhones (SE, 11–14, 16e, 17e) | Lock Screen view only |
| Any iOS, Live Activities off in Settings, or our switch off | Nothing. The widget (D-060) is still there |
| Android API 36+ with promotion allowed | Status-bar chip (Live Update) from 80 %; plain mood notification before that |
| Android API 24–35 | Mood notification (icon + HP line) on the existing guard notification |
| Android, notifications denied | Nothing |

### Settings and copy

- One settings row on both platforms, under the notification rows: «مخيّخ قدّام الكاميرا» (draft). Body: iOS «يبان في الـ Dynamic Island و الشاشة المقفولة كي تقرب للحدّ», Android «يبان في الإشعار و فوق كي تقرب للحدّ». **On by default**, since it only appears from 80 %, when the user is already getting alerts.
- New copy keys `live.*` in ar/fr/en: `title` («مخيّخ: {hp} HP»), `left` (reuses `widget.left`), `over` (reuses `widget.over`), `stale` («حلّ باش نحدّث»), `updated` («تحدّث {time}»), `chipLeft` («{n}د»), `chipOver` («+{n}د»). The Live Activity reads the texts from its own state (the app sends them), so no native strings file is needed. On Android they go through the guard plan JSON, like the existing alert texts.
- **Darija for owner review (D-025):** every `live.*` line and the settings row.

### Art

- iOS: the five widget mood images (`targets/BrainWidget/Assets.xcassets/mood-*`) are reused. They are 36 pt at most in the island.
- Android: five new **monochrome** status-bar icons `mk_notify_<mood>` (white face on transparent, 24 dp) drawn from the mascot outline (`identity/`). The current `mk_notify` stays as the fallback. The art needs owner approval.

## Platform layer (D-004)

- Pure logic in `src/core/live/`: `liveState({ minutes, table, limit, now, text })` → `{ show, hp, mood, minutesLeft, line, chip }` and `shouldStart(...)`. Unit tested.
- `src/platform/liveSurface.ts`: `LiveSurface { sync(state | null): Promise<void> }` with iOS (native module `MkActivityReport.liveStart/liveUpdate/liveEnd`), Android (fields in the guard plan JSON plus `GuardService` drawing them) and no-op versions. `appHooks.afterRefresh` calls it next to the widget.
- iOS native: the `ActivityAttributes` type `MkBrainAttributes` is defined twice with the same shape: in the app module (`modules/activity-report/ios`) and in the widget target. That is Apple's usual pattern for extensions. The UI is an `ActivityConfiguration` in `targets/BrainWidget`, which becomes a `WidgetBundle` (home widget + Live Activity). The app gets `NSSupportsLiveActivities = YES`. Background refresh: a `BGAppRefreshTask` id in `BGTaskSchedulerPermittedIdentifiers` and `UIBackgroundModes: fetch`.
- Android native: `Notifier.ongoing` takes the mood state; on `SDK_INT >= 36` it adds `ProgressStyle`, `setShortCriticalText` and `setRequestPromotedOngoing`. The manifest adds `POST_PROMOTED_NOTIFICATIONS`. Only platform `Notification.Builder` APIs are used, as today (compileSdk 36), so no new library.

## Checks

- Unit: `liveState` and `shouldStart` (thresholds, over, stale, day change, no limit); the Android chip text stays at 7 characters or fewer; `appHooks` calls the surface.
- `npm run test:swift`: Swift table lookup shared by the widget and the activity.
- Real device (`docs/qa/live-activity-device-checklist.md`): island iPhone, no-island iPhone, iOS 16.x if available, Android 16 QPR1+ Pixel, Android ≤ 15, Samsung.

## Not doing

- Push updates or push-to-start: they need a server (D-001).
- The `LiveActivityIntent` refresh button (iOS 17+): App Intents metadata in a CocoaPods module is unreliable with expo-apple-targets, and tapping the activity opens the app, which refreshes it anyway. Could come later.
- Changing the app icon on Android (D-060) and OEM island APIs.

## Questions for the owner

1. **iOS start**: from 80 % of the limit until midnight (proposed), or on every app open all day?
2. **Android chip**: from 80 % (proposed, Google's rule), or always while tracking?
3. **Switch on by default** (proposed), or off?
4. **New Android monochrome mood icons**: OK to draw them? Otherwise the chip uses the current `mk_notify` icon for every mood.
5. **Widget + camera bar in the same release** (proposed: 1.0.4, after a real-phone test), or the widget alone first?

## Built (2026-11-27, branch `claude/brain-widget-island-b2985a`)

- Widget ported from `650f8a3` onto 1.0.3 (`67e876a`). `afterRefresh` now also gets today's `HealLog`.
- Core: `src/core/live/live.ts` (`liveFrom`, `livePayload`, `chipText`). The widget payload has a `live` block. Setting `liveOn`. Copy `live.*` and `settings.live*`.
- iOS: `modules/activity-report/ios/MkBrainLive.swift` (state + `MkBrainAttributes`, copied into `targets/BrainWidget`), `MkLiveLogic.swift` (pure rules, `npm run test:swift`), `MkLiveActivity.swift` (ActivityKit + `BGAppRefreshTask`), `MkLiveAppDelegate.swift`. JS `syncLive()` runs right after the widget table is written. The UI is in `targets/BrainWidget/BrainLiveActivity.swift` (a `WidgetBundle` with the home widget), with 32 pt `island-<mood>` art from `npm run widget:art`.
- Android: `LiveNote.kt` (pure, `LiveNoteTest`), `Notifier.ongoing(plan, live)` and `refreshOngoing` called by `GuardService` on each check, `LiveDismissReceiver`, `mk_notify_<mood>` vector icons from `identity/logo/notify-<mood>.svg`.
- Not built in Xcode or Gradle and not run on a device (disk). Checklist: `docs/qa/live-activity-device-checklist.md`.

## Owner answers (2026-11-27)

1. iOS start: from 80 % of the limit until midnight.
2. Android chip: from 80 % of the limit.
3. Switch on by default.
4. Draw the five monochrome Android mood icons; the owner approves the art before release.
5. Release: not answered yet. Until then the widget and the camera bar wait for a real-phone test (D-063).

## Sources

- Apple, ActivityKit `Activity` and «Displaying live data with Live Activities»: developer.apple.com/documentation/activitykit
- Apple HIG, «Live Activities»: developer.apple.com/design/human-interface-guidelines/live-activities
- Apple Developer Forums 761577 (DeviceActivityMonitor can't reach the activity; DTS: staleDate or push), 735382 (extensions see no activities)
- App Review Guidelines 4.5.3
- Android, «Live Updates»: developer.android.com/develop/ui/views/notifications/live-update
- Android 14 behaviour changes (dismissable FGS notifications)
- androidx core releases (`NotificationCompat.ProgressStyle` in 1.17.0)
- 9to5Google on Android 16 QPR1 (Live Updates on Pixel) and the One UI 8 Now Bar
