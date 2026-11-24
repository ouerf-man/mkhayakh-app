// hood.ts — «مخاخ الحومة» (D-048): one brain per row, column and house; brains never touch.
import { randInt, type Rng } from './rng';

export interface HoodPuzzle {
  size: number;
  /** houses[r * size + c] = house index 0..size-1 */
  houses: number[];
  /** solution[r] = column of the brain in row r */
  solution: number[];
}

export const EMPTY = 0;
export const DOT = 1;
export const BRAIN = 2;
export type Cell = typeof EMPTY | typeof DOT | typeof BRAIN;

export type StepReason =
  | 'taken' | 'lastRow' | 'lastCol' | 'lastHouse'
  | 'confinedRow' | 'confinedCol' | 'confinedHouse' | 'blocks';
export interface LogicStep {
  kind: 'place' | 'rule-out';
  cells: number[];
  reason: StepReason;
  /** The row, column or house the step is about. */
  unit: number[];
  /** The cells that prove it (shown in blue): the brain for `taken`, the unit's free cells for `confined`,
   *  the free cells a brain would wipe out for `blocks`; empty for `last` (the unit itself is the reason). */
  because: number[];
}
export type Hint =
  | { kind: 'wrongBrain'; cell: number }
  | { kind: 'wrongDot'; cell: number }
  | { kind: 'step'; step: LogicStep };

/** Par time (seconds) for the third star, by size. */
export const PAR_SECONDS: Record<number, number> = { 5: 60, 6: 90, 7: 150, 8: 240 };

const SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;

function shuffle<T>(rng: Rng, list: T[]): T[] {
  for (let i = list.length - 1; i > 0; i--) {
    const j = randInt(rng, 0, i);
    [list[i], list[j]] = [list[j]!, list[i]!];
  }
  return list;
}

/** Cells of every row, column and house, for the engine. */
function units(n: number, houses: number[]) {
  const rows = Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => r * n + c));
  const cols = Array.from({ length: n }, (_, c) => Array.from({ length: n }, (_, r) => r * n + c));
  const hs: number[][] = Array.from({ length: n }, () => []);
  houses.forEach((h, i) => hs[h]?.push(i));
  return { rows, cols, houses: hs };
}

/** Cells that one brain at `i` rules out: its row, column, house and the 8 cells around it. */
function shadow(n: number, houses: number[], i: number): number[] {
  const r = Math.floor(i / n), c = i % n;
  const out: number[] = [];
  for (let j = 0; j < n * n; j++) {
    if (j === i) continue;
    const rr = Math.floor(j / n), cc = j % n;
    if (rr === r || cc === c || houses[j] === houses[i] || (Math.abs(rr - r) <= 1 && Math.abs(cc - c) <= 1)) out.push(j);
  }
  return out;
}

function randomSolution(rng: Rng, n: number): number[] {
  const cols: number[] = [];
  const place = (row: number): boolean => {
    if (row === n) return true;
    for (const c of shuffle(rng, Array.from({ length: n }, (_, i) => i))) {
      if (cols.includes(c) || (row > 0 && Math.abs(cols[row - 1]! - c) < 2)) continue;
      cols[row] = c;
      if (place(row + 1)) return true;
    }
    cols.length = row;
    return false;
  };
  place(0);
  return cols;
}

function growHouses(rng: Rng, n: number, solution: number[]): number[] {
  const g: number[] = Array(n * n).fill(-1);
  const sizes = Array(n).fill(1);
  solution.forEach((c, r) => { g[r * n + c] = r; });
  let left = n * n - n;
  let stuck = 0;
  while (left > 0 && stuck < 10_000) {
    // Prefer the smaller of two random houses, so houses stay balanced.
    const a = randInt(rng, 0, n - 1), b = randInt(rng, 0, n - 1);
    const h = sizes[a] <= sizes[b] ? a : b;
    const frontier: number[] = [];
    g.forEach((v, i) => {
      if (v !== h) return;
      const r = Math.floor(i / n), c = i % n;
      for (const [dr, dc] of SIDES) {
        const rr = r + dr, cc = c + dc;
        if (rr >= 0 && rr < n && cc >= 0 && cc < n && g[rr * n + cc] === -1) frontier.push(rr * n + cc);
      }
    });
    if (frontier.length === 0) { stuck++; continue; }
    g[frontier[randInt(rng, 0, frontier.length - 1)]!] = h;
    sizes[h]++;
    left--;
  }
  return g;
}

function connected(n: number, g: number[], h: number): boolean {
  const cells = g.flatMap((v, i) => (v === h ? [i] : []));
  if (cells.length === 0) return false;
  const seen = new Set([cells[0]!]);
  const stack = [cells[0]!];
  while (stack.length) {
    const i = stack.pop()!;
    const r = Math.floor(i / n), c = i % n;
    for (const [dr, dc] of SIDES) {
      const rr = r + dr, cc = c + dc, j = rr * n + cc;
      if (rr >= 0 && rr < n && cc >= 0 && cc < n && g[j] === h && !seen.has(j)) { seen.add(j); stack.push(j); }
    }
  }
  return seen.size === cells.length;
}

/** All solutions (column per row), up to `limit`. */
export function solutions(n: number, houses: number[], limit = 2): number[][] {
  const out: number[][] = [];
  const colUsed = Array(n).fill(false), houseUsed = Array(n).fill(false), cols: number[] = [];
  const go = (row: number) => {
    if (out.length >= limit) return;
    if (row === n) { out.push([...cols]); return; }
    for (let c = 0; c < n; c++) {
      const h = houses[row * n + c]!;
      if (colUsed[c] || houseUsed[h] || (row > 0 && Math.abs(cols[row - 1]! - c) < 2)) continue;
      colUsed[c] = houseUsed[h] = true; cols[row] = c;
      go(row + 1);
      colUsed[c] = houseUsed[h] = false;
    }
  };
  go(0);
  return out;
}

export function countSolutions(n: number, houses: number[], limit = 2): number {
  return solutions(n, houses, limit).length;
}

/**
 * The next logic step from what is known (`brain` placed, `out` ruled out), or null.
 * Steps never guess: `taken`, then `last`, then `confined`, then `blocks` (spec §3).
 */
export function nextStep(n: number, houses: number[], brain: boolean[], out: boolean[]): LogicStep | null {
  const cand = (i: number) => !brain[i] && !out[i];
  const u = units(n, houses);

  for (let i = 0; i < n * n; i++) {
    if (!brain[i]) continue;
    const cells = shadow(n, houses, i).filter(cand);
    if (cells.length) return { kind: 'rule-out', cells, reason: 'taken', unit: [i], because: [i] };
  }

  const open = (cells: number[]) => !cells.some((i) => brain[i]);
  const groups: [StepReason, number[][]][] = [['lastRow', u.rows], ['lastCol', u.cols], ['lastHouse', u.houses]];
  for (const [reason, list] of groups) {
    for (const cells of list) {
      if (!open(cells)) continue;
      const c = cells.filter(cand);
      if (c.length === 1) return { kind: 'place', cells: c, reason, unit: cells, because: [] };
    }
  }

  const row = (i: number) => Math.floor(i / n), col = (i: number) => i % n;
  for (const cells of u.houses) {
    if (!open(cells)) continue;
    const c = cells.filter(cand);
    if (c.length === 0) continue;
    for (const [reason, line, lines] of [['confinedRow', row, u.rows], ['confinedCol', col, u.cols]] as const) {
      if (c.every((i) => line(i) === line(c[0]!))) {
        const rest = lines[line(c[0]!)]!.filter((i) => cand(i) && houses[i] !== houses[c[0]!]);
        if (rest.length) return { kind: 'rule-out', cells: rest, reason, unit: cells, because: c };
      }
    }
  }
  for (const lines of [u.rows, u.cols]) {
    for (const cells of lines) {
      if (!open(cells)) continue;
      const c = cells.filter(cand);
      if (c.length === 0 || !c.every((i) => houses[i] === houses[c[0]!])) continue;
      const rest = u.houses[houses[c[0]!]!]!.filter((i) => cand(i) && !cells.includes(i));
      if (rest.length) return { kind: 'rule-out', cells: rest, reason: 'confinedHouse', unit: cells, because: c };
    }
  }

  const all = [...u.rows, ...u.cols, ...u.houses];
  for (let i = 0; i < n * n; i++) {
    if (!cand(i)) continue;
    const gone = new Set([i, ...shadow(n, houses, i)]);
    for (const cells of all) {
      if (cells.includes(i) || !open(cells)) continue;
      const free = cells.filter(cand);
      if (free.every((j) => gone.has(j))) return { kind: 'rule-out', cells: [i], reason: 'blocks', unit: cells, because: free };
    }
  }
  return null;
}

/** What a puzzle's logic needs: how many `confined` and `blocks` steps the engine takes (D-051). */
export interface HoodDifficulty { confined: number; blocks: number }

/**
 * How hard a puzzle is, by the steps the engine needs (it always tries the easiest step first),
 * or null when logic alone cannot finish it.
 */
export function difficulty(n: number, houses: number[]): HoodDifficulty | null {
  const brain = Array(n * n).fill(false), out = Array(n * n).fill(false);
  const d: HoodDifficulty = { confined: 0, blocks: 0 };
  for (;;) {
    const step = nextStep(n, houses, brain, out);
    if (!step) return brain.filter(Boolean).length === n ? d : null;
    if (step.reason === 'blocks') d.blocks++;
    else if (step.reason.startsWith('confined')) d.confined++;
    for (const c of step.cells) (step.kind === 'place' ? brain : out)[c] = true;
  }
}

/** True when the engine alone (no guessing) finds the whole solution. */
export function logicSolves(n: number, houses: number[]): boolean {
  return difficulty(n, houses) !== null;
}

/**
 * Difficulty grades (D-051). `easy`: only "one spot left" (`last`) after the obvious rule-outs;
 * `gentle`: also `confined`, never `blocks`; `medium`: at most 2 `blocks`; `hard`: at least 1 `blocks`;
 * `oneBlock`: exactly one `blocks` step (the learning puzzle that teaches it).
 */
export type HoodGrade = 'easy' | 'gentle' | 'medium' | 'hard' | 'oneBlock';
type Range = readonly [min: number, max: number];
export const GRADES: Record<HoodGrade, { confined: Range; blocks: Range }> = {
  easy: { confined: [0, 0], blocks: [0, 0] },
  gentle: { confined: [1, Infinity], blocks: [0, 0] },
  medium: { confined: [0, Infinity], blocks: [0, 2] },
  hard: { confined: [0, Infinity], blocks: [1, Infinity] },
  oneBlock: { confined: [0, Infinity], blocks: [1, 1] },
};

/** How far a difficulty is outside a grade; 0 means it fits. */
function miss(d: HoodDifficulty, grade: HoodGrade): number {
  const g = GRADES[grade];
  const off = (v: number, [lo, hi]: Range) => (v < lo ? lo - v : v > hi ? v - hi : 0);
  // A `blocks` step is the hard one, so missing on it counts more.
  return off(d.confined, g.confined) + 3 * off(d.blocks, g.blocks);
}

export function fitsGrade(d: HoodDifficulty, grade: HoodGrade): boolean {
  return miss(d, grade) === 0;
}

/** Puzzles tried for a grade before taking the closest one, so a phone never waits long. */
const GRADE_TRIES = 400;

/**
 * A puzzle with exactly one solution that logic alone can find (spec §3), of the given grade (D-051).
 * Without a grade any such puzzle is fine. If no puzzle fits within `GRADE_TRIES`, the closest one is used.
 */
export function generateHood(rng: Rng, n: number, grade?: HoodGrade): HoodPuzzle {
  let best: { puzzle: HoodPuzzle; miss: number } | null = null;
  for (let tries = 0; ; ) {
    const solution = randomSolution(rng, n);
    const fixed = new Set(solution.map((c, r) => r * n + c));
    const houses = growHouses(rng, n, solution);
    for (let step = 0; step < 80; step++) {
      const found = solutions(n, houses);
      if (found.length === 1) {
        const d = difficulty(n, houses);
        if (!d) break;
        const puzzle = { size: n, houses, solution };
        const m = grade ? miss(d, grade) : 0;
        if (m === 0) return puzzle;
        if (!best || m < best.miss) best = { puzzle, miss: m };
        if (++tries >= GRADE_TRIES) return best.puzzle;
        break;
      }
      // Break the other solution: move one of its cells into a neighbouring house.
      const other = found.find((s) => s.some((c, r) => c !== solution[r]))!;
      let moved = false;
      for (const i of shuffle(rng, other.map((c, r) => r * n + c).filter((i) => !fixed.has(i)))) {
        const r = Math.floor(i / n), c = i % n, from = houses[i]!;
        const near = SIDES.map(([dr, dc]) => [r + dr, c + dc] as const)
          .filter(([rr, cc]) => rr >= 0 && rr < n && cc >= 0 && cc < n)
          .map(([rr, cc]) => houses[rr * n + cc]!)
          .filter((h) => h !== from);
        for (const h of shuffle(rng, near)) {
          houses[i] = h;
          if (connected(n, houses, from)) { moved = true; break; }
          houses[i] = from;
        }
        if (moved) break;
      }
      if (!moved) break;
    }
  }
}

/** Cells whose brain breaks a rule: same row, column or house as another brain, or touching one. */
export function conflicts(p: HoodPuzzle, board: Cell[]): Set<number> {
  const n = p.size;
  const brains = board.flatMap((v, i) => (v === BRAIN ? [i] : []));
  const bad = new Set<number>();
  for (let a = 0; a < brains.length; a++) {
    for (let b = a + 1; b < brains.length; b++) {
      const i = brains[a]!, j = brains[b]!;
      const ri = Math.floor(i / n), ci = i % n, rj = Math.floor(j / n), cj = j % n;
      if (ri === rj || ci === cj || p.houses[i] === p.houses[j] || (Math.abs(ri - rj) <= 1 && Math.abs(ci - cj) <= 1)) {
        bad.add(i); bad.add(j);
      }
    }
  }
  return bad;
}

export function isSolved(p: HoodPuzzle, board: Cell[]): boolean {
  const n = p.size;
  for (let i = 0; i < n * n; i++) {
    const want = p.solution[Math.floor(i / n)] === i % n;
    if ((board[i] === BRAIN) !== want) return false;
  }
  return true;
}

/** One helpful thing to say: a mistake first, then the next logic step (obvious "taken" cells are skipped). */
export function hint(p: HoodPuzzle, board: Cell[]): Hint | null {
  if (isSolved(p, board)) return null;
  const n = p.size;
  const isSol = (i: number) => p.solution[Math.floor(i / n)] === i % n;
  for (let i = 0; i < n * n; i++) if (board[i] === BRAIN && !isSol(i)) return { kind: 'wrongBrain', cell: i };
  for (let i = 0; i < n * n; i++) if (board[i] === DOT && isSol(i)) return { kind: 'wrongDot', cell: i };
  const brain = board.map((v) => v === BRAIN), out = board.map((v) => v === DOT);
  for (;;) {
    const step = nextStep(n, p.houses, brain, out);
    if (!step) return null;
    if (step.reason !== 'taken') return { kind: 'step', step };
    for (const c of step.cells) out[c] = true;
  }
}

export function stars(size: number, seconds: number, hints: number): 1 | 2 | 3 {
  if (hints > 0) return 1;
  return seconds <= (PAR_SECONDS[size] ?? 120) ? 3 : 2;
}
