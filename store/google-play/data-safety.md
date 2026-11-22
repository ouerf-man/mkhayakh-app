# Play data safety answers (D-050)

Play Console → App content → Data safety. Draft for the verified release configuration; recheck the shipping dependencies before submission.

- Does your app collect or share any of the required user data types? **No.**
- Usage data (which picked app is in front and for how long) is read on the device with Usage access to compute the daily score and the limit, and is never sent off the device. No account, no analytics, no ads, no crash reporting, no network calls for user data (AGENTS.md). Processing that stays on the device is not "collection" in Play's definition.
- The manifest keeps `INTERNET` (Expo/React Native default, used by the development client to reach Metro); the release app sends no user data. Storage permissions are removed (`android.blockedPermissions` in `app.json`).
- Is all user data encrypted in transit? Not applicable (no data transmitted).
- Do you provide a way for users to request that their data is deleted? Not applicable: no data leaves the phone. Uninstalling the app (or Settings → Apps → Mkhayakh → Storage → Clear storage) deletes everything.
- Privacy policy URL: https://ouerf-man.github.io/mkhayakh/privacy/ (same as the App Store, `store/app-store/metadata.md`).

## Sensitive permissions shown to review

| Permission | Why | Where the user sees it |
|---|---|---|
| `PACKAGE_USAGE_STATS` (Usage access) | Count the time spent in the apps the user picked | Onboarding checklist step 1, listing "Why these permissions?" |
| `SYSTEM_ALERT_WINDOW` (Display over other apps) | Show the user's break screen over a picked app at the limit | Onboarding checklist step 2, listing |
| `FOREGROUND_SERVICE_SPECIAL_USE` | Keep the limit check running while the user is in another app | Ongoing notification, `fgs-declaration.md` |
| `POST_NOTIFICATIONS` | Optional 50 % / 80 % / limit reminders (the app works without them) | Asked after picking apps |
| `RECEIVE_BOOT_COMPLETED` | Restart the limit check after a reboot | — |

No `QUERY_ALL_PACKAGES`: the app picker lists launcher apps through a `<queries>` intent filter. No Accessibility service.
