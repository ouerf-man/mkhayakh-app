# «تاي ولا قهوة» Implementation Plan (D-067)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking. Tick each box in this file as you finish it (AGENTS.md).

**Goal:** A second daily logic puzzle, «تاي ولا قهوة» (game id `tea`), next to «مخاخ الحومة» in the brain-gym picker, with learning puzzles, a graded weekly curve, extras, hints, stars, share and +5 HP healing.

**Architecture:** Pure-TS core (`src/core/games/tea.ts` engine, `teaDaily.ts` schedule) on a shared daily-puzzle module (`puzzleDaily.ts`) that hood is moved onto first, so both puzzles share numbering, extras, storage parsing and seeds. UI mirrors hood (`TeaBoard`, `TeaGame`), wired through `GameId`, the route, the result view and the picker. No platform code: iOS and Android get it through the same JS.

**Tech Stack:** TypeScript, React Native (Expo Router), react-native-svg, react-native-reanimated, Jest + @testing-library/react-native.

**Spec:** `docs/specs/2026-11-27-tea-or-coffee-design.md` · Decision D-067 · Mockup `design/mockups/tea/mockup.png` (source `index.html`, approved by the owner 2026-11-27).

## Global Constraints

- One commit per task with the message given. `npm test`, `npm run typecheck`, `npm run lint` pass before a task counts as done.
- No hardcoded user-facing strings: all text lives in `src/core/copy/{ar-TN,fr,en}.ts`; darija follows D-025.
- Shared puzzle words (`لغز اليوم #N`, `لغز التعلّم`, `لغز آخر`, `رجّع`, `امسح`, `عاوني`, `وقتك`, stars, share, `ارجع غدوة`) are reused from `copy.hood`; only tea-specific text goes in a new `copy.tea` block.
- Board keeps left-to-right order in every language (`direction: 'ltr'`), like hood.
- Green means rot: no green in the tea art. Errors use `pinkDeep`; hint rings are blue (why) and `sun` (answer).
- Every puzzle has exactly one solution and is solvable by the logic engine with no guessing.
- Same daily puzzle for everyone on a date. Seeds use the `tea:` prefix (`tea:<date>`, `tea:<date>:extra:<n>`, `tea:starter`, `tea:starter:<n>`), never `hood:`.
- Healing: +5 HP inside the existing shared D-020/D-021 daily cap; `HEAL_THRESHOLD.tea = 0`; quitting gives nothing.
- Storage keys `tea.day` and `tea.solved`, validated on read (D-031). Nothing leaves the device.
- Grades (D-051 names): easy = no `half`, no `blocks` · gentle = ≥1 `half`, no `blocks` · medium = ≤2 `blocks` · **hard = ≥3 `blocks`** (tea only; measured: hood's "≥1" overlaps medium too much) · oneBlock = exactly 1 `blocks`.
- Curve (Sunday first in code): Sun 8×8 medium · Mon 6×6 easy · Tue 6×6 gentle · Wed 6×6 medium · Thu 6×6 medium · Fri 6×6 gentle · Sat 6×6 hard. Lessons: 4×4 easy, 6×6 gentle, 6×6 oneBlock. Extras: 2 a day, 6×6 medium.
- Par for ★★★: 4×4 30 s, 6×6 75 s, 8×8 180 s.
- D-059 (nudges, not built yet): its low-HP `puzzle` nudge must treat "today's puzzle unsolved" as *both* hood and tea unsolved. Whoever builds D-059 reads `app.hood` and `app.tea`.

Prototype measured on Node (scratch copy of Task 2's code, 40 seeds per case): every grade fits with no misses; 6×6 averages ~1 ms, 8×8 medium ~14 ms (worst 64 ms).

---

### Task 1: Shared daily-puzzle module (hood moves onto it, no behaviour change)

**Files:**
- Create: `src/core/games/puzzleDaily.ts`
- Modify: `src/core/games/hoodDaily.ts` (whole file replaced)
- Modify: `src/core/history/repo.ts:4,10-11,101-111`
- Test: `__tests__/core/puzzleDaily.test.ts` (new); `__tests__/core/hoodDaily.test.ts` must pass **unchanged**

**Interfaces:**
- Produces: `PuzzleSpec`, `PuzzleSolve`, `PuzzleDay`, `PuzzleProgress`, `PuzzleSchedule`, `PuzzleGrade`, `formatClock`, `untilMidnight`, `hashSeed`, `dayNumber(s, date)`, `daySize(s, date)`, `dayGrade(s, date)`, `emptyPuzzleDay(date)`, `emptyPuzzleProgress(date)`, `nextPuzzle(s, p, date)`, `recordPuzzle(s, p, date, spec, solve)`, `parsePuzzleDay(s, value, today)`. `hoodDaily.ts` keeps every export it has today (names and types) plus `HOOD: PuzzleSchedule`. `HistoryRepo.getPuzzle(s, today)` / `putPuzzle(s, p)`.

- [x] **Step 1: Write the failing test** `__tests__/core/puzzleDaily.test.ts`

```ts
import {
  dayGrade, dayNumber, daySize, emptyPuzzleProgress, nextPuzzle, parsePuzzleDay, recordPuzzle, type PuzzleSchedule,
} from '@/src/core/games/puzzleDaily';

const S: PuzzleSchedule = {
  id: 'tea', epoch: '2026-11-28', extrasPerDay: 2, extra: { size: 6, grade: 'medium' },
  sizeByWeekday: [8, 6, 6, 6, 6, 6, 6], gradeByWeekday: ['medium', 'easy', 'gentle', 'medium', 'medium', 'gentle', 'hard'],
  lessons: [{ size: 4, grade: 'easy' }, { size: 6, grade: 'gentle' }, { size: 6, grade: 'oneBlock' }],
};
const DAY = '2026-11-30'; // a Monday
const solve = { seconds: 40, stars: 3 as const, hints: 0 };

test('number, size and grade come from the schedule', () => {
  expect(dayNumber(S, '2026-11-28')).toBe(1);
  expect(dayNumber(S, DAY)).toBe(3);
  expect(daySize(S, '2026-11-29')).toBe(8);
  expect(dayGrade(S, DAY)).toBe('easy');
});

test('seeds use the schedule id, so two puzzles never share one', () => {
  const lesson = nextPuzzle(S, emptyPuzzleProgress(DAY), DAY)!;
  expect(lesson).toMatchObject({ kind: 'starter', lesson: 1, size: 4, grade: 'easy' });
  const daily = nextPuzzle(S, { ...emptyPuzzleProgress(DAY), solved: 3 }, DAY)!;
  expect(daily).toMatchObject({ kind: 'daily', number: 3, size: 6, grade: 'easy' });
  const hoodLike = nextPuzzle({ ...S, id: 'hood' }, { ...emptyPuzzleProgress(DAY), solved: 3 }, DAY)!;
  expect(daily.seed).not.toBe(hoodLike.seed);
});

test('daily, then extras, then nothing; broken stored days start fresh', () => {
  let p = { ...emptyPuzzleProgress(DAY), solved: 3 };
  p = recordPuzzle(S, p, DAY, nextPuzzle(S, p, DAY)!, solve);
  expect(nextPuzzle(S, p, DAY)).toMatchObject({ kind: 'extra', extra: 1, size: 6, grade: 'medium' });
  p = recordPuzzle(S, p, DAY, nextPuzzle(S, p, DAY)!, solve);
  p = recordPuzzle(S, p, DAY, nextPuzzle(S, p, DAY)!, solve);
  expect(nextPuzzle(S, p, DAY)).toBeNull();
  expect(parsePuzzleDay(S, p.day, DAY)).toEqual(p.day);
  expect(parsePuzzleDay(S, { date: DAY, daily: null, extras: 9 }, DAY)).toEqual({ date: DAY, daily: null, extras: 0 });
});
```

- [x] **Step 2: Run it, expect FAIL** — `npx jest __tests__/core/puzzleDaily.test.ts` → "Cannot find module '@/src/core/games/puzzleDaily'".

- [x] **Step 3: Create `src/core/games/puzzleDaily.ts`**

```ts
// puzzleDaily.ts — what daily logic puzzle to play today, shared by «مخاخ الحومة» (D-048, D-051) and «تاي ولا قهوة» (D-067).
import { daysBetween, fromDateKey } from '../dates';
import { countIn, dateKey, numberIn, object } from '../history/validation';
import type { DateKey } from '../types';
import type { HoodGrade } from './hood';

/** Both puzzles grade with the same names (D-051); each game defines what they mean in steps. */
export type PuzzleGrade = HoodGrade;
export type PuzzleKind = 'starter' | 'daily' | 'extra';
export interface PuzzleSpec {
  kind: PuzzleKind; number: number; size: number; grade: PuzzleGrade; seed: number;
  extra?: number;
  /** Learning puzzle 1..lessons.length, for `starter` only. */
  lesson?: number;
}
export interface PuzzleSolve { seconds: number; stars: 1 | 2 | 3; hints: number }
export interface PuzzleDay { date: DateKey; daily: PuzzleSolve | null; extras: number }
export interface PuzzleProgress { day: PuzzleDay; /** puzzles solved, ever */ solved: number }

export interface PuzzleSchedule {
  /** Seed prefix and storage key prefix. */
  id: 'hood' | 'tea';
  /** Daily puzzle #1. */
  epoch: DateKey;
  extrasPerDay: number;
  extra: { size: number; grade: PuzzleGrade };
  /** Sunday first (Date#getDay). */
  sizeByWeekday: readonly number[];
  /** Sunday first (Date#getDay). */
  gradeByWeekday: readonly PuzzleGrade[];
  /** The first plays ever: each learning puzzle adds one new kind of step. */
  lessons: readonly { size: number; grade: PuzzleGrade }[];
}

/** 75 → "1:15" (Western digits in every language, D-029). */
export function formatClock(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** Hours and minutes from `now` until the next local midnight (the next daily puzzle). */
export function untilMidnight(now: Date): { h: number; m: number } {
  const midnight = new Date(now);
  midnight.setHours(24, 0, 0, 0);
  const minutes = Math.max(1, Math.ceil((midnight.getTime() - now.getTime()) / 60_000));
  return { h: Math.floor(minutes / 60), m: minutes % 60 };
}

/** djb2, unsigned: the same text gives the same seed on every phone. */
export function hashSeed(text: string): number {
  let h = 5381;
  for (let i = 0; i < text.length; i++) h = ((h << 5) + h + text.charCodeAt(i)) | 0;
  return h >>> 0;
}

export const dayNumber = (s: PuzzleSchedule, date: DateKey): number => daysBetween(s.epoch, date) + 1;
export const daySize = (s: PuzzleSchedule, date: DateKey): number => s.sizeByWeekday[fromDateKey(date).getDay()]!;
export const dayGrade = (s: PuzzleSchedule, date: DateKey): PuzzleGrade => s.gradeByWeekday[fromDateKey(date).getDay()]!;

export const emptyPuzzleDay = (date: DateKey): PuzzleDay => ({ date, daily: null, extras: 0 });
export const emptyPuzzleProgress = (date: DateKey): PuzzleProgress => ({ day: emptyPuzzleDay(date), solved: 0 });

const dayFor = (p: PuzzleProgress, date: DateKey): PuzzleDay => (p.day.date === date ? p.day : emptyPuzzleDay(date));

/** The next puzzle to offer, or null when today's daily one and its extras are done. */
export function nextPuzzle(s: PuzzleSchedule, p: PuzzleProgress, date: DateKey): PuzzleSpec | null {
  const learning = s.lessons[p.solved];
  if (learning) {
    const lesson = p.solved + 1;
    const seed = hashSeed(lesson === 1 ? `${s.id}:starter` : `${s.id}:starter:${lesson}`);
    return { kind: 'starter', number: 0, size: learning.size, grade: learning.grade, seed, lesson };
  }
  const day = dayFor(p, date);
  const number = dayNumber(s, date);
  if (!day.daily) return { kind: 'daily', number, size: daySize(s, date), grade: dayGrade(s, date), seed: hashSeed(`${s.id}:${date}`) };
  if (day.extras >= s.extrasPerDay) return null;
  const extra = day.extras + 1;
  return { kind: 'extra', number, size: s.extra.size, grade: s.extra.grade, seed: hashSeed(`${s.id}:${date}:extra:${extra}`), extra };
}

export function recordPuzzle(s: PuzzleSchedule, p: PuzzleProgress, date: DateKey, spec: PuzzleSpec, solve: PuzzleSolve): PuzzleProgress {
  const day = dayFor(p, date);
  const next: PuzzleDay =
    spec.kind === 'daily' ? { ...day, daily: day.daily ?? solve }
    : spec.kind === 'extra' ? { ...day, extras: Math.min(s.extrasPerDay, day.extras + 1) }
    : day;
  return { day: next, solved: p.solved + 1 };
}

function parseSolve(value: unknown): PuzzleSolve | null {
  const v = object(value);
  if (!v || !numberIn(v.seconds, 0, 86_400) || !countIn(v.stars, 1, 3) || !countIn(v.hints, 0, 10_000)) return null;
  return { seconds: v.seconds, stars: v.stars as 1 | 2 | 3, hints: v.hints };
}

/** Today's stored day, or a fresh one when the value is broken or from another date (D-031). */
export function parsePuzzleDay(s: PuzzleSchedule, value: unknown, today: DateKey): PuzzleDay {
  const d = object(value);
  if (!d || !dateKey(d.date) || d.date !== today || !countIn(d.extras, 0, s.extrasPerDay)) return emptyPuzzleDay(today);
  return { date: today, daily: d.daily === null ? null : parseSolve(d.daily), extras: d.extras };
}
```

- [x] **Step 4: Replace `src/core/games/hoodDaily.ts`** (same exports as before, now thin wrappers)

```ts
// hoodDaily.ts — which «مخاخ الحومة» puzzle to play today (D-048, spec §3; difficulty curve D-051). Logic: puzzleDaily.ts.
import type { DateKey } from '../types';
import type { HoodGrade } from './hood';
import {
  dayGrade, dayNumber, daySize, emptyPuzzleDay, emptyPuzzleProgress, nextPuzzle, parsePuzzleDay, recordPuzzle,
  type PuzzleDay, type PuzzleKind, type PuzzleProgress, type PuzzleSchedule, type PuzzleSolve, type PuzzleSpec,
} from './puzzleDaily';

export { formatClock, hashSeed, untilMidnight } from './puzzleDaily';
export type HoodKind = PuzzleKind;
export type HoodSpec = PuzzleSpec;
export type HoodSolve = PuzzleSolve;
export type HoodDay = PuzzleDay;
export type HoodProgress = PuzzleProgress;

export const HOOD_EPOCH: DateKey = '2026-11-21';
export const HOOD_EXTRAS_PER_DAY = 2;
/** The first plays ever (D-051): each learning puzzle adds one new kind of step. */
export const HOOD_LESSONS: readonly { size: number; grade: HoodGrade }[] = [
  { size: 5, grade: 'easy' },
  { size: 5, grade: 'gentle' },
  { size: 6, grade: 'oneBlock' },
];

export const HOOD: PuzzleSchedule = {
  id: 'hood', epoch: HOOD_EPOCH, extrasPerDay: HOOD_EXTRAS_PER_DAY, extra: { size: 6, grade: 'medium' },
  /** Sunday first: Mon 5, Tue 6, Wed 6, Thu 7, Fri 6 (relief), Sat 7, Sun 8. */
  sizeByWeekday: [8, 5, 6, 6, 7, 6, 7],
  /** Sunday first (D-051): Mon easy → Sat hard; Fri is the relief day; Sun is big but medium. */
  gradeByWeekday: ['medium', 'easy', 'gentle', 'medium', 'medium', 'gentle', 'hard'],
  lessons: HOOD_LESSONS,
};

export const dailyNumber = (date: DateKey) => dayNumber(HOOD, date);
export const dailySize = (date: DateKey) => daySize(HOOD, date);
export const dailyGrade = (date: DateKey) => dayGrade(HOOD, date);
export const emptyHoodDay = emptyPuzzleDay;
export const emptyHoodProgress = emptyPuzzleProgress;
export const nextHood = (p: HoodProgress, date: DateKey) => nextPuzzle(HOOD, p, date);
export const recordHood = (p: HoodProgress, date: DateKey, spec: HoodSpec, solve: HoodSolve) => recordPuzzle(HOOD, p, date, spec, solve);
export const parseHoodDay = (value: unknown, today: DateKey) => parsePuzzleDay(HOOD, value, today);
```

- [x] **Step 5: Generalise the repo.** In `src/core/history/repo.ts` replace the import on line 4 with `import { HOOD, type HoodProgress } from '../games/hoodDaily';` and `import { parsePuzzleDay, type PuzzleProgress, type PuzzleSchedule } from '../games/puzzleDaily';`, delete the `HOOD_DAY_KEY` / `HOOD_SOLVED_KEY` constants, and replace `getHood` / `putHood` with:

```ts
  /** A daily puzzle's progress for `today` (D-048, D-067); broken values fall back to a fresh day (D-031).
   *  Keys: `<id>.day` and `<id>.solved` (hood: `hood.day`, `hood.solved`, unchanged). */
  getPuzzle(s: PuzzleSchedule, today: DateKey): PuzzleProgress {
    const raw = this.kv.getString(`${s.id}.solved`);
    const solved = raw === undefined || raw.trim() === '' ? NaN : Number(raw);
    return { day: parsePuzzleDay(s, parse(this.kv.getString(`${s.id}.day`)), today), solved: countIn(solved, 0, Number.MAX_SAFE_INTEGER) ? solved : 0 };
  }

  putPuzzle(s: PuzzleSchedule, p: PuzzleProgress): void {
    this.kv.set(`${s.id}.day`, JSON.stringify(p.day));
    this.kv.set(`${s.id}.solved`, String(p.solved));
  }

  getHood(today: DateKey): HoodProgress { return this.getPuzzle(HOOD, today); }
  putHood(p: HoodProgress): void { this.putPuzzle(HOOD, p); }
```

- [x] **Step 6: Run everything** — `npm test && npm run typecheck && npm run lint` → all PASS, including the untouched `hoodDaily.test.ts`, `repo.test.ts` and `gameRouteHood.test.tsx` (proof that hood's seeds, numbers and keys did not change).

- [x] **Step 7: Commit**

```bash
git add src/core/games/puzzleDaily.ts src/core/games/hoodDaily.ts src/core/history/repo.ts __tests__/core/puzzleDaily.test.ts docs/plans/2026-11-27-tea-or-coffee.md
git commit -m "refactor(puzzles): shared daily-puzzle schedule, hood moved onto it (D-067)"
```

---

### Task 2: Tea engine — generator, logic steps, grades, hints, conflicts, stars

**Files:**
- Create: `src/core/games/tea.ts`
- Test: `__tests__/core/tea.test.ts`

**Interfaces:**
- Consumes: `randInt`, `Rng` from `./rng`; `HoodGrade` type from `./hood`.
- Produces: `EMPTY = 0`, `TEA = 1`, `COFFEE = 2`, `type Drink`, `type Cell`, `interface TeaMark { a: number; b: number; same: boolean }` (`b` is `a + 1` = right neighbour, or `a + size` = cell below), `interface TeaPuzzle { size; givens: Cell[]; marks: TeaMark[]; solution: Drink[] }`, `type TeaStepReason = 'pair' | 'mark' | 'last' | 'half' | 'blocks'`, `interface TeaStep { cells; value: Drink; reason; unit; because }`, `type TeaHint = { kind: 'wrong'; cell } | { kind: 'step'; step: TeaStep }`, `TeaGrade`, `TEA_GRADES`, `TEA_PAR_SECONDS`, `lines(n)`, `linePatterns(n)`, `solutions(n, givens, marks, limit?, rng?)`, `nextStep(n, marks, known)`, `difficulty(p)`, `fitsGrade(d, grade)`, `generateTea(rng, n, grade?)`, `startBoard(p)`, `conflicts(p, board)`, `isSolved(p, board)`, `hint(p, board)`, `teaStars(size, seconds, hints)`.

- [x] **Step 1: Write the failing test** `__tests__/core/tea.test.ts`

```ts
import { createRng } from '@/src/core/games/rng';
import {
  COFFEE, EMPTY, TEA, conflicts, difficulty, fitsGrade, generateTea, hint, isSolved, linePatterns, lines, nextStep,
  solutions, startBoard, teaStars, type Cell, type TeaGrade, type TeaPuzzle,
} from '@/src/core/games/tea';

const valid = (p: TeaPuzzle) => lines(p.size).every((cells) => {
  const v = cells.map((i) => p.solution[i]);
  const half = v.filter((x) => x === TEA).length === p.size / 2;
  const noTriple = v.every((x, k) => k < 2 || !(x === v[k - 1] && x === v[k - 2]));
  return half && noTriple;
});

test('valid line patterns: 6 for 4 cells, 14 for 6, 34 for 8', () => {
  expect([4, 6, 8].map((n) => linePatterns(n).length)).toEqual([6, 14, 34]);
});

test('same seed, same puzzle', () => {
  expect(generateTea(createRng(7), 6, 'medium')).toEqual(generateTea(createRng(7), 6, 'medium'));
});

const cases: [number, TeaGrade][] = [[4, 'easy'], [6, 'easy'], [6, 'gentle'], [6, 'medium'], [6, 'hard'], [6, 'oneBlock'], [8, 'medium']];
test.each(cases)('%i×%i %s: valid, one solution, logic-solvable, fits its grade (20 seeds)', (n, grade) => {
  for (let s = 1; s <= 20; s++) {
    const p = generateTea(createRng(s * 7919), n, grade);
    expect(valid(p)).toBe(true);
    expect(p.givens.every((v, i) => v === EMPTY || v === p.solution[i])).toBe(true);
    expect(p.marks.every((m) => (p.solution[m.a] === p.solution[m.b]) === m.same)).toBe(true);
    expect(solutions(n, p.givens, p.marks, 2)).toHaveLength(1);
    const d = difficulty(p);
    expect(d).not.toBeNull();
    expect(fitsGrade(d!, grade)).toBe(true);
  }
});

test('8×8 generation stays fast (worst of 20 under 150 ms in Node)', () => {
  let worst = 0;
  for (let s = 1; s <= 20; s++) {
    const t = Date.now();
    generateTea(createRng(s * 104729), 8, 'medium');
    worst = Math.max(worst, Date.now() - t);
  }
  expect(worst).toBeLessThan(150);
});

// A hand-made 4×4: row 0 = T T _ _  → `pair` says cell 2 is coffee.
const n = 4;
const blank = (): Cell[] => Array(16).fill(EMPTY);

test('pair: two alike side by side → the next cell is the other drink', () => {
  const known = blank(); known[0] = TEA; known[1] = TEA;
  expect(nextStep(n, [], known)).toMatchObject({ reason: 'pair', cells: [2], value: COFFEE, because: [0, 1] });
});

test('pair also covers X _ X', () => {
  const known = blank(); known[0] = COFFEE; known[2] = COFFEE;
  expect(nextStep(n, [], known)).toMatchObject({ reason: 'pair', cells: [1], value: TEA });
});

test('mark: a known side decides the other side', () => {
  const known = blank(); known[5] = TEA;
  expect(nextStep(n, [{ a: 5, b: 6, same: false }], known)).toMatchObject({ reason: 'mark', cells: [6], value: COFFEE, because: [5] });
});

test('half: a line with its half of one drink → every empty cell is the other (last when one is left)', () => {
  const known = blank(); known[0] = TEA; known[3] = TEA;
  expect(nextStep(n, [], known)).toMatchObject({ reason: 'half', cells: [1, 2], value: COFFEE });
  known[1] = COFFEE;
  expect(nextStep(n, [], known)).toMatchObject({ reason: 'last', cells: [2], value: COFFEE });
});

test('blocks: reached only after easier steps run out, and always right', () => {
  const p = generateTea(createRng(11), 6, 'oneBlock');
  const board = [...p.givens];
  let step = nextStep(6, p.marks, board);
  while (step && step.reason !== 'blocks') { for (const c of step.cells) board[c] = step.value; step = nextStep(6, p.marks, board); }
  expect(step?.reason).toBe('blocks');
  expect(step!.cells).toHaveLength(1);
  expect(step!.value).toBe(p.solution[step!.cells[0]!]);
  expect(step!.because.length).toBeGreaterThan(0);
});

describe('board state', () => {
  const p = generateTea(createRng(3), 6, 'easy');
  const solved = () => [...p.solution] as Cell[];

  test('start board is the givens; solved only when it matches the solution', () => {
    expect(startBoard(p)).toEqual(p.givens);
    expect(isSolved(p, startBoard(p))).toBe(false);
    expect(isSolved(p, solved())).toBe(true);
  });

  test('conflicts: three alike, more than half, or a broken mark', () => {
    const b: Cell[] = Array(36).fill(EMPTY);
    b[0] = TEA; b[1] = TEA; b[2] = TEA;
    expect([...conflicts({ ...p, marks: [] }, b)].sort()).toEqual([0, 1, 2]);
    const c: Cell[] = Array(36).fill(EMPTY);
    c[0] = TEA; c[1] = TEA; c[3] = TEA; c[4] = TEA;
    expect(conflicts({ ...p, marks: [] }, c)).toEqual(new Set([0, 1, 3, 4]));
    const d: Cell[] = Array(36).fill(EMPTY);
    d[0] = TEA; d[1] = TEA;
    expect(conflicts({ ...p, marks: [{ a: 0, b: 1, same: false }] }, d)).toEqual(new Set([0, 1]));
    expect(conflicts(p, solved()).size).toBe(0);
  });

  test('hint: a wrong cell first, then the next logic step; none when solved', () => {
    const b = startBoard(p);
    const free = b.findIndex((v) => v === EMPTY);
    b[free] = p.solution[free] === TEA ? COFFEE : TEA;
    expect(hint(p, b)).toEqual({ kind: 'wrong', cell: free });
    const step = hint(p, startBoard(p));
    expect(step?.kind).toBe('step');
    expect(hint(p, solved())).toBeNull();
  });
});

test('stars: hints → 1; no hint → 2; no hint within par → 3', () => {
  expect(teaStars(6, 30, 1)).toBe(1);
  expect(teaStars(6, 76, 0)).toBe(2);
  expect(teaStars(6, 75, 0)).toBe(3);
  expect(teaStars(4, 30, 0)).toBe(3);
  expect(teaStars(8, 181, 0)).toBe(2);
});
```


- [x] **Step 2: Run it, expect FAIL** — `npx jest __tests__/core/tea.test.ts` → "Cannot find module '@/src/core/games/tea'".

- [x] **Step 3: Create `src/core/games/tea.ts`**

```ts
// tea.ts — «تاي ولا قهوة» (D-067): tea or coffee in every cell; never 3 alike side by side in a line;
// every row and column half and half; «=» same / «≠» different between two neighbouring cells.
import { randInt, type Rng } from './rng';
import type { HoodGrade } from './hood';

export const EMPTY = 0;
export const TEA = 1;
export const COFFEE = 2;
export type Drink = typeof TEA | typeof COFFEE;
export type Cell = typeof EMPTY | Drink;

/** A sign between two neighbouring cells: `b` is `a + 1` (right) or `a + size` (below). */
export interface TeaMark { a: number; b: number; same: boolean }
export interface TeaPuzzle { size: number; givens: Cell[]; marks: TeaMark[]; solution: Drink[] }

export type TeaStepReason = 'pair' | 'mark' | 'last' | 'half' | 'blocks';
export interface TeaStep {
  /** The cells this step fills, all with `value`. */
  cells: number[];
  value: Drink;
  reason: TeaStepReason;
  /** The line (or the two marked cells) the step is about: tinted blue. */
  unit: number[];
  /** The cells that prove it: blue ring. */
  because: number[];
}
export type TeaHint = { kind: 'wrong'; cell: number } | { kind: 'step'; step: TeaStep };

/** Par time (seconds) for the third star, by size. */
export const TEA_PAR_SECONDS: Record<number, number> = { 4: 30, 6: 75, 8: 180 };

const other = (v: Drink): Drink => (v === TEA ? COFFEE : TEA);

function shuffle<T>(rng: Rng, list: T[]): T[] {
  for (let i = list.length - 1; i > 0; i--) {
    const j = randInt(rng, 0, i);
    [list[i], list[j]] = [list[j]!, list[i]!];
  }
  return list;
}

const lineCache = new Map<number, number[][]>();
/** Every row (top to bottom) then every column (left to right), as cell indexes. */
export function lines(n: number): number[][] {
  const hit = lineCache.get(n);
  if (hit) return hit;
  const rows = Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => r * n + c));
  const cols = Array.from({ length: n }, (_, c) => Array.from({ length: n }, (_, r) => r * n + c));
  const all = [...rows, ...cols];
  lineCache.set(n, all);
  return all;
}

const patternCache = new Map<number, Drink[][]>();
/** Every valid line of `n` cells: half tea, never 3 alike side by side. */
export function linePatterns(n: number): Drink[][] {
  const hit = patternCache.get(n);
  if (hit) return hit;
  const out: Drink[][] = [];
  const cur: Drink[] = [];
  const go = (tea: number, coffee: number) => {
    if (cur.length === n) { out.push([...cur]); return; }
    for (const v of [TEA, COFFEE] as const) {
      if ((v === TEA ? tea : coffee) === n / 2) continue;
      const k = cur.length;
      if (k >= 2 && cur[k - 1] === v && cur[k - 2] === v) continue;
      cur.push(v);
      go(tea + (v === TEA ? 1 : 0), coffee + (v === COFFEE ? 1 : 0));
      cur.pop();
    }
  };
  go(0, 0);
  patternCache.set(n, out);
  return out;
}

/** Patterns that still fit a line: its known cells and the marks with both cells inside it. */
function fitting(n: number, cells: number[], known: Cell[], marks: TeaMark[]): Drink[][] {
  const pairs = marks.flatMap((m) => {
    const a = cells.indexOf(m.a), b = cells.indexOf(m.b);
    return a >= 0 && b >= 0 ? [[a, b, m.same] as const] : [];
  });
  return linePatterns(n).filter((p) =>
    cells.every((c, k) => known[c] === EMPTY || known[c] === p[k]) && pairs.every(([a, b, same]) => (p[a] === p[b]) === same));
}

/** Full solutions (row by row), up to `limit`. With `rng`, rows are tried in random order (for a random grid). */
export function solutions(n: number, givens: Cell[], marks: TeaMark[], limit = 2, rng?: Rng): Drink[][] {
  const out: Drink[][] = [];
  const rows: Drink[][] = [];
  const rowFits = lines(n).slice(0, n).map((cells) => fitting(n, cells, givens, marks));
  const down = marks.filter((m) => m.b === m.a + n);
  const colsOk = (r: number) => {
    for (let c = 0; c < n; c++) {
      let tea = 0, coffee = 0;
      for (let k = 0; k <= r; k++) { if (rows[k]![c] === TEA) tea++; else coffee++; }
      if (tea > n / 2 || coffee > n / 2) return false;
      if (r >= 2 && rows[r]![c] === rows[r - 1]![c] && rows[r]![c] === rows[r - 2]![c]) return false;
    }
    for (const m of down) {
      if (Math.floor(m.b / n) === r && (rows[r - 1]![m.a % n] === rows[r]![m.b % n]) !== m.same) return false;
    }
    return true;
  };
  const go = (r: number) => {
    if (out.length >= limit) return;
    if (r === n) { out.push(rows.flat()); return; }
    for (const p of rng ? shuffle(rng, [...rowFits[r]!]) : rowFits[r]!) {
      rows[r] = p;
      if (colsOk(r)) go(r + 1);
    }
    rows.length = r;
  };
  go(0);
  return out;
}

/**
 * The next logic step from the known cells, or null. Easiest first (spec §3):
 * `pair`, `mark`, `last`/`half`, then `blocks`. Steps never guess.
 */
export function nextStep(n: number, marks: TeaMark[], known: Cell[]): TeaStep | null {
  const L = lines(n);
  for (const cells of L) {
    for (let k = 0; k + 2 < n; k++) {
      const w = [cells[k]!, cells[k + 1]!, cells[k + 2]!];
      const empty = w.filter((i) => known[i] === EMPTY);
      if (empty.length !== 1) continue;
      const full = w.filter((i) => known[i] !== EMPTY);
      if (known[full[0]!] === known[full[1]!]) {
        return { cells: empty, value: other(known[full[0]!] as Drink), reason: 'pair', unit: cells, because: full };
      }
    }
  }
  for (const m of marks) {
    const ea = known[m.a] === EMPTY, eb = known[m.b] === EMPTY;
    if (ea === eb) continue;
    const from = ea ? m.b : m.a, to = ea ? m.a : m.b, v = known[from] as Drink;
    return { cells: [to], value: m.same ? v : other(v), reason: 'mark', unit: [m.a, m.b], because: [from] };
  }
  for (const cells of L) {
    const empty = cells.filter((i) => known[i] === EMPTY);
    if (!empty.length) continue;
    for (const v of [TEA, COFFEE] as const) {
      const have = cells.filter((i) => known[i] === v);
      if (have.length === n / 2) {
        return { cells: empty, value: other(v), reason: empty.length === 1 ? 'last' : 'half', unit: cells, because: have };
      }
    }
  }
  for (const cells of L) {
    const empty = cells.filter((i) => known[i] === EMPTY);
    if (!empty.length) continue;
    const fits = fitting(n, cells, known, marks);
    if (!fits.length) continue;
    for (const i of empty) {
      const k = cells.indexOf(i);
      for (const v of [TEA, COFFEE] as const) {
        if (!fits.some((p) => p[k] === v)) {
          return { cells: [i], value: other(v), reason: 'blocks', unit: cells, because: empty.filter((j) => j !== i) };
        }
      }
    }
  }
  return null;
}

/** What a puzzle's logic needs: how many `half` and `blocks` steps the engine takes. */
export interface TeaDifficulty { half: number; blocks: number }

/** How hard a puzzle is (the engine always tries the easiest step first), or null when logic cannot finish it. */
export function difficulty(p: Pick<TeaPuzzle, 'size' | 'givens' | 'marks'>): TeaDifficulty | null {
  const known = [...p.givens];
  const d: TeaDifficulty = { half: 0, blocks: 0 };
  for (;;) {
    const step = nextStep(p.size, p.marks, known);
    if (!step) return known.every((v) => v !== EMPTY) ? d : null;
    if (step.reason === 'half') d.half++;
    if (step.reason === 'blocks') d.blocks++;
    for (const c of step.cells) known[c] = step.value;
  }
}

/** Same grade names as hood (D-051). Tea's `hard` needs 3+ `blocks` (D-067): with 1+ it overlaps `medium`. */
export type TeaGrade = HoodGrade;
type Range = readonly [min: number, max: number];
export const TEA_GRADES: Record<TeaGrade, { half: Range; blocks: Range }> = {
  easy: { half: [0, 0], blocks: [0, 0] },
  gentle: { half: [1, Infinity], blocks: [0, 0] },
  medium: { half: [0, Infinity], blocks: [0, 2] },
  hard: { half: [0, Infinity], blocks: [3, Infinity] },
  oneBlock: { half: [0, Infinity], blocks: [1, 1] },
};

const off = (v: number, [lo, hi]: Range) => (v < lo ? lo - v : v > hi ? v - hi : 0);
/** How far a difficulty is outside a grade; 0 = fits. A missed `blocks` counts more. */
function miss(d: TeaDifficulty, grade: TeaGrade): number {
  const g = TEA_GRADES[grade];
  return off(d.half, g.half) + 3 * off(d.blocks, g.blocks);
}
/** Over the grade's ceiling: removing another clue would make it too hard. */
function over(d: TeaDifficulty, grade: TeaGrade): boolean {
  const g = TEA_GRADES[grade];
  return d.half > g.half[1] || d.blocks > g.blocks[1];
}
export const fitsGrade = (d: TeaDifficulty, grade: TeaGrade): boolean => miss(d, grade) === 0;

const GRADE_TRIES = 400;

/**
 * A puzzle with exactly one solution that logic alone finds (spec §3), of the given grade.
 * 1) a random valid grid; 2) every cell given plus `n` random true marks; 3) remove clues in random order
 * (cells, then marks) while the puzzle stays unique, logic-solvable and not over the grade's ceiling;
 * 4) keep it if it reaches the grade's floor, else try again (closest after `GRADE_TRIES`).
 */
export function generateTea(rng: Rng, n: number, grade?: TeaGrade): TeaPuzzle {
  let best: { puzzle: TeaPuzzle; miss: number } | null = null;
  for (let tries = 1; tries <= GRADE_TRIES; tries++) {
    const solution = solutions(n, Array(n * n).fill(EMPTY), [], 1, rng)[0]!;
    const all: TeaMark[] = [];
    for (let i = 0; i < n * n; i++) {
      if (i % n < n - 1) all.push({ a: i, b: i + 1, same: solution[i] === solution[i + 1] });
      if (i + n < n * n) all.push({ a: i, b: i + n, same: solution[i] === solution[i + n] });
    }
    let marks = shuffle(rng, all).slice(0, n);
    let givens: Cell[] = [...solution];
    const ok = (g: Cell[], m: TeaMark[]) => {
      if (solutions(n, g, m, 2).length !== 1) return false;
      const d = difficulty({ size: n, givens: g, marks: m });
      return d !== null && !(grade && over(d, grade));
    };
    for (const i of shuffle(rng, Array.from({ length: n * n }, (_, k) => k))) {
      const g = [...givens];
      g[i] = EMPTY;
      if (ok(g, marks)) givens = g;
    }
    for (const m of shuffle(rng, [...marks])) {
      const rest = marks.filter((x) => x !== m);
      if (ok(givens, rest)) marks = rest;
    }
    // Marks in reading order, so the same seed draws the same board.
    marks.sort((x, y) => x.a - y.a || x.b - y.b);
    const puzzle: TeaPuzzle = { size: n, givens, marks, solution };
    const m = grade ? miss(difficulty(puzzle)!, grade) : 0;
    if (m === 0) return puzzle;
    if (!best || m < best.miss) best = { puzzle, miss: m };
  }
  return best!.puzzle;
}

export const startBoard = (p: TeaPuzzle): Cell[] => [...p.givens];

/** Cells that break a rule: 3 alike side by side, more than half of one drink in a line, or a broken mark. */
export function conflicts(p: TeaPuzzle, board: Cell[]): Set<number> {
  const n = p.size;
  const bad = new Set<number>();
  for (const cells of lines(n)) {
    for (let k = 0; k + 2 < n; k++) {
      const v = board[cells[k]!];
      if (v !== EMPTY && board[cells[k + 1]!] === v && board[cells[k + 2]!] === v) [cells[k]!, cells[k + 1]!, cells[k + 2]!].forEach((i) => bad.add(i));
    }
    for (const v of [TEA, COFFEE] as const) {
      const have = cells.filter((i) => board[i] === v);
      if (have.length > n / 2) have.forEach((i) => bad.add(i));
    }
  }
  for (const m of p.marks) {
    const a = board[m.a], b = board[m.b];
    if (a !== EMPTY && b !== EMPTY && (a === b) !== m.same) { bad.add(m.a); bad.add(m.b); }
  }
  return bad;
}

export const isSolved = (p: TeaPuzzle, board: Cell[]): boolean => board.every((v, i) => v === p.solution[i]);

/** One helpful thing to say: a wrong cup first, then the next logic step. */
export function hint(p: TeaPuzzle, board: Cell[]): TeaHint | null {
  if (isSolved(p, board)) return null;
  const wrong = board.findIndex((v, i) => v !== EMPTY && v !== p.solution[i]);
  if (wrong >= 0) return { kind: 'wrong', cell: wrong };
  const step = nextStep(p.size, p.marks, board);
  return step ? { kind: 'step', step } : null;
}

export function teaStars(size: number, seconds: number, hints: number): 1 | 2 | 3 {
  if (hints > 0) return 1;
  return seconds <= (TEA_PAR_SECONDS[size] ?? 120) ? 3 : 2;
}
```

- [x] **Step 4: Run** `npx jest __tests__/core/tea.test.ts` → PASS. If `6×6 hard` misses on some seed, raise nothing in the test: check the generator first (the prototype hit hard on 200/200 seeds with the 3-blocks floor taking ~1.2 tries on average).

- [x] **Step 5: Run everything** — `npm test && npm run typecheck && npm run lint` → PASS.

- [x] **Step 6: Commit**

```bash
git add src/core/games/tea.ts __tests__/core/tea.test.ts docs/plans/2026-11-27-tea-or-coffee.md
git commit -m "feat(tea): seeded unique puzzles with a logic engine, grades and hints (D-067)"
```

---

### Task 3: Tea daily schedule, stored progress, AppProvider

**Files:**
- Create: `src/core/games/teaDaily.ts`
- Modify: `src/core/history/repo.ts` (add `getTea` / `putTea`)
- Modify: `src/state/AppProvider.tsx:7,19,36,57-61,79-104,180-192`
- Test: `__tests__/core/teaDaily.test.ts` (new), `__tests__/core/repo.test.ts` (add one test), `__tests__/state/AppProvider.test.tsx` (add one test)

**Interfaces:**
- Consumes: `PuzzleSchedule`, `nextPuzzle`, `recordPuzzle`, `emptyPuzzleProgress`, `dayGrade`, `daySize` (Task 1); `generateTea`, `difficulty`, `fitsGrade` (Task 2).
- Produces: `TEA: PuzzleSchedule`, `TEA_EPOCH`, `TEA_EXTRAS_PER_DAY`, `TEA_LESSONS`, `nextTea(p, date)`, `recordTea(p, date, spec, solve)`; `HistoryRepo.getTea(today)` / `putTea(p)`; `useApp().tea: PuzzleProgress` and `useApp().saveTea(spec, solve): PuzzleProgress`.

- [x] **Step 1: Write the failing test** `__tests__/core/teaDaily.test.ts`

```ts
import { addDays } from '@/src/core/dates';
import { createRng } from '@/src/core/games/rng';
import { dayGrade, daySize, emptyPuzzleProgress } from '@/src/core/games/puzzleDaily';
import { difficulty, fitsGrade, generateTea } from '@/src/core/games/tea';
import { nextHood } from '@/src/core/games/hoodDaily';
import { TEA, TEA_EPOCH, TEA_LESSONS, nextTea, recordTea } from '@/src/core/games/teaDaily';

const MON = '2026-11-30';
const solve = { seconds: 50, stars: 3 as const, hints: 0 };

test('week: 6×6 Mon–Sat graded easy → hard, Sun 8×8 medium', () => {
  const week = Array.from({ length: 7 }, (_, k) => addDays(MON, k));
  expect(week.map((d) => daySize(TEA, d))).toEqual([6, 6, 6, 6, 6, 6, 8]);
  expect(week.map((d) => dayGrade(TEA, d))).toEqual(['easy', 'gentle', 'medium', 'medium', 'gentle', 'hard', 'medium']);
});

test('three learning puzzles first: 4×4 easy, 6×6 gentle, 6×6 oneBlock; then the daily one', () => {
  expect(TEA_LESSONS).toEqual([{ size: 4, grade: 'easy' }, { size: 6, grade: 'gentle' }, { size: 6, grade: 'oneBlock' }]);
  let p = emptyPuzzleProgress(MON);
  for (const lesson of [1, 2, 3]) {
    const spec = nextTea(p, MON)!;
    expect(spec).toMatchObject({ kind: 'starter', lesson });
    p = recordTea(p, MON, spec, solve);
  }
  expect(nextTea(p, MON)).toMatchObject({ kind: 'daily', number: 3, size: 6, grade: 'easy' });
});

test('tea and hood seeds differ on the same date', () => {
  const p = { ...emptyPuzzleProgress(MON), solved: 3 };
  expect(TEA_EPOCH).toBe('2026-11-28');
  expect(nextTea(p, MON)!.seed).not.toBe(nextHood(p, MON)!.seed);
});

test('the first eight weeks of daily puzzles fit their grade', () => {
  const p = { ...emptyPuzzleProgress(MON), solved: 3 };
  for (let k = 0; k < 56; k++) {
    const date = addDays(TEA_EPOCH, k);
    const spec = nextTea({ ...p, day: { date, daily: null, extras: 0 } }, date)!;
    const d = difficulty(generateTea(createRng(spec.seed), spec.size, spec.grade));
    expect(fitsGrade(d!, spec.grade)).toBe(true);
  }
});
```

- [x] **Step 2: Run, expect FAIL** — "Cannot find module '@/src/core/games/teaDaily'".

- [x] **Step 3: Create `src/core/games/teaDaily.ts`**

```ts
// teaDaily.ts — which «تاي ولا قهوة» puzzle to play today (D-067). Logic: puzzleDaily.ts.
import type { DateKey } from '../types';
import { nextPuzzle, recordPuzzle, type PuzzleProgress, type PuzzleSchedule, type PuzzleSolve, type PuzzleSpec } from './puzzleDaily';
import type { TeaGrade } from './tea';

/** Daily puzzle #1. The release session moves it to the App Store release day of this game. */
export const TEA_EPOCH: DateKey = '2026-11-28';
export const TEA_EXTRAS_PER_DAY = 2;
export const TEA_LESSONS: readonly { size: number; grade: TeaGrade }[] = [
  { size: 4, grade: 'easy' },
  { size: 6, grade: 'gentle' },
  { size: 6, grade: 'oneBlock' },
];

export const TEA: PuzzleSchedule = {
  id: 'tea', epoch: TEA_EPOCH, extrasPerDay: TEA_EXTRAS_PER_DAY, extra: { size: 6, grade: 'medium' },
  /** Sunday first: sizes must be even; 6×6 all week, 8×8 on Sunday. */
  sizeByWeekday: [8, 6, 6, 6, 6, 6, 6],
  /** Sunday first: Mon easy → Sat hard (the peak), Fri relief, Sun big but medium. */
  gradeByWeekday: ['medium', 'easy', 'gentle', 'medium', 'medium', 'gentle', 'hard'],
  lessons: TEA_LESSONS,
};

export const nextTea = (p: PuzzleProgress, date: DateKey) => nextPuzzle(TEA, p, date);
export const recordTea = (p: PuzzleProgress, date: DateKey, spec: PuzzleSpec, solve: PuzzleSolve) => recordPuzzle(TEA, p, date, spec, solve);
```

- [x] **Step 4: Repo.** In `src/core/history/repo.ts` add `import { TEA } from '../games/teaDaily';` and, under `putHood`:

```ts
  getTea(today: DateKey): PuzzleProgress { return this.getPuzzle(TEA, today); }
  putTea(p: PuzzleProgress): void { this.putPuzzle(TEA, p); }
```

Add to `__tests__/core/repo.test.ts`:

```ts
test('tea progress is stored apart from hood and survives a round trip (D-067)', () => {
  const repo = new HistoryRepo(createMemoryStore());
  const day = { date: '2026-11-30', daily: { seconds: 60, stars: 2 as const, hints: 0 }, extras: 1 };
  repo.putTea({ day, solved: 4 });
  expect(repo.getTea('2026-11-30')).toEqual({ day, solved: 4 });
  expect(repo.getHood('2026-11-30').solved).toBe(0);
  expect(repo.getTea('2026-12-01')).toEqual({ day: { date: '2026-12-01', daily: null, extras: 0 }, solved: 4 });
});
```

(`createMemoryStore` and `HistoryRepo` are already imported at the top of `repo.test.ts`; if not, import them from `@/src/core/history/store` and `@/src/core/history/repo`.)

- [x] **Step 5: AppProvider.** In `src/state/AppProvider.tsx`:
  - imports: add `import { emptyPuzzleProgress, type PuzzleProgress, type PuzzleSolve, type PuzzleSpec } from '../core/games/puzzleDaily';` and `import { recordTea } from '../core/games/teaDaily';`
  - `AppStateShape`: after `hood: HoodProgress;` add `tea: PuzzleProgress;`
  - `AppActions`: after `saveHood(...)` add `saveTea(spec: PuzzleSpec, solve: PuzzleSolve): PuzzleProgress;`
  - initial state: after `let hood = emptyHoodProgress(toDateKey(now()));` add `let tea = emptyPuzzleProgress(toDateKey(now()));`; in the `try` add `tea = repo.getTea(toDateKey(now()));` after the hood read; in the returned object `healToday, best, hood, tea, syncError, ...`.
  - `refresh`: `const hood = repo.getHood(today); const tea = repo.getTea(today);` and add `tea` next to every `hood` in the three `setState` calls (the two `{ ...s, ..., best, hood }` ones become `best, hood, tea`; the full `setState({ ... hood: repo.getHood(today), ...})` gains `tea: repo.getTea(today),`).
  - after `saveHood`:

```ts
  const saveTea = useCallback((spec: PuzzleSpec, solve: PuzzleSolve) => {
    const today = toDateKey(nowRef.current());
    try {
      const next = recordTea(repo.getTea(today), today, spec, solve);
      repo.putTea(next);
      setState((s) => ({ ...s, tea: next }));
      return next;
    } catch { reportFailure(); return recordTea(emptyPuzzleProgress(today), today, spec, solve); }
  }, [repo, reportFailure]);
```

  - `value`: add `saveTea` to the object and to the dependency list.

Add to `__tests__/state/AppProvider.test.tsx` (follow the file's existing render helper for `useApp`; the shape below assumes a `renderApp()` returning the latest `useApp()` value through a ref, as the file's hood test does — mirror that test exactly):

```ts
test('saveTea stores tea progress apart from hood (D-067)', async () => {
  const { app, store } = await renderApp();
  const spec = { kind: 'starter' as const, number: 0, size: 4, grade: 'easy' as const, seed: 1, lesson: 1 };
  await act(async () => { app.current!.saveTea(spec, { seconds: 20, stars: 3, hints: 0 }); });
  expect(app.current!.tea.solved).toBe(1);
  expect(app.current!.hood.solved).toBe(0);
  expect(new HistoryRepo(store).getTea(app.current!.today).solved).toBe(1);
});
```

If the file has no `renderApp` helper, copy how its existing `saveHood` test renders and reads the context and use the same pattern.

- [x] **Step 6: Run everything** — `npm test && npm run typecheck && npm run lint` → PASS.

- [x] **Step 7: Commit**

```bash
git add src/core/games/teaDaily.ts src/core/history/repo.ts src/state/AppProvider.tsx __tests__/core/teaDaily.test.ts __tests__/core/repo.test.ts __tests__/state/AppProvider.test.tsx docs/plans/2026-11-27-tea-or-coffee.md
git commit -m "feat(tea): daily schedule, learning puzzles, extras and stored progress (D-067)"
```

---

### Task 4: Copy in darija, French and English

**Files:**
- Modify: `src/core/copy/ar-TN.ts`, `src/core/copy/fr.ts`, `src/core/copy/en.ts` (new `tea` block after `hood`)
- Test: existing `__tests__/core/copy.test.ts` and `copyParity.test.ts` (key parity across languages)

**Interfaces:**
- Produces: `copy.tea.{rule, marks, tip, lessonTips[3], cell, locked, state.{empty,tea,coffee}, mark.{same,diff}, conflict, why.{wrong,pair,mark,last,half,blocks}}`. `why.*` (except `wrong`) take `{drink}` (the value placed) and `{other}` (the opposite drink), both from `state`.
- `GameId`-keyed entries (`games.names/rules/blurbs/score`, `games.result.line`) are added in Task 6, together with the `GameId` change, because those maps are typed by `GameId`.

- [x] **Step 1: Add to `ar-TN.ts`** right after the `hood: { … },` block:

```ts
  // «تاي ولا قهوة» (D-067). Shared puzzle words (لغز اليوم، رجّع، عاوني…) stay in `hood`.
  tea: {
    rule: 'عبّي كل خانة بتاي ولا قهوة. ما يتلاقاوش 3 كيف كيف بحذا بعضهم، و كل صف و كل عمود نصّو تاي و نصّو قهوة.',
    marks: '= نفس الشي · ≠ موش كيف كيف',
    tip: 'انزل مرّة: تاي. مرّتين: قهوة. ثلاثة: تفرغ. الخانات الغامقة ثابتة.',
    lessonTips: [
      'أول مرّة؟ شوف وين فمّة زوز كيف كيف بحذا بعضهم: اللي على جنابهم لازم الآخر.',
      'جديد: كي صف ولّا عمود يكمّل نصّو تاي، البقيّة الكل قهوة (و العكس).',
      'جديد: جرّب في مخّك. لو تحطّ تاي هوني، يولّي الصف ما يتكمّلش؟ معناها قهوة.',
    ],
    cell: 'صف {r}، عمود {c}: {state}',
    locked: 'ثابتة',
    state: { empty: 'فارغة', tea: 'تاي', coffee: 'قهوة' },
    mark: { same: 'نفس الشي مع صف {r}، عمود {c}', diff: 'موش كيف صف {r}، عمود {c}' },
    conflict: 'ثلاثة كيف كيف بحذا بعضهم، ولّا خط فيه أكثر من النص، ولّا علامة موش محترمة',
    why: {
      wrong: 'هالخانة موش في بلاصتها',
      pair: 'زوز {other} (بالأزرق) و ما يتلاقاوش 3: المحوّطة بالأصفر لازم {drink}',
      mark: 'العلامة تقول: المحوّطة بالأصفر لازم {drink}',
      last: 'الخط هذا فيه نصّو {other}: الخانة الأخرانيّة لازم {drink}',
      half: 'الخط هذا فيه نصّو {other} (بالأزرق): المحوّطين بالأصفر الكل {drink}',
      blocks: 'لو تحطّ {other} في المحوّطة بالأصفر، الخط ما يتكمّلش. معناها {drink}',
    },
  },
```

- [x] **Step 2: Add to `fr.ts`** after its `hood` block:

```ts
  tea: {
    rule: 'Remplis chaque case de thé ou de café. Jamais 3 pareils côte à côte, et chaque ligne et colonne est moitié thé, moitié café.',
    marks: '= pareil · ≠ différent',
    tip: 'Touche une fois : thé. Deux fois : café. Trois fois : vide. Les cases foncées sont fixes.',
    lessonTips: [
      'Première fois ? Cherche deux pareils côte à côte : leurs voisins sont forcément l’autre.',
      'Nouveau : quand une ligne a déjà sa moitié de thé, le reste est du café (et inversement).',
      'Nouveau : essaie dans ta tête. Si du thé ici rend la ligne impossible, c’est du café.',
    ],
    cell: 'Ligne {r}, colonne {c} : {state}',
    locked: 'fixe',
    state: { empty: 'vide', tea: 'thé', coffee: 'café' },
    mark: { same: 'pareil que ligne {r}, colonne {c}', diff: 'différent de ligne {r}, colonne {c}' },
    conflict: 'Trois pareils côte à côte, une ligne avec plus de la moitié, ou un signe non respecté',
    why: {
      wrong: 'Cette case n’est pas à sa place',
      pair: 'Deux {other} (en bleu) et jamais 3 : la case en jaune est forcément {drink}',
      mark: 'Le signe le dit : la case en jaune est {drink}',
      last: 'Cette ligne a déjà sa moitié de {other} : la dernière case est {drink}',
      half: 'Cette ligne a déjà sa moitié de {other} (en bleu) : les cases en jaune sont toutes {drink}',
      blocks: 'Avec {other} dans la case en jaune, la ligne ne peut pas se finir. Donc {drink}',
    },
  },
```

(Match the apostrophe and the space before `:` that `fr.ts` already uses; change `’` / ` :` here if the file differs.)

- [x] **Step 3: Add to `en.ts`** after its `hood` block:

```ts
  tea: {
    rule: 'Fill every cell with tea or coffee. Never 3 alike side by side, and every row and column is half tea, half coffee.',
    marks: '= same · ≠ different',
    tip: 'Tap once: tea. Twice: coffee. Three times: empty. Dark cells are fixed.',
    lessonTips: [
      'First time? Look for two alike side by side: the cells next to them must be the other one.',
      'New: when a line already has its half of tea, the rest is coffee (and the other way round).',
      'New: try it in your head. If tea here makes the line impossible to finish, it is coffee.',
    ],
    cell: 'Row {r}, column {c}: {state}',
    locked: 'fixed',
    state: { empty: 'empty', tea: 'tea', coffee: 'coffee' },
    mark: { same: 'same as row {r}, column {c}', diff: 'different from row {r}, column {c}' },
    conflict: 'Three alike side by side, a line with more than half, or a sign broken',
    why: {
      wrong: 'This cell is wrong',
      pair: 'Two {other} (blue) and never 3: the yellow cell must be {drink}',
      mark: 'The sign says it: the yellow cell is {drink}',
      last: 'This line already has its half of {other}: the last cell is {drink}',
      half: 'This line already has its half of {other} (blue): the yellow cells are all {drink}',
      blocks: 'With {other} in the yellow cell, the line cannot be finished. So {drink}',
    },
  },
```

- [x] **Step 4: Run** `npm test && npm run typecheck && npm run lint` → PASS (parity test checks all three have the same keys).

- [x] **Step 5: Commit**

```bash
git add src/core/copy/ar-TN.ts src/core/copy/fr.ts src/core/copy/en.ts docs/plans/2026-11-27-tea-or-coffee.md
git commit -m "copy(tea): darija, French and English text (D-067)"
```

Note: `src/core/copy/ar-TN.ts` may hold another session's uncommitted edits. Before `git add`, run `git diff src/core/copy/ar-TN.ts`; if it shows lines that are not this task's `tea` block, stage only your hunk (`git add -p` is not available to agents: instead ask the owner, or commit those other lines first with the owner's OK).

---

### Task 5: Tea icons and board

**Files:**
- Create: `src/ui/games/TeaIcons.tsx`, `src/ui/games/TeaBoard.tsx`
- Test: `__tests__/ui/teaBoard.test.tsx`

**Interfaces:**
- Consumes: `TeaPuzzle`, `Cell`, `EMPTY`, `TEA`, `COFFEE`, `lines` (Task 2); `copy.tea` (Task 4).
- Produces: `TeaGlass({ size })`, `Fenjen({ size })`; `interface TeaBoardMark { cells: number[]; unit: number[]; because: number[]; tone: 'step' | 'wrong' }`; `TeaBoard({ puzzle, board, conflicts, mark, celebrate, onTap })`. Cells are `Pressable`s with `accessibilityLabel` = `fill(copy.tea.cell, { r, c, state })`, then `` · ${copy.tea.locked}`` for givens, then one `` · ${fill(copy.tea.mark.same|diff, { r, c })}`` per mark touching the cell (naming the other cell). Ring testIDs: `tea-reason` (blue), `tea-result` (sun), `tea-wrong` (pink).

- [x] **Step 1: Write the failing test** `__tests__/ui/teaBoard.test.tsx`

```tsx
import { fireEvent, render, screen } from '@testing-library/react-native';
import { ar } from '@/src/core/copy/ar-TN';
import { fill } from '@/src/core/copy/copy';
import { COFFEE, EMPTY, TEA, type Cell, type TeaPuzzle } from '@/src/core/games/tea';
import { TeaBoard } from '@/src/ui/games/TeaBoard';

const puzzle: TeaPuzzle = {
  size: 4,
  solution: [TEA, COFFEE, TEA, COFFEE, COFFEE, TEA, COFFEE, TEA, TEA, TEA, COFFEE, COFFEE, COFFEE, COFFEE, TEA, TEA],
  givens: [TEA, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY],
  marks: [{ a: 1, b: 2, same: false }],
};
const board: Cell[] = [...puzzle.givens];
board[5] = TEA;

test('labels: drink, locked, marks; taps report the cell', async () => {
  const onTap = jest.fn();
  await render(<TeaBoard puzzle={puzzle} board={board} conflicts={new Set()} mark={null} celebrate={false} onTap={onTap} />);
  expect(screen.getByLabelText(`${fill(ar.tea.cell, { r: 1, c: 1, state: ar.tea.state.tea })} · ${ar.tea.locked}`)).toBeTruthy();
  expect(screen.getByLabelText(fill(ar.tea.cell, { r: 2, c: 2, state: ar.tea.state.tea }))).toBeTruthy();
  const marked = `${fill(ar.tea.cell, { r: 1, c: 2, state: ar.tea.state.empty })} · ${fill(ar.tea.mark.diff, { r: 1, c: 3 })}`;
  await fireEvent.press(screen.getByLabelText(marked));
  expect(onTap).toHaveBeenCalledWith(1);
});

test('hint rings: blue for why, yellow for the answer, pink for a wrong cell', async () => {
  const { rerender } = await render(<TeaBoard puzzle={puzzle} board={board} conflicts={new Set()} celebrate={false} onTap={jest.fn()}
    mark={{ cells: [2], unit: [0, 1, 2, 3], because: [0], tone: 'step' }} />);
  expect(screen.getAllByTestId('tea-reason')).toHaveLength(1);
  expect(screen.getAllByTestId('tea-result')).toHaveLength(1);
  await rerender(<TeaBoard puzzle={puzzle} board={board} conflicts={new Set([5])} celebrate={false} onTap={jest.fn()} mark={null} />);
  expect(screen.getAllByTestId('tea-wrong')).toHaveLength(1);
});
```

- [x] **Step 2: Run, expect FAIL** — "Cannot find module '@/src/ui/games/TeaBoard'".

- [x] **Step 3: Create `src/ui/games/TeaIcons.tsx`** (art from the approved mockup; illustration colours only, no green)

```tsx
import Svg, { Ellipse, Path } from 'react-native-svg';

/** Illustration colours for the two pieces (D-067 mockup). Not UI tokens: never used for text. */
const ART = {
  glass: '#FDF3DE', tea: '#E09A2B', foam: '#F7DFA6', teaLine: '#8A5A12', nut: '#F5E9CC',
  cup: '#7A4A33', coffee: '#3B2116', cupLine: '#4A2A1B', shine: '#B98463',
} as const;

/** A small Tunisian tea glass with pine nuts: tall, amber. */
export function TeaGlass({ size }: { size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 40 40">
      <Path d="M12 6h16l-2.4 27.2a2 2 0 0 1-2 1.8h-7.2a2 2 0 0 1-2-1.8z" fill={ART.glass} stroke={ART.teaLine} strokeWidth={2} strokeLinejoin="round" />
      <Path d="M13.1 13h13.8l-1.8 20a1.4 1.4 0 0 1-1.4 1.2h-7.4a1.4 1.4 0 0 1-1.4-1.2z" fill={ART.tea} />
      <Path d="M13.1 13h13.8l-.3 3.2H13.4z" fill={ART.foam} />
      <Ellipse cx={17} cy={12} rx={1.9} ry={1.1} fill={ART.nut} stroke={ART.teaLine} strokeWidth={0.9} rotation={-20} origin="17, 12" />
      <Ellipse cx={20.6} cy={11.4} rx={1.9} ry={1.1} fill={ART.nut} stroke={ART.teaLine} strokeWidth={0.9} rotation={15} origin="20.6, 11.4" />
      <Ellipse cx={23.8} cy={12.3} rx={1.9} ry={1.1} fill={ART.nut} stroke={ART.teaLine} strokeWidth={0.9} rotation={-8} origin="23.8, 12.3" />
      <Path d="M12 6h16" stroke={ART.teaLine} strokeWidth={2} strokeLinecap="round" />
    </Svg>
  );
}

/** A fenjen coffee cup with a handle: short, dark brown. */
export function Fenjen({ size }: { size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 40 40">
      <Path d="M27 16.5h2.5a4 4 0 0 1 0 8H27" fill="none" stroke={ART.cupLine} strokeWidth={2.4} />
      <Path d="M8 14h20v9.5a8 8 0 0 1-8 8h-4a8 8 0 0 1-8-8z" fill={ART.cup} stroke={ART.cupLine} strokeWidth={2} strokeLinejoin="round" />
      <Ellipse cx={18} cy={14} rx={10} ry={2.6} fill={ART.coffee} stroke={ART.cupLine} strokeWidth={2} />
      <Path d="M11 20.5h14" stroke={ART.shine} strokeWidth={1.6} strokeLinecap="round" />
      <Path d="M6 33h24" stroke={ART.cupLine} strokeWidth={2.2} strokeLinecap="round" />
    </Svg>
  );
}
```

- [x] **Step 4: Create `src/ui/games/TeaBoard.tsx`**

```tsx
import { useEffect, useMemo } from 'react';
import { Pressable, Text, View, useWindowDimensions } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { copy } from '../../core/copy';
import { fill } from '../../core/copy/copy';
import { COFFEE, EMPTY, TEA, lines, type Cell, type TeaPuzzle } from '../../core/games/tea';
import { colors, fonts, terrace } from '../theme';
import { Fenjen, TeaGlass } from './TeaIcons';

/** A hint on the board: `because` → blue ring, `cells` → yellow ring (pink when `tone` is 'wrong'), `unit` → blue tint. */
export interface TeaBoardMark { cells: number[]; unit: number[]; because: number[]; tone: 'step' | 'wrong' }

const CHIP = 22;

function Piece({ value, size, order, celebrate }: { value: Cell; size: number; order: number; celebrate: boolean }) {
  const reduced = useReducedMotion();
  const scale = useSharedValue(1);
  useEffect(() => {
    if (!celebrate || reduced) return;
    scale.value = withDelay(order * 45, withSequence(withTiming(1.25, { duration: 150 }), withSpring(1)));
  }, [celebrate, reduced, order, scale]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return <Animated.View style={style}>{value === TEA ? <TeaGlass size={size} /> : <Fenjen size={size} />}</Animated.View>;
}

/** The «تاي ولا قهوة» board (D-067). Tap a cell to cycle it. Always left-to-right. */
export function TeaBoard({ puzzle, board, conflicts, mark, celebrate, onTap }: {
  puzzle: TeaPuzzle; board: Cell[]; conflicts: Set<number>; mark: TeaBoardMark | null; celebrate: boolean; onTap(i: number): void;
}) {
  const n = puzzle.size;
  const { width } = useWindowDimensions();
  const boardWidth = Math.min(width - 40, 380);
  const cell = (boardWidth - 8) / n;

  // A full line with no conflict gets the jasmine tint.
  const done = useMemo(() => {
    const out = new Set<number>();
    for (const cells of lines(n)) if (cells.every((i) => board[i] !== EMPTY && !conflicts.has(i))) cells.forEach((i) => out.add(i));
    return out;
  }, [board, conflicts, n]);

  const label = (i: number) => {
    const r = Math.floor(i / n), c = i % n, v = board[i];
    const state = v === TEA ? copy.tea.state.tea : v === COFFEE ? copy.tea.state.coffee : copy.tea.state.empty;
    const parts = [fill(copy.tea.cell, { r: r + 1, c: c + 1, state })];
    if (puzzle.givens[i] !== EMPTY) parts.push(copy.tea.locked);
    for (const m of puzzle.marks) {
      if (m.a !== i && m.b !== i) continue;
      const o = m.a === i ? m.b : m.a;
      parts.push(fill(m.same ? copy.tea.mark.same : copy.tea.mark.diff, { r: Math.floor(o / n) + 1, c: (o % n) + 1 }));
    }
    return parts.join(' · ');
  };

  return (
    <View testID="tea-board" style={{ direction: 'ltr', alignSelf: 'center', width: boardWidth, padding: 4, borderRadius: 18,
      backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border }}>
      {Array.from({ length: n }, (_, r) => (
        <View key={r} style={{ flexDirection: 'row' }}>
          {Array.from({ length: n }, (_, c) => {
            const i = r * n + c, v = board[i]!;
            const locked = puzzle.givens[i] !== EMPTY;
            const wrong = conflicts.has(i) || (mark?.tone === 'wrong' && mark.cells.includes(i));
            const ring = wrong ? colors.pinkDeep : mark?.tone === 'step' && mark.cells.includes(i) ? colors.sun : mark?.because.includes(i) ? colors.blue : null;
            const testID = ring === colors.pinkDeep ? 'tea-wrong' : ring === colors.sun ? 'tea-result' : ring === colors.blue ? 'tea-reason' : undefined;
            return (
              <Pressable key={c} onPress={() => onTap(i)} accessibilityRole="button" accessibilityLabel={label(i)}
                accessibilityState={{ disabled: locked }}
                style={{ width: cell, height: cell, alignItems: 'center', justifyContent: 'center',
                  backgroundColor: locked ? colors.bg : colors.card,
                  borderRightWidth: c === n - 1 ? 0 : 1, borderBottomWidth: r === n - 1 ? 0 : 1, borderColor: colors.border }}>
                {done.has(i) && <View pointerEvents="none" style={{ position: 'absolute', top: 0, bottom: 0, start: 0, end: 0, backgroundColor: terrace.petal, opacity: 0.5 }} />}
                {mark?.unit.includes(i) && <View pointerEvents="none" style={{ position: 'absolute', top: 0, bottom: 0, start: 0, end: 0, backgroundColor: colors.blue, opacity: 0.1 }} />}
                {v !== EMPTY && <Piece value={v} size={cell * 0.7} order={r + c} celebrate={celebrate} />}
                {ring && <View pointerEvents="none" testID={testID}
                  style={{ position: 'absolute', top: 3, bottom: 3, start: 3, end: 3, borderRadius: 10, borderWidth: 3, borderColor: ring }} />}
              </Pressable>
            );
          })}
        </View>
      ))}
      {puzzle.marks.map((m) => {
        const r = Math.floor(m.a / n), c = m.a % n, right = m.b === m.a + 1;
        const left = 4 + (right ? (c + 1) * cell : c * cell + cell / 2) - CHIP / 2;
        const top = 4 + (right ? r * cell + cell / 2 : (r + 1) * cell) - CHIP / 2;
        return (
          <View key={`${m.a}-${m.b}`} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
            style={{ position: 'absolute', left, top, width: CHIP, height: CHIP, borderRadius: CHIP / 2, backgroundColor: colors.card,
              borderWidth: 1.5, borderColor: colors.ink2, alignItems: 'center', justifyContent: 'center' }}>
            <Text allowFontScaling={false} style={{ fontFamily: fonts.bodySemi, fontSize: 14, lineHeight: 16, color: colors.ink }}>{m.same ? '=' : '≠'}</Text>
          </View>
        );
      })}
    </View>
  );
}
```

Check names before running: `grep -n "terrace\|fonts\b" src/ui/theme/index.ts` (or wherever `../theme` resolves). `terrace.petal` and `fonts.bodySemi` are already used by `HoodBoard.tsx` / `HoodGame.tsx`, so they exist.

- [x] **Step 5: Run** `npx jest __tests__/ui/teaBoard.test.tsx` → PASS; then `npm test && npm run typecheck && npm run lint` → PASS.

- [x] **Step 6: Commit**

```bash
git add src/ui/games/TeaIcons.tsx src/ui/games/TeaBoard.tsx __tests__/ui/teaBoard.test.tsx docs/plans/2026-11-27-tea-or-coffee.md
git commit -m "feat(tea): tea glass and fenjen icons, board with marks and hint rings (D-067)"
```

---

### Task 6: Playable game and wire-up (GameId, route, result, picker, preview)

One commit: the route cannot compile with `tea` in `GameId` until it handles it.

**Files:**
- Create: `src/ui/games/TeaGame.tsx`
- Modify: `src/core/types.ts:74`, `src/core/games/rules.ts`, `src/core/copy/{ar-TN,fr,en}.ts` (GameId-keyed maps), `app/game/[id].tsx`, `src/ui/games/GameResultView.tsx`, `app/heal.tsx`, `src/ui/games/GamePreview.tsx`
- Test: `__tests__/ui/teaGame.test.tsx` (new), `__tests__/screens/gameRouteTea.test.tsx` (new), `__tests__/core/games.test.ts`, `__tests__/screens/healPicker.test.tsx` (update)

**Interfaces:**
- Consumes: everything above.
- Produces: `GameId` gains `'tea'`; `GAME_IDS = ['hood', 'tea', 'focus', 'memory', 'odd']`; `HEAL_THRESHOLD.tea = 0`; `GameResult.tea?: { spec: PuzzleSpec; solve: PuzzleSolve }`; `TeaGame({ spec, showTip, onEnd })`; `teaTitle(spec)`; `isPuzzle(game): game is 'hood' | 'tea'` in `rules.ts`.

- [x] **Step 1: Types and rules.**
  - `src/core/types.ts:74` → `export type GameId = 'focus' | 'memory' | 'odd' | 'hood' | 'tea';`
  - `src/core/games/rules.ts`:

```ts
import type { GameId } from '../types';
import type { PuzzleSolve, PuzzleSpec } from './puzzleDaily';

/** The two daily puzzles lead the list (D-048, D-067). */
export const GAME_IDS: GameId[] = ['hood', 'tea', 'focus', 'memory', 'odd'];
export const GAME_SECONDS = 60;
export const HEAL_THRESHOLD: Record<GameId, number> = { focus: 10, memory: 2, odd: 6, hood: 0, tea: 0 };

export const isPuzzle = (game: GameId): game is 'hood' | 'tea' => game === 'hood' || game === 'tea';

/** Puzzles (D-048, D-067): score is the solve time in seconds; a finished puzzle is a solved one. */
export interface GameResult {
  game: GameId; score: number; finished: boolean;
  hood?: { spec: PuzzleSpec; solve: PuzzleSolve };
  tea?: { spec: PuzzleSpec; solve: PuzzleSolve };
}

export function earnsHeal(r: GameResult): boolean {
  return r.finished && r.score >= HEAL_THRESHOLD[r.game];
}
```

  - `__tests__/core/games.test.ts`: thresholds expectation gains `tea: 0`; `GAME_IDS` expectation becomes `['hood', 'tea', 'focus', 'memory', 'odd']`.
  - Copy, GameId-keyed (`ar-TN.ts`, then the same keys in `fr.ts`/`en.ts`):
    - `games.names.tea`: ar `'تاي ولا قهوة'` · fr `'Thé ou café'` · en `'Tea or Coffee'`
    - `games.rules.tea`: ar `'نصّ تاي، نصّ قهوة في كل صف و عمود، و ما يتلاقاوش 3 كيف كيف'` · fr `'Moitié thé, moitié café dans chaque ligne et colonne, jamais 3 pareils'` · en `'Half tea, half coffee in every row and column, never 3 alike'`
    - `games.blurbs.tea`: ar `'نصّ تاي، نصّ قهوة، و ما يتلاقاوش 3'` · fr `'Moitié thé, moitié café, jamais 3 pareils'` · en `'Half tea, half coffee, never 3 alike'`
    - `games.score.tea`: same text as `games.score.hood` in each language.
    - `games.result.line.tea`: same text as `games.result.line.hood` in each language.

- [x] **Step 2: Write the failing UI test** `__tests__/ui/teaGame.test.tsx`

```tsx
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { ar } from '@/src/core/copy/ar-TN';
import { fill } from '@/src/core/copy/copy';
import type { PuzzleSpec } from '@/src/core/games/puzzleDaily';
import { createRng } from '@/src/core/games/rng';
import { COFFEE, EMPTY, TEA, generateTea } from '@/src/core/games/tea';
import { TeaGame } from '@/src/ui/games/TeaGame';

beforeEach(() => { jest.useFakeTimers(); jest.clearAllMocks(); });
afterEach(() => jest.useRealTimers());

const spec: PuzzleSpec = { kind: 'daily', number: 4, size: 6, grade: 'easy', seed: 4321 };
const puzzle = generateTea(createRng(spec.seed), spec.size, spec.grade);
const n = spec.size;
const name = (v: number) => (v === TEA ? ar.tea.state.tea : v === COFFEE ? ar.tea.state.coffee : ar.tea.state.empty);
const cellLabel = (i: number, v: number) => new RegExp(`^${fill(ar.tea.cell, { r: Math.floor(i / n) + 1, c: (i % n) + 1, state: name(v) })}`);
const free = puzzle.givens.map((v, i) => (v === EMPTY ? i : -1)).filter((i) => i >= 0);
const locked = puzzle.givens.findIndex((v) => v !== EMPTY);

test('tap cycles empty → tea → coffee → empty; locked cells do not change; undo works', async () => {
  await render(<TeaGame spec={spec} showTip onEnd={jest.fn()} />);
  expect(screen.getByText(`${fill(ar.hood.daily, { n: 4 })} · ${fill(ar.hood.size, { n: 6 })}`)).toBeTruthy();
  const i = free[0]!;
  await fireEvent.press(screen.getByLabelText(cellLabel(i, EMPTY)));
  expect(screen.getByLabelText(cellLabel(i, TEA))).toBeTruthy();
  await fireEvent.press(screen.getByLabelText(cellLabel(i, TEA)));
  expect(screen.getByLabelText(cellLabel(i, COFFEE))).toBeTruthy();
  await fireEvent.press(screen.getByLabelText(ar.hood.undo));
  expect(screen.getByLabelText(cellLabel(i, TEA))).toBeTruthy();
  await fireEvent.press(screen.getByLabelText(cellLabel(locked, puzzle.givens[locked]!)));
  expect(screen.getByLabelText(cellLabel(locked, puzzle.givens[locked]!))).toBeTruthy();
});

test('hint shows a step card with rings', async () => {
  await render(<TeaGame spec={spec} showTip={false} onEnd={jest.fn()} />);
  await fireEvent.press(screen.getByLabelText(ar.hood.hint));
  expect(screen.getAllByTestId('tea-result').length).toBeGreaterThan(0);
});

test('solving ends with finished, time, stars and hints', async () => {
  const onEnd = jest.fn();
  await render(<TeaGame spec={spec} showTip={false} onEnd={onEnd} />);
  for (const i of free) {
    const want = puzzle.solution[i]!;
    await fireEvent.press(screen.getByLabelText(cellLabel(i, EMPTY)));
    if (want === COFFEE) await fireEvent.press(screen.getByLabelText(cellLabel(i, TEA)));
  }
  await act(async () => { jest.advanceTimersByTime(2000); });
  expect(onEnd).toHaveBeenCalledWith(expect.objectContaining({ game: 'tea', finished: true, tea: expect.objectContaining({ spec, solve: expect.objectContaining({ hints: 0 }) }) }));
});
```

- [x] **Step 3: Run, expect FAIL** — "Cannot find module '@/src/ui/games/TeaGame'".

- [x] **Step 4: Create `src/ui/games/TeaGame.tsx`**

```tsx
import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, Text, View, useWindowDimensions } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { copy } from '../../core/copy';
import { fill } from '../../core/copy/copy';
import type { PuzzleSpec } from '../../core/games/puzzleDaily';
import { createRng } from '../../core/games/rng';
import type { GameResult } from '../../core/games/rules';
import { COFFEE, EMPTY, TEA, conflicts as findConflicts, generateTea, hint as findHint, isSolved, startBoard, teaStars, type Cell } from '../../core/games/tea';
import { TEA_LESSONS } from '../../core/games/teaDaily';
import { tapBad, tapGood, tapSoft, tapWin } from '../haptics';
import { colors, fonts, radius, type } from '../theme';
import { GameFrame } from './GameFrame';
import { TeaBoard, type TeaBoardMark } from './TeaBoard';
import { useStopwatch } from './useStopwatch';

const CELEBRATE_MS = 1300;

function ToolButton({ label, onPress, disabled, large, accent = false }: { label: string; onPress(): void; disabled: boolean; large: boolean; accent?: boolean }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled }} disabled={disabled} onPress={onPress}
      style={({ pressed }) => ({ flex: large ? 0 : 1, minHeight: 48, paddingHorizontal: 12, paddingVertical: 8, borderRadius: radius.pill,
        alignItems: 'center', justifyContent: 'center', opacity: disabled ? 0.45 : 1, borderWidth: 1,
        borderColor: accent ? colors.sun : colors.border, backgroundColor: pressed ? colors.blueSoft : colors.card })}>
      <Text style={{ fontFamily: fonts.bodySemi, fontSize: 16, color: colors.ink }}>{label}</Text>
    </Pressable>
  );
}

/** The puzzle's title: shared puzzle words live in `copy.hood` (D-067). */
export function teaTitle(spec: PuzzleSpec): string {
  return spec.kind === 'daily' ? fill(copy.hood.daily, { n: spec.number })
    : spec.kind === 'extra' ? copy.hood.extra : fill(copy.hood.starter, { n: spec.lesson ?? 1, total: TEA_LESSONS.length });
}

function tipText(spec: PuzzleSpec): string {
  const lesson = spec.kind === 'starter' ? copy.tea.lessonTips[(spec.lesson ?? 1) - 1] : undefined;
  return [copy.tea.tip, copy.tea.marks, lesson].filter(Boolean).join('\n');
}

const drinkName = (v: number) => (v === TEA ? copy.tea.state.tea : copy.tea.state.coffee);

/** «تاي ولا قهوة» (D-067): no countdown; finishing means solving. Quitting reports `finished: false`. */
export function TeaGame({ spec, showTip, onEnd }: { spec: PuzzleSpec; showTip: boolean; onEnd(r: GameResult): void }) {
  const large = useWindowDimensions().fontScale > 1.3;
  const reduced = useReducedMotion();
  const puzzle = useMemo(() => generateTea(createRng(spec.seed), spec.size, spec.grade), [spec.seed, spec.size, spec.grade]);
  const [board, setBoardState] = useState<Cell[]>(() => startBoard(puzzle));
  const boardRef = useRef(board);
  const setBoard = (next: Cell[]) => { boardRef.current = next; setBoardState(next); };
  const [history, setHistory] = useState<Cell[][]>([]);
  const [hints, setHints] = useState(0);
  const [note, setNote] = useState<{ text: string; mark: TeaBoardMark } | null>(null);
  const [solved, setSolved] = useState(false);
  const { seconds, read } = useStopwatch(!solved);
  const conflicts = useMemo(() => findConflicts(puzzle, board), [puzzle, board]);
  const done = useRef(false);

  const finish = (result: GameResult) => {
    if (done.current) return;
    done.current = true;
    onEnd(result);
  };

  useEffect(() => {
    if (!solved) return;
    const time = read();
    const solve = { seconds: time, stars: teaStars(spec.size, time, hints), hints };
    const id = setTimeout(() => finish({ game: 'tea', score: time, finished: true, tea: { spec, solve } }), reduced ? 400 : CELEBRATE_MS);
    return () => clearTimeout(id);
    // finish and spec are stable for this puzzle; run once when solved.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [solved]);

  const change = (next: Cell[]) => {
    if (solved) return;
    const before = boardRef.current; // read now: the updater below runs after setBoard moves the ref
    setHistory((h) => [...h.slice(-99), before]);
    setNote(null);
    setBoard(next);
    if (isSolved(puzzle, next)) { tapWin(); setSolved(true); }
  };

  const tap = (i: number) => {
    if (solved || puzzle.givens[i] !== EMPTY) return;
    const current = boardRef.current;
    const next = [...current];
    next[i] = current[i] === EMPTY ? TEA : current[i] === TEA ? COFFEE : EMPTY;
    if (next[i] === EMPTY) tapSoft();
    else if (findConflicts(puzzle, next).has(i)) tapBad();
    else tapGood();
    change(next);
  };

  const undo = () => {
    if (solved || history.length === 0) return;
    setBoard(history[history.length - 1]!);
    setHistory((h) => h.slice(0, -1));
    setNote(null);
    tapSoft();
  };

  const clear = () => {
    const start = startBoard(puzzle);
    if (solved || boardRef.current.every((v, i) => v === start[i])) return;
    change(start);
    tapSoft();
  };

  const help = () => {
    if (solved) return;
    const h = findHint(puzzle, boardRef.current);
    if (!h) return;
    setHints((k) => k + 1);
    tapSoft();
    if (h.kind === 'wrong') {
      setNote({ text: copy.tea.why.wrong, mark: { cells: [h.cell], unit: [], because: [], tone: 'wrong' } });
      return;
    }
    const { step } = h;
    const text = fill(copy.tea.why[step.reason], { drink: drinkName(step.value), other: drinkName(step.value === TEA ? COFFEE : TEA) });
    setNote({ text, mark: { cells: step.cells, unit: step.unit, because: step.because, tone: 'step' } });
  };

  const card = note ? { text: note.text, color: note.mark.tone === 'wrong' ? colors.pinkDeep : colors.ink, border: note.mark.tone === 'wrong' ? colors.pinkDeep : colors.sun }
    : conflicts.size > 0 ? { text: copy.tea.conflict, color: colors.pinkDeep, border: colors.pinkDeep }
      : showTip ? { text: tipText(spec), color: colors.ink2, border: colors.border }
        : null;
  const pristine = board.every((v, i) => v === puzzle.givens[i]);

  return (
    <GameFrame game="tea" elapsed={seconds} onQuit={() => finish({ game: 'tea', score: 0, finished: false })}>
      <View style={{ gap: 14 }}>
        <Text style={[type.label, { textAlign: 'center', color: colors.ink2 }]}>
          {`${teaTitle(spec)} · ${fill(copy.hood.size, { n: spec.size })}`}
        </Text>
        <TeaBoard puzzle={puzzle} board={board} conflicts={conflicts} mark={note?.mark ?? null} celebrate={solved} onTap={tap} />
        {card && (
          <View accessibilityLiveRegion="polite" style={{ padding: 12, borderRadius: radius.md, backgroundColor: colors.card, borderWidth: 1, borderColor: card.border }}>
            <Text style={[type.caption, { color: card.color, textAlign: 'center' }]}>{card.text}</Text>
          </View>
        )}
        <View style={{ flexDirection: large ? 'column' : 'row', gap: 10 }}>
          <ToolButton label={copy.hood.undo} onPress={undo} disabled={solved || history.length === 0} large={large} />
          <ToolButton label={copy.hood.clear} onPress={clear} disabled={solved || pristine} large={large} />
          <ToolButton label={copy.hood.hint} onPress={help} disabled={solved} large={large} accent />
        </View>
      </View>
    </GameFrame>
  );
}
```

`GameFrame` shows `copy.games.rules[game]` under the header if it does today for hood; check `grep -n "rules\[" src/ui/games/GameFrame.tsx`. If it does, the tea rule line comes from `games.rules.tea` (Step 1) and nothing else is needed.

- [x] **Step 5: Route `app/game/[id].tsx`.** Replace the hood-only parts:

```tsx
import { formatClock, untilMidnight, type PuzzleProgress, type PuzzleSpec } from '@/src/core/games/puzzleDaily';
import { HOOD_EXTRAS_PER_DAY, nextHood } from '@/src/core/games/hoodDaily';
import { TEA_EXTRAS_PER_DAY, nextTea } from '@/src/core/games/teaDaily';
import { earnsHeal, GAME_IDS, isPuzzle, type GameResult } from '@/src/core/games/rules';
import { TeaGame, teaTitle } from '@/src/ui/games/TeaGame';
// (keep the other imports; drop the old hoodDaily import line)

const PUZZLES = {
  hood: { next: nextHood, extras: HOOD_EXTRAS_PER_DAY, title: hoodTitle },
  tea: { next: nextTea, extras: TEA_EXTRAS_PER_DAY, title: teaTitle },
} as const;

const solved = (result: GameResult) => result.hood ?? result.tea;

/** Spoiler-free share text: puzzle, size, stars, time, help and the public site (D-048, D-067). */
function shareMessage(result: GameResult): string {
  const { spec, solve } = solved(result)!;
  const game = result.game as 'hood' | 'tea';
  const name = copy.games.names[game];
  const title = spec.kind === 'daily' ? `${name} ⁦#${spec.number}⁩` : `${name} · ${PUZZLES[game].title(spec)}`;
  return fill(copy.hood.shareText, {
    title, size: fill(copy.hood.size, { n: spec.size }), stars: starText(solve.stars), time: formatClock(solve.seconds),
    help: solve.hints === 0 ? copy.hood.noHint : fill(copy.hood.withHints, { n: solve.hints }), link: LINKS.site,
  });
}

/** The result's "again" button: next learning puzzle, today's daily one, a bonus one, or nothing. */
function againLabel(game: 'hood' | 'tea', p: PuzzleProgress, today: string): string | null {
  const next = PUZZLES[game].next(p, today);
  if (!next) return null;
  if (next.kind !== 'extra') return PUZZLES[game].title(next);
  return fill(copy.hood.again, { n: PUZZLES[game].extras - (p.day.date === today ? p.day.extras : 0) });
}
```

Inside `GameRoute`:

```tsx
  const puzzle = isPuzzle(game) ? game : null;
  const progressOf = (g: 'hood' | 'tea') => (g === 'hood' ? app.hood : app.tea);
  const [spec, setSpec] = useState<PuzzleSpec | null>(() => (puzzle ? PUZZLES[puzzle].next(progressOf(puzzle), app.today) : null));
  const [end, setEnd] = useState<{ result: GameResult; gained: number; capped: boolean; isNewBest: boolean; progress?: PuzzleProgress } | null>(null);

  useEffect(() => { if (puzzle && !spec && !end) router.back(); }, [puzzle, spec, end, router]);

  const handled = useRef(false);
  const onEnd = async (result: GameResult) => {
    if (handled.current) return;
    handled.current = true;
    if (!result.finished) { router.back(); return; }
    // Save the solve before healing: healing refreshes app state from storage.
    const progress = result.hood ? app.saveHood(result.hood.spec, result.hood.solve)
      : result.tea ? app.saveTea(result.tea.spec, result.tea.solve) : undefined;
    const capped = healState(app.healToday).gamesLeft === 0;
    const gained = earnsHeal(result) && !capped ? await app.heal('game') : 0;
    const isNewBest = puzzle ? false : app.saveBest(game, result.score);
    setEnd({ result, gained, capped, isNewBest, progress });
  };

  const again = () => {
    handled.current = false;
    if (puzzle) setSpec(PUZZLES[puzzle].next(end?.progress ?? progressOf(puzzle), app.today));
    setEnd(null);
    setSeed((s) => (s * 48271) % 2147483647);
  };

  const wait = untilMidnight(new Date());
  const Timed = puzzle ? null : TIMED[game as keyof typeof TIMED];
```

and in the JSX: `best={puzzle ? null : app.best[game]}`; the result's extras prop becomes

```tsx
          hood={puzzle && solved(end.result) && end.progress ? {
            againLabel: againLabel(puzzle, end.progress, app.today),
            nextIn: fill(copy.hood.inTime, wait),
            onShare: () => { void Share.share({ message: shareMessage(end.result) }).catch(() => undefined); },
          } : undefined}
```

and the game branch:

```tsx
      ) : spec && puzzle === 'hood' ? (
        <HoodGame key={`${spec.kind}:${spec.seed}`} spec={spec} showTip={app.hood.solved < 3} onEnd={onEnd} />
      ) : spec && puzzle === 'tea' ? (
        <TeaGame key={`${spec.kind}:${spec.seed}`} spec={spec} showTip={app.tea.solved < 3} onEnd={onEnd} />
      ) : null}
```

- [x] **Step 6: Result view `src/ui/games/GameResultView.tsx`.** Change the import `formatClock` to come from `../../core/games/puzzleDaily`, add `import { teaTitle } from './TeaGame';`, and replace `const puzzle = result.hood;` and the `line` with:

```tsx
  const puzzle = result.hood ?? result.tea;
  const title = puzzle ? (result.tea ? teaTitle(puzzle.spec) : hoodTitle(puzzle.spec)) : '';
  const line = puzzle
    ? `${title} · ${fill(r.line[result.game], { n: formatClock(puzzle.solve.seconds) })} · ${puzzle.solve.hints === 0 ? copy.hood.noHint : fill(copy.hood.withHints, { n: puzzle.solve.hints })}`
    : `${copy.games.names[result.game]} · ${fill(r.line[result.game], { n: result.score })}`;
```

Also in `GameFrame.tsx` change the `formatClock` import to `../../core/games/puzzleDaily` (the hoodDaily re-export works too; this keeps tea independent of hood).

- [x] **Step 7: Picker `app/heal.tsx`.** Replace the hood status block and `gameCard` puzzle branch so both puzzles use one helper:

```tsx
import { HOOD_EXTRAS_PER_DAY, nextHood } from '@/src/core/games/hoodDaily';
import { untilMidnight, type PuzzleProgress, type PuzzleSpec } from '@/src/core/games/puzzleDaily';
import { isPuzzle } from '@/src/core/games/rules';
import { TEA_EXTRAS_PER_DAY, nextTea } from '@/src/core/games/teaDaily';
import { teaTitle } from '@/src/ui/games/TeaGame';

/** What a puzzle card says today (D-048, D-067). */
function puzzleCard(p: PuzzleProgress, next: PuzzleSpec | null, extrasPerDay: number, today: string, title: (s: PuzzleSpec) => string) {
  const solved = p.day.date === today ? p.day.daily : null;
  const extrasLeft = solved ? extrasPerDay - p.day.extras : 0;
  const status = solved
    ? (extrasLeft > 1 ? fill(copy.hood.extrasMany, { n: extrasLeft }) : extrasLeft === 1 ? copy.hood.extrasOne
      : fill(copy.hood.comeBack, { t: fill(copy.hood.inTime, untilMidnight(new Date())) }))
    : next?.kind === 'starter' ? `${title(next)} · ${fill(copy.hood.size, { n: next.size })}`
      : fill(copy.hood.size, { n: next?.size ?? 6 });
  const badge = !solved && next?.kind === 'daily' ? fill(copy.hood.daily, { n: next.number }) : null;
  return { solved, status, badge, disabled: next === null };
}
```

In `HealPicker`:

```tsx
  const cards = {
    hood: puzzleCard(app.hood, nextHood(app.hood, app.today), HOOD_EXTRAS_PER_DAY, app.today, hoodTitle),
    tea: puzzleCard(app.tea, nextTea(app.tea, app.today), TEA_EXTRAS_PER_DAY, app.today, teaTitle),
  };
```

In `gameCard`: `const puzzle = isPuzzle(game) ? cards[game] : null;` · `const picked = !!puzzle && !puzzle.solved;` (blue border on an unsolved daily puzzle, as in the mockup) · `record = puzzle ? (puzzle.solved ? \`${copy.hood.solvedToday} · ${puzzle.status}\` : puzzle.status) : …` · `disabled = !!puzzle && puzzle.disabled` · the `hood ? (…)` JSX branch becomes `puzzle ? (…)` reading `puzzle.solved`, `puzzle.status`, `puzzle.badge`. The list renders `gameCard('hood', true)`, `gameCard('tea', true)`, `gameCard('focus', false)`, `gameCard('memory', false)`, `gameCard('odd', true)`.

Update `__tests__/screens/healPicker.test.tsx`: add

```tsx
test('the tea card opens the tea puzzle and shows its first learning puzzle (D-067)', async () => {
  // render the picker the same way the file's first test does, then:
  expect(screen.getByText(`${fill(ar.hood.starter, { n: 1, total: 3 })} · ${fill(ar.hood.size, { n: 4 })}`)).toBeTruthy();
  await fireEvent.press(screen.getByText(ar.games.names.tea));
  expect(mockPush).toHaveBeenCalledWith('/game/tea');
});
```

(If the hood starter label also matches `getByText` for a 4×4 string, it will not: hood's first lesson is 5×5.)

- [x] **Step 8: Preview `src/ui/games/GamePreview.tsx`.** Add `import { Fenjen, TeaGlass } from './TeaIcons';` and:

```tsx
const PREVIEW_TEA = [1, 2, 2, 1, 2, 1, 0, 2, 0, 2, 1, 0, 2, 0, 2, 1]; // 1 tea, 2 coffee, 0 empty

function TeaPreview() {
  return (
    <View style={{ direction: 'ltr', borderRadius: 8, overflow: 'hidden', borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card }}>
      {[0, 1, 2, 3].map((row) => (
        <View key={row} style={{ flexDirection: 'row' }}>
          {[0, 1, 2, 3].map((col) => {
            const v = PREVIEW_TEA[row * 4 + col];
            return (
              <View key={col} style={{ width: 22, height: 22, alignItems: 'center', justifyContent: 'center', borderRightWidth: col < 3 ? 1 : 0, borderBottomWidth: row < 3 ? 1 : 0, borderColor: colors.border }}>
                {v === 1 ? <TeaGlass size={18} /> : v === 2 ? <Fenjen size={18} /> : null}
              </View>
            );
          })}
        </View>
      ))}
    </View>
  );
}
```

and `{game === 'tea' && <TeaPreview />}` next to the hood line.

- [x] **Step 9: Route test** `__tests__/screens/gameRouteTea.test.tsx` — copy `__tests__/screens/gameRouteHood.test.tsx`'s first test with these changes: `useLocalSearchParams: () => ({ id: 'tea' })`; mock `@/src/ui/games/TeaGame` (export `TeaGame`, keep `teaTitle` from `jest.requireActual`) instead of `HoodGame`; expect `mockSpec` `toMatchObject({ kind: 'starter', lesson: 1, size: 4, grade: 'easy' })`; end with `{ game: 'tea', score: 30, finished: true, tea: { spec: mockSpec, solve: { seconds: 30, stars: 3, hints: 0 } } }`; assert `+5 HP` shows, `new HistoryRepo(store).getTea('2026-11-23').solved === 1`, `getHood(...).solved === 0`, heal log `{ games: 1, breaks: 0 }`, share text contains `ar.games.names.tea` and `★★★`, and the again button reads `fill(ar.hood.starter, { n: 2, total: 3 })`.

- [x] **Step 10: Run everything** — `npm test && npm run typecheck && npm run lint` → PASS. Fix any other `Record<GameId, …>` the compiler flags by adding a `tea` entry that mirrors `hood`'s.

- [x] **Step 11: Commit**

```bash
git add src/core/types.ts src/core/games/rules.ts src/core/copy src/ui/games app/game app/heal.tsx __tests__ docs/plans/2026-11-27-tea-or-coffee.md
git commit -m "feat(tea): playable «تاي ولا قهوة» in the picker, route and result (D-067)"
```

(Same warning as Task 4 about other sessions' uncommitted edits in `ar-TN.ts`.)

---

### Task 7: Simulator check and docs

**Files:**
- Create: `docs/qa/tea-simulator-checklist.md`, screenshots in `docs/qa/tea-screenshots/`
- Modify: `docs/decisions.md` (D-067 validation line), `docs/specs/2026-11-27-tea-or-coffee-design.md` (status), `AGENTS.md` (plans row), `docs/roadmap.md` (tea built)

- [x] **Step 1:** Build and run the iOS simulator (the project's normal dev build). In darija: open «تمرين مخّ», check the tea card (preview, «لغز التعلّم 1/3 · 4×4», blue border), play learning puzzle 1 to the result, use «عاوني» once, check a conflict outline, share sheet text, «+5 HP», then «لغز التعلّم 2/3». Screenshot each step into `docs/qa/tea-screenshots/` (`01-picker.png`, `02-board.png`, `03-hint.png`, `04-conflict.png`, `05-result.png`).
- [x] **Step 2:** (done in part: the app has no dark theme; large text and VoiceOver not checked, see the checklist) Same flow with large text (Accessibility → Larger Text, max) and dark mode; screenshot the board in each (`06-large.png`, `07-dark.png`). Check VoiceOver reads a cell («صف 1، عمود 2: فارغة · موش كيف صف 1، عمود 3»).
- [x] **Step 3:** Write `docs/qa/tea-simulator-checklist.md` with one checkbox line per check above and the screenshot names; list anything not checked (French/English on the simulator, 8×8 Sunday board, real-phone haptics, real solve times for par).
- [x] **Step 4:** Docs: D-067 gets `- Validation: …` (tests + what the simulator showed + what is not checked); spec status line gets "built 2026-MM-DD (the day you finish)"; `AGENTS.md` table row `| [Tea or coffee](docs/plans/2026-11-27-tea-or-coffee.md) | D-067 second daily puzzle: spec …, mockup design/mockups/tea/. |`; roadmap line 25 says «تاي ولا قهوة» built in D-067. Note for the release session in D-067: move `TEA_EPOCH` to the App Store release day of this game, and update `store/*/listing.md` to mention two daily puzzles.
- [x] **Step 5: Commit**

```bash
git add docs/qa/tea-simulator-checklist.md docs/qa/tea-screenshots docs/decisions.md docs/specs/2026-11-27-tea-or-coffee-design.md AGENTS.md docs/roadmap.md docs/plans/2026-11-27-tea-or-coffee.md
git commit -m "docs(qa): simulator check of «تاي ولا قهوة» (D-067)"
```
