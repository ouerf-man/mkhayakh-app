# Research notes

Collected 2026-10-28. Re-check platform facts before relying on them; forum reports can go stale.

## Competitor: Brainrot (Yonatan Smolyar, iOS)

- Features: brain avatar that decays live while using "rot" apps, focus score, calendar with a daily brain emoji, home-screen widget, app/website blocking, focus timer, schedules, mindful breaks, streaks, themes, "Screen Time Receipt" intervention.
- Onboarding: 28 steps — brain decays on a slider, attention-profile quiz ("The Nighttime Scroller"), "years of life lost" screen, then a hard paywall and a "50% OFF FOREVER" exit offer.
- Pricing: everything behind a subscription ($4.99/week up to ~$50).
- Rating: 4.5 from ~23K ratings.
- User complaints: pay before trying, manipulative discount, default setup "bricks your phone", automations reset, widget shows wrong numbers, only one block group, 50-app limit, clunky tabs.
- Similar apps: Derot ("Brain Health Score"), NoRot (Focus Score, on-device data), another "BrainRot" (Brain Score starts at 100% daily).
- Our edge: free, short onboarding, gentle defaults, Tunisian darija and humor.

Sources: [App Store](https://apps.apple.com/us/app/brainrot-screen-time-control/id6744338972), [onboarding teardown](https://screensdesign.com/showcase/brainrot-screen-time-control), [mergeek](https://mergeek.com/latest/yEQ0bn137KyWdwjz), [Derot](https://mwm.ai/apps/screen-time-control-derot/6784308174)

## iOS platform limits (Screen Time API)

- Frameworks: FamilyControls (authorization + app picker), DeviceActivity (schedules, threshold events), ManagedSettings (shields).
- Needs the Family Controls **distribution** entitlement from Apple, for the main app and every extension. Without it, triggers are ignored in TestFlight / App Store builds.
- The app can't read raw usage numbers. It only gets "threshold reached" events from the `DeviceActivityMonitor` extension. `DeviceActivityReport` can show exact usage, but it is display-only (SwiftUI) and its data can't leave the extension.
- The app picker returns opaque tokens: the app never learns which app is TikTok. The user must pick the apps.
- No live "user is scrolling now" signal. No way to count app opens.
- Extensions run as separate processes, can't run JavaScript, ~6 MB memory limit. Main app and extensions share data through an App Group.
- Developers report wrong `eventDidReachThreshold` firing on iOS 26 (maybe fixed in 26.1, unconfirmed). Test on a real device early.
- Doesn't work in the simulator.
- CallKit "fake calls" get rejected (VoIP only).
- Library: [react-native-device-activity](https://github.com/kingstinct/react-native-device-activity) — iOS 15+, needs an Expo custom dev client.

Sources: [Apple forums – Family Controls](https://developer.apple.com/forums/tags/family-controls), [Apple forums – Device Activity](https://developer.apple.com/forums/tags/device-activity), [library overview](https://awesome.ecosyste.ms/projects/github.com%2Fkingstinct%2Freact-native-device-activity)

### Library check against our features (2026-10-28, README only, not tested on a device)

| Feature | Library supports it? | Wave 2 impact |
|---|---|---|
| Threshold events → minute counters | Yes (named events, "not built for time tracking out of the box") | As planned; event reporting can be unreliable, so test early |
| Notifications from the monitor extension | Yes | As planned |
| Shield title, subtitle, buttons, colors | Yes | As planned; text uses the iOS system font, not our brand fonts |
| Shield icon = **our mascot image** | No — SF Symbols only | Custom Swift `ShieldConfiguration` (Apple's API accepts a `UIImage`) |
| «5 دقايق زادة» timed unblock | Not documented (only `defer` / `close`) | Custom Swift in the shield action: unblock, then re-block 5 min later |
| Per-app minutes (TikTok vs Instagram) | Not directly | Needs one event set per app, or Apple's `DeviceActivityReport` view embedded in the app (display-only); else show the total only (spec §9) |
| Max 20 monitors at once | Limit | Our plan uses ~4 (day, 2 night windows, evening) |
| App picker | Yes, but can crash | Needs a fallback / retry UI |

Sources: [react-native-device-activity README](https://github.com/kingstinct/react-native-device-activity)

## Android platform notes (for later)

- `UsageStatsManager` (user grants usage access in settings) gives per-app minutes, sessions and opens.
- Live foreground detection: foreground service polling, or AccessibilityService (Play policy declaration required).
- `USE_FULL_SCREEN_INTENT`: since Android 14, granted by default only to calling and alarm apps; others must ask the user. Play Console declaration required.

Sources: [Play full-screen intent policy](https://support.google.com/googleplay/android-developer/answer/13392821), [AOSP full-screen intent limits](https://source.android.com/docs/core/permissions/fsi-limits?hl=ja)

## Research behind the score

- No validated "brain rot" metric exists. The score is a fun estimate built on research trends, not a medical measure.
- Short-form video: the 2025 Psychological Bulletin meta-analysis "Feeds, Feelings, and Focus" linked heavier short-form video use to poorer attention and inhibitory control.
- Limiting use: Hunt et al. 2018 (University of Pennsylvania) — limiting social media to 30 min/day reduced loneliness and depression. Basis for the 30 min/day target.
- Night use: late-night screen use is linked to worse sleep — basis for counting night minutes double.

## Wave 2 library API (react-native-device-activity 0.6.1, read from the package source, 2026-10-28)

- Config plugin: `["react-native-device-activity", { appGroup, copyToTargetFolder }]`; Team ID comes from `ios.appleTeamId`. Creates targets `ActivityMonitorExtension`, `ShieldConfiguration`, `ShieldAction` (bundle IDs `<app>.<Target>`), each with a copy of the library's `Shared.swift` (global `userDefaults` = App Group store). Extensions default to iOS 18.0 (we set 16.4, D-056). `copyToTargetFolder` overwrites `targets/` on every prebuild unless set to `false`.
- Authorization: `requestAuthorization('individual')` returns nothing and throws on denial; `getAuthorizationStatus()` → `0` not determined, `1` denied, `2` approved (can read `0` briefly after the user answers).
- Picker: `DeviceActivitySelectionView` → `onSelectionChange(e)` with `e.nativeEvent.familyActivitySelection` (token), `applicationCount`, `categoryCount`. Save with `setFamilyActivitySelectionId({ id, familyActivitySelection })`; read with `getFamilyActivitySelectionId(id)` (sync). Known issues: picker crashes (#96, README), iOS 26 turns picked apps into a category (#95), `onSelectionChange` sometimes silent (#66).
- Monitoring: `startMonitoring(name, { intervalStart, intervalEnd, repeats }, events[])`, each event `{ eventName, familyActivitySelection: token, threshold: { hour, minute }, includesPastActivity? }`; `stopMonitoring(names?)`. Apple: max 20 activities, interval ≥ 15 min, ≤ 1 week. Events per activity: no documented limit (spike checks 120). `getEvents()` keeps only the **last** fire time per event. Names must not contain `_`.
- Background actions: `configureActions({ activityName, callbackName, eventName?, actions })`, callbacks `intervalDidStart`, `intervalDidEnd`, `eventDidReachThreshold` (+ warnings). Actions include `blockSelection { familyActivitySelectionId, shieldId }`, `unblockSelection`, `sendNotification { payload: { title, body } }`, `startMonitoring { activityName, deviceActivityEvents, intervalStartDelayMs, intervalEndDelayMs }`. Notification text has no data placeholders. Thresholds may not fire 100% reliably (#77, #79).
- Shield: `updateShieldWithId(config, { primary, secondary? }, id)`; config fields `title`, `subtitle`, colors `{ red, green, blue }`, `iconAppGroupRelativePath` (PNG copied into `getAppGroupFileDirectory()` with `copyFile`), button labels. Buttons: `{ behavior: 'close' | 'defer', actions? }`. `openApp` doesn't work (#81). No remaining-count placeholder → one prepared shield per remaining count.
- Shared storage: `userDefaultsGet/Set/All`, `getAppGroupFileDirectory`, `copyFile(src, dest, overwrite)`.
- No `DeviceActivityReport` support (PR #20 unfinished).

## Block-screen facts (draft 2026-10-29 — owner reviews darija; wording stays "linked to", never "causes")

Shown one per day as the block screen's subtitle (D-022). Each line ≤ ~100 characters so the iOS shield shows it whole.

| # | Darija (draft) | What the study found | Source |
|---|---|---|---|
| 1 | دراسة على قرابة 100 ألف شخص: اللي يتفرّجو برشا في الفيديوات القصار تركيزهم أضعف. | Meta-analysis of 71 studies, 98,299 people: heavier short-form video use linked to poorer attention (r ≈ −.38) and inhibitory control. Correlational. | Nguyen et al., *Psychological Bulletin* 151(9), 2025, doi:10.1037/bul0000498 |
| 2 | الريلز مرتبطة بضعف التحكّم في النفس: كل ما تزيد، كل ما يصعب عليك تسكّر. | Same meta-analysis: weaker inhibitory control; compulsive use mattered more than minutes. | Nguyen et al. 2025 |
| 3 | إشعار واحد برك، حتى من غير ما تحلّو، يقصّلك التركيز و يزيّد الأغلاط. | 166 students: a notification alone (not answered) significantly hurt performance on an attention task. | Stothart, Mitchum & Yehnert, *J. Exp. Psych.: HPP*, 2015, doi:10.1037/xhp0000100 |
| 4 | التليفون في الفرش قبل النوم مرتبط بنوم أقل و نعاس أكثر في النهار. | Meta-analysis, ~125,000 children/teens: bedtime device use linked to inadequate sleep (OR 2.17) and daytime sleepiness (OR 2.72). | Carter et al., *JAMA Pediatrics* 170(12), 2016, doi:10.1001/jamapediatrics.2016.2341 |
| 5 | ضو الشاشة في الليل يأخّر هرمون النوم و يخلّيك تفيق تاعب أكثر. | Lab study: reading on a light-emitting screen before bed suppressed melatonin, delayed the body clock and reduced next-morning alertness vs a printed book. Small (12 adults). | Chang et al., *PNAS* 112(4), 2015 |
| 6 | مدّة تركيزنا على شاشة وحدة كانت قرابة دقيقتين و نص في 2004، و توّا 47 ثانية برك. | Average time on one screen before switching, measured in workplace field studies; not a biological limit. | Gloria Mark (UC Irvine), *Attention Span*, 2023; UC Newsroom 2024 |
| 7 | اللي نقّصو السوشيال ميديا لـ 30 دقيقة في النهار حسّو بوحدة و حزن أقل بعد 3 جمعات. | Randomized experiment, 143 students: limiting social media to ~30 min/day reduced loneliness and depression. | Hunt et al., *J. Social & Clinical Psychology* 37(10), 2018 |
| 8 | «Brain rot» هي كلمة العام 2024 عند Oxford: تدهور المخّ من كثرة المحتوى التافه. | Oxford University Press Word of the Year 2024. | [Oxford University Press, Dec 2024](https://corp.oup.com/news/brain-rot-named-oxford-word-of-the-year-2024/) |

Not used on purpose: "text neck = 27 kg" (a model estimate, often misquoted), "dopamine addiction" claims (pop science), the "brain drain from a phone's presence" effect (replications mixed).

Sources: [PsyPost on Nguyen 2025](https://www.psypost.org/large-meta-analysis-links-tiktok-and-instagram-reels-to-poorer-cognitive-and-mental-health/), [APS on Stothart 2015](https://www.psychologicalscience.org/news/motr/youre-distracted-even-when-you-ignore-that-text.html), [Carter 2016 (Cardiff)](https://orca.cardiff.ac.uk/91557/), [Chang 2015 (PubMed)](https://pubmed.ncbi.nlm.nih.gov/25535358/), [UC Newsroom on Gloria Mark](https://www.universityofcalifornia.edu/news/how-sharpen-your-attention-and-meet-your-goals-2024)

### Wave 3 public-page hosting disclosure (2026-11-06)

GitHub Pages is static hosting, but GitHub records visitors’ IP addresses for security. The localized privacy pages distinguish the app’s local-only usage storage from web hosting logs; no analytics, remote fonts or embedded Instagram resources are loaded. Primary source: [GitHub Pages documentation](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages). Instagram opens only after a user follows a link.

### Wave 3 Apple metadata checks (2026-11-06)

The owner approved D-034 after checking [Apple’s current age-rating definitions](https://developer.apple.com/help/app-store-connect/reference/app-information/age-ratings-values-and-definitions): self-care/lifestyle advice is Health or Wellness Topics; use accurate answers and the resulting rating, rather than promising 4+. Current guidance suggests 9+ on OS 26+ (inference for this app), with regional/older-OS outcomes assigned by Apple. [Apple’s platform reference](https://developer.apple.com/help/app-store-connect/reference/app-information/platform-version-information) specifies a 100-byte keyword field and actual Support URL contact information. The checker enforces UTF-8 bytes as well as the planned code-point limits, and public support includes the owner-approved email.

## Instagram story sharing (research, 2026-11-27)

Research only, nothing built. Claims marked *unverified* come from search summaries or third-party blogs, not a primary page.

### Part 1 — Product and marketing research

**Why it matters for growth.** Share cards are free ads: the user's own post carries the brand to their followers. No backend needed (fits the no-backend rule in AGENTS.md).

| App | Card | Layout / motion | Branding | When offered | Why people share |
|---|---|---|---|---|---|
| Spotify Wrapped | One card per "story" (top artist, minutes) | Vertical story cards, styled like Stories (2019). Static vs animated: *unverified* | Spotify logo (*unverified*) | Once a year, December | Identity flex. 2025: 500M shares in first 24h, +19% vs 2024 (via AOL/press, *secondary*). 2024: 2M+ X posts (Sprinklr, vendor) |
| Spotify "share song" | Cover art sticker on coloured background; since Aug 2025 plus audio clip | Sticker over gradient | Clickable "Play on Spotify" link top-left; viewers tap sticker to open | On demand from Share menu | Taste, recommendation |
| Duolingo streak | Owl + flame + "I reached a streak" | Square static image; animation lives on the celebration screen | Owl is the brand; link *unverified* | Milestones (7/30/100/365, *third-party*) | Flex. Duolingo says "thousands share streaks daily"; streak is its top growth lever (Lenny's Newsletter). "5-10x sharing" claim is *unverified* |
| Strava | "Sticker Stats": transparent PNG, route + distance + time | Sticker only; user adds own photo | Logo on sticker; deep links (Branch) | After each activity | Proof of effort. No paid acquisition; sharing is a by-product of use |
| Nike Run Club | Route image or photo + run stats | Details *unverified* | *unverified* | After a run | Flex |
| Apple Fitness | Rings / workout summary | Users report Instagram cropping issues | *unverified* | After workout, daily summary | Ring-closing flex |
| BeReal | Post image | Static | Small "bere.al/username" watermark (2022, PetaPixel); Recap video has none | After posting | Authenticity, friends |
| Wordle | Emoji grid as text, spoiler-free | Clipboard text, no image | None at first, mystery drove curiosity | Right after the daily puzzle | Brag + compare without spoilers. Players invented it, Wardle added the button. Went from 300k to 2M+ players in Jan 2022 (*secondary*) |
| Hevy (Meta case study) | Workout summary | Stories | Logo | After workout | 31% of shared content goes via IG/FB Stories (Meta success story, vendor-published) |
| Opal, one sec, ScreenZen, Brainrot (Smolyar) | No share card found | — | — | — | Opal has weekly report + "milestones to share" (App Store text). **Open niche for a roast-friendly screen-time card** (inference from absence) |

**Lessons for Mkhayakh**
1. **One hero: mascot in current mood + giant HP number.** Minutes and streak are small chips. The 5 moods are the content; give each a short darija roast/flex caption (copy in i18n, D-025 word choices).
2. **Make bad days shareable.** Rotting/yogurt is funnier than happy. Wordle and Strava show people share both brag and absurdity. Never hide the button on a bad day.
3. **Offer share at the moment of truth:** end-of-day when the score locks, plus streak milestones (Duolingo 7/30/100) and a personal-best HP. One prominent button, no nagging.
4. **Sticker over mood-coloured gradient** (Strava/Spotify pattern): user can drop their own photo, move or resize it. Also render a full 9:16 PNG (1080x1920) for the background and for other apps.
5. **Brand with no backend:** wordmark + short store URL (or QR) bottom centre, inside the safe zone. No handle or username (we have no accounts). BeReal's short-URL watermark shows this works.
6. **Static PNG first.** Duolingo keeps cards static and animates the in-app celebration. Video (IG allows 20 s) is v2.
7. **Privacy toggle:** let the user hide minutes and show only mood + HP (Strava hides stats). Per-app minutes are not available on iOS anyway (sandboxed report extension).
8. **RTL polish is the differentiator:** right-aligned darija, check Arabic vs Latin digits, no clipped glyphs, readable at thumbnail size. Capture with the card's fonts loaded.
9. **Also offer plain share sheet** (image + one-line text with store link) for WhatsApp/others; WhatsApp is probably the main channel in Tunisia (*assumption*).
10. **Seed comparison in the caption**, e.g. "وقتاش HP متاعك؟" — invites replies, a free friend loop with no backend (Wordle effect).
11. **Spotify-style tap-through link** is the best case but not guaranteed for us (see attribution below). Plan growth without it: store URL printed on the card.
12. **Measure without analytics:** no share tracking (AGENTS.md rule). Use store console install trends after launch as the only signal.

### Part 2 — Technical research (RN 0.88, Expo SDK 58)

**iOS: `instagram-stories://share?source_application=<FB App ID>`** (Meta doc, "Sharing to Stories"):
- Add `instagram-stories` to `LSApplicationQueriesSchemes`; call `canOpenURL` first.
- Write pasteboard items with `UIPasteboard.setItems(_, options:)`, expiry `UIPasteboardOptionExpirationDate` = now + 5 min (Meta samples).
- Keys (documented): `com.instagram.sharedSticker.backgroundImage`, `.stickerImage` (NSData), `.backgroundTopColor`, `.backgroundBottomColor` (hex strings). Equal colours = solid, different = gradient; colours ignored if a background asset is sent; default `#222222` if only a sticker.
- Background image: JPG/PNG, min 720x1280, ratio 9:16. Sticker: PNG, recommended 640x480. Video: H.264/H.265/WebM, up to 1080p, 20 s, <50 MB. Send a background, a sticker, or both.
- Video key and `contentURL`/attribution key are **not on the Stories page**. Known community names: `com.instagram.sharedSticker.backgroundVideo` and `com.instagram.sharedSticker.contentURL` (*unverified, from older Meta docs/library source; test on device*).
- **Facebook App ID required since Jan 2023.** Without it users see "The app you shared from doesn't currently support sharing to Stories". Meta page does not say review/approval is needed. How to get one: free Meta developer account at developers.facebook.com, "Create app", copy the App ID (Meta "Get Your App ID" pages; not fetched). The ID is a public config value, no secret, no SDK, no data sent. Owner step. *Unverified:* whether a bare app with no products added works for sharing; test early.
- **Attribution link:** the Stories page does not mention it. In `react-native-share` the option `attributionURL` is documented as "facebook beta-test", and issue #1519 reports it shows nothing in the story (closed by stale bot, no fix). Treat the clickable link as **not available**; do not promise it.

**Android: intent `com.instagram.share.ADD_TO_STORY`** (Meta doc):
- Extras: `source_application` (FB App ID); background via `intent.setDataAndType(uri, "image/png")` + `FLAG_GRANT_READ_URI_PERMISSION`; sticker via `interactive_asset_uri` (+ `setType`) and `grantUriPermission("com.instagram.android", uri, READ)`. Colours: `top_background_color`, `bottom_background_color` (names from doc samples; table wording differs, verify).
- URI must be a `content://` URI → needs a FileProvider (the Meta page does not say so, but `file://` is blocked by StrictMode since Android 7). Manifest `<queries><package android:name="com.instagram.android"/></queries>` needed for `resolveActivity` on Android 11+ (Meta page silent; Android package visibility rules).
- Launch with `startActivityForResult`; check `resolveActivity(intent, 0) != null` first.

**Libraries**
- **`react-native-share` v12.3.1 (4 May 2026)** (releases page). `Share.shareSingle({ social: Share.Social.INSTAGRAM_STORIES, appId, backgroundImage, stickerImage, backgroundTopColor, backgroundBottomColor, attributionURL })`. `stickerImage` accepts a `data:image/png;base64,...` string; `backgroundImage` is URL (iOS) / local URI (Android). Ships an **Expo config plugin**: `["react-native-share", { ios: ["instagram","instagram-stories"], android: ["com.instagram.android"] }]` writes `LSApplicationQueriesSchemes` and Android `<queries>` (README example lists `instagram`, not `instagram-stories`, so **add `instagram-stories` ourselves**). README gives no explicit RN/New Architecture/Expo SDK statement ("`>= 0.7X` and/or new arch: plain install"); 12.2.x releases through Mar 2026 are active. Known: iOS <17 crash with base64 backgroundImage (#1506, fix: strip newlines from base64). Closing the sheet rejects the promise: catch it. Instagram-not-installed behaviour not documented: check ourselves.
- **`react-native-view-shot` v6.3.0 (24 Nov 2026)**: New Architecture supported since 4.0, needs RN >= 0.80, Expo SDK 58 docs list "recommended version 6.1.1", included in Expo Go. `captureRef(ref, { format: "png", result: "tmpfile", width: 1080, height: 1920 })` (use `sizeUnit: "px"` or divide by `PixelRatio.get()`). Gotchas from README: set `collapsable={false}`, give the view a solid background, wait for `onLayout`/image `onLoad`. RTL and custom-font behaviour not documented: **test on device**.
- Alternatives: `@shopify/react-native-skia` offscreen surface → PNG (more control, heavy dependency); small custom Expo native module wrapping the Meta pasteboard/intent code (~60 lines Swift/Kotlin, no third-party risk, fits `targets/` mindset but this is the app target, not an extension). Not needed for v1.

**Video / animated sticker:** worth it later only. Needs frame capture + encoding (ffmpeg-kit is archived; native encoders needed) and adds size/permission risk. v1 = static PNG sticker + gradient (or full 9:16 background PNG).

**Fallback when Instagram not installed:** `canOpenURL`/`resolveActivity` false → open the system share sheet (`expo-sharing` or RN `Share`) with the full 9:16 PNG, plus "save to photos" if the user wants. Hide nothing; show a normal "Share" button.

**Review risks:** low. Documented Meta API, no private API. Apple: `LSApplicationQueriesSchemes` is allowed (limit 50). Pasteboard use must be limited to this action. Photos permission is only needed for "save to gallery", so skip it in v1 to avoid a new permission string and privacy-label change. Play: no new permission; add FileProvider and `<queries>`. Data safety form: nothing leaves the device except what the user posts. Card must not carry per-app TikTok/Instagram usage claims that imply health claims (keep D-wording "linked to").

### Recommendation
1. v1: `react-native-view-shot` → 1080x1920 PNG **sticker** (transparent, mascot + HP + chips + store URL) over a mood-coloured gradient, via `react-native-share` `shareSingle(INSTAGRAM_STORIES)` with the Facebook App ID, falling back to the system share sheet with a full 9:16 card.
2. Owner: create a free Meta developer app, copy App ID (ask before test; verify the bare app works).
3. Before committing to the library: a half-day device spike on iPhone + Android, covering the card render in Arabic with fonts, App ID acceptance, `attributionURL` (expect no link), and pasteboard behaviour on iOS 26. If `react-native-share` misbehaves on RN 0.88 New Architecture, write a tiny own module.
4. Offer at end of day (after score locks) and on streak milestones; roast caption for tired/rotting/yogurt, flex for happy/ok; hide-minutes toggle.
5. No video, no attribution link, no analytics in v1.

### Sources
- Meta, Sharing to Stories: https://developers.facebook.com/documentation/instagram-platform/sharing-to-stories (.md variant) and Oct 2022 update post https://developers.facebook.com/blog/post/2022/10/10/introducing-important-update-to-Instagram-sharing-to-stories/ (linked, not fetched)
- react-native-share README, share-single docs, releases: https://github.com/react-native-share/react-native-share ; issues #1519, #1506
- react-native-view-shot: https://github.com/gre/react-native-view-shot ; Expo docs https://docs.expo.dev/versions/v58.0.0/sdk/captureRef/
- Spotify: https://newsroom.spotify.com/2025-08-21/spotify-takes-instagram-sharing-to-the-next-level-with-audio-previews-and-real-time-listening-notes/ ; https://newsroom.spotify.com/tag/share-cards/ ; Sprinklr https://www.sprinklr.com/blog/spotify-social-listening/
- Duolingo: https://blog.duolingo.com/streak-milestone-design-animation ; https://www.lennysnewsletter.com/p/how-duolingo-reignited-user-growth
- Strava: https://support.strava.com/en-us/articles/17718841 ; https://www.branch.io/resources/case-study/strava-drives-results-with-mobile-optimized-linking/ ; https://www.tomsguide.com/wellness/fitness/stop-screenshotting-your-runs-this-hidden-strava-feature-looks-much-cleaner-on-instagram
- Nike: https://www.nike.com/help/a/nrc-share ; BeReal: https://petapixel.com/bereal-guide/ ; Wordle: https://www.gamedeveloper.com/marketing/josh-wardle-reflects-on-the-the-unconventional-road-to-wordle-s-success , https://www.buzzfeednews.com/article/stefficao/how-wordle-went-viral-strategy ; Hevy: https://developers.facebook.com/success-stories/hevy/
