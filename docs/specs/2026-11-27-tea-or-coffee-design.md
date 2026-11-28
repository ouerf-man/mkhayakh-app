# «تاي ولا قهوة» — second daily logic puzzle

- Date: 2026-11-27 · Status: approved by the owner in chat (game, placement, rules, all three design sections); built 2026-11-27 on branch `feat/tea-or-coffee` · Decision: D-067
- Builds on: «مخاخ الحومة» (D-048, difficulty curve D-051, spec `2026-11-21-hood-puzzle-design.md`). Everything not
  written here works like hood.
- Mockup: `design/mockups/tea/` (png + source), made and approved by the owner **before** any code.

## 1. Why

The owner wants more daily games in the spirit of LinkedIn's puzzles (roadmap, 2026-11-19). Hood is the grid-placement
one; this is the two-symbol fill one (the public Takuzu / Binairo genre). Our own design, name, art and puzzles: no
LinkedIn levels, names or look are copied. "Copy levels correctly" (owner) = copy hood's level system: learning puzzles,
a weekly curve graded by the logic each puzzle needs, extras.

## 2. The game

- Name: «تاي ولا قهوة» · fr «Thé ou café» · en «Tea or Coffee». Game id `tea`.
- Rules: fill every cell with a tea glass or a coffee cup.
  1. Never 3 of the same next to each other in a row or a column.
  2. Every row and every column is half tea, half coffee.
  3. «=» on the line between two cells: same drink. «≠»: different drinks.
- Every puzzle has exactly one solution and is solvable by logic without guessing (solver-checked).
- Some cells start filled (locked). Marks and locked cells are the clues.
- Solved: every cell filled and no conflict (then it is the unique solution).

## 3. Puzzles

- Generator (`src/core/games/tea.ts`), seeded with `createRng`: 1) a random full valid grid (backtracking, rules 1–2);
  2) add all marks and givens as candidates; 3) remove clues in seeded random order while the puzzle keeps one solution
  and the logic engine still solves it; 4) accept only if the grade fits (below); else retry (at most 400, then the closest).
- Logic engine (also powers hints). Candidates: each empty cell can be tea or coffee. Steps, easiest first:
  1. `pair` — two of the same side by side: both ends get the other drink; `X _ X`: the middle gets the other.
  2. `mark` — one side of a «=» or «≠» is known: the other side follows.
  3. `half` — a row or column already holds its half of one drink: the rest are the other.
  4. `blocks` — putting a drink in a cell would make its row or column impossible to finish (3 in a row is forced, or
     not enough room for the half): the cell gets the other drink.
- Grades (same names as D-051): **easy** = only `pair`, `mark`, `half` where the line is one cell from done;
  **gentle** = needs `half` on a line with 2+ empty cells, no `blocks`; **medium** = at most 2 `blocks`;
  **hard** = at least 3 `blocks` (measured on the prototype: with hood's "at least 1" it overlaps medium too much);
  **oneBlock** = exactly 1 `blocks`.
- Sizes must be even.

| Puzzle | Size | Grade |
|---|---|---|
| Learning «لغز التعلّم» 1/3 · 2/3 · 3/3 | 4×4 · 6×6 · 6×6 | easy · gentle · oneBlock |
| Mon | 6×6 | easy |
| Tue | 6×6 | gentle |
| Wed | 6×6 | medium |
| Thu | 6×6 | medium |
| Fri | 6×6 | gentle (relief) |
| Sat | 6×6 | hard (peak) |
| Sun | 8×8 | medium (big, not the hardest) |
| Extras ×2 a day | 6×6 | medium |

- Daily: same puzzle for everyone on a date, seed `tea:<date>`; extras `tea:<date>:extra:<n>`; learning
  `tea:starter:<n>`. Never the `hood:` prefix.
- Numbering: «تاي ولا قهوة #1» is the day it first ships; `TEA_EPOCH` is set in the release commit.
- Learning, daily and extras progress is tracked apart from hood.

## 4. Look and input

- Pieces: our own SVG icons in the `identity/iconography.md` style. Tea = small Tunisian tea glass, amber (`sun`
  family), pine nuts on top. Coffee = fenjen cup, warm brown, a different outline. The shapes differ, so colour is never
  the only cue. No mint leaf (green = rot, `identity/colors.md`).
- Board: white board on cream, thin `border` lines. Locked cells: a slightly darker cell, no tap feedback. Marks: small
  chips on the line between two cells, «=» and «≠». Left-to-right order in every language (like hood).
- Input: tap cycles empty → tea → coffee → empty. «رجّع» undo, «امسح» clear, «عاوني» hint. Every cell has a VoiceOver
  label (row, column, drink, locked, marks beside it).
- Conflicts: 3 in a row, more than half of one drink in a line, or a broken mark → `pinkDeep` outline + error haptic.
- Juicy feedback: light haptic on a tap, a full row or column with no conflict gets a soft jasmine tint, cups pop in a
  wave on solve (skipped with Reduce Motion). Calm count-up clock, paused in the background. No countdown.
- Hint «عاوني»: first points out a wrong cup (pink ring); else the next logic step — the line it is about is tinted,
  proving cells get a blue ring, the decided cell a yellow ring, one short line per step. Unlimited, counted.
- Stars: ★ solved · ★★ no hint · ★★★ no hint within par (`TEA_PAR_SECONDS` 4×4 0:30, 6×6 1:15, 8×8 3:00; to tune
  after measuring real solve times).
- Share «ابعثها لصاحبك»: spoiler-free text (number, size, stars, time, hints, `LINKS.site`) via the share sheet.

## 5. Screens

- Picker «تمرين مخّ»: 1) hood card, wide (as now); 2) tea card, wide, its own «لغز اليوم #N» badge and today's state
  («حلّيتو · ★★», extras left, or «ارجع غدوة» with time left); 3) «ركّز» + «تفكّر»; 4) «الغريب».
- Game: GameFrame header (quit ×, name + number, clock chip), rule line, board, tip card (learning) or hint card, then
  «رجّع» · «امسح» · «عاوني».
- Result: same as hood: stars, «تاي ولا قهوة #N · 1:02 · بلا مساعدة», «وقتك» chip, share, next puzzle or «ارجع غدوة».

## 6. Healing, records, nudges

- A solved tea puzzle is a finished game: +5 HP inside the existing D-020/D-021 daily cap, shared by every game. No
  new cap. Quitting gives nothing. `HEAL_THRESHOLD.tea = 0`.
- Storage: `tea.day` (today's daily solve and extras count) and `tea.solved` (ever), validated on read (D-031). Local only.
- D-059 low-HP `puzzle` nudge: fires only when **both** daily puzzles are unsolved.

## 7. Code

- `src/core/games/tea.ts` — types, generator, logic engine, `difficulty()`, `hint()`, `conflicts()`, `isSolved()`, `stars()`.
- `src/core/games/teaDaily.ts` — `TEA_EPOCH`, `TEA_LESSONS`, weekday tables, `nextTea()`, `recordTea()`, `parseTeaDay()`.
- `src/core/games/puzzleDaily.ts` — shared bits moved out of `hoodDaily.ts`: `formatClock`, `untilMidnight`,
  `hashSeed`, the solve type and its parser. `hoodDaily.ts` re-exports them so hood's API is unchanged.
- UI: `src/ui/games/TeaBoard.tsx`, `TeaGame.tsx`, `TeaPreview` in `GamePreview.tsx`, icons `TeaGlass` / `Fenjen`.
- Wiring: `tea` in `GameId`, `GAME_IDS` (after `hood`), `HEAL_THRESHOLD`; `GameResult.tea?: { spec, solve }`;
  `repo.ts`, `AppProvider`, `app/heal.tsx`, `app/game/[id].tsx`, `GameResultView`.
- Copy: a `tea` block in `ar-TN`, `fr`, `en` (name, rule, lesson tips, step lines, share text). No hardcoded strings.
- Pure JS: iOS and Android get it with no platform code.

## 8. Testing

- Unit: generator determinism; one solution and logic-solvable for every size and grade over many seeds; learning
  puzzles pinned to easy / gentle / oneBlock; the first eight weeks of dailies pinned to their grade; hints on crafted
  boards; conflicts; stars; day parsing; 8×8 worst-case generation under 150 ms in Node.
- UI: tap cycle, locked cells ignore taps, conflict outline, solve → `onEnd` with `finished`, hint card, picker card
  states, result.
- Simulator: darija RTL, large text, dark mode; screenshots in `docs/qa/tea-simulator-checklist.md`.

## 9. Order

Mockup (approved 2026-11-27) → implementation plan `docs/plans/2026-11-27-tea-or-coffee.md` → code, one commit per task.
