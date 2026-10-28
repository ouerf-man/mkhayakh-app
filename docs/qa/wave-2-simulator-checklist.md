# Wave 2 simulator and unit-test handoff

Date: 2026-10-28. Scope: Task 1 steps 1–4, Task 3 steps 1–3, Tasks 4–8. Real-device gates intentionally deferred by the owner; wave 2 is **not device-verified or complete**.

## Automated validation

- [x] `npm test`: 25 suites, 147 tests passed.
- [x] `npm run typecheck`: passed against react-native-device-activity 0.6.1.
- [x] `npm run lint`: passed.
- [x] `node scripts/test-ios-counters.mjs`: actual Foundation counter logic passed locally (max thresholds, independent night windows, tap increments). Does not prove extension delivery.
- [x] Shield PNGs generated and compared with Brand.png; transparent 360 × 360 exports match the source drawings.
- [x] Factory tests select IosUsageSource/IosAppPicker for real iPhone dev and release, mock source/picker for simulator dev, and reject unsupported release fallback.
- [x] Monitoring setup tests cover exact names, five-minute events, limit thresholds, midnight unblock, notifications off, delayed extra-time re-blocking, four shields and restart-key stability.
- [x] Installed-source correction: preserve file:// URLs for native copyFile; regression test passes. Phone rendering remains unverified.
- [x] Notification-permission ordering and failure behavior tested (D-019); simulator skips OS permission requests.
- [x] Static evening copy and quiet-hours row removal tested; persisted quietHours remains compatible.
- [x] Arabic source literals remain in ar-TN.ts; layouts use logical start/end. Swift changes are in targets/, with no hand edits to generated ios/.

## Simulator verification

Device: Mkhayakh Wave 1, iPhone 16 Pro, iOS 18.4. Native build succeeded: 0 errors, 3 upstream warnings; app and three extensions signed for simulator.

- [x] Native simulator build and launch.
- [x] Simulator dev build loads mock data without invoking real Family Controls.
- [x] Settings → change apps opens mock picker; done returns to settings.
- [x] Onboarding authorization → picker → baseline flow.
- [x] Quiet-hours row absent; remaining settings controls visible.

Evidence: [mock home](wave-2-screenshots/home-mock.jpg), [settings without quiet hours](wave-2-screenshots/settings.jpg), [mock picker](wave-2-screenshots/picker-mock.jpg), [baseline after onboarding picker](wave-2-screenshots/onboarding-baseline.jpg), [fresh day-one home](wave-2-screenshots/home-fresh-baseline.jpg).

The earlier wave-1 binary could not load ExpoDevice while the native rebuild was in progress. Installing the new binary resolved it without source workarounds. Fresh-install QA deleted only the mock app on the dedicated simulator, then reinstalled that successful binary. No temporary source fixtures were used.

## Deferred phone work (leave plan checkboxes unticked)

Prerequisites (Task 0): a paid partner Apple team, the App Group and four App IDs with Family Controls and App Groups enabled, registered device/signing access, and an iPhone on iOS 18+ with Developer Mode, TikTok and Instagram. Configure the paid team's ID in app.json when available. Distribution entitlement approval is needed for TestFlight/App Store.

| Plan item | What to do on the phone |
|---|---|
| Task 1 step 5 | Build/install with `npx expo run:ios --device` using paid-team signing; verify app and all three extensions install. |
| Task 2 (entire spike) | Add/run the plan's dev spike screen. Prove authorization and selection, 120 events, threshold notification, night windows, shield PNG and Arabic text, extra-time re-blocking, close action, app-kill persistence and accuracy. Record all results in wave-2-spike.md before accepting the device gate. |
| Task 3 step 4 | Use TikTok for 10 minutes with mkday/m5/m10 counters. Verify mk.min for today and one back/extra tap each in the App Group. |
| Task 8 step 5b | Fresh real-device onboarding: grant Screen Time, pick apps, accept or deny notification permission, continue to baseline. Test settings picker too. |
| Task 9 (entire reliability pass) | Run the plan's device checklist for 1–2 days, including a midnight. Compare minutes/HP to iOS Screen Time; test night use, two-day catch-up, 50/80/100% notifications, three extra periods, no-extra shield, taps, midnight unblock, overrides, notifications/roast off, revocation, changed apps and Low Power Mode. Test development and Release configurations. |

Task 10 stays pending until the device gates pass: remove the spike screen, record measured accuracy and the wave-2-done decision, then tick wave 2 in the roadmap. No device success or accuracy claim has been made.
