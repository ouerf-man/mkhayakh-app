# Mkhayakh release assets

Canonical marks are `identity/logo/app-icon.svg` and `identity/logo/glyph-mono.svg`. Export them; never redraw them. `npm run store:logo` regenerates all logo and icon files. Node 22 and the lockfile's installed resvg version reproduce the exports byte for byte (tested in two fresh output folders).

The glyph master has a 120:110 viewBox. Its filenames specify width; heights preserve that proportion. PNG glyphs keep transparency. The App Store icon has PNG color type 2 (RGB), with no alpha channel. `app.json` uses this generated icon; the installed simulator icon changes on the next native rebuild.

Future store images and copy are listed below so their locations remain stable. This directory does not publish anything. Android assets prepare the future listing; Android tracking is not implemented.

| File (relative to store/) | Size | How made / purpose | Regenerate or check |
|---|---|---|---|
| `logo/svg/app-icon.svg` | vector | Exact master copy, no changes | `npm run store:logo` |
| `logo/svg/glyph-mono.svg` | vector | Exact master copy, no changes | `npm run store:logo` |
| `logo/png/app-icon-16.png` | 16 × 16 | Master SVG rendered by resvg | `npm run store:logo` |
| `logo/png/app-icon-32.png` | 32 × 32 | Master SVG rendered by resvg | `npm run store:logo` |
| `logo/png/app-icon-64.png` | 64 × 64 | Master SVG rendered by resvg | `npm run store:logo` |
| `logo/png/app-icon-128.png` | 128 × 128 | Master SVG rendered by resvg | `npm run store:logo` |
| `logo/png/app-icon-180.png` | 180 × 180 | Master SVG rendered by resvg | `npm run store:logo` |
| `logo/png/app-icon-256.png` | 256 × 256 | Master SVG rendered by resvg | `npm run store:logo` |
| `logo/png/app-icon-512.png` | 512 × 512 | Master SVG rendered by resvg | `npm run store:logo` |
| `logo/png/app-icon-1024.png` | 1024 × 1024 | Master SVG rendered by resvg | `npm run store:logo` |
| `logo/png/glyph-mono-256.png` | 256 × 235 | Transparent master glyph; aspect ratio preserved | `npm run store:logo` |
| `logo/png/glyph-mono-512.png` | 512 × 469 | Transparent master glyph; aspect ratio preserved | `npm run store:logo` |
| `logo/png/glyph-mono-1024.png` | 1024 × 939 | Transparent master glyph; aspect ratio preserved | `npm run store:logo` |
| `logo/app-icon-1024-store.png` | 1024 × 1024, RGB | Master SVG on its opaque blue, encoded without alpha | `npm run store:logo` |
| `logo/favicon/favicon-32.png` | 32 × 32 | Master icon rendered by resvg | `npm run store:logo` |
| `logo/favicon/apple-touch-icon-180.png` | 180 × 180 | Master icon rendered by resvg | `npm run store:logo` |
| `logo/favicon/favicon.ico` | 32 × 32 | ICO header with the exported 32 px PNG | `npm run store:logo` |
| `google-play/icon-512.png` | 512 × 512 | Master icon, future Android listing asset | `npm run store:logo` |
| `app-store/ar/listing.md` | text | Localized name, subtitle, promo, description, keywords (Task 10/11) | `npm run store:check` |
| `app-store/ar/screenshots/01.png` | 1320 × 2868, RGB | Real simulator UI + generated art + localized title (Task 10/11) | `npm run store:images` |
| `app-store/ar/screenshots/02.png` | 1320 × 2868, RGB | Real simulator UI + generated art + localized title (Task 10/11) | `npm run store:images` |
| `app-store/ar/screenshots/03.png` | 1320 × 2868, RGB | Real simulator UI + generated art + localized title (Task 10/11) | `npm run store:images` |
| `app-store/ar/screenshots/04.png` | 1320 × 2868, RGB | Real simulator UI + generated art + localized title (Task 10/11) | `npm run store:images` |
| `app-store/ar/screenshots/05.png` | 1320 × 2868, RGB | Real simulator UI + generated art + localized title (Task 10/11) | `npm run store:images` |
| `app-store/fr/listing.md` | text | Localized name, subtitle, promo, description, keywords (Task 10/11) | `npm run store:check` |
| `app-store/fr/screenshots/01.png` | 1320 × 2868, RGB | Real simulator UI + generated art + localized title (Task 10/11) | `npm run store:images` |
| `app-store/fr/screenshots/02.png` | 1320 × 2868, RGB | Real simulator UI + generated art + localized title (Task 10/11) | `npm run store:images` |
| `app-store/fr/screenshots/03.png` | 1320 × 2868, RGB | Real simulator UI + generated art + localized title (Task 10/11) | `npm run store:images` |
| `app-store/fr/screenshots/04.png` | 1320 × 2868, RGB | Real simulator UI + generated art + localized title (Task 10/11) | `npm run store:images` |
| `app-store/fr/screenshots/05.png` | 1320 × 2868, RGB | Real simulator UI + generated art + localized title (Task 10/11) | `npm run store:images` |
| `app-store/en/listing.md` | text | Localized name, subtitle, promo, description, keywords (Task 10/11) | `npm run store:check` |
| `app-store/en/screenshots/01.png` | 1320 × 2868, RGB | Real simulator UI + generated art + localized title (Task 10/11) | `npm run store:images` |
| `app-store/en/screenshots/02.png` | 1320 × 2868, RGB | Real simulator UI + generated art + localized title (Task 10/11) | `npm run store:images` |
| `app-store/en/screenshots/03.png` | 1320 × 2868, RGB | Real simulator UI + generated art + localized title (Task 10/11) | `npm run store:images` |
| `app-store/en/screenshots/04.png` | 1320 × 2868, RGB | Real simulator UI + generated art + localized title (Task 10/11) | `npm run store:images` |
| `app-store/en/screenshots/05.png` | 1320 × 2868, RGB | Real simulator UI + generated art + localized title (Task 10/11) | `npm run store:images` |
| `app-store/review-notes.md` | text | Family Controls and reviewer navigation (Task 10/11) | `npm run store:check` |
| `app-store/privacy-answers.md` | text | Data Not Collected rationale (Task 10/11) | `npm run store:check` |
| `app-store/metadata.md` | text | Category, price, age questionnaire, URLs (Task 10/11) | `npm run store:check` |
| `google-play/feature-graphic-1024x500.png` | 1024 × 500 | Brand art + mascot + darija title (Task 10/11) | `npm run store:images` |
| `social/post-1080x1350-ar.png` | 1080 × 1350 | Generated background + master mascot + local text (Task 10/11) | `npm run store:images` |
| `social/story-1080x1920-ar.png` | 1080 × 1920 | Generated background + master mascot + local text (Task 10/11) | `npm run store:images` |
| `web/og-image-1200x630-ar.png` | 1200 × 630 | Brand image; copied to site/assets (Task 10/11) | `npm run store:images` |
| `social/post-1080x1350-fr.png` | 1080 × 1350 | Generated background + master mascot + local text (Task 10/11) | `npm run store:images` |
| `social/story-1080x1920-fr.png` | 1080 × 1920 | Generated background + master mascot + local text (Task 10/11) | `npm run store:images` |
| `web/og-image-1200x630-fr.png` | 1200 × 630 | Brand image; copied to site/assets (Task 10/11) | `npm run store:images` |
| `social/post-1080x1350-en.png` | 1080 × 1350 | Generated background + master mascot + local text (Task 10/11) | `npm run store:images` |
| `social/story-1080x1920-en.png` | 1080 × 1920 | Generated background + master mascot + local text (Task 10/11) | `npm run store:images` |
| `web/og-image-1200x630-en.png` | 1200 × 630 | Brand image; copied to site/assets (Task 10/11) | `npm run store:images` |
| `source/prompts.md` | text | Image prompts, generation date and model (Task 10/11) | `manual record` |
| `source/backgrounds/*.png` | raw generated images | Text-free generated art, originals retained (Task 10/11) | `prompts.md` |
| `source/captures/ar/01–05.png` | 1320 × 2868 | Unmodified simulator captures with realistic mock usage (Task 10/11) | `xcrun simctl io <device> screenshot <path>` |
| `source/captures/fr/01–05.png` | 1320 × 2868 | Unmodified simulator captures with realistic mock usage (Task 10/11) | `xcrun simctl io <device> screenshot <path>` |
| `source/captures/en/01–05.png` | 1320 × 2868 | Unmodified simulator captures with realistic mock usage (Task 10/11) | `xcrun simctl io <device> screenshot <path>` |
