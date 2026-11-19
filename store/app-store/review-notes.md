# Mkhayakh 1.0 review notes

Prepared locally; not submitted. Device verification and Family Controls Distribution approval remain launch gates. Replace this readiness note after the wave 2 gates pass; never submit an unverified build or a mock/demo usage source.

## Purpose and access

Mkhayakh helps people reduce time in apps they choose. It uses Family Controls with **individual** authorization, not parental/child authorization. The user chooses apps in Apple’s FamilyActivityPicker; opaque selection tokens stay in the shared on-device App Group. DeviceActivity measures threshold crossings, and ManagedSettings displays a shield at the daily limit. No account, login, subscription or purchase is required. App usage and scores are not sent to us or any analytics service.

## Fresh-install walkthrough

1. Choose Tunisian darija, French or English in onboarding. Continue through the welcome screen.
2. Allow Screen Time access and select the apps to track. Notification permission is separate; it is optional for tracking/blocking.
3. The last onboarding step asks for a daily limit (default 60 minutes). The limit, its notifications and the shield apply from day one. An empty history on first install is expected; no fabricated usage appears in a release build.
4. Open Home, Stats and Settings from the tabs. Settings also opens the research Sources and language choice (a confirmed change restarts the app). The healing section on Home opens the game picker or the break timer; games and breaks do not require prior usage data.
5. Settings shows the daily limit and lets the user adjust it at any time. After seven days, Home may suggest a lower limit from measured use; accepting it applies from the next day. A real shield appears only after an authorized, selected app reaches its limit on a device. It cannot be exercised in the iOS Simulator; use the completed real-device gate evidence attached for review.

## Shield actions

The shield’s primary button is “Go back (+2 HP)” (darija: «نرجع» with the HP label). It closes the shielded app and records the refusal reward under the daily cap. The secondary button, “5 more min (−5 HP · N left)”, temporarily unblocks the chosen selection, records the penalty and starts a delayed monitor to reapply the next shield after five minutes. It is omitted after the user’s daily allowance is exhausted. Exact wording follows the chosen app language; system text follows iOS.

Completing a game or break changes HP only; it does not remove the shield or add screen time. Brain HP is a motivational estimate, not a diagnosis or health measurement. The sources screen cites the findings behind the educational facts.

## Permissions and contact

Declined/revoked Screen Time permission requires user action before monitoring can resume. No photo, microphone, location or contacts permissions are needed. External feedback/follow links open Instagram or the browser only when tapped; they do not upload app usage.

Public support: contact@ouerfelli-raed.com. Instagram: https://instagram.com/ouerfelli_raed (DM: https://ig.me/m/ouerfelli_raed). The App Store Connect App Review contact name, email and phone fields must also be completed by the owner at submission; this note does not replace those fields.
