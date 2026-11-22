# Stats insights (Day and All views) — design

Date: 2026-11-22 · Status: owner picked option A in chat (D-052); spec waiting for owner review · Asked by the owner: "please change per app usage to the stats tab (daily), then add more stuff to that page and 3rd page, only monthly has some items, think about good analytics or things to put there, or recommendations" and "think ios and android please not only ios".

## Goal

1. Move the per-app card «اليوم حسب التطبيق» from home to the **اليوم** view of the stats tab.
2. Fill the thin **اليوم** and **الكل** views with useful numbers and short tips, the same on iOS and Android.

Everything is computed on the phone from data we already store. No backend, nothing leaves the device (D-001).

## Data per platform

| Field (per day, stored in `day.<date>`) | iOS | Android |
|---|---|---|
| `totalMinutes`, `nightMinutes` (23:00–05:00) | ✓ (threshold counters) | ✓ (usage events) |
| `taps.back` / `taps.extra` (block screen) | ✓ | ✓ |
| `heal` (games, breaks), `limitMinutes`, `hp` | ✓ | ✓ |
| `minutesByApp` | ✗ in JS (only inside the Screen Time report extension) | ✓ (package names) |
| `longestSessionMin`, `opens` | ✗ | ✓ |

Rule: every block uses shared data unless it says "Android data". A block whose data is missing **does not render**; the layout and copy keys are the same on both platforms. Per-app history across days (Android only) is left out on purpose so both platforms show the same screen.

## Screen changes

- Stats opens on **اليوم** (was الشهر). Tab order and the الشهر view stay as they are.
- Home loses the per-app card. The `UsageBar` and the rest of home stay unchanged.

### اليوم view (top to bottom)

1. Hero (as today): mascot, HP sticker, mood chip; then «اليوم: N دقيقة».
2. **Per-app card** «اليوم حسب التطبيق»: renders the platform's `createAppUsageView()` export (iOS: Screen Time report; Android: RN rows), light theme (`dark={false}`). Hidden when there is no view (dev mock) or when `minutesByApp` exists but is empty (Android with no use yet). iOS has no `minutesByApp`, so the card shows and the report draws its own content. No `Platform.OS` check.
3. **HP receipt** «علاش {hp} HP اليوم؟»: one line per HP part that is not zero, then the total. Parts come from the same function as the score (`hpParts`), so the lines always add up to the HP shown:
   - start 100
   - minutes −0.25 × total
   - night −0.25 × night minutes
   - long session over 30 min −5 (Android data)
   - opens −0.5 × (opens − 10) (Android data)
   - under the limit +10
   - paid «نرجع» +2 each
   - «دقايق أخرين» −5 / −10
   - healing +N
   - cap line when the raw sum went over 100 or under 0
   Rounding: each line is rounded; if the rounded lines miss the HP by a rounding point and no cap happened, the minutes line absorbs it.
4. **Chips row**:
   - «شاشة المنع» → «رجعت {back} · دقايق أخرين {extra}» (only when back + extra > 0)
   - «في الليل» → «{n} دقيقة» (only when > 0)
   - Android data: «فتحت التطبيقات» → «{opens} مرّة · أطول قعدة {m} د»
5. **One tip** (see Tips), titled «نصيحة مخيّخ».

No today record (first launch, sync error): keep the current «مازال ما فمّاش معطيات» and show nothing else.

### الكل view (top to bottom)

1. Hero (as today) and «N نهار · HP».
2. **Streak** chip «تحت الحدّ ورا بعضهم»: current run and best run of days with `limitMinutes !== null` and `totalMinutes ≤ limitMinutes`. A missing day breaks the run. Today counts while it is under the limit; today over the limit makes the current run 0. Shown once at least one day has a limit.
3. **Minutes won back** chip «الوقت اللي ربحتو»: baseline = average minutes of the measuring week (days from `onboardedAt` to before `baselineEndsOn` that have a record, at least 3). Won = Σ (baseline − total) over finished days from `baselineEndsOn` to yesterday. Shown after the measuring week. Under 120 min «{n} دقيقة», otherwise «{h} ساعة» (rounded to whole hours). Zero or less: «مازال، كمّل» (no negative numbers; stats stay encouraging).
4. **Last 4 weeks** card «آخر 4 جمعات»: bars of the average HP of rolling 7-day windows ending today (this week, last week, 2 and 3 weeks ago). A window with fewer than 3 days has no bar. Shown when at least 2 bars exist. Under the bars, the week-over-week line reuses `trend()` and the home copy «أحسن/أقل من الجمعة اللي فاتت بـ {diff} HP» (hidden when the trend is `none` or `flat`). Bars are plain RN views (Sidi Bou blue, HP value on each, label under each); RTL puts this week on the right.
5. **Block-screen outcome** card «قدّام شاشة المنع»: over all history, back = Σ taps.back, extra = Σ taps.extra. «{pct}% من المرّات رجعت» and «{extra} مرّة دقايق أخرين». Shown when back + extra ≥ 3.
6. **Hardest weekday** chip «أصعب نهار في الجمعة»: the weekday with the lowest average HP, each weekday needing ≥ 2 days; shown when history has ≥ 14 days. Value «{weekday} · {hp} HP».
7. **Up to two tips** «نصايح مخيّخ».

### Tips (rule-based, on the device)

`tips(history, today, settings)` returns tip ids in priority order. Windows are the last 7 days including today.

| Id | Rule | Data |
|---|---|---|
| `heal` | today's HP < 60 and healing not done (`isLowHp`) | shared |
| `night` | Σ night / Σ total ≥ 25 % and Σ total ≥ 30 min | shared |
| `extras` | ≥ 3 days with `taps.extra ≥ 2`, and the allowance in settings > 0 | shared |
| `longSession` | ≥ 3 days with `longestSessionMin > 30` | Android data |
| `opens` | ≥ 3 days with `opens > 20` | Android data |
| `streak` | current streak ≥ 3 (praise, `{n}`) | shared |
| `steady` | fallback when nothing above matches | shared |

اليوم shows the first id. الكل shows the first two, skipping `heal` (it is about today only). Android-data rules never match on iOS because the fields are missing.

## Copy (darija drafts, D-025/D-041 word rules)

All strings go into `src/core/copy/{ar-TN,fr,en}.ts` under `stats.*`. `home.byApp` and `home.appUsage` keep their keys (the Android branch uses them).

| Key | Darija draft |
|---|---|
| `receipt.title` | علاش {hp} HP اليوم؟ |
| `receipt.start` | تبدا بـ 100 |
| `receipt.minutes` | {n} دقيقة سكرول |
| `receipt.night` | {n} دقيقة في الليل |
| `receipt.longSession` | قعدة أكثر من 30 دقيقة |
| `receipt.opens` | فتحت التطبيقات {n} مرّة |
| `receipt.underLimit` | بقيت تحت الحدّ |
| `receipt.back` | «نرجع» من شاشة المنع ×{n} |
| `receipt.extra` | «دقايق أخرين» ×{n} |
| `receipt.heal` | ارتحت: ألعاب و استراحات |
| `receipt.capTop` | السقف 100 HP |
| `receipt.capBottom` | ما ينزلش تحت 0 |
| `receipt.total` | اليوم |
| `chips.shield` / value | شاشة المنع / رجعت {back} · دقايق أخرين {extra} |
| `chips.night` / value | في الليل / {n} دقيقة |
| `chips.opens` / value | فتحت التطبيقات / {opens} مرّة · أطول قعدة {m} د |
| `streak` / value | تحت الحدّ ورا بعضهم / {current} نهار · أحسن مرّة {best} |
| `wonBack` / values | الوقت اللي ربحتو / {n} دقيقة · {h} ساعة · مازال، كمّل |
| `wonBackNote` | مقارنة بجمعة القياس |
| `weeks.title` / labels | آخر 4 جمعات / هالجمعة · اللي فاتت · قبل جمعتين · قبل 3 جمعات |
| `outcome.title` / lines | قدّام شاشة المنع / {pct}% من المرّات رجعت · {n} مرّة دقايق أخرين |
| `hardestDay` / value | أصعب نهار في الجمعة / {day} · {hp} HP |
| `tipTitle` / `tipsTitle` | نصيحة مخيّخ / نصايح مخيّخ |
| `tips.heal` | مخّك تاعب اليوم. العب لغز ولا اعمل استراحة. |
| `tips.night` | برشا سكرول في الليل. حطّ التليفون بعيد على الفرش بعد 11. |
| `tips.extras` | برشا «دقايق أخرين» الجمعة هاذي. نقّص عددهم من الإعدادات. |
| `tips.longSession` | قعدات طويلة برشا. كي تحلّ التطبيق، اخرج قبل نص ساعة. |
| `tips.opens` | تحلّ التطبيقات برشا مرّات. سكّر إشعاراتهم. |
| `tips.streak` | {n} أيّام تحت الحدّ ورا بعضهم. برافو، كمّل هكّا! |
| `tips.steady` | كل نهار تحت الحدّ يزيد +10 HP لمخّك. |

French and English follow the same meaning; the owner reviews all three.

## Code layout

- `src/core/score/score.ts`: `hpParts(usage, taps, limit, heal, freeExtras)` returns the signed parts; `computeHp` becomes `clamp(round(100 + Σ parts))`, with no change in results (existing score tests stay green). `hpReceipt(...)` returns rounded display lines that add up to the HP.
- `src/core/insights/insights.ts` (new, pure): `streaks`, `minutesWonBack`, `weekBars`, `shieldOutcome`, `hardestWeekday`.
- `src/core/insights/tips.ts` (new, pure): `tips(...)`.
- `src/ui/stats/` (new): `DayView.tsx`, `AllView.tsx`, `HpReceipt.tsx`, `WeekBars.tsx`, `AppUsageCard.tsx`. `app/(tabs)/stats.tsx` keeps the tabs, hero and الشهر view, and renders the two views.
- `app/(tabs)/index.tsx`: the per-app card block and the `createAppUsageView` import are removed.

## Merge with `claude/android-parity`

Expected conflicts:
- `app/(tabs)/index.tsx`: that branch edits the card block this change removes. Resolve by keeping the removal. Its `breakdown = byApp && !AppUsageView` line can stay.
- `src/core/copy/{ar-TN,fr,en}.ts`: both add keys (small textual conflicts).

No conflict in `src/platform/*` or the Android files. Android's empty-card rule moves into `AppUsageCard` as the neutral `minutesByApp` check above.

## Not in scope (roadmap "Later")

- Time-of-day chart. iOS needs extension Swift (hourly segments in the report); Android would need a new per-hour field.
- Per-app history across days (Android only).
- Changing the limit from a tip (tips only point to settings).

## Checks

- Unit tests: `hpParts`/`hpReceipt` (sum equals HP, cap lines, rounding), each insight function (empty, edge, normal), tip rules and order, and iOS-shaped records without Android fields.
- Screen tests: Stats opens on اليوم; the per-app card renders with a fake view and hides on an empty `minutesByApp`; home no longer shows `app-usage`; الكل blocks appear and hide per their data rules.
- `npm test`, `npm run typecheck`, `npm run lint`.
- Simulator (iOS, darija): اليوم and الكل with mock data, large text, a 320 pt wide screen. Android emulator (RTL, small screen): only after the session that uses the Pixel_9 emulator agrees.
