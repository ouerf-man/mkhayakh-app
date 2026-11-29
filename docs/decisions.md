# Decision log

Append-only. Newest at the bottom. To change a decision, add a new entry with
`Supersedes: D-xxx` and mark the old one `Status: superseded by D-yyy`.

---

## D-001 — Free app, no paywall
- Date: 2026-10-28 · Status: active
- Decision: The app is free. No subscription, no ads.
- Why: Main competitor (Brainrot) hides everything behind a hard paywall; users complain. Being free is the core positioning.
- Consequence: Zero running cost. No backend, no accounts; all data stays on the device.

## D-002 — iOS first, Android later
- Date: 2026-10-28 · Status: active
- Decision: Build and ship iOS first. Android follows soon after.
- Why: Owner's choice.
- Consequence: The architecture must be Android-ready from day one (see D-004).

## D-003 — Stack: React Native + Expo dev client + react-native-device-activity
- Date: 2026-10-28 · Status: active (approach A chosen over B "own Swift Expo module" and C "bare RN + hand-written Swift"; can move to B later behind `UsageSource`)
- Decision: React Native with Expo (custom dev client, `expo prebuild`; Expo Go cannot be used). iOS Screen Time access through `react-native-device-activity`. Custom Swift only where the library falls short.
- Why: Keeps ~85% of the code in TypeScript. The library already ships the Screen Time extensions and an Expo config plugin.
- Requires: Apple Developer Program ($99/yr), Family Controls distribution entitlement for the app and every extension (request early, approval takes days–weeks), a real iPhone (Screen Time APIs don't work in the simulator), iOS 16+.

## D-004 — Platform-agnostic usage layer
- Date: 2026-10-28 · Status: active
- Decision: All tracking goes through one `UsageSource` interface that returns normalized `DailyUsage` data. The score engine, storage and UI are shared TypeScript and never call platform APIs directly.
- Shape: `{ date, minutesByApp, nightMinutes, longestSessionMin?, opens? }`. Optional fields are Android-only; the score engine skips them when missing.
- Layout: `src/core` (score, storage, i18n), `src/platform/ios`, later `src/platform/android`.

## D-005 — Language: Tunisian darija in Arabic script
- Date: 2026-10-28 · Status: partly superseded by D-029 (darija stays the main language; French and English are added)
- Decision: All copy in Tunisian darija (tounsi), written in Arabic letters. No Latin 3arbizi.
- Consequence: Full RTL layout (`I18nManager.forceRTL`, `start`/`end` styles, charts and bars fill right-to-left). Bundled Arabic font (candidates: IBM Plex Sans Arabic, Tajawal, Cairo). Western digits (45, not ٤٥). The native iOS shield screen needs the same text and font set up in Swift.

## D-006 — Limit behavior: soft block
- Date: 2026-10-28 · Status: active; the «نرجع» reward and the end of the extras superseded by D-043
- Decision: When the daily limit is reached, show the iOS shield with مخيّخ. Main button «نرجع» closes the app (+2 HP). Secondary button «5 دقايق زادة» gives 5 more minutes, costs −5 HP, max 3 per day; after the 3rd it disappears until midnight.
- Why: Real friction without "bricking" the phone (a top complaint about Brainrot).
- Implementation: `ShieldAction` extension counts taps in the App Group; `ShieldConfiguration` picks the mascot image by count; the monitor resets at midnight.

## D-007 — Tone: roast + praise
- Date: 2026-10-28 · Status: active
- Decision: Funny Tunisian roast when the user scrolls too much; warm praise when improving. Picked by the HP trend: a user whose HP is going up is never roasted.
- Rules: Roast the habit, never the person (no looks, family, religion). Several variants per message, picked at random. The owner or a native Tunisian speaker reviews all copy.

## D-008 — Mascot: code-drawn SVG, 5 moods
- Date: 2026-10-28 · Status: active
- Decision: The mascot is drawn in code (`react-native-svg`), animated with Reanimated (breathing, blinking, mood fade, tap reactions). Still PNG exports per mood for the iOS shield. Pro art can replace it later without code changes.
- Moods by Brain HP:
  | HP | Mood | Look |
  |---|---|---|
  | 80–100 | مخّ فرحان | pink, happy eyes, sparkles |
  | 60–79 | لاباس | light pink, neutral |
  | 40–59 | تعبان | beige, droopy eyes, sweat drop |
  | 20–39 | يتعفّن | green, spiral eyes, flies |
  | 0–19 | ولّى ياغورت | melted puddle, X eyes |

## D-009 — Name: مخيّخ (Mkhayakh)
- Date: 2026-10-28 · Status: active; App Store title superseded by D-042
- Decision: The app and the mascot are both called مخيّخ ("little brain"). Planned App Store title: «مخيّخ – Brain Rot» so English searches find it.

## D-010 — Brain HP score (draft formula)
- Date: 2026-10-28 · Status: active — exact rules in `docs/specs/2026-10-28-mkhayakh-mvp-design.md` §4 (one binge penalty max, since only the longest session is known)
- Decision: Brain HP starts at 100 each day and drops with use:
  - −0.25 per minute on tracked apps
  - −5 per continuous session over 30 min (Android only)
  - minutes between 23:00 and 05:00 count double
  - −0.5 per open beyond 10 (Android only)
  - +10 if the day ends under the limit
  - shield buttons: +2 for «نرجع», −5 for «5 دقايق زادة» (capped and extended by D-043)
- Month = average daily HP. Overall = rolling average. Trend = last 7 days vs the previous 7.
- Labeled in-app as a fun estimate, not medical advice (App Store health-claim rules).
- On iOS, usage is known only in 5-minute steps (threshold events), and opens can't be counted.

## D-011 — Daily limit: baseline week, then taper
- Date: 2026-10-28 · Status: superseded by D-038 (the measuring-only week is dropped; the taper and the 30 min floor stay)
- Decision: For the first 7 days the app only measures, with no blocking. The starting limit is the baseline average; it drops 15% per week until it reaches 30 min/day. The user can override it in settings.
- Why: Hunt et al. 2018 (30 min/day of social media reduced loneliness and depression).

## D-012 — MVP scope
- Date: 2026-10-28 · Status: active
- Decision: The MVP scope is the list in `docs/roadmap.md` → "MVP". Everything else waits.

## D-013 — Brand identity v1 + screen mockups
- Date: 2026-10-28 · Status: screen look partly superseded by D-036
- Decision: Visual identity lives in `identity/` (logo, colors, typography, imagery, iconography, motion). Look: Sidi Bou blue `#1D5C9E` as primary, jasmine cream `#FBF6EE` background, pink mascot. Fonts: Baloo Bhaijaan 2 (display) + IBM Plex Sans Arabic (body). Green is never "success" (green = rot).
- Mockups of every MVP screen: Design canvas https://claude.ai/artifact/TGQSC2sxg1VjgpNNvt8USz (shared publicly, read-only, on 2026-10-28). Copies in the repo for agents: `design/mockups/png/` (screenshots) and `design/mockups/source/` (board sources).
- Open: owner's per-screen feedback (what's OK, what's not).

## D-014 — MVP spec and delivery in 3 waves
- Date: 2026-10-28 · Status: active
- Decision: The MVP follows `docs/specs/2026-10-28-mkhayakh-mvp-design.md`. Delivered in waves: **1** app shell + core logic on fake data (simulator, no Apple entitlement needed) → **2** real iOS Screen Time, shield, notifications (needs the entitlement and a real iPhone) → **3** copy review and App Store release.
- Wave 1 plan: `docs/plans/2026-10-28-wave-1-app-shell-and-core.md`, handed to Codex.
- Why: Apple's Family Controls approval takes days to weeks; wave 1 doesn't depend on it.
- Note: the taper gives 60 → 50 (not 51 as the settings mockup shows); the code is right, the mockup text is off.

## D-016 — Fixes from Codex's pre-start review
- Date: 2026-10-28 · Status: active
- Decision: (1) fake usage data only in dev builds, via `createUsageSource()`; release builds throw until wave 2. (2) Mascot speech bubbles follow the D-007 tone rule through `pickBubbles` (an improving user is never roasted, even on a bad day). (3) Shield title and subtitle get ≥3 variants per tone, picked once per day; shield button labels stay fixed.
- Spec §2 and §7 and plan Tasks 6, 12 and 13 updated to match. (D-015 stays reserved for "wave 1 done", per the plan's Task 16.)

## D-015 — Wave 1 done
- Date: 2026-10-28 · Status: active
- Decision: App shell + core shipped on MockUsageSource in development builds. Release builds throw until wave 2 (D-016). Checklist and simulator evidence: `docs/qa/wave-1-simulator-checklist.md`. Next: wave 2 (iOS Screen Time), starting with the device spike in spec §9.
- Validation: 19 suites / 116 tests, typecheck and lint pass; native simulator build succeeds. Fresh install, RTL, fonts, onboarding, persistence, baseline/post-baseline screens, mascot motion and Reduce Motion checked on iPhone 16 Pro / iOS 18.4.

## D-017 — Wave 2 design after checking the Screen Time library
- Date: 2026-10-28 · Status: active (owner confirmed dropping quiet hours, 2026-10-28)
- Decision:
  1. Use `react-native-device-activity` v0.6.x for the 3 iOS extensions; its Swift is copied once into `targets/` and owned by us.
  2. A small Swift patch (`MkCounters.swift`) writes per-day minutes, night minutes and shield taps to the App Group, because the library only keeps the last time each event fired.
  3. iOS 18.0 minimum (the library's extension default; covers iPhone XS/XR and newer). Superseded by D-056 (iOS 16.4).
  4. App picking moves to an in-app screen (`app/pick-apps.tsx`); `UsageSource.pickApps()` becomes `hasPickedApps()`.
  5. `createUsageSource()` returns `IosUsageSource` on a real iPhone (dev and release), the mock only in the simulator in dev builds. Supersedes the "release throws" part of D-016.
  6. On iOS, home shows total minutes only (no per-app split: the library has no report extension). Superseded by D-047 (own report extension).
  7. The evening notification has static text, without minutes or HP (extension notifications can't insert live numbers).
  8. Quiet hours are dropped: limit notifications only fire while the user is inside TikTok/Instagram, so they never wake anyone. The settings row is removed.
  9. «5 دقايق زادة» = unblock now + a monitor that starts 5 minutes later and re-blocks with the next of 4 prepared shields (`s3`→`s0`).
- Why: verified against the library source and Apple docs; see `docs/research.md` → "Wave 2 library API".
- Plan: `docs/plans/2026-10-28-wave-2-ios-screen-time.md`. Spec §2, §3, §8 and §9 updated.

## D-018 — Publish through a partner's Apple Developer account
- Date: 2026-10-28 · Status: superseded by D-037
- Decision: The owner doesn't pay the $99/year Apple Developer Program for now. A person with a paid account publishes مخيّخ and holds the Family Controls entitlement. Free Personal Teams can't use Family Controls, so a paid team is required even for device testing.
- Consequences:
  - The App Store shows the partner as the seller. The partner's Team ID goes in `app.json` (`ios.appleTeamId`); App IDs, App Group and the entitlement request live in the partner's team. Our bundle ID `com.raedouerfelli.mkhayakh` can stay.
  - Device builds: best if the partner's account is an **Organization** account and adds the owner as a team member (Developer role), so the owner builds with their own Apple ID. Individual accounts can't add team members; then the partner registers the owner's iPhone and makes the builds (or shares signing through EAS).
  - Agree in writing that the app and its code belong to the owner, and that the partner will transfer the app (App Store Connect → App Transfer) when the owner has their own account. After a transfer, the Family Controls entitlement must be requested again on the new team.
- Note: the wave 2 plan's "wave 2 done" entry moves to the next free D-number.

## D-019 — Request notification permission after app picking
- Date: 2026-10-28 · Status: active (owner approved)
- Decision: Use expo-notifications to request iOS notification permission after a successful onboarding app pick, before the baseline screen. Family Controls authorization does not grant notification authorization. Denial or a permission API failure does not prevent baseline onboarding. The simulator mock flow skips the OS request.
- Plan Task 4 updated to include the missing permission step and tests; this follows the ordering already specified in spec §8.

## D-020 — HP healing rule (brain gym, reading, breaks)
- Date: 2026-10-29 · Status: active
- Decision: Healthy activities can give Brain HP back, with limits: at most **+15 HP per day** from healing in total; healing **never lifts the block screen** or changes the daily limit; the app offers it mainly **when HP is low** (the mascot asks for help), though it stays reachable any time.
- Why: unlimited healing would let someone scroll for hours and "fix" the score with quick games, making HP meaningless.
- Consequence: the score formula (D-010, spec §4) gains a capped healing term. Details come in the healing spec.
- Related: water is a break suggestion («اشرب كاس ماء»), not a separate reminder feature with its own notifications.

## D-021 — First healing release: 4 brain games + break suggestions
- Date: 2026-10-29 · Status: active
- Decision:
  - Brain games (≈60 s each, generated by code, offline): «ركّز» (color-word focus), «حساب سريع» (quick math), «تفكّر» (memory sequence), «الغريب» (odd one out). A finished game heals **+5 HP**.
  - Break suggestions («اشرب كاس ماء»، «اخرج تمشّى»، «اقرا صفحتين»، «كلّم واحد من العايلة تتفقّدو، ولّا صاحبك»…): tapping «عملتها» heals **+3 HP** on the honor system, **max 2 breaks per day**.
  - All healing shares the **+15 HP/day** cap from D-020.
  - Reading lessons + quiz are parked (see roadmap): too much fact-checking and darija review for now.

## D-022 — Science facts on the block screen
- Date: 2026-10-29 · Status: active (fact texts pending owner's darija review)
- Decision: The first block screen of the day (shield `s3`) shows one short, sourced science fact as its subtitle, rotating daily from the list in `docs/research.md` → "Block-screen facts". Later shields (`s2`, `s1`) keep the roast/praise subtitles; `s0` keeps «كمّلت الـ 5 دقايق…». Facts live in `ar-TN.ts` like all copy.
- Rules: only peer-reviewed or clearly attributed sources; "linked to" wording, never "causes"; no fear tactics; each fact ≤ ~100 characters; a new fact needs a source in research.md before it ships.
- Built with the healing release (it changes the shield builder from wave 2).

## D-023 — Healing lives in a home card
- Date: 2026-10-29 · Status: active
- Decision: A «داوي مخّك» ("heal your brain") card on the home screen, under the usage bar. When HP is low, the mascot asks for help and the card is highlighted. No new tab.


## D-024 — Healing release done (simulator)
- Date: 2026-11-03 · Status: active
- Decision: Healing release done — four brain games, timed break suggestions, home healing card and daily sourced facts on the first shield, following D-020–D-023. Checklist and unmodified simulator evidence: `docs/qa/healing-simulator-checklist.md`.
- Validation: 34 suites / 210 tests, typecheck and lint pass; native simulator build succeeds. Verified thresholds, records, quit behavior, game/break/shared caps, next-day reset, RTL layouts and Reduce Motion on iPhone 16 Pro / iOS 18.4. Haptics API calls are tested; physical haptics cannot be felt in the simulator.
- Scope: simulator only. Wave 2 paid-team provisioning, device spike and reliability checks remain pending. D-022 fact copy still awaits the owner’s darija review.

## D-025 — Darija copy review and word rules
- Date: 2026-11-03 · Status: active
- Decision: The owner reviewed 109 of the 264 app lines (all facts, block screen, notifications, bubbles, healing card, game picker) on the copy review page (https://claude.ai/artifact/39G49R54BpfGCQRPDKFpFv): 103 accepted, 6 changed. The other 155 lines are accepted as they are; they'll be revisited from real users' suggestions after launch. D-022's facts are now reviewed.
- Word rules for all future darija copy:
  - «انزل على» for tapping/pressing, never «دوس».
  - «كمّلت» (finished), never «وفيت».
  - «الأغلاط», not «الغلطات»; «تاعب» (tired), not «أتعب»; «تفتخر», not «تفخر»; «السوشيال ميديا», not «السوشيال» alone.
- Accuracy note: the attention-span fact says «مدّة تركيزنا على شاشة وحدة» rather than «القصوى», because the study measures average time on one screen, not a maximum.

## D-026 — Feedback and «تابع مخيّخ» go to the owner's Instagram
- Date: 2026-11-05 · Status: active; public support email superseded by D-034
- Decision: Wave 3 adds two settings rows. «قلّنا رأيك» opens an Instagram DM with **@ouerfelli_raed** (`https://ig.me/m/ouerfelli_raed`); «تابع مخيّخ» opens the profile (`https://instagram.com/ouerfelli_raed`). No email channel for now (superseded for public support by D-034; in-app rows still use Instagram).
- Reason: the owner's followers are already on Instagram; no inbox to manage; copy suggestions after launch (D-025) arrive there. No donation wording or payment link inside the app (roadmap → Money ideas, App Store rule 3.1.1).

## D-027 — Store and brand images
- Date: 2026-11-05 · Status: active
- Decision: Wave 3 produces every store/brand image in one organized folder (`store/`). Codex may use an image generator for **marketing art only** (screenshot backgrounds, promo/launch visuals, Instagram posts).
- Rules:
  - The logo and app icon are **exported from the master SVGs** in `identity/logo/` to every size and format; never redrawn or regenerated by AI, so the mark stays identical everywhere.
  - App Store screenshots show the **real app UI** (simulator captures), placed on a branded background with a short darija line. Apple rejects screenshots that don't show the app in use (guideline 2.3.3), so generated images never replace the UI.
  - Generated art must match `identity/` (colors, mascot look) and contain no text from the generator; all text is added afterwards in darija by us.

## D-028 — Public pages on GitHub Pages
- Date: 2026-11-05 · Status: active
- Decision: The privacy policy, support page and a small مخيّخ home page live on **GitHub Pages** in a separate **public** repo `ouerf-man/mkhayakh` on the owner's **personal** GitHub account (URL `https://ouerf-man.github.io/mkhayakh/`). Never on the `ouerfman` account: that one is for work (Zefi). The app repo stays private and is not published. Not on ouerfelli-raed.com (owner's choice), so the pages carry no Meta Pixel / PostHog.
- Pages: `/` (home: mascot, what the app does, App Store button when live, Ba9chich link), `/privacy`, `/support` (FAQ + Instagram DM link from D-026).
- Rules: no tracking scripts or cookies on any page; Ba9chich only on the home page, never on privacy or support (those URLs go in the store listing, App Store rule 3.1.1). Creating the repo and turning on Pages needs the owner's OK.

## D-029 — App and store in darija, French and English
- Date: 2026-11-05 · Status: active · Supersedes part of D-005
- Decision: The app UI supports three languages: Tunisian darija (Arabic script, RTL, the main language and the source of truth for tone), French and English (LTR). The App Store listing and the public pages (D-028) are in Arabic, French and English; each listing says the app speaks Tunisian darija.
- Rules: darija copy is written first; French and English adapt the humor (not word-for-word); D-025 word rules apply to darija only. All three languages live in `src/core/copy/` (one file each), with the same keys checked by a test. Western digits in all three. Science facts keep the same meaning and "linked to" wording in every language.
- Built in wave 3. Language choice details are in the wave 3 spec.


## D-030 — Wave 3 reload API and language confirmation
- Date: 2026-11-05 · Status: active (owner confirmed in chat)
- Decision: Use `reloadAppAsync()` from `expo` for language changes in development and release, as the wave 3 plan specifies; align spec §2.3. Keep the guarded close-and-reopen fallback if native direction does not change after reload.
- Settings language choice follows spec §2.1: choose from the three languages, then confirm that the app will restart before saving or reloading. Correct Task 5 and its tests to include that separate confirmation.


## D-031 — Release robustness and recovery checks
- Date: 2026-11-05 · Status: active (owner requested in chat)
- Decision: Include a robustness pass in wave 3 release prep: denied/revoked permissions, cancelled or empty app selection, deleted/reinstalled tracked apps and Mkhayakh, missing or damaged local data, and failed external links. Add regression tests and fix recoverable failures in the existing flows.
- Validation: automate the shared/state/platform contracts and verify simulator recovery paths. Apple’s actual token behavior after deleting/reinstalling tracked apps, App Group state after reinstall, and Screen Time reliability remain explicit real-iPhone launch gates; do not claim simulator tests prove them.
- Scope: keep the existing UsageSource boundary and local-only architecture. Complete the robustness pass before the final wave 3 handoff.


## D-032 — Continue simulator QA with the Inspector gap documented
- Date: 2026-11-05 · Status: active (owner confirmed in chat)
- Decision: Finish wave 3 Task 7 with visual and accessibility-tree simulator checks. Accessibility Inspector produces no report after an owner click, restart, process reselection and testing iOS 26.3 and 18.4; its blank pane is not evidence of a clean audit.
- Consequence: keep a real Accessibility Inspector audit as an explicit pending launch check. Continue the release-prep plan rather than treating this tooling failure as completion or blocking all remaining tasks.


## D-033 — Defer Ba9chich until the owner has a link
- Date: 2026-11-05 · Status: superseded by D-045 (owner confirmed in chat)
- Decision: The owner has no Ba9chich URL yet. Keep it for later and omit the whole donation section from all three public home pages. No placeholder URL or donation wording in the app, privacy or support pages.
- Consequence: keep the existing donation item in the Later backlog. Add the home-page section only after the owner supplies the exact URL. The remaining wave 3 public pages continue locally; publishing still requires owner approval (D-028).

## D-034 — Truthful Apple age questionnaire and public support email
- Date: 2026-11-06 · Status: active (owner confirmed in chat)
- Decision: Replace the wave 3 spec/plan’s promised 4+ rating with accurate App Store Connect questionnaire answers and Apple’s resulting rating. Self-care/lifestyle recommendations mean Health or Wellness Topics is present; current global guidance suggests 9+ on OS 26+, with regional/older-OS results determined by Apple. Do not hide content to force 4+.
- Public support contact: `contact@ouerfelli-raed.com`, approved by the owner for the localized support pages and store metadata/review notes. Instagram remains available as well; no email is sent by this change.
- Sources: [Apple age descriptors](https://developer.apple.com/help/app-store-connect/reference/app-information/age-ratings-values-and-definitions), [Support URL requirements](https://developer.apple.com/help/app-store-connect/reference/app-information/platform-version-information).

## D-035 — Wave 3 release prep done (simulator)
- Date: 2026-11-06 · Status: active (completion record requested by the wave 3 plan)
- Delivered: darija/French/English app language choice and reload; settings feedback/follow/sources/language/version; cited sources; accessibility fixes and three-language route review; nine localized static public pages; canonical logo/icon exports; store listings, privacy/review metadata and 25 composed marketing images from 15 real simulator captures. No publishing performed.
- D-031 recovery pass: safe corrupted-storage reads, validated usage/counters, cancellable refreshes, denied/revoked permissions, empty/missing/cancelled selection, notification denial/revocation, external-link/settings failures, language-save/reload failures and midnight/date changes. Re-granting access preserves the existing baseline/history/limit. Unknown usage is not shown as a perfect score.
- Validation: **50 suites / 347 tests pass**, typecheck/lint/site/store checks pass; brand regeneration is reproducible. Three actual simulator OS-language fresh installs and normal selected-language reloads passed. Normal reloads did not need close/reopen; the rejected-reload/unchanged-direction fallback is implemented and covered by unit simulation. Owner accepted the current French/English wording in chat.
- Handoff: `docs/qa/wave-3-simulator-checklist.md` and `docs/qa/launch-checklist.md`. Paid-team signing, real-iPhone Screen Time/reinstall/token gates, Family Controls Distribution, a working Accessibility Inspector audit (D-032), public Pages publishing (D-028) and store submission remain open. Wave 2 is not device-verified or complete. Ba9chich remains deferred (D-033).

## D-036 — UI refresh: Sidi Bou terrace (v3) + critique fixes (v2)
- Date: 2026-11-18 · Status: active (owner approved v2 and v3)
- Supersedes: D-013 screen look for home, welcome, permissions, baseline, break, game result, game picker, stats and settings. Use v3 where both versions cover a screen, with the v2 stats calendar and settings. Existing brand tokens, fonts and code-drawn mascot (D-008) stay.
- Decision: Illustrated raster terraces may sit behind the live mascot: scene-day for happy and ok, scene-tired for tired, scene-night for rotting and scene-yogurt for yogurt. Transparent sticker icons may illustrate content and actions. Tabs keep Tabler outline icons.
- Scope: Reserve header space for the mechmoum streak on home. Streaks remain in the Later backlog. Keep scoring, healing, notification and shield behavior, with the signed HP reading-order fix on the shield.

## D-037 — Resume Wave 2 on the owner's paid Apple Developer team
- Date: 2026-11-18 · Status: active (owner confirmed in chat)
- Decision: The owner confirmed that the team already configured in `app.json` now has paid Apple Developer Program membership. Use that team for Wave 2 development signing and phone verification. This supersedes the plan to use a publishing partner in D-018.
- Consequence: The App Group, app and extension identifiers, device registration and development profiles belong to the owner's paid team. Family Controls Distribution approval remains a separate step. TestFlight upload, public publishing and App Store submission still require owner approval.

## D-038 — Limit from day 1, measuring week, then a suggestion on day 8
- Date: 2026-11-18 · Status: active (owner approved in chat) · Supersedes: D-011
- Decision: Drop the measuring-only baseline week. At the end of onboarding the user sets a daily limit (stepper, ±5 min, 5–600, prefilled at 60 min, with quick picks 30 / 45 / 60 / 90). The shield, the 50/80/100% notifications and the +10 under-limit bonus work from day 1. The app still treats days 1–7 as a measuring week. On day 8 (`onboardedAt` + 7), if at least 3 of those days have data, مخيّخ suggests a new limit: `max(30, roundTo5(min(limit, mean daily minutes) × 0.85))`. The user accepts it or keeps the current limit; no suggestion is shown if it would not lower the limit. Either answer starts the weekly taper from that day: −15% every 7 days, down to 30 min/day (unchanged from D-011). Override in settings stays.
- Why: a week with nothing happening loses new users before day 8; they install the app to scroll less today. Brainrot and similar apps block from day 1 (D-011 alternative reviewed 2026-11-18). Real usage data still drives the limit, a week later, as a suggestion instead of a silent change.
- Migration: an install still in the old baseline (`limitMinutes` null) shows the same limit picker on next open.
- Open: whether `DeviceActivityReport` can show last week's Screen Time during onboarding (display-only, research.md) — needs a device check before it is used to suggest the first limit.

## D-039 — Larger mascot in the app icon
- Date: 2026-11-18 · Status: superseded by D-044 (owner requested in chat)
- Decision: Enlarge the happy مخيّخ by 35% inside the app icon for better iPhone Home Screen readability. Widen the blue arch around the mascot and regenerate the icon assets from the master SVG (D-027).

## D-040 — An accepted day-8 limit starts the next day
- Date: 2026-11-19 · Status: active (owner left the call to the agent: "as you see better") · Refines: D-038
- Decision: Accepting the day-8 suggestion schedules the new limit for the next day. Today keeps the limit it started with for the block screen, the notifications and HP. The weekly taper counts from the day the new limit starts. Until then, مخيّخ's bubble says the new limit starts tomorrow and Settings shows «من غدوة N د». Changing the limit in Settings while it waits starts from the accepted value and applies at once.
- Why: in simulator QA, accepting a lower limit after using more than it took away today's +10 under-limit bonus at once (88 → 78 HP) and would raise the block mid-day. Saying yes to a healthier limit should never feel like a penalty.

## D-041 — Second darija review and word rules
- Date: 2026-11-19 · Status: active (owner reviewed all lines on https://claude.ai/artifact/8R5c7V7xRCT5rh62vB8y1p) · Extends: D-025
- Decision: The owner reviewed all 351 lines (app text and the Arabic App Store listing): 329 accepted, 22 changed and applied. Greetings no longer say «يا بطل», which only fits men: «صباح الفلّ» / «مسا الفلّ» (French «Bonjour toi» / «Bonsoir toi»). The store listings, support FAQ and App Review notes in all three languages now describe D-038 instead of the measuring-only week.
- More word rules for darija copy:
  - «فيسع» (quickly), not «بالزربة».
  - «تاعب» for the mood name; «تعبت» when مخيّخ speaks, not «عييت» or «مخّي تعبان».
  - «ارتاح / ارتحت» for what healing does, not «داوى / داويت» (the «داوي مخّك» name and «داويني» stay).
  - «تمسخير مخيّخ» for the roast setting, not «تقفيص».
  - «ألقى» (find), not «لقى»; «اغزر» (look), not «شوف»; «اعمل», not «عمل».
  - «تعدّى» for time passing, not «مشى»; «باهي» rather than «ماشي الحال»; «تفكّر» (remember), not «فكّر».
  - Address the user without gendered nouns.
- Emoji: «عاوني نتفرهد، داويني 🥺» rendered as a missing-glyph box on iOS with the brand fonts (2026-11-19 simulator check), so 1.0 ships the line without the emoji. Adding emoji to app text needs a rendering fix first (see the Later backlog).

## D-042 — Latin «Mkhayakh» in every App Store name
- Date: 2026-11-19 · Status: superseded (home-screen label by D-053, store names by D-054) · Supersedes: the App Store title in D-009
- Decision: Tunisians will search the store for «Mkhayakh» in Latin letters, so the Arabic listing's name is now «Mkhayakh: داوي مخّك» (was «مخيّخ: داوي مخّك»), like the French and English names. «مخيخ» (Arabic spelling without the shadda) is added to the Arabic keywords so Arabic-script searches still find the app. The mascot, the app text and the home-screen icon label stay «مخيّخ».

## D-043 — One paid «نرجع» per block; extra time never runs out
- Date: 2026-11-19 · Status: active · Supersedes: the «نرجع» reward and "after the 3rd it disappears until midnight" in D-006, the shield-button line of D-010
- Decision: (1) Only one «نرجع» per block earns +2 HP: `min(back, extra + 1)`, so the first block and each block after a «5 دقايق زادة» pay once (max +8 a day with 3 extras). Opening a blocked app again and again no longer farms HP. After the paid tap the block swaps to a twin shield (`s3b`…`s0b`) whose button says only «نرجع», without «(+2 HP)» (owner, 2026-11-19); the next block starts fresh with «+2 HP». (2) The «5 دقايق زادة» button never disappears. The daily allowance (0–3, settings) still costs −5 HP each with «باقيلك N»; after it, the last shield (`s0`) offers «5 دقايق زادة (−10 HP)» and restarts its own 5-minute monitor (`mkx0`). Its subtitle says each extra now costs −10 HP. Settings say «كل مرّة −5 HP، و بعدهم −10 HP».
- Why: the owner found (2026-11-19) that repeated «نرجع» taps could heal a brain over its limit back to 100, and that a full lock until midnight pushes people to delete the app (Brainrot's top complaint). Rising cost keeps friction without bricking the phone.
- Ships after build 3 (needs a new build); store descriptions in `store/app-store/*/listing.md` updated for the next version.

## D-044 — App icon: sky gradient, glossy مخيّخ and a jasmine
- Date: 2026-11-20 · Status: active (owner picked «O2» at the biggest size) · Supersedes: D-039
- Decision: The icon keeps the original مخيّخ that people saw in the owner's stories (same five lobes, fold line, closed happy eyes and blush) but drops the low-contrast blue arch. It now sits on a sky gradient ending in Sidi Bou blue, is softly shaded (pink gradient, a shine, slightly bolder lines, a soft shadow), spans about 78% of the width (owner chose the biggest of three sizes) without touching the edges, and wears one small white jasmine (mechmoum) as the Tunisian touch. Source: `identity/logo/app-icon.svg`; exports in `store/logo/` (`npm run store:logo`).
- Why: on the owner's iPhone the old icon read as a small pink blob next to other apps: the two close blues of the arch blurred, and the flat pastel pink on mid blue had little contrast. Bigger redesigns (new kawaii brain, peeking poses) were tried and dropped because they moved too far from the mascot people already know.
- The in-app mascot is unchanged. Store marketing images that embed the icon (`scripts/compose-store-images.mjs`) are regenerated only when they are next needed.

## D-045 — Ba9chich tip section on the public home pages
- Date: 2026-11-20 · Status: active (owner asked for it in chat) · Supersedes: D-033
- Decision: The owner's Ba9chich page is `https://ba9chich.com/RaedOuerfelli`. The three public home pages (ar, fr, en) get one short tip section above «تحب تسألنا؟»: the app is free with no ads or tracking, a tip is never required, and the app stays free for everyone. Button: «ابعث بقشيش على Ba9chich» / «Soutenir sur Ba9chich» / «Tip on Ba9chich».
- Still not allowed: any donation wording or payment link inside the app (App Store rule 3.1.1, D-026), and Ba9chich on the privacy or support pages (their URLs are in the store listing; `scripts/check-site.mjs` enforces it).
- Publishing the pages to GitHub Pages still needs the owner's OK (D-028).

## D-046 — Extra time scales with the limit; re-block timers rotate
- Date: 2026-11-20 · Status: active (owner asked for both in chat; picked "Fix + adaptive extras") · Refines: D-043, the fixed 5 minutes of D-006
- Bug (owner's iPhone, build 4, device logs in `docs/qa/launch-checklist.md`): a second −10 HP extra inside 15 minutes restarted `mkx0` while its last interval was still running. iOS then never fired the new start, so the apps stayed open until midnight.
- Fix: each extra-time tap takes the next of five re-block timers (`mkxp0`…`mkxp4`, round robin) and stores which shield comes back. Taps are at least 5 minutes apart and a timer is busy for at most extra + 15 minutes, so a timer is never reused while it runs. A re-block that fires on a later day than its tap is dropped (no shield right after midnight).
- Extra length: the first extra is a quarter of the day's limit, rounded to 5, between 5 and 15 minutes. Every 2 extras it drops by 5 minutes, never under 5. The dearer extras after the daily allowance (−10 HP) are 5 minutes. Examples: limit 15–20 → 5, 5, 5; limit 30–45 → 10, 10, 5; limit 50+ → 15, 15, 10. HP costs are unchanged (−5, then −10).
- The shield button shows the real length: «10 دقايق أخرين», «ربع ساعة أخرى» / «10 min de plus» / «10 more min».
- Word (owner, 2026-11-20): the extra-time button says «أخرين», not «زادة» («5 دقايق أخرين», settings «دقايق أخرين»). 15 minutes is «ربع ساعة أخرى» (owner).
- Ships in 1.0.1 (1.0 build 5 stays in review).

## D-047 — Per-app minutes on home through Apple's Screen Time report
- Date: 2026-11-20 · Status: active (owner asked in chat and approved the spec) · Replaces: D-008 point 6 (iOS home shows the total only)
- Decision: Home gets a card «اليوم حسب التطبيق» listing each tracked app with its icon and today's minutes, drawn by our own `DeviceActivityReport` extension (`targets/ActivityReport`) and hosted by a local Expo module (`modules/activity-report`). The numbers stay inside Apple's sandboxed extension: HP, history and notifications keep using our threshold counters. Design: `docs/specs/2026-11-20-per-app-usage-design.md`.
- Apple: the extension has its own bundle ID (`com.raedouerfelli.mkhayakh.ActivityReport`) and needs its own Family Controls distribution approval before 1.0.1 is uploaded (an upload without it fails like build 4 did, guideline 2.5.1).
- Why: the owner wants to see which app eats the time. Apple's report is exact and private; a second event ladder per app would be coarse and double the events.

## D-048 — «مخاخ الحومة» daily logic puzzle replaces quick math
- Date: 2026-11-21 · Status: active (owner approved the game, the name and all four extras in chat) · Supersedes: «حساب سريع» in D-021; the picker's daily suggestion rotation · Amended by: D-051 (difficulty grades, three learning puzzles)
- Decision: The math game is removed. In its place, «مخاخ الحومة» (fr «Cerveaux du quartier», en «Neighborhood Brains»): a classic one-per-row/column/region placement puzzle drawn as Sidi Bou houses, with tiny مخيّخ brains that never touch. Our own design and look, not a copy of any LinkedIn game. One numbered daily puzzle per date (same for everyone, seeded by the date; sizes Mon 5×5 → Sun 8×8 on a weekly saw-tooth), a 5×5 starter for the first play, then 2 extras a day and «ارجع غدوة». Every puzzle has exactly one solution and is solvable by logic without guessing (solver-checked). No countdown: a calm clock. Hint «عاوني» shows one logic step; 1–3 stars (solved / no hint / within par time); a spoiler-free share text through the iOS share sheet. A solved puzzle heals +5 HP within the D-020 caps. Design: `docs/specs/2026-11-21-hood-puzzle-design.md`.
- Why: the owner wants games people open daily and recommend. Candy Crush lessons, adapted to an app that wants less phone time: short sessions, saw-tooth difficulty, juicy feedback, hints, stars, a natural daily stop and social sharing; no paid lives, endless levels or nag notifications.
- Word (owner, 2026-11-21): a bonus puzzle is «لغز آخر» / «ألغاز أخرين», not «زادة», like the extra-time button in D-046.
- Store texts that still say "math" (`store/app-store/*/listing.md`) are updated with the release that ships this game, by the session doing releases.
- Validation: unit and UI tests, typecheck and lint pass; simulator check in darija with screenshots in `docs/qa/hood-simulator-checklist.md`. French/English on the simulator, the 8×8 board and real-phone haptics are not checked yet.

## D-049 — Android package ID matches the iOS bundle ID
- Date: 2026-11-21 · Status: active (owner said commit it in chat)
- Decision: `app.json` sets `android.package` to `com.raedouerfelli.mkhayakh`, the same as `ios.bundleIdentifier`. It becomes the Play Store ID and cannot change after the first upload.
- Context: first Android dev build on the emulator (Pixel 9, API 36). Android still runs on the dev mock usage source only; the `UsageStatsManager` module stays in the roadmap (D-002, D-004).

## D-050 — Android ships with iOS parity, blocking through a light foreground service
- Date: 2026-11-21 · Status: active; built (simulator + emulator), Play submission pending (owner) · Supersedes: the roadmap line "First Android release: tracking + notifications only"
- Decision: The first Android release does what iOS does: real tracking, HP, the 50/80/100 % and evening notifications, and the block screen at the limit with «نرجع» and extra time (D-038, D-043, D-046). Blocking uses a foreground service (`specialUse`) that reads usage events and opens our own native block screen (needs Usage access + Display over other apps + Notifications). No Accessibility service. The service sleeps with the screen off and checks every 30 s, every 2 s near or past the limit. Design: `docs/specs/2026-11-21-android-parity-design.md`.
- Why: the owner wants parity, the safest Play review and a light load on the phone. Accessibility is the main rejection risk; 15-minute checks would block late.
- iOS must not regress: Android code lives in an Android-only module and `src/platform/android/`; iOS files stay untouched and the iOS prebuild output is compared before and after.

## D-051 — «مخاخ الحومة» difficulty curve: puzzles graded by the logic they need, three learning puzzles first
- Date: 2026-11-22 · Status: active (owner approved the curve and the three learning puzzles in chat) · Amends: D-048 (the single 5×5 starter, and "size" as the only difficulty)
- Problem (owner: "a bit hard at the start"): the generator only checked "one solution, solvable by logic", never how hard the logic is. Over 300 seeds per size, ~85 % of puzzles at every size needed the hardest step, `blocks` ("if a brain went here, a row or house would have no place left"), 3–5 times on average. The first-ever starter needed 9 `blocks` steps. Size barely changed difficulty, so the weekly saw-tooth was almost flat, and someone who installed on a weekend went from the starter to a 7×7 or 8×8.
- Decision: every puzzle has a grade, measured by the steps the logic engine needs (it always tries the easiest step first): **easy** = only `last` after the obvious rule-outs; **gentle** = at least one `confined`, no `blocks`; **medium** = at most 2 `blocks`; **hard** = at least 1 `blocks`; **oneBlock** = exactly 1 `blocks`. The generator tries puzzles until one fits (at most 400, then the closest one; no misses seen in 2,400 test puzzles).
  - Curve (sizes unchanged): Mon 5×5 easy · Tue 6×6 gentle · Wed 6×6 medium · Thu 7×7 medium · Fri 6×6 gentle (relief) · Sat 7×7 hard (the peak) · Sun 8×8 medium (big, not the hardest) · extras 6×6 medium.
  - First plays: three learning puzzles «لغز التعلّم 1/3 … 3/3» before the first daily one: 5×5 easy, 5×5 gentle, 6×6 oneBlock. Each tip card adds one line for the new step (`lessonTips`). Same puzzles for everyone (fixed seeds).
  - Unchanged: same daily puzzle for everyone on a date, sizes, stars and par times, hints, extras count, healing.
- Why: good logic-puzzle apps teach one technique at a time and grade puzzles by the techniques needed, not grid size, then ramp through the week (Monday easiest, Saturday hardest, a bigger but medium Sunday). The new grading also makes the hint card's step names match what each day asks for.
- Validation: unit tests pin the learning puzzles (none → confined → exactly one `blocks`) and every daily of the first eight weeks to its grade, with Mondays easy; UI tests cover the lesson title, tip and the next-puzzle button. `npm test`, typecheck and lint pass. Not checked yet: generation time on a real phone (Node: 2–16 ms on average, Sunday 8×8 worst case 116 ms), and the three new tip lines read by the owner on the simulator.
- Note: puzzles for already-played dates change with this release (TestFlight only).
- Shipped as: merged 2026-11-24 after 1.0.1 (8) went to App Review without it; owner chose to ship it in the next update instead of pulling the review.

## D-052 — Stats: per-app card on «اليوم», HP receipt, streaks and on-device tips
- Date: 2026-11-22 · Status: active (owner picked option A and approved the spec in chat) · Moves: the home card of D-047
- Decision: The per-app card «اليوم حسب التطبيق» moves from home to the stats tab's «اليوم» view, which becomes the tab that opens first. «اليوم» adds an HP receipt (the score's own parts, so the lines add up to the HP), block-screen and night chips, and one tip. «الكل» adds the streak of days under the limit (current and best), minutes won back compared with the measuring week, the last 4 weeks of HP with the change from last week, the block-screen outcome («نرجع» vs extra time), the hardest weekday, and up to two tips. Tips are fixed rules computed on the device. Design: `docs/specs/2026-11-22-stats-insights-design.md`.
- iOS and Android equally (owner: "think ios and android please not only ios"): blocks use data both platforms store. Android-only fields (opens, longest session) add a chip, receipt lines and two tips; on iOS those simply don't render. The per-app card hides on an empty `minutesByApp` instead of checking the platform.
- Numbering: D-051 is the puzzle-difficulty decision (merged 2026-11-24).
- Validation: unit, view and screen tests, typecheck and lint pass; darija simulator check with screenshots in `docs/qa/stats-insights-checklist.md`. Not checked yet: the per-app card on a real iPhone and on Android, the Android emulator layout, French/English on the simulator.
- Merge with `claude/android-parity`: only `app/(tabs)/index.tsx` conflicts (keep this branch's removal of the card; that branch's `breakdown` line can stay).

## D-053 — Home-screen name «Mkhayakh» in every language; permission buttons say «نكمّلو» / Continue
- Date: 2026-11-23 · Status: active (owner chose in chat after App Review rejected 1.0 (5)) · Supersedes: «the home-screen icon label stays مخيّخ» in D-042
- Decision: (1) Guideline 2.3.8: Apple found the Arabic home-screen name «مخيّخ» too different from the store name «Mkhayakh: داوي مخّك». The label under the icon is now «Mkhayakh» in Arabic, French and English (`locales/*.json`, iOS and Android), matching every store name. Store names stay as D-042 says; the app's own text and the mascot keep «مخيّخ». (2) Guideline 5.1.1(iv): a button that leads to Apple's Screen Time prompt must not say «give permission». The onboarding button and the «access lost» button now say «نكمّلو» / «Continue» / «Continuer». Rule for later screens: any button right before a system permission prompt uses a neutral «continue» word.
- Shipped as: the App Store version moves from 1.0.0 to 1.0.1 and build 1.0.1 (8) goes to App Review with everything merged so far (owner chose this over a 1.0.0-only fix).

## D-054 — App Store name is «Mkhayakh» alone in every language
- Date: 2026-11-24 · Status: active (owner chose in chat before resubmitting 1.0.1 (8)) · Supersedes: the store names in D-042
- Decision: Apple's 2.3.8 note listed the store names «مخيّخ: داوي مخّك» and «Mkhayakh: داوي مخّك»: App Store Connect still had «مخيّخ: داوي مخّك» in the English and French listings (the names in `store/app-store/en|fr/listing.md` had never been entered). With the home-screen label now «Mkhayakh» (D-053), any store name in Arabic letters would fail 2.3.8 again, so the name is «Mkhayakh» alone in Arabic, English and French. The subtitle carries the tagline. «مخيخ» stays in the Arabic keywords (D-042). Google Play names are not changed by this decision.

## D-055 — The app is «Mkhayakh» everywhere; no Arabic app name
- Date: 2026-11-24 · Status: active (owner in chat: "app will be Mkhayakh everywhere, no arabic name") · Supersedes: the Google Play part of D-054 («Google Play names are not changed») and the Play titles in `store/google-play/*/listing.md`
- Decision: the app's name is «Mkhayakh» in every language and every place a name is shown: Google Play titles (ar, fr, en) are «Mkhayakh» alone (the short description carries the tagline), `copy.appName` is «Mkhayakh» in darija too (store/social/Open Graph images, feature graphic, iOS and Android notification titles, mascot accessibility label), the ongoing Android notification and its channel say «Mkhayakh يراقب», and the site's page titles, header, eyebrow and footer use «Mkhayakh».
- Not changed (owner chose "names only"): the mascot keeps its name «مخيّخ» inside darija sentences (app text, puzzle pieces, listing and site prose); «مخيخ» stays a store keyword (D-042).
- Images: `npm run store:images` and `npm run store:play` re-exported with the current D-044 icon (the feature graphic still had the pre-D-044 icon).

## D-056 — iOS 16.4 minimum (was 18.0)
- Date: 2026-11-25 · Status: active (owner in chat after launch: people in Tunisia on Instagram said they don't have iOS 18) · Supersedes: D-017 item 3
- Decision: the app and all 4 extensions (ActivityMonitorExtension, ShieldConfiguration, ShieldAction, ActivityReport) target iOS 16.4.
- Why: 18.0 was only the default of the extension tool (`@kingstinct/expo-apple-targets`), not a need of our code. The real floor is Expo SDK 58 (`ExpoModulesCore` needs 16.4; React Native needs 15.1). Screen Time for one's own device (`FamilyControls` `.individual`, `DeviceActivity`, `ManagedSettings`, report extension) exists since iOS 16. Our Swift has no iOS 17/18-only call without an `#available` check (the only one, 17.4 in `Shared.swift`, is guarded). 16.4 adds iPhone 8 / 8 Plus / X (max iOS 16.7) and anyone who has not updated to 18.
- How: `expo-build-properties` `ios.deploymentTarget` = 16.4 (app.json); `deploymentTarget: "16.4"` in each `targets/*/expo-target.config.js`; `MkActivityReport.podspec` platform 16.4; `plugins/withExtensionBuildNumbers.js` also copies the app's deployment target into every extension, because expo-apple-targets hardcodes 17.0 for the ExtensionKit report target.
- Risk: Screen Time on iOS 16/17 has known Apple bugs (thresholds firing late or twice, report extension blank on some 16.x builds). Not checked on a real iOS 16/17 iPhone yet; see `docs/qa/launch-checklist.md`.

## D-057 — Tracked minutes can't grow faster than the clock
- Date: 2026-11-25 · Status: active (owner in chat: a user's screenshot showed «اليوم: 600 دقيقة» and 0 HP while Apple's per-app card showed Instagram 59 min; owner chose to pull 1.0.2 (9) from review and send the fix with it)
- Problem: `mk.min.<date>` keeps the highest `mkday` threshold event that fired. 600 is the top event (`m600`), so iOS fired it with ~59 min of real use. Apple's DeviceActivity sometimes fires threshold events early or all at once, mostly on iOS 26 and some iOS 18 builds, often when a repeating window ends and the next one starts (our `mkday` runs 00:00–23:59 every day). Apple forum threads 769310, 814559, 840907, 763542. Not caused by D-056.
- Decision: `MkCounters.recordGuarded` (both extension copies) only takes a higher value up to the real minutes since the clock time already spent on the stored value, starting at the window start (midnight; 23:00 for `mknighta`). The spent clock is stored in `<prefix>.at.<date>`. A burst at 00:00 is ignored; a burst later in the day is capped at the real time since the last count. Replays after a monitor restart still work (lower values change nothing; the first install of the day has the whole day as budget).
- Limits: a fake burst after a long idle stretch can still add up to that idle time. The `l100` block event can also fire early; it is not guarded here.
- Test: `npm run test:swift` (`scripts/swift-tests/mkcounters-guard/main.swift`), also checks the two `MkCounters.swift` copies are identical.
- Shipped as: iOS 1.0.2 (10), replacing 1.0.2 (9) in App Review.

## D-058 — Unblocking clears every block, not only today's app list
- Date: 2026-11-25 · Status: active (owner in chat: many users who removed an app from their list could not open it any more; «دقايق أخرين» did not help and they had to delete Mkhayakh)
- Problem: the library keeps a saved block list. `blockSelection` adds the chosen apps to it; `unblockSelection` removes only the apps in the current list. An app that was blocked and then removed from the list stayed in the saved block list for good: midnight and «دقايق أخرين» only unblocked the current list. Deleting Mkhayakh was the only way out (iOS drops its shields).
- Decision: Mkhayakh only ever blocks its one list, so every unblock (midnight, «دقايق أخرين») uses the `resetBlocks` action, which clears the whole saved block list. A new app list (or limit) also clears it before the monitors restart; if today is already over the limit, the replayed `l100` event blocks the new list again.
- Users already stuck get out on their next «دقايق أخرين» tap or at midnight once they have the update; opening the app alone does not clear it.
- Shipped as: iOS 1.0.2 (11), replacing 1.0.2 (10) in App Review (owner: "send build 11").

## D-059 — Duolingo-style nudges
- Date: 2026-11-26 · Status: active (owner answered the spec's questions in chat) · Supersedes: «no nag notifications» in D-048, for one low-HP puzzle nudge a day. D-017 item 7 (evening notification) is kept.
- Decision: local notifications scheduled by the app on every open: `checkin` at the user's usual first-open hour when the app was not opened today; `puzzle` when HP drops below 40 while today's puzzle is unsolved (a `lowhp` threshold event placed by the app; fires inside a tracked app); the 21:00 evening notification stays; a `comeback` ladder on days 2–3 and one `lastCall` on day 4, then silence. At most 2 nudges a day, only between 09:00 and 22:00 (quiet hours for nudges only; the limit alerts stay as D-017 item 8 says). New `streakRisk` variant of the 80 % alert and `over30`/`over60` alerts after extra time. Later: on-device template picking (Thompson sampling, nothing leaves the phone).
- Why: Duolingo's reminders work through habit timing, streak loss aversion, a mascot voice and back-off. Each nudge pulls the user into Mkhayakh for under a minute (check the brain, play the puzzle), never into a feed.
- Design: `docs/specs/2026-11-26-nudges-and-brain-widget-design.md`.

## D-060 — Rotting brain widget and opt-in mood icon
- Date: 2026-11-26 · Status: active (owner: "a way to change icon on the outside when the brain rots"; the changing icon is "worth it")
- Decision: a home-screen and lock-screen widget (iOS WidgetKit target `targets/BrainWidget`, Android app widget) that shows مخيّخ in today's mood with HP. The app writes a minutes→HP/mood lookup table so the widget never copies the score; the monitor extension (iOS) and `GuardService` (Android) reload it only when the mood band changes. Opt-in alternate app icon on iOS only (happy / tired / rotting, new art from `identity/logo/` masters), changed at most once a day when the app opens.
- Why not a background icon change: iOS allows `setAlternateIconName` only while the app is open and always shows a system alert; Android's `activity-alias` swap kills the app process (our blocking service) and some launchers drop the icon. The widget is what can rot on the outside.
- Design: `docs/specs/2026-11-26-nudges-and-brain-widget-design.md`.
- Built on branch `claude/nudges-widget-icon` (2026-11-26): see the spec's "Built" section. Not yet checked on a real iPhone or Android phone. Darija drafts (reminders, puzzle, streak, over-limit lines, widget gallery text) wait for owner review (D-025); the tired/rotting icon art waits for owner approval.
- Copy review (2026-11-27, owner in chat on https://claude.ai/artifact/CRxc4wyUczJuTf1GGZwh31): C2, L1, PP3 and PR3 rewritten by the owner («ايجا دقيقة شوف حالو», «ماعادش باش نكلّمك راو… قاعد يولّي ياغورتة», «باش مخيّخ يرجعلو النفس», «يزّي من الريلز»); the streak line kept as written. Owner then approved all other lines as drafted. Not on the review page and still unreviewed: the widget gallery name and description in `targets/BrainWidget/*.lproj` and Android `values*/mk_widget_strings.xml`.

## D-061 — Healing counts from 0, and nothing is granted at 100 HP
- Date: 2026-11-26 · Status: active (owner approved in chat 2026-11-26: games did nothing on a heavy day, and at 100 HP the app still said «+5 HP»)
- Supersedes: the order in the healing spec §4 / D-020 consequence (`hp = clamp(round(previous formula + healPoints(heal)), 0, 100)`). D-020's +15/day cap and the rest of D-020/D-021 stay.
- Problem: healing was added to the raw score before the clamp. After 600 tracked minutes the raw score is −50, so even the full +15 left HP at 0: past ~400 min a game or break showed nothing.
- Decision: the scrolling parts are clamped to 0–100 first, then healing is added, then clamped again: `hp = clamp(round(clamp(100 + scrolling parts, 0, 100) + healPoints(heal)), 0, 100)`. At the top nothing changes. At the bottom a game now shows +5; the full +15 gives 15 HP, still mood `yogurt` (< 20), so HP keeps its meaning.
- Accepted side effect: scrolling after healing from 0 can't take the heal back that day (the floor stays under the healing).
- Stats receipt: when the scrolling parts go under 0, the floor line «ما ينزلش تحت 0» comes before the heal line, so the lines still add up to the HP.
- At 100 HP (owner: "when it's 100, don't put the user that he won +5. Just tell him that he cannot add more"): a game or break grants nothing, so no daily slot is used and nothing is banked for later. The game result shows `heal.full` («مخّك مريقل، ما تنجمش تزيد»; owner 2026-11-27: not «فُل», "use mokhek mrigel"; spelt with ق because Baloo Bhaijaan 2 has no «ڨ» glyph) instead of «+5 HP» and the healed title; the break button reads «عملتها» without «(+3 HP)», and its result shows the same line. Best scores and «مخاخ الحومة» solves/stars are still saved. A day with no record yet is not treated as full.
- Shipped as: iOS 1.0.3 (12) and Android 1.0.3 (versionCode 3), one release from `release/1.0.3-12` that also carries the Android app-picker loader (6957da8, D-050). Owner chose a new version 1.0.3; iOS 1.0.2 (11) stays in App Review.

## D-062 — Mood app icon ships in 1.0.3; reminders and widget wait for review
- Date: 2026-11-27 · Status: active (owner in chat: "yes include the icons, but notifications I need to review them") · Amends: D-059, D-060
- Decision: the tired and rotting icon art (`identity/logo/app-icon-{tired,rotting}.svg`) is approved. The opt-in mood icon (iOS only, settings row «الأيقونة تتبدّل مع مخّك», off by default) ships with 1.0.3 on branch `claude/mood-icon`, built on `release/1.0.3-12`. With the switch on, the icon follows yesterday's final mood (tired; rotting for rotting and yogurt; happy and ok keep the main icon), at most one change a day; iOS shows its own alert on each change.
- Not in 1.0.3: the reminders (D-059) and the brain widget (D-060) stay on `claude/nudges-widget-icon` until the owner reviews the reminder texts and they are checked on a real phone.
- How: `expo-alternate-app-icons` through `plugins/withMoodIcons.js`, which uses only the library's iOS config plugin (its Android half would move the launcher to activity-aliases).

## D-063 — Reminders join 1.0.3; the brain widget waits
- Date: 2026-11-27 · Status: active (owner in chat: "lets include the notifications in the the new builds", then chose "Reminders only") · Amends: D-062
- Decision: 1.0.3 ships the D-059 reminders (check-in, comeback, last call, low-HP puzzle alert, streak line, over-limit alerts, settings switch «تذكير مخيّخ») with the owner-approved lines, on top of the heal fixes (D-061) and the mood icon (D-062). Branch `claude/release-1.0.3-reminders`. The brain widget (D-060) stays on `claude/nudges-widget-icon` for a later release.
- Risk accepted by the owner: the reminders have not been checked on a real phone (`docs/qa/nudges-device-checklist.md`).

## D-064 — مخيّخ in the camera bar: iOS Live Activity and Android Live Update from 80 %
- Date: 2026-11-27 · Status: active (owner in chat chose every proposed answer in the spec) · Builds on: D-060 (widget table), D-050 (guard notification), D-001 (no backend)
- Decision: from 80 % of the daily limit until midnight, مخيّخ's mood face and HP show next to the camera. iOS: a Live Activity (Dynamic Island on iPhone 14 Pro and later, Lock Screen on every other iPhone), started by the app on an open at ≥ 80 %, updated on each app refresh and on background refresh, greyed out with «حلّ باش نحدّث» after 30 min without an update, ended at midnight. Android API 36+: the guard notification is promoted to a Live Update (ProgressStyle, status-bar chip with the mood icon and minutes left) from 80 %. Before 80 %, and on API 24–35, the guard notification shows the mood icon and the HP line. One settings switch «مخيّخ قدّام الكاميرا», on by default. Five new monochrome Android mood icons; the owner approves the art.
- Why: the DeviceActivityMonitor extension can't update a Live Activity (Apple forum 761577), and push needs a server (D-001), so on iOS only the app updates it, and the stale look keeps an old number from looking fresh. Starting at 80 % keeps it a bounded task (Apple HIG) and time-sensitive (Google's Live Update rule).
- Design: `docs/specs/2026-11-27-mood-live-activity-design.md`. Not checked on a real phone. Darija lines wait for owner review (D-025). Release not decided.
- Built on branch `claude/brain-widget-island-b2985a` (2026-11-27) together with the widget port (D-060): see the spec's "Built" section and `docs/qa/live-activity-device-checklist.md`. Not compiled in Xcode/Gradle yet (disk below 15 GB during the 1.0.3 builds); Swift typechecked with swiftc, Android APIs checked against the platform jar.

## D-065 — Widget and camera bar go to 1.0.4, after 1.0.3 is approved
- Date: 2026-11-27 · Status: superseded by D-069 (owner in chat after the simulator demo: "delete build, merge code, lets send it for review if all good", then chose the answers below) · Amends: D-063 (widget waits), D-064
- Decision: the brain widget (D-060) and the camera bar (D-064) ship as 1.0.4 on both stores. Builds are prepared now; they are submitted only after 1.0.3 (iOS build 12, Android versionCode 3) is approved, since Apple allows one version in review and the owner does not want to restart 1.0.3's review. Local `main` is fast-forwarded to the widget branch (it was still at the wave-3 commit); nothing is pushed.
- Copy: the owner approved the `live.*` lines, the settings row «مخيّخ قدّام الكاميرا» and its two bodies, the widget lines (`widget.*`) and the five Android status-bar icons (`identity/logo/notify-<mood>.svg`) as drafted. Not shown to the owner: the widget gallery name/description («مخيّخ», «شوف حالة مخّك اليوم: الـHP وقدّاش باقيلك.»).
- Risk accepted by the owner: not tested on a real phone (`docs/qa/live-activity-device-checklist.md`).

## D-066 — «الغريب»: the odd face is always clearly visible
- Date: 2026-11-27 · Status: active (owner bug report from a real iPhone: "I cannot see anyone different" at «لقيت 7»)
- Cause: from 7 finds the only cue was the `shade` fill `#EFA0BC` against the normal `#F4A6C1`, a colour gap of ΔE ≈ 2 (barely noticeable even side by side) and a colour-only cue, which breaks the identity rule that nothing is shown by colour alone.
- Decision: every cue is a clear change of shape or lightness. By finds: 0–2 open eyes, 3–4 missing star (4×4), 5–6 mouth turned down (5×5), 7–9 face tilted 32°, from 10 one of the five cues at random, so the player can't know what to look for. The `shade` cue stays only in that mix, with a much deeper pink `oddPink #D9578A` (ΔL* ≈ 21, ΔE ≈ 31). Difficulty grows through grid size, the unknown cue and the 60 s clock (−1 s per wrong tap), never through a near-invisible difference. Grid stays at most 5×5 so faces stay big enough to read on a phone.
- Floors, checked in `__tests__/core/games.test.ts`: tilt ≥ 25°, shade ΔL* ≥ 15 and ΔE ≥ 25 (`src/core/games/colorGap.ts`).

## D-067 — «تاي ولا قهوة» second daily logic puzzle
- Date: 2026-11-27 · Status: active (owner picked the game, "both daily", marks + size ramp, and approved all three design sections in chat) · Builds on: D-048, D-051
- Decision: a second daily puzzle beside «مخاخ الحومة»: «تاي ولا قهوة» (fr «Thé ou café», en «Tea or Coffee», id `tea`), a two-symbol fill puzzle (Takuzu genre). Rules: tea or coffee in every cell, never 3 of the same in a line, each row/column half and half, «=» same / «≠» different between two cells. One solution, solvable by logic (solver-checked). Levels copy hood's system: 3 learning puzzles (4×4 easy, 6×6 gentle, 6×6 oneBlock), Mon–Sat 6×6 graded easy → gentle → medium → medium → gentle → hard, Sun 8×8 medium, 2 extras a day (6×6 medium). Tea's "hard" needs at least 3 `blocks` steps (hood's "at least 1" overlaps medium). Own art (Tunisian tea glass, fenjen cup), no LinkedIn levels, names or look. +5 HP inside the existing shared D-020 cap. The D-059 low-HP puzzle nudge fires only when both dailies are unsolved.
- Why: owner wants more LinkedIn-style daily games; a fill puzzle reuses hood's grading/hint pattern, and tea vs coffee is Tunisian and shares well. Word games were left out (darija spelling too loose).
- Design: `docs/specs/2026-11-27-tea-or-coffee-design.md`. Mockup `design/mockups/tea/` approved 2026-11-27. Plan: `docs/plans/2026-11-27-tea-or-coffee.md`.
- Validation: built on branch `feat/tea-or-coffee` (2026-11-27). `npm test` (89 suites, 682 tests), typecheck and lint pass. A review run generated 730 days of dailies and extras (1,460 puzzles): all fit their grade and solve by logic; 8×8 worst 113 ms in Node. Simulator check in darija with screenshots in `docs/qa/tea-simulator-checklist.md`. Not checked: large text, VoiceOver on the board, the 8×8 Sunday board on a device, real-phone haptics, real solve times for par.
- Owner to review: the new darija lines (`tea.*` lesson tips, `why.*` hint lines, conflict, `games.*.tea`), as D-025 asks. Visible hood change: the hood picker card is blue only while its next puzzle is unsolved (it was always blue).
- Release session: move `TEA_EPOCH` (and its pinned value in `__tests__/core/teaDaily.test.ts`) to the App Store release day of this game, and update `store/*/listing.md` to mention two daily puzzles.

## D-068 — «نهارك»: share today's brain to an Instagram story
- Date: 2026-11-27 · Status: active (owner approved the approach, the v2 mockup and the spec in chat) · Numbering: first written as D-062, which clashed with the mood-icon decision on main, so it is D-068 (D-067 is «تاي ولا قهوة»)
- Decision: a «نهارك» screen renders today's brain as an Instagram story and opens Instagram's story editor with it loaded, like Spotify (direct Stories API with the owner's Meta App ID; system share sheet as second button and fallback). The story is a sticker (مخيّخ in today's mood breaking out of a cream card, mood name + HP, a random darija line, minutes / streak / puzzle-star chips, «و إنتي، قدّاش HP متاعك اليوم؟», icon + «Mkhayakh» footer) over the Sidi Bou terrace scene for the mood (day / dusk / night / yogurt night). Every mood can be shared: good days brag, bad days roast (gentle lines when «تمسخير مخيّخ» is off). A «خبّي الدقايق» toggle hides minutes. Offered by the 21:00 evening notification (it opens the app; from 21:00 to midnight home shows the «نهارك حاضر» card, below the healing card, that opens the screen) and a button on home and on stats «اليوم», any time of day. Static PNG in v1; no video, no in-story link, no share counting.
- Why: owner wants users to market the app. Research (`docs/research.md`): share cards are free ads; mascot + one big state is what people post (Duolingo, Spotify); self-roast posts get shared; no screen-time competitor has a roast-friendly card. The sticker over a background lets users put it on their own photo (Strava, Spotify). The first draft's mood-colored backgrounds looked muddy (impeccable critique); the terrace scenes tie the story to the app's world.
- Design: `docs/specs/2026-11-27-story-share-design.md`. Mockup: `design/mockups/story/`.
- Owner steps: create a Meta developer app and send its App ID; review the new darija lines; approve Codex's 9:16 versions of the four scenes.
- Validation: unit, view and screen tests, typecheck and lint pass; iOS simulator check in darija, French and English and Android emulator check with screenshots in `docs/qa/story-share-checklist.md` (seven layout/capture fixes made there, and a Photos usage string so iOS offers «Save Image»). The 21:00 notification does not open the screen: the evening card on home from 21:00 does (plan Task 7). Not checked yet: Instagram's story editor with the real App ID on an iPhone and an Android phone, the sticker inside Instagram, iOS 16.4, a notification route to `/share-day`, the iPhone SE layout on screen.

## D-069 — Everything ships now: the in-review 1.0.3 build is replaced
- Date: 2026-11-28 · Status: active (owner in chat: "lets have everything in main … build and send to apple and google and replace in apple the build in review, its weekend so we can ship these with the changes") · Supersedes: D-065 (widget and camera bar waited for 1.0.4 after 1.0.3's approval)
- Decision: `main` gets the tea puzzle (D-067), the story share (D-068), the reminders (D-059), the brain widget (D-060) and the camera bar (D-064), plus the owner's `heal.full` darija (D-061). After a per-feature review and a final QA, one build goes to both stores: iOS 1.0.3 build 13 replaces build 12 in App Review (same version, so the review is restarted, not a second version); Android 1.0.3 versionCode 4 replaces versionCode 3 on the closed test «Alpha».
- Story share ships without a Meta App ID (`extra.metaAppId` empty): the Instagram Stories button stays hidden and the system share sheet is used, until the owner sends the ID.


## D-070 — Mood icon on by default; the widget follows dark mode and glass home screens
- Date: 2026-11-29 · Status: active (owner in chat: "can we make it active by default that setting, and why the widget is not liquid glass on my iphone like others") · Amends: D-062 (mood icon "off by default")
- Decision: the opt-in mood icon (D-060/D-062) is now **on by default** for new installs. Rules are unchanged: it follows yesterday's final mood, changes at most once a day when the app opens, and iOS shows its own alert each time. Installs that already saved `moodIcon: false` keep it off until the user flips the switch.
- Widget (D-060): the small home-screen widget used a fixed cream background, so it stayed light on a dark home screen. It now uses the "Tunis night" colours (`identity/colors.md`: card `#1C2440`, ink `#F5EEE6`, ink2 `#B4A9B0`, blue `#8DB8EE`, pink `#F4A6C1`) in dark mode. On Tinted and Clear (Liquid Glass) home screens iOS removes the container background and tints the text; the HP number is `widgetAccentable`, and the mascot keeps its colours (`widgetAccentedRenderingMode(.fullColor)`, iOS 18+) because its colour shows the mood.
- Checked on the iOS 26.3 simulator in dark mode and on the Clear home screen (`docs/qa/screenshots/widget-d070/`). Not checked on a real iPhone.

## D-071 — Games are open all day; only the HP they give is capped
- Date: 2026-11-29 · Status: active (owner in chat: "lets have please the games active and possible to play anytime, only adding HP is limited") · Amends: D-048 and D-067 (two bonus puzzles a day, then «ارجع غدوة»), the healing card's done state (D-020)
- Decision: «مخاخ الحومة» and «تاي ولا قهوة» offer bonus puzzles without a daily limit after today's puzzle (6×6 medium, a new seed each time). The daily puzzle, its number, stars and streaks are unchanged. Once today's healing is used up, the home healing card keeps its «مخّك ارتاح اليوم» message and also shows the «تمرين مخّ» button with «اللعب للمتعة: ما عادش تربح HP اليوم»; the break button stays hidden (a break only heals). The +15 HP/day cap, 3 games / 2 breaks, and D-061 (nothing at 100 HP) are unchanged.
- New copy for owner review (D-025): `hood.extrasOpen` «ألغاز أخرين وقت ما تحب» (picker card after today's puzzle), `hood.again` now «لغز آخر» without the count. `hood.extrasOne`/`extrasMany` are gone.
