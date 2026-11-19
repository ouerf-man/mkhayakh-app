# Logo system

| Mark | File | Use |
|---|---|---|
| **App icon** | `logo/app-icon.svg` (1024 × 1024, iOS masks the corners) | Home screen, App Store, notifications |
| **Glyph (one color)** | `logo/glyph-mono.svg` (uses `currentColor`) | Small sizes, the in-app tab icon, any one-color print |
| **Wordmark** | text «مخيّخ» in Baloo Bhaijaan 2 ExtraBold, color `blue` or `ink` | Onboarding, App Store screenshots, share cards |
| **Lockup** | glyph + wordmark side by side; in RTL the glyph sits to the right of the word | Splash screen, share cards |

## App icon
- The happy مخيّخ (same shape and face as in the app), centered on a sky gradient that ends in Sidi Bou blue (`#6FB3F2` → `#1D5C9E`), with a small white jasmine (mechmoum) tucked on its top-right lobe (D-044).
- The icon version is softly shaded: a pink radial gradient, one white shine on the top-left lobe, a slightly bolder outline and face, and a soft drop shadow.
- The mascot spans about 78% of the icon width, including its outline, close to the size of other apps' marks but never touching the edges.
- Always the happy mood. The icon never shows rot moods.
- Must stay readable at 29 pt (Settings) and 40 pt (Spotlight): check the face is still visible; if not, the small sizes drop the sparkle and blush.

## Wordmark
- Before release, convert the wordmark text to outlined paths in a vector editor so it doesn't depend on the font being installed.
- Keep the shadda (ّ) — it's part of the name.
- Minimum height: 24 px.

## Don'ts
- No stretching, outlines, drop shadows or gradients — except the app icon's own shading and sky gradient above.
- Don't put the color app icon on top of a busy background; use the one-color glyph there.
- Don't swap the Arabic wordmark for Latin "Mkhayakh" in the app. Latin is only for URLs and store metadata.
