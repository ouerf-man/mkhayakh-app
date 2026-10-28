# Typography

Both fonts are free (SIL Open Font License) on Google Fonts, cover Arabic and Latin, and can be bundled in the app with no licence cost.

| Role | Font | Weights | Why |
|---|---|---|---|
| Display, numbers, wordmark | **Baloo Bhaijaan 2** (variable) | 600, 800 | Rounded and chunky, matches the round mascot. Reads playful in Arabic. |
| Body, UI, notifications | **IBM Plex Sans Arabic** | 400, 500, 600 | Very legible Arabic at small sizes, neutral next to the playful display font. |

Fallback: the iOS system Arabic font (SF Arabic). The iOS shield and notifications can't use custom fonts reliably, so they are designed to look fine in SF Arabic.

## Scale (points, iOS)
| Token | Size / line height | Font · weight | Use |
|---|---|---|---|
| `hp` | 64 / 68 | Baloo 800 | The big HP number on home |
| `display` | 32 / 40 | Baloo 800 | Screen titles, onboarding headlines |
| `title` | 22 / 30 | Baloo 600 | Card titles |
| `body` | 17 / 26 | Plex 400 | Main text, mascot speech bubble |
| `bodyStrong` | 17 / 26 | Plex 600 | Emphasis, buttons |
| `caption` | 14 / 20 | Plex 500 | Labels, chart axes |
| `micro` | 12 / 16 | Plex 500 | Badges only (minimum size) |

## Rules
- Arabic needs more line height than Latin: keep line height ≥1.45× size for body text.
- Digits: Western digits (45, not ٤٥), per D-005.
- No letter-spacing on Arabic: it breaks the joined letters.
- Text aligns to the start (right in RTL). Center only short headlines and the mascot speech bubble.
- Support Dynamic Type up to at least the accessibility XL size; the HP number may cap at 80 pt.
