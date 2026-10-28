# Colors

8 core colors + 5 mascot mood colors. Contrast is WCAG 2.x, measured 2026-10-28.

## Light theme
| Token | Hex | Role | Contrast |
|---|---|---|---|
| `bg` | `#FBF6EE` | Jasmine cream — page background | — |
| `card` | `#FFFFFF` | Cards, sheets | — |
| `ink` | `#24161D` | Main text (warm near-black) | 16.2 on bg |
| `ink2` | `#6B5A62` | Secondary text | 6.0 on bg |
| `border` | `#E9DFD3` | Hairlines, dividers | decorative only |
| `blue` | `#1D5C9E` | **Primary.** Sidi Bou blue — buttons, links, active tab | 6.3 on bg · white on blue 6.8 |
| `blueSoft` | `#DCE8F6` | Blue tint — selected chips, info panels | blue text on it 5.5 |
| `pinkDeep` | `#B8386E` | Brand pink for text/accents ("praise" highlights) | 5.1 on bg |
| `sun` | `#F2B33D` | Jasmine yellow — sparkles, streaks, rewards | **fill only** (1.7 on bg); ink text on sun 9.4 |

## Dark theme ("Tunis night")
| Token | Hex | Contrast |
|---|---|---|
| `bg` | `#121829` | — |
| `card` | `#1C2440` | — |
| `ink` | `#F5EEE6` | 15.4 on bg |
| `ink2` | `#B4A9B0` | 7.8 on bg |
| `blue` | `#8DB8EE` | 8.6 on bg · button text uses `bg` color on it (8.6) |
| `pink` | `#F4A6C1` | 9.3 on bg |
| `sun` | `#F2B33D` | 9.5 on bg |

## Mascot mood colors (illustration only)
| Mood | HP | Fill | Outline |
|---|---|---|---|
| مخّ فرحان | 80–100 | `#F4A6C1` | `#B34A72` |
| لاباس | 60–79 | `#F2BDCB` | `#B85E7C` |
| تعبان | 40–59 | `#E8C0B0` | `#A86A5A` |
| يتعفّن | 20–39 | `#BCC78C` | `#6E7A3A` |
| ولّى ياغورت | 0–19 | `#A6B373` | `#5E6A2E` |

The HP bar and mood chips reuse these fills, with `ink` text on top (ink on pink 9.2).

## Rules
- **Green means rot here.** The mascot turns green as it rots, so never use green for "success". Success and praise use `blue` or `pinkDeep`. Errors use `pinkDeep` plus an icon.
- `sun` and `pink` fills never carry text in their own color. Put `ink` text on them.
- Mood is never shown by color alone: every mood also has a face, a name («تعبان») and an HP number (≈8% of men are colour-blind).
- Neutrals (`bg`, `card`, `border`, `ink2`) cover most of every screen. Blue is for actions, not decoration.
- Don't pair `blue` with the rot greens in one component — it reads as a muddy mess.
