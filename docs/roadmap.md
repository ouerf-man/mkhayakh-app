# Roadmap

## MVP (iOS) — approved 2026-10-28

1. **Onboarding (~5 screens):** مخيّخ introduces itself → Screen Time permission → pick TikTok and Instagram in Apple's picker (optional extras: YouTube, Snapchat, Facebook) → notification permission → pick a daily limit (D-038).
2. **Measuring week:** the limit and soft block work from day 1; days 1–7 are measured, and on day 8 مخيّخ suggests a lower limit from the real average (D-038).
3. **Home screen:** background, مخيّخ in its current mood, today's HP, trend arrow (vs last week), minutes used vs today's limit.
4. **Stats screen:** today / this month / overall, calendar with one mascot face per day.
5. **Score engine:** Brain HP formula (D-010), shared TypeScript, unit-tested.
6. **Suggested limit:** user's pick on day 1, a data-based suggestion on day 8, then −15% per week down to 30 min/day (D-038).
7. **Interventions:** darija notifications at 50%, 80%, 100% of the limit (roast or praise by trend, D-007); soft block shield at 100% (D-006).
8. **Evening summary:** one static notification around 21:00 inviting the user to open the app; no live minutes or HP (D-017).
9. **Settings:** change tracked apps, override the limit, notification and roast toggles. Quiet hours are dropped (D-017).

## Delivery status (D-014)

- [x] **Wave 1 — app shell + core on mock data:** simulator QA complete on 2026-10-28; see [checklist](qa/wave-1-simulator-checklist.md) and D-015. Mock usage is dev-only (D-016).
- [ ] **Wave 2 — real iOS Screen Time, shield and notifications:** simulator implementation complete; see [handoff](qa/wave-2-simulator-checklist.md). Development signing and first iPhone launch verified on the owner's paid team (D-037) on 2026-11-18. The [device spike](qa/wave-2-spike.md) and reliability pass remain pending.
- [x] **Healing release — brain games, breaks, facts on the block screen:** simulator QA complete on 2026-11-03; see [checklist](qa/healing-simulator-checklist.md), D-020–D-024 and `plans/2026-11-03-healing.md`. Wave 2 device gates remain pending.
- [x] **Wave 3 — release prep (simulator):** complete 2026-11-06 (D-035): three languages, settings/about, sources, accessibility fixes, nine local public pages, store images/listings and D-031 recovery checks. Owner accepted French/English wording. See [simulator checklist](qa/wave-3-simulator-checklist.md). **Publishing/submission remain pending** owner approval, paid team/device gates and the Inspector audit: [launch checklist](qa/launch-checklist.md).

## Later (backlog — don't forget)

- [ ] **Home background follows the time of day** (owner, 2026-11-19) — today the Home scene follows Brain HP only (day/tired/night/yogurt by mood, `src/ui/art.tsx`); «night» means a tired brain, not real night. Idea: background shows real morning/evening/night, while the mascot's face and colors show HP. Needs new art per time of day and mood combination; check with the identity before drawing.
- [ ] **Daily logic puzzles as healing games** (owner, 2026-11-19; first one, «مخاخ الحومة», built in D-048; second one, «تاي ولا قهوة», built in D-067 — path-drawing later) — short puzzles that make the brain work, in the spirit of LinkedIn's daily games (grid logic, path-drawing, word links). Our own designs, not copies of LinkedIn's games or their names/look. One new puzzle per day, offline, same healing rules as the current 4 games (+5 HP, daily cap).
- [ ] **Emoji in app text** — the owner wanted emoji in some lines (D-041), but emoji render as a missing-glyph box next to the brand fonts on iOS. Find a rendering fix (system emoji font for emoji runs) before adding them.

Ordered by rough priority. Move an item into a spec before building it.

- [ ] **Android version** — in progress: full iOS parity with blocking (D-050, spec `docs/specs/2026-11-21-android-parity-design.md`).
- [ ] **Android fake call** — full-screen overlay where مخيّخ "calls" you while scrolling. Needs `SYSTEM_ALERT_WINDOW` or a user-granted full-screen intent (Android 14+). iOS can't do this.
- [ ] **Home-screen widget** — mascot + HP. Needs a WidgetKit (Swift) extension on iOS. Built (D-060), with the camera bar (D-064, Dynamic Island / Live Update) on `claude/brain-widget-island-b2985a`; waits for a real-phone test and a release.
- [x] **Daily story share «نهارك»** — today's brain as an Instagram story (sticker over the terrace scene), opened from home (evening card from 21:00) and stats «اليوم». Built in D-068 (spec `docs/specs/2026-11-27-story-share-design.md`); device spike with the owner's Meta App ID still open.
- [ ] **Shareable weekly "brain report" card** — image for Instagram stories. Free marketing. (Later, after D-068; same pipeline.)
- [ ] **Darija voice clips** — recorded by a Tunisian voice actor; used as notification sounds (≤30 s on iOS) and on the shield.
- [x] **Brain gym** — four short offline games with thresholds, records and capped healing (D-021, D-024).
- [ ] **Reading lessons + quiz by interest** — parked by the owner (2026-10-29): every lesson and quiz needs fact-checking and darija review, too costly for now. Would need an onboarding "what do you study/work on" step and bundled offline content (no network, D-001).
- [ ] **Time-of-day chart in stats** (D-052 left it out) — when in the day the scrolling happens. iOS needs hourly segments inside the Screen Time report extension (Swift); Android needs a new per-hour field in `DailyUsage`.
- [ ] **Bedtime mode** — stricter rules between 23:00 and 05:00.
- [ ] **Ramadan mode** — schedule and copy adapted to Ramadan.
- [ ] **Mascot accessories** — unlocked by streaks.
- [ ] **Streaks** — days in a row under the limit. Current and best streak are shown in stats (D-052); mascot rewards for streaks are still open.
- [ ] **Duo mode** — a friend is notified when you break your limit (needs some sync; check it doesn't break "no backend").
- [x] **Alternatives suggestions** — darija ideas instead of scrolling («اخرج تمشّى»، «اقرا صفحتين»، «اشرب كاس ماء»، «كلّم واحد من العايلة تتفقّدو، ولّا صاحبك» — inclusive wording, never a specific person like «أمّك»).
- [ ] **Permission-revoked detection** — sad مخيّخ notification if the user turns off Screen Time access.
- [ ] **Multiple block groups / schedules** — different apps blocked at different times (Brainrot users complain they can't).
- [ ] **Pro mascot art** — replace the code-drawn SVG with an illustrator's version.
- [ ] **Dark mode ("Tunis night")** — tokens already in `identity/colors.md`; wave 1 ships light only.
- [ ] **Mascot blink and mood-change shake** — specified in `identity/motion.md`, not in wave 1.
- [ ] **Editable "5 more minutes" count** — display-only for now. Quiet hours were dropped in D-017.
- [ ] **Evening summary with minutes/HP** — wave 2 sends static text (D-017); needs a Swift patch to fill numbers from the App Group counters.
- [x] **Per-app minutes on iOS** — built for 1.0.1 (D-047): our own `DeviceActivityReport` extension, display-only card on home.
- [ ] **Reels-only tracking on Android** — tell Instagram Reels apart from DMs via AccessibilityService (Play policy review risk).

Ideas from the Brainrot / Unrot / ScreenZen review (2026-11-18). Brainrot (Smolworks, ~23K US ratings, 4.5★) and Unrot (~57K, 4.7★) both use a pink-brain mascot behind a hard paywall; their top complaint is "said free, then made me pay". All items below run on the device, with no backend.

- [ ] **The window scene reacts to HP** — not only the face: sky goes from day to dusk to night, the jasmine sprig wilts, flies at rot, the sea goes grey at yogurt. Brainrot's withering world is what makes its screenshots work. The v2 mockups (`design/mockups/v2/`) start this with the night sky.
- [ ] **Streak worlds + alternate app icons** — streaks (above) unlock new views from the window: Hammamet beach, the medina souk, the Douz desert, Sidi Bou at night. The mascot does something in each one (sunbathing, sipping tea). Pairs with "Mascot accessories".
- [ ] **A question before the extra time** — before «5 دقايق زادة» counts, مخيّخ asks «لازمك بالحق توّا؟»: the big button says no («عندك الحق، نسكّر») and the small text one says yes. This is Brainrot's most-praised moment. Changes the spec §7 button rule; needs an owner decision and a device check of what the shield can open.
- [ ] **Onboarding quiz with a darija profile** — 3–4 taps (when do you scroll most, how many hours) give a named profile, e.g. «سكرولي الليل». Add one honest number with its maths shown (hours a year you get back at the target limit). No scare spiral, no fake "analysing" bar, no rating prompt before use.
- [ ] **Commitment tap** — the last onboarding step: tap 5 times to break the chain on the phone, then the shields go on. Very cheap; gives the start a moment.
- [ ] **Cool-off before loosening** — raising the daily limit or the extra-tap count waits 10 minutes, with a cancel option (ScreenZen's settings lock). Lowering is instant.
- [ ] **"Top offenders" and shield counts on home** — per-app minutes (see the `DeviceActivityReport` item above), plus a count of today's blocks vs extra taps.
- [ ] **Name your مخيّخ** — optional, in settings; used in notifications. Brainrot users asked for it.
- [ ] **Two more brain games** — a 3-digit code lock (logic) and a sliding tile puzzle (planning). Same +5 HP cap (D-020).
- [ ] **Android: access-lost text per grant** — when only "Display over other apps" is revoked, home still says «can't see your screen time»; give the overlay case its own `copy.android` line (D-050 final review).
- [ ] **Android: blocked attempts and opens** — each try to open a picked app past the limit is shown for ~2 s before the block screen and counts as an open (−0.5 HP past 10 opens). Owner to decide whether attempts under ~2 s should count (D-050 final review).
- Widget note: Brainrot's widget is a known failure (it doesn't refresh). If we build ours, the monitor extension must write HP to the App Group and reload the WidgetKit timeline.
- Store note: the first screenshot and subtitle say «مجّاني، بلاش حساب، بلاش اشتراك». That is our strongest edge over these apps.

### Money ideas (not decided — the core stays free, D-001)

- [x] **Ba9chich donations (owner's choice, Tunisian payments)** — D-045: tip section on the three public home pages (`https://ba9chich.com/RaedOuerfelli`), 2026-11-20. The link lives **outside the app**: owner's Instagram/TikTok bios and a simple website. Inside the app, only a «تابع مخيّخ» link to the owner's Instagram profile (no donation wording, no payment link). Reason: App Store rule 3.1.1 rejects in-app donation buttons/links that bypass In-App Purchase (outside the US storefront), and Google Play has similar billing rules. Apple IAP isn't an option for the owner today (no payouts to a Tunisian personal account).
- [ ] **Cosmetic mascot accessories** — optional paid outfits for مخيّخ (pairs with "Mascot accessories"); nothing that affects tracking or the score.
- [ ] **Creator-side support** — Ko-fi / Buy Me a Coffee link in the owner's social bios (outside the app, no Apple rules).
- [ ] **Local sponsor** — one tasteful "supported by" line from a fitting Tunisian brand (books, sport, cafés). Would supersede part of D-001 ("no ads"); owner decision needed.

## Not planned

- Accounts, backend server, cloud sync
- Ads, paywall, subscriptions
- Fake phone calls on iOS (Apple rejects CallKit for non-VoIP use)
- Real phone calls (Twilio etc.) — costs money per call
- Analytics that send usage data off the device
