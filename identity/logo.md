# Logo system

| Mark | File | Use |
|---|---|---|
| **App icon** | `logo/app-icon.svg` (1024 × 1024, iOS masks the corners) | Home screen, App Store, notifications |
| **Glyph (one color)** | `logo/glyph-mono.svg` (uses `currentColor`) | Small sizes, the in-app tab icon, any one-color print |
| **Wordmark** | text «مخيّخ» in Baloo Bhaijaan 2 ExtraBold, color `blue` or `ink` | Onboarding, App Store screenshots, share cards |
| **Lockup** | glyph + wordmark side by side; in RTL the glyph sits to the right of the word | Splash screen, share cards |

## App icon
- The happy مخيّخ, centered on Sidi Bou blue, framed by a lighter blue arch (a Sidi Bou Said window).
- The mascot spans about 69% of the icon width, including its outline, to keep the face clear on the iPhone Home Screen.
- Always the happy mood. The icon never shows rot moods.
- Must stay readable at 29 pt (Settings) and 40 pt (Spotlight): check the face is still visible; if not, the small sizes drop the sparkle and blush.

## Wordmark
- Before release, convert the wordmark text to outlined paths in a vector editor so it doesn't depend on the font being installed.
- Keep the shadda (ّ) — it's part of the name.
- Minimum height: 24 px.

## Don'ts
- No stretching, outlines, drop shadows or gradients.
- Don't put the color app icon on top of a busy background; use the one-color glyph there.
- Don't swap the Arabic wordmark for Latin "Mkhayakh" in the app. Latin is only for URLs and store metadata.
