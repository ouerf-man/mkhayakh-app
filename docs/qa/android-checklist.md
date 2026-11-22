# Android emulator checklist (D-050)

2026-11-21 · Pixel 9 emulator (AVD `Pixel_9`, API 36, Google Play image, manufacturer Google) · debug build + dev client on Metro

Setup: `pm clear` for a fresh onboarding, language تونسي, limit set to the picker's minimum (5 min), YouTube and Chrome as the picked apps (TikTok / Instagram are not installed and no Google account was used). Usage was real foreground time in YouTube; the device clock was never changed. Grants were given through the real Settings pages the app opens (no `appops` / `pm grant`). Evidence: `docs/qa/android-screenshots/`.

| # | Check | How | Result |
|---|---|---|---|
| 1 | Language → welcome → permissions shows 2 rows | fresh install | ✓ «الوصول للاستعمال» and «الظهور فوق التطبيقات», one button «نحلّ الإعدادات» (`01-permissions.jpg`) |
| 2 | «نحلّ الإعدادات» opens Usage access; back in app the row shows ✓ | grant it | ✓ Opens Usage access straight on the app's page; after the toggle and Back the row shows ✓ |
| 3 | Second tap opens Display over other apps; ✓ after granting | grant it | ✓ Opens the "Display over other apps" list (Android 11+ ignores the package and never opens the app's page directly; the user taps مخيّخ), ✓ after granting, button becomes «يلّا نكمّلو» (`03-permissions-done.jpg`) |
| 4 | Continue → picker lists launcher apps, TikTok/Instagram first and checked | | ✓ Launcher apps with icons, sorted by label, nothing pre-checked (TikTok / Instagram not installed here; first-and-checked is covered by `androidAppPicker.test.tsx`). **Fixed:** dev error "VirtualizedLists should never be nested" (FlatList inside the screen ScrollView) → plain rows, commit 4d7ec79 |
| 5 | Done → notification dialog (Android 13+) → limit pick → home | | ✓ System notification dialog → limit screen (stepper down to 5 min) → home (`05-home.jpg`). Empty «اليوم حسب التطبيق» card before any usage: known, fix queued (Task 12) |
| 6 | Ongoing notification «مخيّخ يراقب» is shown, low priority | pull shade | ✓ In the "Silent" section, channel `mk.guard` importance 2 (LOW), no badge, `FOREGROUND_SERVICE` type specialUse (`06-ongoing.jpg`) |
| 7 | Use a picked app 3 min → home minutes and per-app card match Settings → Digital Wellbeing (±1 min) | | ✓ After 3 min 55 s of YouTube: home «4 من 5 دقيقة», card «YouTube · 4 د»; Digital Wellbeing "YouTube 3 minutes" (app rounds, Wellbeing floors) (`07-home-4min.jpg`, `07-digital-wellbeing.jpg`) |
| 8 | 50 % and 80 % notifications arrive once each | | ✓ 50 % (id 4202) at 3 min, 80 % (id 4203) at 4 min, once each; `g.sent` holds at50/at80/at100 and no repeat after reinstall or reboot |
| 9 | At the limit the block screen covers the picked app with the iOS texts and mascot | | ✗ → ✓ **Crash** at the limit: `NullPointerException` in `BlockActivity.render` (`window.insetsController` read before `setContentView`), the service re-opened it and it crashed again. **Fixed** f83d5c3. Then the owner asked for iOS-like centering: mascot, title and subtitle now centered above the buttons, wrapped lines centered. **Fixed** 5028694 (`09-block-screen.jpg`, 2nd shield). Texts and art come from the same plan as iOS (title, fact, «نرجع (+2 HP)», «5 دقايق أخرين (−5 HP · باقيلك 3)») |
| 10 | «نرجع» → home screen; reopening the app shows the twin shield without +2 HP | | ✓ Launcher in front, `back` = 1, shield `s3` → `s3b`; reopening YouTube shows «نرجع» without HP (`10-twin-shield.jpg`) |
| 11 | Extra time → app usable for the extra length, then blocked again with one extra less | | ✓ Extra at 19:35:16 → YouTube usable, blocked again at 19:40:20 (5 min, D-046 length for a 5-min limit) with «باقيلك 2» |
| 12 | After the last extra, only the dearer 5-minute extra is offered | | ✓ After the 3rd extra: yogurt art, "Your extra minutes for today are used up…", only "5 more min (−10 HP)" (`12-last-extra-en.jpg`) |
| 13 | HP on home reflects back/extra taps (score rules D-043) | | ✓ 12 min, 2 back, 2 extras: 100 − 3 + 4 − 10 = 91 ✓ (`13-home-hp-91.jpg`); 15 min, 2 back, 3 extras: 85 ✓ (`13-home-hp-85-fr.jpg`); 16 min, 3 back, 3 extras: 87 ✓. First back alone stayed at the 100 cap (`13-home-after-back.jpg`) |
| 14 | Back gesture on the block screen goes home | | ✓ Back key and edge swipe both go to the launcher; no tap is counted (`back` unchanged) |
| 15 | Screen off 1 min, on → guard resumes (block still shown in the picked app) | | ✓ `KEYCODE_SLEEP`, 60 s, `KEYCODE_WAKEUP`: the block screen is in front; reopening YouTube and Chrome blocks again within seconds |
| 16 | `adb reboot` → guard notification returns without opening the app | | ✓ ~20 s after boot: `GuardService` foreground, "Mkhayakh is watching" in the shade, launcher in front (`16-after-reboot.jpg`); YouTube blocked right away. Reinstall (`MY_PACKAGE_REPLACED`) also restarted it |
| 17 | Revoke Usage access → home shows the access-lost card, no block, no crash | | ✓ Toggle off in Settings: YouTube stays usable (40 s, no block), no crash; home shows "Mkhayakh can't see your screen time anymore" + "Give permission" (`17-access-lost.jpg`). The button opens the checklist with only Usage access missing; after granting → picker (saved picks kept) → home, HP updated |
| 18 | Uninstall a picked app → it disappears from the card, no crash | | ✓ *simulated*: other apps may not be uninstalled on this emulator, so a picked package that is not installed (`com.example.removed`) was written into the app's own stored picks; on the next open it was dropped from the stored list, the guard kept running, no crash. A real uninstall was not exercised |
| 19 | Arabic layout is RTL on the block screen; French/English LTR | switch language | ✗ → ✓ **Crash** on Settings → Language: `ActionSheetIOS` ("ActionSheetManager doesn't exist") on Android. **Fixed** baaa66a (Android lists the three languages in an alert). Then: Arabic block RTL (`09`, `10`), French LTR (`19-block-fr-ltr.jpg`), English LTR (`12-last-extra-en.jpg`); the plan's `rtl` follows the language |
| 20 | Evening message at 21:00 (set emulator time zone so 21:00 is near, or check next evening) | | ✓ Real clock, no time-zone change: the guard posted the evening message (id 4210) at 21:00:00, "Mkhayakh is waiting to tell you about your day", once (`20-evening.jpg`) |
| 21 | Battery tip hidden on the emulator (manufacturer Google) | Settings tab | ✓ `ro.product.manufacturer` = Google, no battery tip in Settings (`21-settings-no-battery-tip.jpg`) |
| 22 | Launcher icon and status-bar glyph are مخيّخ (Task 14) | app drawer, status bar | ✓ Adaptive icon (sky + mascot with jasmine) in the drawer; the white brain glyph in the status bar (`22-launcher-icon-status-glyph.jpg`) |
| 23 | Ongoing notification shows the brain glyph (Task 14) | pull shade | ✓ "Mkhayakh is watching" with the brain glyph in the Silent section (`23-notification-glyph.jpg`) |

## iOS regression check

2026-11-22, Task 15, at commit `2ae5294` (D-050 rule: no iOS regression).

- `npm run ios:fingerprint -- --check` → `iOS fingerprint unchanged`.
  Run it with no `ios/` folder: `expo config --type introspect` reads Info.plist from a generated `ios/` when one exists, so after `expo run:ios` the check reports a change (key order and the current Expo template, e.g. `arm64`, scene manifest). Moving the smoke build's `ios/` aside gave `unchanged` again.
- `git diff --stat 544626e -- src/platform/ios targets modules/activity-report plugins/withExtensionBuildNumbers.js` → empty.
- `npx expo run:ios` on a fresh iPhone 17 Pro simulator (iOS 26.3, dev build, mock source): language (تونسي, RTL reload) → welcome → iOS permissions screen (Screen Time / apps / notifications cards, one «نعطي الإذن» button) → picker mock («نسخة تجربة») → limit (60 min) → home (91 HP, «TikTok · 39 د / Instagram · 21 د» line, no Android per-app card) → «تمرين مخ» → «مخاخ الحومة» starter 5×5 → one tap put a dot, «رجّع» / «امسح» turned active. Same as before Android work. No red box, no warning.
- `npm test` (518), `npm run typecheck`, `npm run lint`, `npm run store:check`: pass.

## Not on the table

- **Midnight reset** (spec flow 7) was not exercised (the clock was not changed). By code reading: the first check of a new day calls `Store.resetDay` (first shield, no extra, no sent flags) and starts a fresh tracker from 00:00; `BlockActivity.onResume` closes a block from the previous day.
- **Dev-only noise:** the Expo dev-menu gear covers the picker's × button; not in release builds.
