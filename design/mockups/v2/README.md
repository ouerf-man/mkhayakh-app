# Mockups v2 (proposal, not approved)

Status: **proposal** (2026-11-18). The approved boards are still the ones in `../png` and `../source` (D-013). Nothing in the app changes until the owner signs off. After sign-off, a new decision supersedes D-013.

- `index.html`: all boards in one standalone file. Open it in any browser. `?s=home` (also `home-rot`, `picker`, `settings`, `welcome`, `stats`) shows one screen at 390 × 844.
- `png/`: exports at 2× (780 × 1688), made with headless Chrome.

Brand tokens, fonts, mascot shapes and darija copy are unchanged. The copy comes from `src/core/copy/ar-TN.ts`.

## Critique of v1 (impeccable, native review)

What works: the mascot moods (shape + face + name + number, never color alone), the Sidi Bou window as a local cue, the rule that green means rot, and the darija voice.

| # | Issue | Severity | Where |
|---|---|---|---|
| 1 | Signed HP numbers break in RTL: «+5 HP» shows as «HP 5+», «−5 HP» as «HP 5−», «+0 / 15 HP» as «HP 15 / 0+». | P1 | Home heal card, game result, picker line, shield buttons, settings |
| 2 | Settings uses web checkboxes and a custom card stack instead of iOS switches and an inset grouped list. Fluent iPhone users read it as a ported web page. | P1 | Settings |
| 3 | Home is a pile of cards: the window sits inside a beige card, then HP, chip and trend float apart, then two more cards. The mood shows three times (face, chip, bubble), and nothing leads. | P2 | Home (all moods) |
| 4 | The 2×2 game cards are the generic "icon in a circle + title + text" pattern; nothing shows what the game is. | P2 | Game picker |
| 5 | The settings gear sits in the home header and in the tab bar: two doors to the same room. | P2 | Home |
| 6 | In the calendar, each day shows date and HP at the same size and weight, so neither reads first. The two stat cards below copy the "hero metric" template. | P2 | Stats |
| 7 | Onboarding and the result screen put the mascot in a plain blue circle, the stock illustration frame; the window world only appears later, on home. | P3 | Welcome, game result |
| 8 | Trend arrows are text glyphs (▲ ▼) next to drawn icons. | P3 | Home, stats |

## What v2 changes

| Board | Change |
|---|---|
| `home` | The window stands on the page with no card around it. The jasmine sprig hangs from the wall, and the bubble's tail points at the mascot. HP, «HP» and the mood name read as one line under the sill (no chip). The usage bar splits TikTok and Instagram. One card only, the heal card, with a 3-step progress bar. No header gear. |
| `home-rot` | Night falls in the window (moon, stars). The bar runs past a limit mark in pink. The heal card is the one lit thing on the page, and its title becomes the mascot's ask («عاوني نرجع لروحي»). |
| `picker` | Each card shows the game itself: a red «أزرق», «7 + 5» with answers, the 3×3 dots, the mascot faces. Today's pick takes the full row, outlined in blue. |
| `settings` | An iOS inset grouped list in three groups. iOS switches use the brand tint, the limit has a native-style stepper, and privacy and the disclaimer become group footers instead of a blue box. Adds the «قلّنا رأيك» and sources rows. |
| `welcome` | Opens on the same window as home, so the world starts at hello. The blue circle is gone. |
| `stats` | The HP number is big inside each day, with the date small in the corner. The grid columns are equal. The two stat cards become one split row. |

All signed HP values are wrapped as isolated LTR text. In React Native, wrap the token in U+2066 … U+2069 (LRI … PDI) in the copy helpers. This fixes issue 1 everywhere, including the shield, where we only control the text.

## Not covered yet

The shield, notifications, the break and game screens, and the result screen keep v1. Issue 1 (bidi) applies to them all the same. Dark mode beyond the night home is not drawn.
