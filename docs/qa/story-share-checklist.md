# «نهارك» story share — QA checklist (D-062)

Date: 2026-11-27. Plan: `docs/plans/2026-11-27-story-share.md` Task 8. Screenshots in
`docs/qa/story-share/`. Simulator: iPhone 17 Pro, iOS 26.3, dev client. Emulator: Pixel 9 AVD.
Moods were forced with a temporary local edit of `MockUsageSource` (minutes 10 / 120 / 200 /
280 / 400), reverted before commit. Instagram is not installed on the simulator or emulator, so
«حطّها في الستوري» was shown with a temporary `setInstagram(true)` (reverted) only to capture the
sticker file; the real Instagram hand-off is part of the device spike.

## Results

| # | Check | Result | Evidence |
|---|---|---|---|
| 1 | iOS, darija: «نهارك» for all 5 moods (happy 100, ok 68, tired 46, rotting 25, yogurt 0) | Pass after fixes F1–F5 below | `story-share/ios-ar-stories-5-moods.jpg`, `ios-ar-screen-happy.jpg` |
| 2 | iOS: «ابعثها» picture is 1080×1920 | Pass after F2 (was 3240×5760, 20 MB) | `ios-ar-story-happy-1080x1920.jpg`, `ios-ar-story-yogurt-1080x1920.jpg` |
| 3 | iOS: fonts are Baloo (mood, HP, wordmark) and IBM Plex Sans Arabic (line, chips, ask), no fallback; Arabic joins | Pass | same |
| 4 | iOS: nothing clipped; mascot sits on the card top edge | Pass after F5 (shadda of the mood name was clipped) | same |
| 5 | iOS: save to Photos from the share sheet | Pass after F6: «Save Image» appears and iOS asks for Photos access with our text. The permission was answered «Don't Allow» on the simulator, so the saved-photo step was checked on the captured file itself | `ios-save-image-permission.jpg` |
| 6 | iOS, French: one good and one bad mood, reads left to right | Pass after F4 (mood name + HP overflowed the card) | `ios-fr-stories.jpg` |
| 7 | iOS, English: one good and one bad mood, reads left to right | Pass | `ios-en-screen-and-stories.jpg` |
| 8 | Android emulator: 2 moods, off-screen capture views not blank | Pass: happy and rotting pictures are 1080×1920 and full; no on-screen fallback needed | `android-ar-screen-and-stories.jpg` |
| 9 | Android: sticker PNG transparent around the card | Pass (corners alpha 0). Sticker was 693 px wide (264 dp × 2.625) because view-shot on Android ignores `width` without `height`; review round 1 passes the measured height too, so it is 3× on both platforms (unit test; not re-run on the emulator) | `android-ar-sticker-rotting-transparent.png` |
| 10 | Darija review page | Written as `docs/qa/story-share-copy-review.md` (controller shows it to the owner); owner column empty | — |
| 11 | Puzzle chip in RTL (extra 1) | Correct as built: with the sticker's own `direction`, a plain `row` puts the text first (right) and the stars after it (left), like the mockup. Not seen on screen (needs a solved puzzle); the same rule is visible on the minutes/streak chips and footer | `ios-ar-stories-5-moods.jpg` |
| 12 | App icon in the sticker loads under Metro (extra 2) | Pass (iOS and Android), no copy to `assets/` needed | any story picture |
| 13 | Sticker PNG transparent, iOS (extra 3) | Pass: 792×1090, corners alpha 0 | `ios-ar-sticker-yogurt-transparent.png` |
| 14 | Evening card readable on night moods (extra 4) | Was a white card on the dark home; now uses the night palette (F7) | `ios-ar-home-yogurt-evening-card.jpg` |
| 15 | Small screen, iPhone SE (extra 5) | Not run: an SE simulator was created and the app installed, but access to drive it was not granted in this session. By size (375×667 pt) the preview (223×397) + toggle + buttons are taller than the screen; `Screen` scrolls, so the second button is reached by scrolling. Preview scaling is now centered (F1), so it cannot drift | — |
| 16 | JPEG sky banding at full resolution, night/yogurt (extra 6) | No banding seen. A faint vertical texture is in the Codex source art too (same in the original PNG) | `ios-ar-story-yogurt-1080x1920.jpg` |
| 17 | `ImageBackground` deprecation warning (extra 7) | Fixed (F3): View + absolute `Image`; test asserts no warning | — |
| 18 | Prebuild native config (extra 8) | Pass in a throwaway copy: `LSApplicationQueriesSchemes` = `instagram`, `instagram-stories`; Android `<queries>` has `com.instagram.android`; `READ_/WRITE_EXTERNAL_STORAGE` carry `tools:node="remove"`. Copy deleted | — |
| 19 | Device spike: «حطّها في الستوري» opens Instagram's story editor with scene behind and movable sticker (iPhone + Android phone) | Pending — owner (needs Meta App ID in `app.json` `extra.metaAppId` and real phones) | — |
| 20 | Device spike: sticker transparent inside Instagram | Pending — owner (file itself is transparent, rows 9 and 13) | — |
| 21 | Device spike: iOS 16.4 no crash (react-native-share #1506) | Pending — owner | — |
| 22 | Device spike: can the 21:00 notification route to `/share-day`? | Pending — owner. Code reading: the iOS notification comes from the Screen Time extension (`sendNotification`, payload `{ title, body }` only) and Android's from `GuardService` with the launcher intent; neither carries a route today. The evening card on home is the route for now | — |

## Fixes made in this task

- F1 `app/share-day.tsx`: the preview used `transformOrigin: 'top left'`, which in the RTL app put
  the 360-wide story off to one side and cut it. It is now centered and scaled around its center.
- F2 `app/share-day.tsx`: view-shot on iOS reads `width`/`height` as points and multiplies by the
  screen scale, so the 1080 request gave a 3240×5760 (20 MB) PNG and a 2376-wide sticker. iOS now
  divides by `PixelRatio`; Android keeps pixels.
- F3 `src/ui/share/StoryBackground.tsx`: `ImageBackground` (deprecated) replaced by a View with an
  absolute `Image` sized to the frame. A required asset carries its own 1080×1920 size, which
  wins over `absoluteFill` and zoomed the scene 3×, so the size is explicit.
- F4 `src/ui/share/StorySticker.tsx`: mood name + HP row wraps (French «Cerveau heureux 100 HP»
  overflowed the card).
- F5 `src/ui/share/StorySticker.tsx`: the sticker sets its own `direction` and uses plain `row`s.
  `row-reverse` for RTL flipped twice in the RTL app (mood name, chips and footer were in mirror
  order against the mockup). The mood name drops its fixed `lineHeight` (Baloo's own metrics, as
  `type.*` does) so iOS no longer clips the shadda («مخّ», «ولّى»).
- F6 `app.json`, `locales/*.json`: `NSPhotoLibraryAddUsageDescription` in three languages. Without
  it iOS shows no «Save Image» in the share sheet. The text is in the darija review.
- F7 `app/(tabs)/index.tsx`, `src/ui/components/Card.tsx`: the evening card follows the night
  palette on rotting/yogurt days (`Card` takes a `testID`).

## Not covered here

- Device spike rows 19–22 (owner).
- iPhone SE layout on screen (row 15).
- Puzzle chip seen on screen with a solved puzzle (row 11).
- The share sheet's «Save Image» end to end into Photos (permission answered «Don't Allow» on the
  simulator).
