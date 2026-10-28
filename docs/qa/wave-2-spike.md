# Wave 2 device spike

Status: **not run — paid Apple team and real iPhone required** (D-018).

Library: react-native-device-activity 0.6.1. Development environment: Expo SDK 58, React Native 0.88, Node 22.22. Date: 2026-10-28.

## Simulator preparation

- Dependencies installed. Expo CLI reported `Cannot automatically write to dynamic config at: app.config.ts` after installing; the planned plugins were applied manually to app.json, including expo-asset. This was a config-writing limitation, not an RNDA install failure.
- Clean iOS prebuild and CocoaPods install passed.
- Verified all three generated extension targets, shared Swift copies, iOS 18.0 target, Family Controls entitlement and App Group in main app and extensions.
- Swift copy frozen with copyToTargetFolder: false. No manual edits to generated ios/.
- Task 1 validation: 19 suites / 116 tests, typecheck and lint passed.

## Device gate — pending

Task 1 step 5, all of Task 2, Task 3 step 4 and all of Task 9 are intentionally unticked. No device API behavior, event cap, accuracy, notification delivery, shield behavior or signing capability has been verified.

Run the spike checks in the plan after a paid partner team can sign all four App IDs and register the iPhone. Do not treat simulator or mocked tests as evidence that Screen Time works on hardware.

## Counters — pending

On device verify mk.min.<today> = 10 after ten minutes of tracked use, and mk.back.<today> / mk.extra.<today> = 1 after one tap each. Midnight attribution and night windows remain unverified.

## Installed-source API check

The 0.6.1 native getAppGroupFileDirectory returns container.absoluteString; copyFile builds both URLs with URL(string:). The installer preserves file:// on asset and App Group URLs, with a regression test. This corrects the plan's path-stripping snippet; icon rendering on device is still pending.

## Simulator implementation result

Simulator build and launch passed on iPhone 16 Pro / iOS 18.4: 0 errors, 3 upstream warnings. All three extensions compiled and signed for simulator, including MkCounters.swift. Final checks: 25 suites / 147 tests, typecheck and lint pass. Fresh onboarding through the mock picker, picker round trip from settings and quiet-hours removal passed. Evidence and deferred phone actions: wave-2-simulator-checklist.md. The real-device gate remains untested.
