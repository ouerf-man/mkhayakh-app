# مخيّخ healing release — design spec

- Date: 2026-11-03
- Status: draft, owner review pending
- Decisions: D-020 (healing rule), D-021 (scope), D-022 (facts on the block screen), D-023 (home card)
- Mockups: canvas row "Healing" — `design/mockups/png/` (Main, HomeTired, GamePicker, Game*, Break) and `design/mockups/source/`
- Builds on the MVP spec `2026-10-28-mkhayakh-mvp-design.md`; where this spec changes it, the section is named.

## 1. Goal

When Brain HP is low, مخيّخ offers healthy ways to recover a little: 4 short brain games and real-life breaks. Healing is capped so the score keeps its meaning. The first block screen of the day also teaches one sourced science fact.

Not in this release: reading lessons + quiz (parked, roadmap), water reminders as notifications (water is a break suggestion), new notifications of any kind.

## 2. Rules

| Rule | Value |
|---|---|
| Finished brain game that reaches its minimum score | +5 HP, max 3 games per day |
| Break confirmed with «عملتها» (after a 10 s countdown) | +3 HP, max 2 per day |
| Healing total per day | ≤ +15 HP |
| Effect on the limit and the block screen | none |
| "Low HP" (card highlighted, mascot asks for help) | HP < 60 and healing not used up |

Games played after the 3rd still show a score and can set a record, but give no HP. Quitting a game gives nothing.

## 3. Data model (changes MVP spec §3)

```ts
export type GameId = 'focus' | 'math' | 'memory' | 'odd';

export interface HealLog {        // stored per day under key `heal.<DateKey>`
  games: number;                  // games that earned HP today (0–3)
  breaks: number;                 // breaks that earned HP today (0–2)
}

export interface DayRecord {
  usage: DailyUsage;
  taps: ShieldTaps;
  heal?: HealLog;                 // new; missing on old records = no healing
  limitMinutes: number | null;
  hp: number;
}
```

- Healing is app-side data (not from the `UsageSource`), stored in `HistoryRepo` under `heal.<date>`, so `syncHistory` merges it into each day's record when it recomputes HP.
- Best scores: `HistoryRepo` key `best.<GameId>` → number.

## 4. Score (changes MVP spec §4)

```
healPoints(heal) = min(15, 5 × min(heal.games, 3) + 3 × min(heal.breaks, 2))
hp = clamp(round(clamp(previous formula before its rounding, 0, 100) + healPoints(heal)), 0, 100)   // D-061: heal counts from 0, not from below it
```

`computeHp(usage, taps, limitMinutes, heal?)` — `heal` optional so existing callers and tests keep working.

## 5. Healing logic (pure, `src/core/heal/`)

- `grantHeal(log: HealLog, kind: 'game' | 'break'): { log: HealLog; points: number }` — applies the per-kind and total caps; `points` is the real HP increase: usually 5 or 3, less when the daily cap trims it (e.g. 2 breaks + 2 games = 15, so the 2nd game gives 4), 0 when nothing is left.
- `healState(log): { pointsToday: number; gamesLeft: number; breaksLeft: number; done: boolean }` — `done` when `pointsToday === 15` or no game/break can still earn.
- `isLowHp(hp, log) = hp < 60 && !healState(log).done`.
- `isFullHp(hp) = hp !== null && hp >= 100` (D-061): at 100 HP `heal()` grants nothing (no slot used); the game result shows `heal.full` instead of «+5 HP», and the break button drops «(+3 HP)» (`breaks.doneFull`).

## 6. The 4 games (pure generators in `src/core/games/`, UI in `src/ui/games/`)

All use a seedable random generator (`createRng(seed)`), so tests are deterministic. Duration 60 s unless noted.

| Game | Round | Score | Heals when |
|---|---|---|---|
| `focus` «ركّز» | A color word shown in a different ink color (25 % of rounds same color). 4 buttons with swatch + name: أحمر `#C62828`, أزرق `#1D5C9E`, أسود `#24161D`, بنفسجي `#6A3FA0`. Tap the **ink** color. | correct answers | timer ends, score ≥ 10 |
| `math` «حساب سريع» | `a + b` or `a − b`, result never negative; 3 distinct options near the answer. Difficulty grows every 5 correct answers (max operand 10 → 20 → 50). | correct answers | timer ends, score ≥ 8 |
| `memory` «تفكّر» | 3×3 tiles; a sequence lights up (600 ms per tile); repeat it. Round *n* has *n* + 2 steps, never the same tile twice in a row. A mistake or the 60 s timer ends the game. | rounds completed | rounds completed ≥ 2 |
| `odd` «الغريب» | Grid of mascot faces (4×4, then 5×5 after 5 finds); one differs. Differences get subtler: other eyes → no sparkle → slightly different pink. Wrong tap: −1 s. | faces found | timer ends, score ≥ 6 |

`GameResult = { game: GameId; score: number; finished: boolean }` where `finished` is true when the timer ran out (or, for `memory`, the game ended by a mistake or the timer). Quit → `finished: false`. `earnsHeal(result)` = `finished && score ≥ threshold`.

## 7. Screens

| Screen | Route | Content |
|---|---|---|
| Home card «داوي مخّك» | in `app/(tabs)/index.tsx`, under the usage bar | Title, «+N / 15 HP اليوم», buttons «تمرين مخّ» → `/heal`, «استراحة» → `/break`. Low HP: 2 px blue outline; the speech bubble shows an `ar.heal.ask` line instead of the mood line. Done: «مخّك داوى اليوم، برافو», no buttons. |
| Game picker | `/heal` (modal) | 2×2 cards: icon, name, one-line rule, «رقمك القياسي: N» (or «مازلت ما لعبتش»); «اقتراح اليوم» on one game (rotates daily, seeded). Line «باقيلك N ألعاب تداوي اليوم» or, when used up, «اللعب للمتعة: ما عادش تربح HP اليوم». |
| Game | `/game/[id]` | Shared frame: ✕ (confirm «تخرج؟ ما تاخذش HP») · game name · score pill; timer bar (fills from the start edge, turns `pinkDeep` in the last 10 s); one-line rule; game area. |
| Result | inside `/game/[id]` | Mascot (happy if healed, ok otherwise), title, «جاوبت N صحيحة» (or rounds/found), pill «+5 HP» / «ما وصلتش للحدّ الأدنى (N)» / «كمّلت التداوي اليوم»; best score and «داويت اليوم +N / 15 HP»; «نرجع للدار», «نعاود». |
| Break | `/break` (modal) | Mascot, «سيب التليفون شويّة و عمل هاذي:», one suggestion card with «بدّل الاقتراح», 10 s countdown, «عملتها (+3 HP)» enabled at 0. After tapping: happy mascot, «+3 HP» (or «كمّلت الاستراحات اليوم» when capped). |

Break suggestions (≥ 6, `ar.breakTips`): «اشرب كاس ماء»، «اخرج تمشّى 5 دقايق»، «اقرا صفحتين»، «كلّم واحد من العايلة تتفقّدو، ولّا صاحبك»، «تمطّط و حرّك رقبتك»، «شوف حاجة بعيدة 20 ثانية». Never name a specific person.

After any HP is granted, the app calls `refresh()` so home, stats and the next `applyPlan` see the new HP.

## 8. Science facts on the block screen (changes MVP spec §9)

- `ar.facts`: the 8 lines in `docs/research.md` → "Block-screen facts" (owner reviews the darija).
- `InterventionPlan.shield` gains `fact: string`, chosen with `pickVariant(ar.facts, \`${today}:fact\`)`.
- iOS `buildMonitoringSetup`: shield `s<total>` (the first block of the day) uses `plan.shield.fact` as subtitle; the others keep `plan.shield.subtitle` / `noExtra`.
- Adding a fact requires its source row in `docs/research.md` first.

## 9. Feel and accessibility

- Haptics (`expo-haptics`): light impact on a correct answer, notification-error on a wrong one. No sound.
- Reduce Motion: no shakes or scale animations; tiles in `memory` still light up (it's the game), but without scale.
- Every button has a darija `accessibilityLabel`; color buttons say the color name; memory tiles say «مربّع N».
- Numbers Western digits; layout `start`/`end`.

## 10. Testing

- Unit (Jest): `grantHeal`, `healState`, `isLowHp`, `healPoints` in `computeHp`, every game generator (rules above, deterministic seeds), `earnsHeal`, repo heal/best keys, `syncHistory` merging heal, plan `fact`, iOS setup `s3` subtitle.
- Component: home card states (normal / low / done), picker best scores, game frame quit confirm, result variants, break countdown enabling the button.
- Simulator checklist in `docs/qa/healing-simulator-checklist.md`.
