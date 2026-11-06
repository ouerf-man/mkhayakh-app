# Native capture provenance

Captured 2026-11-06 on the disposable **Mkhayakh Release 26** iPhone 16 Pro Max simulator, iOS 26.3, UDID `5182FEF6-D7A2-4636-828F-216FEBF149B9`. All originals are unmodified `simctl` PNGs at 1320 × 2868. Marketing composition scales them uniformly; no UI is generated or repainted.

| Image | State |
|---|---|
| `01.png` | Home: 50 minutes total (30 TikTok, 20 Instagram), 5 night minutes, 90-minute limit, no taps/healing → real score calculation: 96 HP. |
| `02.png` | Current month calendar, real calculations over a 26-day deterministic mock history; future days empty. |
| `03.png` | Home: 220 minutes (132 + 88), 20 night minutes → 40 HP; highlighted healing card fully visible. At normal text size it fits this device without scrolling. |
| `04.png` | Quick math after one correctly answered question; running timer, score 1; no result or HP fabricated. |
| `05.png` | Onboarding welcome in the selected language. |

For the captures, start Metro with `EXPO_PUBLIC_STORE_CAPTURE=happy`, `low` or `welcome`. `src/platform/mock/storeCapture.ts` permits this only in development on a simulator, creates a separate in-memory history, and feeds raw mock usage through `syncHistory`/`computeHp`. It never edits the normal MMKV history. Language is selected through Settings and persists normally. Welcome mode resets only the isolated capture history on reload; complete its mock onboarding to reach Settings for the next language.

Native configuration was regenerated with `npx expo prebuild --platform ios --no-install --no-clean` and built with `npx expo run:ios --device <UDID> --no-bundler`: 0 errors, 3 warnings. Generated `ios/` was not hand-edited or committed. The installed master brain icon was also visually verified.

Set the status bar with `xcrun simctl status_bar <UDID> override --time 9:41 --batteryState charged --batteryLevel 100 --cellularBars 4`. Capture with `xcrun simctl io <UDID> screenshot /tmp/mkhayakh-capture.png`, **outside Metro’s watched project**, and inspect that the blue development refresh banner is absent. Stop Metro before copying the capture into its language folder. Visual QA caught and replaced five initial captures with development banners. Do not crop or paint out the banner.

Restart Metro without the capture environment variable for ordinary use. No fixture mode is enabled by default or allowed in a release/real-iPhone session. For this host, `--host localhost` binds IPv6 localhost; use the development-client URL with `localhost`, rather than `127.0.0.1`. Export with Node 22: `npm run store:images`; validate with `npm run store:check`.
