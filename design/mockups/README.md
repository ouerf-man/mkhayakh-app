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
