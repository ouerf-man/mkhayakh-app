# Stats insights simulator checklist (D-052)

Date: 2026-11-22 · iPhone 17 Pro simulator, iOS 26.3 · installed debug dev-client build with this branch's JS (Metro on port 8082) · store-capture `happy` mock (26 days of history) · darija (RTL).

- [x] Stats opens on «اليوم».
- [x] «اليوم»: minutes line, HP receipt «علاش 96 HP اليوم؟» with 100 → −13 (50 min) → −1 (5 min at night) → +10 (under the limit) = 96 HP, the night chip and the streak tip.
- [x] Home no longer shows the per-app card.
- [x] «الكل»: «26 نهار · 78 HP», streak chip, time won back («مازال، كمّل» on this random mock), the «مقارنة بجمعة القياس» note under it, hardest weekday chip, last 4 weeks bars (this week first, on the right in RTL) with the week-over-week line, tips card.
- [x] Accessibility-large text: tabs and chips stack; the week bars turn into rows so «هالجمعة» no longer breaks inside the word.

Fixed during this check: unsigned «96 HP» showed as «HP 96» in RTL (title, total, days line, hardest weekday, trend line), now kept together with an LTR isolate (`src/ui/stats/hpText.ts`); the won-back note sat under the hardest-weekday chip; week labels broke inside a word at large text.

Not checked here:
- The per-app card itself: the simulator runs the dev mock, which has no `AppUsageView` (iOS draws it only on a real iPhone through the Screen Time report; Android draws it on the `claude/android-parity` branch). Its show/hide rules are covered by `__tests__/ui/statsDay.test.tsx`.
- The block-screen outcome card and the shield chip: the mock has no shield taps (covered by unit and view tests).
- Android emulator (RTL, small screen): the Pixel_9 emulator belongs to the Android release session today; check after this branch is merged with `claude/android-parity`.
- French and English on the simulator (keys and placeholders are covered by the copy parity test).

| Screen | Capture |
|---|---|
| «اليوم» | [ar-day](stats-insights-screenshots/ar-day.jpg) |
| «الكل» | [ar-all](stats-insights-screenshots/ar-all.jpg) |
| «الكل», large text | [ar-all-large-text](stats-insights-screenshots/ar-all-large-text.jpg) |
| Week bars, large text | [ar-weeks-large-text](stats-insights-screenshots/ar-weeks-large-text.jpg) |
