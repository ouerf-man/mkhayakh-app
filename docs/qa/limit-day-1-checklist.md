# Limit from day 1 · iOS simulator QA (D-038)

2026-11-19 · iPhone 17 Pro, iOS 26.3 · 402 × 874 pt · Debug build (`npx expo run:ios`, 0 errors, 3 upstream warnings) · dev-only mock usage. Screenshots are simulator output, downscaled to JPEG. Day-8 and migration states use the isolated in-memory fixtures in `src/platform/mock/storeCapture.ts` (`EXPO_PUBLIC_STORE_CAPTURE=limit-review | limit-review-empty | limit-migration | welcome`), refused in release builds and on real iPhones. The normal development source was restored after QA (no capture flag set).

## Checks

| Check | Result | Capture |
|---|---|---|
| Fresh onboarding (darija): welcome → permissions → mock app pick → limit pick → Home | [x] Limit pick prefilled at 60, quick picks 30/45/60/90, stepper ±5, step dots, note about the day-8 suggestion. RTL order correct. | [Pick, darija](limit-day-1-screenshots/limit-pick-ar.jpg) |
| Stepper and quick picks (English) | [x] 90 → −5 gives 85 and the 90 chip deselects. | [Pick, English](limit-day-1-screenshots/limit-pick-en.jpg) |
| Day 1 Home | [x] Limit 60 live from day 1, «النهار 1 من 7» tag next to the limit, over-limit segment and «فتّ الحدّ بـ 25 دقيقة». No trend yet. | [Day 1](limit-day-1-screenshots/day1-home-ar.jpg) |
| Day 8 with usage (`limit-review`: 60 min limit, 40 min/day) | [x] Mascot bubble suggests 35 (= roundTo5(40 × 0.85)). Accept and keep buttons are equal width, 44 pt. | [Review, darija](limit-day-1-screenshots/day8-review-ar.jpg) |
| Day 8 keep | [x] Limit stays 60, card gone, normal bubble back. Settings shows 60 and «next week 50». | [Keep](limit-day-1-screenshots/day8-keep-en.jpg) |
| Day 8 accept, before D-040 | [x] Limit set to the suggestion at once, card gone, Settings preview follows (70 → next week 60). Led to D-040. | [Accept](limit-day-1-screenshots/accept-over-limit-en.jpg) |
| Day 8 accept, after D-040 | [x] Bubble says «باهي! من غدوة الحدّ متاعك يولّي 35 دقيقة.» Today stays «20 من 60», HP 100. Settings shows «60 د · من غدوة 35 د». | [Home](limit-day-1-screenshots/accept-from-tomorrow-ar.jpg) · [Settings](limit-day-1-screenshots/settings-from-tomorrow-ar.jpg) |
| Day 8 without measuring-week data (`limit-review-empty`) | [x] No card, limit unchanged. | [No data](limit-day-1-screenshots/day8-no-data-ar.jpg) |
| Migration (`limit-migration`: pre-D-038 install, no limit) | [x] Limit picker opens without onboarding dots; after it, the day-8 card appears with 50 (60 × 0.85). | [Migration](limit-day-1-screenshots/migration-review-ar.jpg) |
| RTL | [x] Darija screens mirror correctly: usage bar fills right to left, primary button on the right. | — |
| Reduce Motion | [x] No new animation added; the bubble with actions reuses the existing scene layout, so the Reduce Motion behavior verified in [ui-refresh-checklist](ui-refresh-checklist.md) is unchanged. | — |
| Native plan from day 1 | [x] Covered by unit tests (`__tests__/platform/iosSetup.test.ts`): `mkday` gets `l50`/`l80`/`l100` and the shield actions as soon as a limit exists. Not observable in the simulator. | — |

Fix made during QA: the review buttons used the full-width 56 pt CTA style, which shrank to a circle inside the bubble row. `Button` now has a `compact` size (44 pt, radius 16, 16 pt text) and the two review buttons share the row equally; they stack when text is large or the screen is narrow.

## Owner notes (behavior is per spec; flagged for a decision)

- **Accepting could lower today's HP.** The new limit applied to today, so today lost the +10 under-limit bonus (seen: 88 → 78 HP after accepting 70 with 85 min used). Resolved by D-040: an accepted limit now starts the next day.
- **Migration after day 8 shows two prompts back to back** (picker, then the suggestion). Not a concern: the app has no public installs yet (owner, 2026-11-19), so only development phones can hit it.

## Still open on a real iPhone (Wave 2 device gates)

- Shield appears at the day-1 limit; «نرجع» and «5 دقايق زادة» work from day 1.
- 50/80/100% notifications fire on day 1.
- A changed limit (accept, keep, settings) re-registers the `mkday` events without losing today's counters.
