# Android capture provenance (D-050)

Captured 2026-11-24 (recaptured after D-052 / D-055; first set 2026-11-22) on the **Pixel 9** emulator (AVD `Pixel_9`, API 36), debug build + dev client on Metro. All files are unmodified `adb exec-out screencap -p` PNGs at 1080 × 2424. `npm run store:play` frames them at 1080 × 2160 (Play allows at most 2:1) into `store/google-play/<lang>/screenshots/`; no UI is generated or repainted.

| Image | Metro env | State |
|---|---|---|
| `01.png` | `EXPO_PUBLIC_STORE_CAPTURE=happy` | Home: 50 of 90 minutes, 96 HP, week line «12 HP better» (no per-app lines on Android home, D-052). |
| `02.png` | `happy` | Stats → «Today» (D-052): per-app card (30 TikTok, 20 Instagram, no icons) and the HP receipt. |
| `03.png` | `low` | Home: 220 minutes, 40 HP, over the limit, highlighted «Brain game» card. |
| `04.png` | `happy` | «مخاخ الحومة» learning puzzle 1/3 (5×5, D-051) after three correct brains and dots placed by hand. |
| `05.png` | `welcome` | Onboarding welcome in the selected language. |
| `06.png` | none (real app) | The real native block screen (`BlockActivity`) over YouTube after the real 5-minute limit: real usage, no fixture. Debug build with the RTL text-direction fix (darija subtitle starting with «Brain rot»). |

With a fixture, `createAppUsageView` returns `CaptureAppUsageView` on Android: the real Android per-app rows, fed by the fixture minutes instead of the native module (the emulator has no TikTok / Instagram, so no icons).

Setup:

- Status bar: `adb shell settings put global sysui_demo_allowed 1`, then `am broadcast -a com.android.systemui.demo -e command enter`, `clock -e hhmm 0941`, `battery -e level 100 -e plugged false`, `network -e wifi show -e level 4 -e fully true`, `network -e mobile hide`, `notifications -e visible false`. Leave with `-e command exit`.
- Dev client: Tools button off (dev menu → "Tools button"), otherwise a floating gear covers the header.
- Restart Metro for each mode: `EXPO_PUBLIC_STORE_CAPTURE=<mode> npx expo start --dev-client --clear`, `adb reverse tcp:8081 tcp:8081`. The language persists (Settings → Language); `welcome` cannot reach Settings, so set the language in `happy` first.
- Block screen: normal Metro (no env), the picked app (YouTube on this emulator) used past the limit; switch the language in Settings and reopen the app for the other languages.

Restart Metro without the capture variable for ordinary use.
