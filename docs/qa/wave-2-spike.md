# Wave 2 device spike

Status: **first iPhone launch verified; Screen Time spike pending**. The owner confirmed the existing team is now paid (D-037).

Library: react-native-device-activity 0.6.1. Development environment: Expo SDK 58, React Native 0.88, Node 22.22. Date: 2026-10-28.

## Simulator preparation

- Dependencies installed. Expo CLI reported `Cannot automatically write to dynamic config at: app.config.ts` after installing; the planned plugins were applied manually to app.json, including expo-asset. This was a config-writing limitation, not an RNDA install failure.
- Clean iOS prebuild and CocoaPods install passed.
- Verified all three generated extension targets, shared Swift copies, iOS 18.0 target, Family Controls entitlement and App Group in main app and extensions.
- Swift copy frozen with copyToTargetFolder: false. No manual edits to generated ios/.
- Task 1 validation: 19 suites / 116 tests, typecheck and lint passed.

## Device gate — pending

Task 1 step 5 passed. Task 2, Task 3 step 4, Task 8 step 5b, and Tasks 9–10 remain open. Device API behavior, event capacity, accuracy, notification delivery and shield behavior still need verification.

Run the spike checks after the owner's team can sign all four App IDs and register the iPhone. Simulator or mocked tests do not establish Screen Time behavior on hardware.

### 2026-11-18 — Task 1 step 5 signing attempt

- The owner's iPhone 16 (iOS 26.6.2) paired, with Developer Mode enabled and TikTok and Instagram installed. Xcode 26.2 prepared the developer disk image and could query the device.
- `npx expo run:ios --device` initially failed with exit 65 because development profiles were missing for the main app and all three extensions. An `xcodebuild` retry with `-allowProvisioningUpdates -allowProvisioningDeviceRegistration` reported `No Accounts: Add a new account in Accounts settings.` After the owner signed in, `xcodebuild -allowProvisioningUpdates` created the Apple Development identity and the four profiles. Verified that each profile belongs to the paid team, allows development, includes the registered phone, and contains Family Controls and the shared App Group entitlement.
- The provisioning request returned transient network errors after caching the profiles. A direct Xcode build for the iPhone with the cached profiles succeeded. Verified the signed app and its three embedded extensions with `codesign`, including Family Controls and the App Group on all four.
- Expo installed the verified signed debug build on the iPhone using `--binary`. CoreDevice confirmed the app launched, Metro served the iOS bundle, and the owner confirmed the onboarding screen was visible. Current checkout validation: 51 suites, 353 tests, typecheck and lint passed.

### Task 2 diagnostic screen

The temporary `/dev/spike` route is enabled only in a development build on a physical iPhone. It uses the installed selection metadata API (which can return undefined), asks for the separate notification permission, copies its PNG from the existing shield asset, and stops only its own monitors on cleanup. The JavaScript tests verify the guard and monitor configuration. The route still needs the real-device measurements below before Task 2 is complete.

## Counters — pending

On device verify mk.min.<today> = 10 after ten minutes of tracked use, and mk.back.<today> / mk.extra.<today> = 1 after one tap each. Midnight attribution and night windows remain unverified.

## Installed-source API check

The 0.6.1 native getAppGroupFileDirectory returns container.absoluteString; copyFile builds both URLs with URL(string:). The installer preserves file:// on asset and App Group URLs, with a regression test. This corrects the plan's path-stripping snippet; icon rendering on device is still pending.

## Simulator implementation result

Simulator build and launch passed on iPhone 16 Pro / iOS 18.4: 0 errors, 3 upstream warnings. All three extensions compiled and signed for simulator, including MkCounters.swift. Final checks: 25 suites / 147 tests, typecheck and lint pass. Fresh onboarding through the mock picker, picker round trip from settings and quiet-hours removal passed. Evidence and deferred phone actions: wave-2-simulator-checklist.md. The real-device gate remains untested.
