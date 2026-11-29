# Screen mockups

The approved look of every MVP screen (D-013). Use them as the visual reference when building the UI.

- `png/`: screenshots of each board, about 392 × 842 for phone screens. **Look at these** to compare your screen with the design.
- `source/`: the source of each board (`*.dc.html`) and the canvas layout (`canvas.json`). **Read these** for exact colors, sizes, spacing and darija text. You can't open them directly in a browser, because they need the design canvas's own viewer.
- Live canvas (public, read-only): https://claude.ai/artifact/TGQSC2sxg1VjgpNNvt8USz

Where the spec (`docs/specs/`) and a mockup disagree, the spec wins.

A v2 proposal (critique + redrawn home, picker, settings, welcome, stats) is in `v2/`, and the illustrated Sidi Bou terrace home that replaces v2's home is in `v3/`. Neither is **approved**: until the owner signs off, the boards below stay the reference.

| Screenshot | Source | Screen | Notes |
|---|---|---|---|
| `Brand.png` | `Brand.dc.html` | Brand sheet | App icon, wordmark, 8 colors, fonts, the 5 mascot moods |
| (in `Brand.png`) | `Mascot.dc.html` | Mascot component | `mood` prop: happy, ok, tired, rotting, yogurt |
| `Onboard1.png` | `Onboard1.dc.html` | Welcome | |
| `Onboard2.png` | `Onboard2.dc.html` | Permissions | 3 steps + privacy note |
| `Onboard3.png` | `Onboard3.dc.html` | Baseline week | |
| `Main.png` | `Main.dc.html` | Home, happy (86 HP), with the «داوي مخّك» card | In the mockup, tapping the mascot cycles its mood. In the app, a tap changes the speech bubble (spec §8). |
| `HomeTired.png` | `Main.dc.html` (mood tired) | Home, tired (47 HP) | HP < 60 → card outlined, mascot asks «عاوني نرجع لروحي… داويني» (D-023) |
| `HomeRot.png` | `HomeRot.dc.html` | Home, rotting, over the limit | Night sky, pink over-limit bar, healing card highlighted |
| `HomeYogurt.png` | `HomeYogurt.dc.html` | Home, melted (9 HP) | Healing used up: «مخّك داوى اليوم، برافو», no buttons |
| `Stats.png` | `Stats.dc.html` | Stats, month tab | Monday-first calendar, today outlined, future dashed |
| `Settings.png` | `Settings.dc.html` | Settings | Shows next week's limit as 51; the real rule gives 50 (D-014). Quiet hours and the extra-tap count are display-only in wave 1. |
| `Shield.png` | `Shield.dc.html` | iOS block screen, first hit | Native, built in wave 2; Apple fixes the layout (icon, title, subtitle, 2 buttons) |
| `Shield-no-extra-left.png` | same | Block screen after 3 «5 دقايق زادة» | The extra button is gone, and the mascot has melted |
| `Notifications.png` | `Notifications.dc.html` | Lock-screen notifications | Wave 2. The evening summary in the mockup shows HP, but wave 2 sends minutes only (see `docs/roadmap.md`). |

## Healing release (D-020 – D-023)

Screenshots of these boards are smaller (about 234 × 504) than the ones above; read `source/` for exact values.

| Screenshot | Source | Screen | Notes |
|---|---|---|---|
| `GamePicker.png` | `GamePicker.dc.html` | Game picker (bottom sheet) | 2×2 cards, best score, «اقتراح اليوم» badge |
| `GameFocus.png` | `GameFocus.dc.html` | «ركّز» — playable in the canvas | Colors: red, blue, black, purple (no yellow/green: contrast and color blindness) |
| `GameMath.png` | `GameMath.dc.html` | «حساب سريع» | 3 answer buttons |
| `GameMemory.png` | `GameMemory.dc.html` | «تفكّر» | 3×3 tiles, round dots |
| `GameOdd.png` | `GameOdd.dc.html` | «الغريب» | 4×4 mascot faces, one with different eyes |
| `GameResult.png` | `GameResult.dc.html` | Game result | «+5 HP», best score, healed today |
| `Break.png` | `Break.dc.html` | Break, countdown finished | Interactive in the canvas: 10 s countdown, «بدّل الاقتراح», «عملتها (+3 HP)» |

## Features after the MVP: where to look

One row per feature: the approved mockup (if any) and the simulator screenshots of what was built. Screenshots are the shipped look; the mockup is the reference when they disagree with the spec.

| Feature | Decision | Mockup | Built screens (screenshots) |
|---|---|---|---|
| Home / picker / stats refresh (Sidi Bou terrace) | v3 | `v3/png/` (`day`, `night`, `tired`, `yogurt`, `picker`, `stats`, …) | `docs/qa/ui-refresh-screenshots/` (`home-*.png`, `picker.png`, `stats.png`, `settings.png`, fr/en) |
| Stats «اليوم» per-app card and HP receipt | D-052 | — | `docs/qa/stats-insights-screenshots/` (`ar-day.jpg`, `ar-all.jpg`) |
| «مخاخ الحومة» daily puzzle | D-048, D-051 | `puzzle/mockup.png` | `docs/qa/hood-screenshots/` (picker, playing, hint, result, share) |
| «تاي ولا قهوة» second daily puzzle | D-067 | `tea/mockup.png` | `docs/qa/tea-screenshots/` (`01-picker` … `07-lesson2-6x6`) |
| «نهارك» Instagram story share | D-068 | `story/index.html` (sticker + scenes) | `docs/qa/story-share/` (see below) |
| Camera bar (Live Activity / Dynamic Island) | D-064 | — | `docs/qa/live-activity-screenshots/` (`compact.png`, `expanded.png`) |
| Reminders (nudges) | D-059 | — | Lines only: `docs/qa/nudges-copy-review.html` |

### «نهارك»: where the share button is

The share screen (`app/share-day.tsx`, a modal) opens from three places, all with the label «شارك نهارك» (`copy.share.homeButton`):

| Where | When | How it looks | Screenshot |
|---|---|---|---|
| Home, «نهارك حاضر» card under the healing card | 21:00 to midnight | Card with title, one line and a full-width primary button | `docs/qa/story-share/ios-ar-home-yogurt-evening-card.jpg` |
| Home, under the healing row | Before 21:00, once today has a score | Small ghost button | `docs/qa/story-share/ios-ar-home-share-button.png` |
| Stats → «اليوم» | Any time | Small ghost button under the day view (`src/ui/stats/DayView.tsx`) | `docs/qa/story-share/ios-ar-stats-share-button.png` |

The screen itself: story preview, «خبّي الدقايق» switch, «حطّها في الستوري» (hidden while there is no Meta App ID, D-069) and «ابعثها» (system share sheet): `docs/qa/story-share/ios-ar-screen-happy.jpg`. Story outputs for every mood: `ios-ar-stories-5-moods.jpg`; fr/en: `ios-fr-stories.jpg`, `ios-en-screen-and-stories.jpg`; Android: `android-ar-screen-and-stories.jpg`.
