# Mkhayakh launch checklist

Prepared 2026-11-06. Simulator prep is not a Screen Time device sign-off, entitlement approval, TestFlight release or App Store submission. Obtain owner approval before any repository creation, push, publication, upload or submission.

## 1. Paid publishing team and identifiers

- [x] Activate paid Apple Developer Program membership. On 2026-11-18 the owner confirmed the team configured in `app.json` was upgraded, so the Team ID stays the same (D-037).
- [x] Account → Certificates, Identifiers & Profiles → Identifiers: register the App Group `group.com.raedouerfelli.mkhayakh` and four App IDs: `com.raedouerfelli.mkhayakh`, `com.raedouerfelli.mkhayakh.ActivityMonitorExtension`, `com.raedouerfelli.mkhayakh.ShieldAction`, `com.raedouerfelli.mkhayakh.ShieldConfiguration`. On 2026-11-18, verified Xcode-generated development profiles for all four IDs include Family Controls, the App Group and the owner's iPhone.

## 2. Family Controls Distribution

- [x] **Requested and assigned 2026-11-19** (request ID Y3D655FL5Z; the owner received Apple's "assigned" email the same day). Apple's form is now a single team-wide "Get Entitlement" button with no per-app questions; the owner accepted its terms. The capability then appears on each App ID as **Family Controls (Distribution)**.
- [x] **Family Controls (Distribution)** ticked and saved on all four App IDs on 2026-11-19 (owner approved); Apple warned existing profiles must be regenerated. (Previous wording: Paid team Account Holder: use [Family Controls Distribution request](https://developer.apple.com/contact/request/family-controls-distribution), or Account → Certificates, Identifiers & Profiles → Capability Requests, for **all four App IDs**; [entitlement guidance](https://developer.apple.com/documentation/familycontrols/requesting-the-family-controls-entitlement).)
- [ ] Use approved distribution profiles in the eventual archive. Development device testing and distribution approval are separate gates; no simulator test proves entitlement/signing on the phone.

## 3. Real iPhone gates and remaining accessibility audit

- [ ] iPhone iOS 18+, Developer Mode enabled, TikTok and Instagram installed, correct paid-team signing. Complete the wave 2 plan’s **Task 1 step 5**, **Task 2 spike**, **Task 3 step 4**, **Task 8 step 5b**, **Task 9** and **Task 10** in order. Record phone/OS/build/dates and results in `docs/qa/wave-2-spike.md` and `docs/qa/wave-2-device-checklist.md`; leave the old plan boxes open until actually run.
- [ ] Compare the same chosen apps against iOS Settings → Screen Time over 1–2 days including midnight: 5-minute threshold accuracy, night totals, background/killed-app counting, catch-up after absence, low-power mode, limit changes and next-day reset. Preserve the exact plan’s monitor/event/shield names.
- [ ] Verify real authorization denial, revocation and re-grant; empty and cancelled picker; saved selection when reopening; repick/change apps without losing today’s valid counters; actual App Group read/write failure handling.
- [ ] Deny/revoke notification access independently, allow it again from iOS Settings, and confirm the app’s switch, local threshold/evening delivery and blocking behavior. Check darija/French/English shield and notification copy on device, including language changes while monitors persist.
- [ ] Verify `s3 → s2 → s1 → s0`, three five-minute extensions, reblocking after each delay, no extra button at zero allowance, +2 refusal/−5 extension HP under the cap, and healing never unblocks apps.
- [ ] **Tracked-app reinstall:** delete/reinstall a chosen app, observe Apple’s actual token/selection behavior, repick where necessary, compare counters and verify shields resume. Test removing a tracked app while Mkhayakh is closed. Simulator metadata mocks do not establish token validity.
- [ ] **Mkhayakh reinstall:** delete/reinstall it on the phone, inspect actual App Group and authorization persistence, recheck selection and counters, and ensure no surviving extension state falsely implies that tracking is active. Test a genuinely clean install and a restore/retained-group case. No cloud recovery service exists.
- [ ] Test reboot, time-zone/day changes, day-boundary permission loss, interrupted permission/picker flows and loss of access while the app is backgrounded. Record any Apple-specific limitation instead of hiding it behind mock success.
- [ ] **D-032 accessibility gate:** obtain a working Xcode Accessibility Inspector audit on Simulator → Mkhayakh or the actual iPhone. The inspector’s blank report on both installed runtimes is not a pass. Audit all screens/languages, maximum text and VoiceOver; fix findings and attach the actual report.
- [ ] Capture the real shield as screenshot **06** in all three languages at the required store size; add under `store/source/captures/{ar,fr,en}/06.png` and extend composition/validation. Screenshots 01–05 are currently real simulator UI on mock usage; 06 cannot be verified there.
- [ ] Finish wave 2 Task 10 only after its device gates pass; remove the spike screen if present and record actual accuracy. Do not mark wave 2 complete today.

## 4. Public pages and App Store Connect record

- [x] **Published 2026-11-19** (owner approved): https://github.com/ouerf-man/mkhayakh → https://ouerf-man.github.io/mkhayakh/; all nine pages return 200. To update it later, copy the committed `site/` into a clone of that repo and push (the D-039 icon change is not on it yet).
- [ ] (Original step) Owner approves publishing `site/` to the **personal** `ouerf-man/mkhayakh` public repo; follow wave 3 Task 9 step 5. Never use the `ouerfman` work account or expose the private app repository. Verify home/privacy/support in all languages and same-origin automatic requests. Ba9chich stays absent until an exact URL is supplied (D-033).
- [x] **App record created 2026-11-19** (owner approved): «مخيّخ: داوي مخّك», iOS, primary language Arabic, SKU `mkhayakh-ios`, Apple ID `6836800678`, version 1.0 in Prepare for Submission. Apple reported that user-access settings could not be saved; all team users have access, which matches Full Access for a one-person team.
- [x] **Record filled 2026-11-19:** Arabic, French and English names, subtitles, promo text, descriptions, keywords, support/marketing/privacy URLs (the planned GitHub Pages addresses, live only after Pages is published), version 1.0.0, copyright, Health & Fitness, Content Rights = no third-party content, age rating (Apple calculated 9+; 12+ Vietnam), price Free in all 175 countries, App Privacy = Data Not Collected (published 2026-11-19 with the owner's OK), App Review contact (owner's name, phone and the support email), no sign-in, review notes. Apple refused the French name «Mkhayakh : stop brain rot» as already in use, so French is «Mkhayakh : soigne ton cerveau». Digital Services Act: the account is already a non-trader. Still missing: screenshots, a build and the regulated-medical-device declaration (App Compliance → «No»; the owner submits it). China mainland needs an ICP filing number, a Security Assessment and an AIGC declaration; without them, remove China mainland from availability before submitting.
- [ ] (Original step) [App Store Connect](https://appstoreconnect.apple.com/) → Apps → مخيّخ: choose bundle ID `com.raedouerfelli.mkhayakh`; set primary/localized app information for Arabic, French and English. Use `store/app-store/{ar,fr,en}/listing.md`, `screenshots/01–05.png` plus device screenshot 06, and `store/logo/app-icon-1024-store.png` (also configured in the binary).
- [ ] App → General → App Information: Health & Fitness; answer the current age questionnaire truthfully using `store/app-store/metadata.md` (D-034), retaining Apple’s calculated regional/OS-specific ratings. Likely OS 26+ global result is 9+, not a promised rating. Declare regulated-medical-device status as applicable to the actual app.
- [ ] App → Pricing and Availability: Free; select intended territories. App → App Privacy: verify `store/app-store/privacy-answers.md` against the shipping binary, then enter the answers. Use `metadata.md` for the **live** localized privacy/support URLs and `2026 Raed Ouerfelli` copyright. Public support email: `contact@ouerfelli-raed.com`.
- [ ] App version → App Review Information: complete the owner’s contact name/email/phone (phone still required from owner), no sign-in account, and review notes from `store/app-store/review-notes.md`. Update its readiness note with actual device results before submission.

## 5. Release archive and TestFlight

- [ ] Run the documented local checks, verify the real iPhone selects `IosUsageSource`, and confirm no capture/QA environment flags or generated usage are enabled in release. Xcode Organizer → Archives → Validate App → Distribute App → App Store Connect (owner approval required). Confirm all extensions and the App Group are signed with the paid team and approved distribution entitlements.
- [ ] App Store Connect → TestFlight → Test Information: use the review walkthrough and approved feedback email; complete encryption/export-compliance and other required declarations against the archive. Resolve processing errors.
- [ ] TestFlight → Internal Testing first, then External Testing: invite 10–20 followers only after owner approval and any required Beta App Review. Verify installation, language copy, permission/reinstall cases and real Screen Time behavior. Collect chosen copy feedback via Instagram/email. [Apple’s TestFlight flow](https://developer.apple.com/help/app-store-connect/test-a-beta-version/testflight-overview/).

## 6. Submit for review

- [ ] App Store Connect → app version: attach the verified release build, final localized metadata/screenshots and `review-notes.md`; resolve every pending gate above, then ask the owner for final approval to submit. Review the final privacy answers, age rating and working contact URLs. No submission has been made by this prep work.

## 7. After approval

- [ ] With owner approval, enable the App Store button on all three public home pages with the **actual** listing URL, verify it and publish the change. Use `store/social/` for launch posts/stories only when availability claims are true. Android assets in `store/google-play/` are preparation only; Android tracking is not implemented.
