# Per-app usage on iOS — design

Date: 2026-11-20 · Status: approved by the owner (D-047), built for 1.0.1, device checks pending · Asked by the owner in chat ("add also each app usage inside the app")

## Goal

Show today's minutes for each tracked app (for example Instagram 62 min, TikTok 44 min) inside مخيّخ, not only the total.

## What iOS allows

- Our app never receives per-app numbers. The monitor extension only hears "threshold reached" for the whole selection (research.md).
- Apple's way is a **DeviceActivityReport extension**: a SwiftUI view that iOS runs in a sandbox and draws inside our screen. It reads the real Screen Time data (exact minutes, app names and icons), but nothing it computes can leave the extension. So the per-app list is display-only: HP, history and notifications keep using our own counters.
- The other way, one 5-minute event ladder per app, gives our app the numbers but doubles the events (about 120 per app) and stays 5-minute coarse. Not chosen.

## Design

1. **New extension target** `ActivityReport` (`targets/ActivityReport/`), extension point `com.apple.deviceactivityui.report-extension`, Family Controls + App Group entitlements. `@kingstinct/expo-apple-targets` has no type for it, so the target uses the `app-intent` type (same ExtensionKit product) with our own Info.plist pointing at the report extension point.
2. **Report scenes** `byApp-<ar|fr|en>-<light|dark>` (the context carries the language and theme): filter = today, the tracked selection only. It lists each app with its icon (`Label(application token)`), name and minutes, sorted by minutes, plus a thin bar per app. Colors and type follow `identity/` (cream card, ink text, Sidi Bou blue bars). Text inside the extension is localized with the same three languages (strings bundled in the extension: it can't read our JS copy).
3. **Native view in the app**: a local Expo module (`modules/activity-report`, pod `MkActivityReport`) exposes `DeviceActivityReport(context, filter:)` as a React Native view. Home shows it as a card «اليوم حسب التطبيق» under today's minutes. On the simulator and when Screen Time access is missing, the card is hidden (Android later: `UsageStatsManager` gives the same list through `UsageSource`).
4. **Apple setup (owner)**: new bundle ID `com.raedouerfelli.mkhayakh.ActivityReport` with the App Group, a Family Controls **distribution** request for it (Apple asks per bundle ID; the first one took about a day), and an App Store profile. Development builds work before the request is granted.

## Not in scope

- Per-app limits (one limit for the whole selection stays, D-038).
- Using per-app minutes in HP or history.

## Checks

- Device: the card's minutes match iOS Settings → Screen Time for the same apps; the list updates after using an app; it shows nothing for untracked apps.
- Dark mode, RTL in Arabic, Dynamic Type.
