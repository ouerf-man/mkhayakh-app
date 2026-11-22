# Android capture provenance (D-050)

Captured 2026-11-22 on the **Pixel 9** emulator (AVD `Pixel_9`, API 36), debug build + dev client on Metro. All files are unmodified `adb exec-out screencap -p` PNGs at 1080 × 2424. `npm run store:play` frames them at 1080 × 2160 (Play allows at most 2:1) into `store/google-play/<lang>/screenshots/`; no UI is generated or repainted.

| Image | Metro env | State |
|---|---|---|
| `01.png` | `EXPO_PUBLIC_STORE_CAPTURE=happy` | Home: 50 of 90 minutes (30 TikTok, 20 Instagram), 96 HP. |
| `02.png` | `happy` | Stats → Month: real calculations over the 26-day mock history; future days empty. |
| `03.png` | `low` | Home: 220 minutes (132 + 88), 40 HP, highlighted «Brain game» card. |
| `04.png` | `happy` | «مخاخ الحومة» starter puzzle (5×5) after three correct brains and dots placed by hand (D-048). |
| `05.png` | `welcome` | Onboarding welcome in the selected language. |
| `06.png` | none (real app) | The real native block screen (`BlockActivity`) over YouTube after the real 5-minute limit: real usage, no fixture. |

With a fixture, `createAppUsageView` returns no native per-app card on Android (the mock usage card shows the TikTok / Instagram split, as on the iOS simulator), because the fixture feeds mock usage.

Setup:

- Status bar: `adb shell settings put global sysui_demo_allowed 1`, then `am broadcast -a com.android.systemui.demo -e command enter`, `clock -e hhmm 0941`, `battery -e level 100 -e plugged false`, `network -e wifi show -e level 4 -e fully true`, `network -e mobile hide`, `notifications -e visible false`. Leave with `-e command exit`.
- Dev client: Tools button off (dev menu → "Tools button"), otherwise a floating gear covers the header.
- Restart Metro for each mode: `EXPO_PUBLIC_STORE_CAPTURE=<mode> npx expo start --dev-client --clear`, `adb reverse tcp:8081 tcp:8081`. The language persists (Settings → Language); `welcome` cannot reach Settings, so set the language in `happy` first.
- Block screen: normal Metro (no env), the picked app (YouTube on this emulator) used past the limit; switch the language in Settings and reopen the app for the other languages.

Restart Metro without the capture variable for ordinary use.
