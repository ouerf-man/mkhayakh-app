# Research notes

Collected 2026-10-28. Re-check platform facts before relying on them; forum reports can go stale.

## Competitor: Brainrot (Yonatan Smolyar, iOS)

- Features: brain avatar that decays live while using "rot" apps, focus score, calendar with a daily brain emoji, home-screen widget, app/website blocking, focus timer, schedules, mindful breaks, streaks, themes, "Screen Time Receipt" intervention.
- Onboarding: 28 steps — brain decays on a slider, attention-profile quiz ("The Nighttime Scroller"), "years of life lost" screen, then a hard paywall and a "50% OFF FOREVER" exit offer.
- Pricing: everything behind a subscription ($4.99/week up to ~$50).
- Rating: 4.5 from ~23K ratings.
- User complaints: pay before trying, manipulative discount, default setup "bricks your phone", automations reset, widget shows wrong numbers, only one block group, 50-app limit, clunky tabs.
- Similar apps: Derot ("Brain Health Score"), NoRot (Focus Score, on-device data), another "BrainRot" (Brain Score starts at 100% daily).
- Our edge: free, short onboarding, gentle defaults, Tunisian darija and humor.

Sources: [App Store](https://apps.apple.com/us/app/brainrot-screen-time-control/id6744338972), [onboarding teardown](https://screensdesign.com/showcase/brainrot-screen-time-control), [mergeek](https://mergeek.com/latest/yEQ0bn137KyWdwjz), [Derot](https://mwm.ai/apps/screen-time-control-derot/6784308174)

## iOS platform limits (Screen Time API)

- Frameworks: FamilyControls (authorization + app picker), DeviceActivity (schedules, threshold events), ManagedSettings (shields).
- Needs the Family Controls **distribution** entitlement from Apple, for the main app and every extension. Without it, triggers are ignored in TestFlight / App Store builds.
- The app can't read raw usage numbers. It only gets "threshold reached" events from the `DeviceActivityMonitor` extension. `DeviceActivityReport` can show exact usage, but it is display-only (SwiftUI) and its data can't leave the extension.
- The app picker returns opaque tokens: the app never learns which app is TikTok. The user must pick the apps.
- No live "user is scrolling now" signal. No way to count app opens.
- Extensions run as separate processes, can't run JavaScript, ~6 MB memory limit. Main app and extensions share data through an App Group.
- Developers report wrong `eventDidReachThreshold` firing on iOS 26 (maybe fixed in 26.1, unconfirmed). Test on a real device early.
- Doesn't work in the simulator.
- CallKit "fake calls" get rejected (VoIP only).
- Library: [react-native-device-activity](https://github.com/kingstinct/react-native-device-activity) — iOS 15+, needs an Expo custom dev client.

Sources: [Apple forums – Family Controls](https://developer.apple.com/forums/tags/family-controls), [Apple forums – Device Activity](https://developer.apple.com/forums/tags/device-activity), [library overview](https://awesome.ecosyste.ms/projects/github.com%2Fkingstinct%2Freact-native-device-activity)

## Android platform notes (for later)

- `UsageStatsManager` (user grants usage access in settings) gives per-app minutes, sessions and opens.
- Live foreground detection: foreground service polling, or AccessibilityService (Play policy declaration required).
- `USE_FULL_SCREEN_INTENT`: since Android 14, granted by default only to calling and alarm apps; others must ask the user. Play Console declaration required.

Sources: [Play full-screen intent policy](https://support.google.com/googleplay/android-developer/answer/13392821), [AOSP full-screen intent limits](https://source.android.com/docs/core/permissions/fsi-limits?hl=ja)

## Research behind the score

- No validated "brain rot" metric exists. The score is a fun estimate built on research trends, not a medical measure.
- Short-form video: the 2025 Psychological Bulletin meta-analysis "Feeds, Feelings, and Focus" linked heavier short-form video use to poorer attention and inhibitory control.
- Limiting use: Hunt et al. 2018 (University of Pennsylvania) — limiting social media to 30 min/day reduced loneliness and depression. Basis for the 30 min/day target.
- Night use: late-night screen use is linked to worse sleep — basis for counting night minutes double.
