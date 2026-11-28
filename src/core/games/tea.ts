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
  /** The filled cells that prove it: blue ring (never an empty cell). */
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
          return { cells: [i], value: other(v), reason: 'blocks', unit: cells, because: cells.filter((j) => known[j] !== EMPTY) };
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
/** `stats.tries`, when given, counts the boards drawn (tests check it instead of a clock). */
export function generateTea(rng: Rng, n: number, grade?: TeaGrade, stats?: { tries: number }): TeaPuzzle {
  let best: { puzzle: TeaPuzzle; miss: number } | null = null;
  for (let tries = 1; tries <= GRADE_TRIES; tries++) {
    if (stats) stats.tries = tries;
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
