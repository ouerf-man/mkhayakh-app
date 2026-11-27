# «نهارك» — share today's brain to an Instagram story

- Date: 2026-11-27 · Decision: D-068 · Status: approved by the owner in chat
- Mockup: `design/mockups/story/index.html` (draft v2, approved). Critique: `.impeccable/critique/`.
- Research: `docs/research.md` § "Instagram story sharing (research, 2026-11-27)".

## 1. Goal

Users post their brain of the day to their Instagram story, the way people post Spotify cards or
Duolingo streaks. Every story is an ad for Mkhayakh. Good days brag, bad days roast; both are fun
to post, and the bad ones are the funnier ones.

Success: a user can go from the evening card on home to a posted story in three taps
(evening card → «حطّها في الستوري» → Instagram's «Your story»).

Out of scope (v1): video or animated stories, a weekly or monthly card, a clickable link inside the
story (Meta does not honour it for apps like ours), any count of shares (no analytics, AGENTS.md).

## 2. What the user sees

### 2.1 Entry points
1. **21:00 evening notification** (D-017 item 7). Its lines gain a share hint. Tapping it opens the app; from 21:00 to midnight home shows a «نهارك حاضر» card with the share button, below the healing card. (A direct route from the notification needs a payload the iOS extension action does not carry; see the device spike.)
2. **Home**: during the day a small ghost share button («شارك نهارك») sits below the home content; from 21:00 the evening card above replaces it.
3. **Stats «اليوم»** (D-052): the same button at the top of the HP receipt.

All three open the same screen at any time of day. The card always shows today's numbers as they
are now; before 21:00 the screen title says «نهارك لتوّا» instead of «نهارك».

### 2.2 «نهارك» screen (`app/share-day.tsx`)
- The 9:16 story preview (the real rendered story, scaled to fit).
- Primary button **«حطّها في الستوري»** → opens Instagram's story editor with the card loaded.
- Secondary button **«ابعثها»** → the system share sheet with the full 9:16 picture
  (WhatsApp, Snapchat, Messages, save to Photos through the sheet).
- One toggle **«خبّي الدقايق»**: removes the minutes chip. Remembered between days.
- If Instagram is not installed, the primary button is hidden and «ابعثها» becomes primary.
- A close button; nothing is shared without a tap.

### 2.3 The story (approved mockup)
The story has two layers, as Instagram's API allows:

**Background image (1080×1920 PNG)**: the Sidi Bou terrace scene for the mood.

| Mood | HP | Scene |
|---|---|---|
| happy · ok | 60–100 | `scene-day` |
| tired | 40–59 | `scene-tired` |
| rotting | 20–39 | `scene-night` |
| yogurt | 0–19 | `scene-yogurt` |

The scenes in `design/mockups/v3/art/` are 1024×1536 (2:3). Codex makes 9:16 versions of the four
scenes (extend the sky at the top and the terrace at the bottom, do not redraw) into
`assets/share/scene-<name>.png` at 1080×1920 (D-027 allows Codex for marketing art).

**Sticker (transparent PNG, ~800 px wide)**, in the user's app language, RTL for darija:
1. مخيّخ in today's mood, about 170/264 of the card width, sitting on top of the card and
   overlapping its top edge (drawn with the app's `Mascot` art, no animation).
2. Mood name (Baloo 800, mood outline color) + HP pill (`<hp> HP`, mood fill behind ink text).
3. One line in quotes, picked at random from the mood's list (§3).
4. Chips, in this order, each only when it applies:
   - minutes today: «<n> دقيقة سكرول» on the mood fill (hidden by «خبّي الدقايق»);
   - streak: «<n> أيّام تحت الحدّ» on `sun`, only when the streak (D-052) is ≥ 1;
   - puzzle: «مخاخ الحومة #<n>» + 1–3 drawn stars on `blueSoft`, only when today's daily puzzle is solved.
5. The viewer hook «و إنتي، قدّاش HP متاعك اليوم؟» in blue.
6. Footer: app icon (rounded) + «Mkhayakh» wordmark (Baloo 800, blue) + «في App Store و Play».

Card: `bg` cream, radius 28 (at 1/3 scale), soft shadow. Fonts Baloo Bhaijaan 2 and IBM Plex Sans
Arabic (bundled). Western digits (D-005). No emoji (D-041), stars are SVG.

In Instagram the user can move, resize or delete the sticker, put it on their own photo, and add a
link sticker themselves.

The **share-sheet picture** («ابعثها») is the same two layers flattened into one 1080×1920 PNG,
with the sticker centred in the lower half (as in the mockup).

## 3. Copy

New block `copy.share` in `src/core/copy/{ar-TN,fr,en}.ts`. No hardcoded strings. Darija follows
D-025 and D-041 (no gendered nouns, «اغزر» not «شوف», «تاعب», etc.).

- `title` «نهارك» / «نهارك لتوّا», `toStory` «حطّها في الستوري», `send` «ابعثها», `hideMinutes`
  «خبّي الدقايق», `homeButton` «شارك نهارك», `ask` «و إنتي، قدّاش HP متاعك اليوم؟», `minutes(n)`,
  `streak(n)`, `puzzle(n)`, `stores` «في App Store و Play», `shareText` (one line for the share sheet:
  the ask + the site link `LINKS.site`).
- `lines: Record<Mood, string[]>`, 4 lines per mood. Happy and ok brag, tired / rotting / yogurt
  roast. Drafts from the mockup:
  - happy «اليوم أنا اللي غلبت السكرول»
  - ok «مخّي باقي يخدم، الحمد لله»
  - tired «الريلز كلاو من مخّي شويّة»
  - rotting «مخّي يتعفّن، و الذبّان بدا يدور»
  - yogurt «حطّوني في الفريجيدار خير»
- When the user has turned off «تمسخير مخيّخ» (`roastOn: false`), tired / rotting / yogurt use a
  gentle list `linesGentle` instead (e.g. «غدوة نرجع خير»).
- Evening notification: one line per tone gains the share hint, e.g. neutral «ملخّص اليوم حاضر،
  ايجا شارك مخيّخ في الستوري».
- **Owner review**: all new darija lines go to the owner on a copy review page before release
  (as in D-025 / D-041). French and English are written alongside.

## 4. How it is built

### 4.1 Units
| Unit | Where | Does | Tested by |
|---|---|---|---|
| `buildStoryCard(input)` | `src/core/share/card.ts` | Pure. From `{ hp, mood, minutes, streak, puzzle?, hideMinutes, roastOn, lang, seed }` returns what to draw: scene name, line, chips, ask. Line pick is seeded by the date so it does not change on every open. | unit tests |
| `StorySticker`, `StoryBackground` | `src/ui/share/` | React Native views drawing the §2.3 layers. | render tests |
| `StoryShare` interface | `src/platform/StoryShare.ts` | `canShareToInstagram()`, `shareToInstagramStory({ backgroundPath, stickerPath, topColor, bottomColor })`, `shareImage(path, text)`. iOS and Android implementations behind it, a mock for tests (same idea as `UsageSource`, D-004). | mock in screen tests |
| «نهارك» screen | `app/share-day.tsx` | Builds the card, renders the two views off-screen, captures them, calls `StoryShare`. | screen tests |

### 4.2 Capture and share
- Capture: `react-native-view-shot` `captureRef` of the two off-screen views at 1080×1920 and
  ~800 px wide, `format: 'png'`, `result: 'tmpfile'`, after fonts and the scene image have loaded.
  The sticker view has a transparent background.
- Share: `react-native-share` `Share.shareSingle({ social: INSTAGRAM_STORIES, appId, backgroundImage,
  stickerImage, backgroundTopColor, backgroundBottomColor })`, with top/bottom colors from the scene
  (sky and terrace), used by Instagram only while the image loads.
- `appId` is the owner's Meta (Facebook) App ID, stored in `app.json` `extra.metaAppId`. It is a
  public value, not a secret. No Facebook SDK.
- iOS: `LSApplicationQueriesSchemes` gets `instagram-stories` and `instagram` (through the library's
  config plugin; add `instagram-stories` ourselves, the README example omits it).
- Android: intent `com.instagram.share.ADD_TO_STORY` through the same library; `<queries>` for
  `com.instagram.android`; FileProvider `content://` URIs.
- Fallback: `canShareToInstagram()` false → share sheet only. A cancelled share is not an error.
- If `react-native-share` misbehaves on RN 0.88 / New Architecture during the spike, replace it with
  a small local Expo module in `modules/story-share` (~60 lines Swift + Kotlin) behind the same
  `StoryShare` interface.

### 4.3 Data
Everything the card needs is already on the device: HP and mood (score engine), minutes
(threshold counters), streak (D-052), today's puzzle result (D-048). On iOS per-app minutes stay in
Apple's sandboxed report (D-047), so the card never shows them. Nothing new is stored except the
`hideMinutes` preference. Nothing is sent anywhere except the picture the user chooses to post.

### 4.4 Notification
The notification text stays static (D-017 item 7). Home shows the evening card from 21:00 until midnight (`app.now()`). A direct `/share-day` route from the notification is checked in the device spike and added only if both platforms support it.

## 5. Errors and edge cases
- Usage unknown (no permission, first day, D-031): the share buttons are hidden; no card with a
  fake perfect score.
- Measuring week (D-038): sharing works; the minutes chip shows real minutes, HP as computed.
- Capture fails (font or image not loaded): retry once after load; then show «ما نجّمتش نحضّر
  الصورة، عاود» with a retry button.
- Instagram opens but the user backs out: nothing to do.
- Instagram rejects the App ID ("app doesn't support sharing to Stories"): we cannot detect this;
  the device spike must confirm the owner's App ID works before release.
- Language: the card uses the app language; in French/English the sticker is LTR.
- Accessibility: buttons have labels; the preview has an accessibility label that reads the mood,
  HP and line. Reduce Motion is not affected (no animation).

## 6. Testing
- Unit: `buildStoryCard` (scene per HP band, chip rules, hide minutes, streak 0, puzzle unsolved,
  `roastOn` false → gentle lines, same line all day for one date, all three languages).
- Render: sticker and background for each mood; snapshot of chips.
- Screen: «نهارك» with the mock `StoryShare`: Instagram present / absent, toggle remembered, unknown
  usage hides buttons, evening card from 21:00 opens the screen.
- `npm test`, `npm run typecheck`, `npm run lint` pass.
- Device spike (needs the owner's App ID, a real iPhone and an Android phone or emulator with
  Instagram): the sticker and background arrive in the story editor; Arabic text and fonts render in
  the PNG; the share sheet path works; iOS 16.4 and the newest iOS.

## 7. Owner steps
1. Create a free Meta developer app at developers.facebook.com and send the App ID.
2. Review the new darija lines on the copy review page.
3. Approve the four 9:16 scenes Codex makes.

## 8. Later
- Animated video story (mascot breathing or melting), streak milestone cards (7 / 30 / 100 days),
  a weekly «brain report» card (roadmap), personal-best HP card.
