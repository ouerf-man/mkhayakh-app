# «مخاخ الحومة» — daily logic puzzle (replaces quick math)

- Date: 2026-11-21 · Status: approved by the owner in chat (game, name, all four v1 extras) · Decision: D-048, difficulty curve D-051 (2026-11-22)
- Mockup: `design/mockups/puzzle/mockup.png` (source `index.html`)

## 1. Why

The owner wants games that make people open مخيّخ every day and tell their friends, starting with one great daily
logic puzzle in place of «حساب سريع». Roadmap "Daily logic puzzles as healing games" (2026-11-19) asked for our own
design, not a copy of LinkedIn's games, names or look.

## 2. The game

- Genre: the classic public "one per row, column and region" placement puzzle (Star Battle family, one piece each).
- Name: «مخاخ الحومة» · fr «Cerveaux du quartier» · en «Neighborhood Brains». Game id `hood`.
- Rule (one line): place one مخيّخ in every row, every column and every house; two brains never touch, not even diagonally.
- Look: colored regions are Sidi Bou **houses** («دار») split by white-washed walls (thick white borders), on a white
  board. Pieces are the tiny happy مخيّخ face (`MiniFace`). A dot means "not here". Soft house fills from our palette,
  never green (green = rot, `identity/colors.md`). The board keeps left-to-right order in every language.
- Input: tap cycles empty → dot → مخيّخ → empty. Dragging from an empty cell paints dots; dragging from a dot erases dots.
  Undo («رجّع») and clear («امسح»). Every cell has a VoiceOver label (row, column, house, state).
- Clock: a calm count-up clock (m:ss) in the header chip, paused while the app is in the background. No countdown.
- Conflicts: two brains in one row, column or house, or touching, get a pink outline (`pinkDeep`) and an error haptic.
- Solved: when every row has one brain and there is no conflict, the puzzle is solved (the unique solution).

## 3. Puzzles

- Generator (`src/core/games/hood.ts`): seeded with `createRng` (`rng.ts`). 1) a random valid placement (one per row
  and column, no touching); 2) grow one house from each brain, preferring the smaller house, so houses stay balanced;
  3) while a second solution exists, move a cell of that other solution into a neighboring house (keeping houses
  connected and never moving a solution cell); 4) accept only if exactly one solution exists **and** the logic engine
  (below) solves it with no guessing; otherwise start again. 5×5–8×8 take a few milliseconds.
- Logic engine (also powers hints): candidates start as every cell. Steps, in order:
  1. `taken` — a placed brain rules out its row, column, house and the 8 cells around it.
  2. `last` — a row, column or house with no brain and one candidate left: place it there.
  3. `confined` — all candidates of a house lie in one row (or column): the rest of that row (column) is ruled out;
     all candidates of a row (column) lie in one house: the rest of that house is ruled out.
  4. `blocks` — a candidate whose brain would leave some unfinished row, column or house with no candidate is ruled out.
- Grades (D-051): `difficulty()` counts the `confined` and `blocks` steps the engine needs. easy = neither; gentle =
  at least one `confined`, no `blocks`; medium = at most 2 `blocks`; hard = at least 1 `blocks`; oneBlock = exactly 1.
  `generateHood(rng, n, grade)` tries up to 400 puzzles for the grade, then takes the closest one.
- Daily: everyone gets the same puzzle on the same date (seed from the date key), numbered from 2026-11-21 = #1.
  Size and grade follow the week: Mon 5×5 easy, Tue 6×6 gentle, Wed 6×6 medium, Thu 7×7 medium, Fri 6×6 gentle
  (relief day), Sat 7×7 hard, Sun 8×8 medium.
- First plays ever (D-051): three fixed learning puzzles «لغز التعلّم 1/3–3/3» (5×5 easy, 5×5 gentle, 6×6 oneBlock),
  each with the "how to play" card plus one line for its new step. Then the daily puzzle.
- Extras: after the daily one, 2 extra puzzles a day (6×6 medium, seeded from the date and extra number). After them:
  «ارجع غدوة» with a countdown to the next daily puzzle. Quitting does not use up an extra.

## 4. Candy Crush lessons, adapted to مخيّخ

Short sessions (1–3 min), easy learning puzzles, a weekly difficulty ramp, juicy feedback, a hint when stuck, stars, a natural
stop that makes tomorrow matter, and a social share. Left out on purpose: paid lives, endless levels, nag notifications.

- Hint («عاوني»): first points out a wrong brain or a dot on a solution cell (pink ring); otherwise shows the next logic
  step: the row/column/house it is about is tinted, the cells that prove it get a blue ring, the cells it decides get a
  yellow ring, and one short line names both colors (`last` row/column/house, `confined`, `blocks`). Unlimited, but counted.
- Stars: ★ solved · ★★ solved with no hint · ★★★ no hint and within par time (5×5 1:00, 6×6 1:30, 7×7 2:30, 8×8 4:00).
- Juicy feedback: light haptic on a brain, selection haptic on a dot, error haptic on a conflict, success haptic on solve;
  a house fades to a jasmine tint when it holds a brain with no conflict; on solve the brains pop in a wave
  (skipped with Reduce Motion).
- Share: the result offers «ابعثها لصاحبك» — iOS share sheet with spoiler-free text (puzzle number, size, stars, time,
  hints, public site link `LINKS.site`). Nothing leaves the device unless the user sends it.

## 5. Healing and records

- A solved puzzle is a finished game: +5 HP within the D-020/D-021 caps (`earnsHeal`). Quitting gives nothing.
- No 60 s timer, no score threshold. `GameResult` gains optional `hood` details (seconds, hints, stars, kind, number, size).
- Records: per day, `hood.day` stores the daily result (seconds, stars) and how many extras were solved; validated on
  read like other stored values (D-031). The picker card shows today's state; the result shows stars and time.
  The generic "best score" record is not used for this game (sizes change daily, so a fastest time is unfair);
  the result shows a «وقتك» time chip instead.

## 6. Screens

- Picker («تمرين مخّ»): the puzzle card is first and wide with the blue border and «لغز اليوم #N» badge; then «ركّز» and
  «تفكّر» side by side, then «الغريب» wide. The daily «اقتراح اليوم» rotation is dropped (the daily puzzle is the
  suggestion). After the daily puzzle: «حلّيتو · ★★» and the extras left, or «ارجع غدوة» with the time left.
- Game: GameFrame header (quit ×, name + number, clock chip), the rule line, the board, a tip card (first plays) or
  hint card, then «رجّع» · «امسح» · «عاوني».
- Result: same scene as other games; stars, «مخاخ الحومة #N · 1:58 · بلا مساعدة», chips «وقتك» and «ارتحت اليوم»,
  buttons «ابعثها لصاحبك», then «نرجع للدار» beside the next puzzle today: the next «لغز التعلّم», «لغز اليوم #N» after the last one,
  «لغز آخر (باقي N)» after the daily one, or «ارجع غدوة» with the time left when none are left.

## 7. Removed

`src/core/games/math.ts`, `src/ui/games/MathGame.tsx`, the `math` game id, its copy and preview. An old `best.math`
value stays unused in storage.

## 8. Testing

Unit: generator determinism, unique solution, logic solvability for every size and many seeds, validation and conflicts,
hints on crafted states, daily size/number/seed, stars, stored day state parsing. UI: tap cycle, conflict, solve → onEnd
with `finished`, hint card, picker and result for `hood`. Copy keys in three languages (existing test). Simulator:
play from the heal card to the result in darija, check RTL and large text.
