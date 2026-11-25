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
