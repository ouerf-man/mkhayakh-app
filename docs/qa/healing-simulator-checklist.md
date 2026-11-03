# Healing simulator checklist

Simulator: **Mkhayakh Wave 1 — iPhone 16 Pro, iOS 18.4** · Date: **2026-11-03**  
Validation: **34 suites / 210 tests PASS**, `npm run typecheck` PASS, `npm run lint` PASS. Native debug simulator build: **0 errors, 13 warnings**.

- [x] Home, HP ≥ 60: healing card, +0 / 15 HP, two buttons, normal border (86 HP fixture).
- [x] Home, HP < 60: 2 px blue outline and healing request bubble (47 HP fixture).
- [x] Picker: four cards, one daily suggestion, best scores and unplayed labels.
- [x] Focus: correct ink adds one; wrong answer keeps the score and shows the pink border. Red, blue, black and purple have theme tokens. Light/error haptics API calls pass tests; native calls run without errors. Physical feedback cannot be felt in a simulator.
- [x] Math: played 12 correct answers through both difficulty increases; operands grew after 5 and 10, subtraction remained nonnegative.
- [x] Memory: sequence flashes, progress dots and input turn display; wrong tile ends with 0 completed rounds and no healing.
- [x] Odd one out: found five faces; grid changed from 4×4 to 5×5. Five wrong taps left score at 0 and took the timer from 51 to 40 in 6.66 seconds: five penalty seconds plus elapsed time, within the timer’s rounding. Correct input then advanced the score to 1.
- [x] Quit confirmation: continue resumes; confirming quit returns to picker without healing, including a run with five odd faces found. Timer/quit races cannot award twice (regression tests).
- [x] Result: qualifying math run shows +5 HP and new best 12; focus score 1 shows the minimum 10 message. Repeat runs preserve best scores.
- [x] Home HP rises by the awarded amount; fourth qualifying game is capped.
- [x] Break: initially disabled for 10 s; swapping a ready suggestion restarts at 10 and disables confirmation. First and second confirmations add +3 each; third says the break cap and leaves healing at +11. Double confirmation is covered by a regression test.
- [x] Total never exceeds +15; next day resets healing and preserves records.
- [x] Reduce Motion enabled in iOS Settings, followed by a full JS reload: no bounce/scale; odd-game input and scoring remain playable. Three timed captures plus a post-tap capture have identical pixels in the mascot region (x 300–620, y 640–905). Tapping still changes speech. The setting is restored to off afterward.
- [x] Every healing screen compared with its approved PNG; differences below.

Observed reward sequence on the persistent simulator store: base HP **66** → game **71** (+5) → first break **74** (+3) → second break **77** (+3); third break remains **77**, healing **11/15**. A qualifying game then grants **+4**, reaching **81 HP / 15/15**; the third and fourth qualifying runs grant zero and keep best math **12**. The home card hides its actions at the cap. The next-day check uses an in-memory copy of those actual saved keys with the clock advanced to November 4: healing is **0/15**, three game rewards are available, and the math record remains **12**.

Differences from the mockups:

- Native status bar, safe areas, home indicator and tab bar adapt to the iPhone 16 Pro. The picker is a native 70%/full-height sheet with a grabber; the break is a native modal. Games present full screen with a separate safe-area provider.
- Dates, daily suggestion, tip, score, best record, countdown, usage and HP are computed values. Illustrative PNG numbers and its sample 60-minute result line are replaced by the actual per-game result required by the spec.
- Colors, typography, card geometry and logical RTL placement follow the mockup sources. The compact home scene allows the healing actions above the tab bar. Odd grids adapt to narrower screens and grow to 5×5 per the spec.
- The result uses the spec’s overall daily healing progress; break results also show that progress. The source mockup’s remaining-break sentence is illustrative.
- Healing facts appear in the generated first-shield subtitle; later shields retain their previous copy (unit verified). Native Screen Time/shield behavior remains behind the wave 2 paid-team/device gates.

Evidence (unmodified simulator captures):

| Reference / behavior | Evidence |
|---|---|
| Main, normal card | [86 HP](healing-screenshots/home-normal.jpg) |
| HomeTired, highlighted card | [47 HP](healing-screenshots/home-low.jpg) |
| GamePicker | [Picker](healing-screenshots/picker.jpg) |
| GameFocus | [Wrong answer border](healing-screenshots/focus.jpg) |
| GameMath | [12 correct](healing-screenshots/math.jpg) |
| GameMemory | [Memory tiles and sequence dots](healing-screenshots/memory.jpg) |
| GameOdd | [5×5 grid](healing-screenshots/odd.jpg) |
| GameResult | [Healed/new record](healing-screenshots/result-healed.jpg), [below threshold](healing-screenshots/result-below.jpg) |
| Home reward and cap | [71 HP / +5](healing-screenshots/home-healed.jpg), [trimmed +4](healing-screenshots/result-trimmed.jpg), [fourth qualifying game capped](healing-screenshots/result-capped.jpg), [81 HP / completed](healing-screenshots/home-done.jpg) |
| Day reset | [Next-day +0](healing-screenshots/home-next-day.jpg), [records retained](healing-screenshots/picker-records-next-day.jpg) |
| HomeRot / HomeYogurt | [28 HP / highlighted](healing-screenshots/home-rot.jpg), [9 HP / completed](healing-screenshots/home-yogurt.jpg) |
| Reduce Motion | [OS enabled](healing-screenshots/reduce-motion-on.jpg), [restored off](healing-screenshots/reduce-motion-restored.jpg), [still mascot](healing-screenshots/reduced-home-1.jpg), [after tap](healing-screenshots/reduced-home-tapped.jpg), [game scores](healing-screenshots/reduced-game.jpg) |
| Break | [Countdown](healing-screenshots/break-countdown.jpg), [ready](healing-screenshots/break-ready.jpg), [+3](healing-screenshots/break-healed.jpg), [third capped](healing-screenshots/break-capped.jpg) |

Temporary QA overrides were removed before the final commit. Low/rotting/yogurt fixtures used an in-memory store; the next-day check cloned real saved keys into memory before advancing the injected clock. The persistent MMKV store keeps the actual earned 15/15 and best scores. A full JS reload after restoring the clock/source and Reduce Motion confirms [normal Home at 81 HP](healing-screenshots/home-final-restored.jpg). All screenshots use development mock usage; no device signing or Family Controls entitlement is required for this checklist. Wave 2 device tasks remain pending a paid Apple team.

Result: **PASS — healing simulator scope complete.** Physical haptics and native Screen Time extensions require a real iPhone; all wave 2 paid-team/device gates remain open. Fact texts retain the owner’s darija review status from D-022.
