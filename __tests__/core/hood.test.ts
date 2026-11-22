import { createRng } from '@/src/core/games/rng';
import {
  BRAIN, DOT, EMPTY, GRADES, conflicts, countSolutions, difficulty, fitsGrade, generateHood, hint, isSolved, logicSolves,
  nextStep, stars, type Cell, type HoodGrade, type HoodPuzzle,
} from '@/src/core/games/hood';

const SIZES = [5, 6, 7, 8] as const;

function housesConnected(p: HoodPuzzle): boolean {
  const n = p.size;
  for (let h = 0; h < n; h++) {
    const cells = p.houses.flatMap((v, i) => (v === h ? [i] : []));
    if (cells.length === 0) return false;
    const seen = new Set([cells[0]!]);
    const stack = [cells[0]!];
    while (stack.length) {
      const i = stack.pop()!;
      const r = Math.floor(i / n), c = i % n;
      for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
        const rr = r + dr, cc = c + dc, j = rr * n + cc;
        if (rr >= 0 && rr < n && cc >= 0 && cc < n && p.houses[j] === h && !seen.has(j)) { seen.add(j); stack.push(j); }
      }
    }
    if (seen.size !== cells.length) return false;
  }
  return true;
}

const solvedBoard = (p: HoodPuzzle): Cell[] => {
  const b: Cell[] = Array(p.size * p.size).fill(EMPTY);
  p.solution.forEach((c, r) => { b[r * p.size + c] = BRAIN; });
  return b;
};

describe('generateHood', () => {
  test('same seed → same puzzle', () => {
    expect(generateHood(createRng(99), 6)).toEqual(generateHood(createRng(99), 6));
  });

  test.each(SIZES)('%i×%i: valid solution, one per house, connected houses, unique, solvable by logic', (n) => {
    for (let seed = 1; seed <= 25; seed++) {
      const p = generateHood(createRng(seed * 7919 + n), n);
      expect(p.size).toBe(n);
      expect(p.houses).toHaveLength(n * n);
      expect(new Set(p.solution).size).toBe(n);
      for (let r = 1; r < n; r++) expect(Math.abs(p.solution[r]! - p.solution[r - 1]!)).toBeGreaterThan(1);
      expect(new Set(p.solution.map((c, r) => p.houses[r * n + c])).size).toBe(n);
      expect(housesConnected(p)).toBe(true);
      expect(countSolutions(p.size, p.houses)).toBe(1);
      expect(logicSolves(p.size, p.houses)).toBe(true);
    }
  });
});

describe('difficulty grades (D-051)', () => {
  test('difficulty counts the confined and blocks steps the engine needs', () => {
    // 4×4 is too small for brains that never touch, so use a crafted 5×5: one house per row.
    const rows = Array.from({ length: 25 }, (_, i) => Math.floor(i / 5));
    expect(countSolutions(5, rows)).toBeGreaterThan(1);
    expect(difficulty(5, rows)).toBeNull(); // several solutions: logic gets stuck
    for (let seed = 1; seed <= 20; seed++) {
      const p = generateHood(createRng(seed), 6);
      const d = difficulty(p.size, p.houses)!;
      expect(d.confined).toBeGreaterThanOrEqual(0);
      expect(d.blocks).toBeGreaterThanOrEqual(0);
    }
  });

  test('grades: easy needs neither, gentle needs confined only, medium ≤ 2 blocks, hard ≥ 1 blocks', () => {
    expect(fitsGrade({ confined: 0, blocks: 0 }, 'easy')).toBe(true);
    expect(fitsGrade({ confined: 1, blocks: 0 }, 'easy')).toBe(false);
    expect(fitsGrade({ confined: 1, blocks: 0 }, 'gentle')).toBe(true);
    expect(fitsGrade({ confined: 0, blocks: 0 }, 'gentle')).toBe(false);
    expect(fitsGrade({ confined: 2, blocks: 1 }, 'gentle')).toBe(false);
    expect(fitsGrade({ confined: 5, blocks: 2 }, 'medium')).toBe(true);
    expect(fitsGrade({ confined: 0, blocks: 3 }, 'medium')).toBe(false);
    expect(fitsGrade({ confined: 0, blocks: 0 }, 'hard')).toBe(false);
    expect(fitsGrade({ confined: 0, blocks: 9 }, 'hard')).toBe(true);
    expect(fitsGrade({ confined: 3, blocks: 1 }, 'oneBlock')).toBe(true);
    expect(fitsGrade({ confined: 3, blocks: 2 }, 'oneBlock')).toBe(false);
  });

  const cases: [number, HoodGrade][] = [
    [5, 'easy'], [5, 'gentle'], [6, 'gentle'], [6, 'oneBlock'], [6, 'medium'], [7, 'medium'], [7, 'hard'], [8, 'medium'],
  ];
  test.each(cases)('%i×%i %s puzzles fit their grade and stay unique and solvable', (n, grade) => {
    for (let seed = 1; seed <= 12; seed++) {
      const p = generateHood(createRng(seed * 104_729 + n), n, grade);
      expect(countSolutions(p.size, p.houses)).toBe(1);
      expect(fitsGrade(difficulty(p.size, p.houses)!, grade)).toBe(true);
    }
  });

  test('a grade is deterministic for a seed', () => {
    expect(generateHood(createRng(42), 6, 'gentle')).toEqual(generateHood(createRng(42), 6, 'gentle'));
  });

  test('every grade is listed', () => {
    expect(Object.keys(GRADES).sort()).toEqual(['easy', 'gentle', 'hard', 'medium', 'oneBlock']);
  });
});

describe('board checks', () => {
  const p = generateHood(createRng(5), 6);
  const n = p.size;

  test('the solution is solved and has no conflicts', () => {
    const b = solvedBoard(p);
    expect(isSolved(p, b)).toBe(true);
    expect(conflicts(p, b).size).toBe(0);
  });

  test('dots do not matter for solving; a missing brain does', () => {
    const b = solvedBoard(p).map((v) => (v === EMPTY ? DOT : v)) as Cell[];
    expect(isSolved(p, b)).toBe(true);
    b[p.solution[0]!] = EMPTY;
    expect(isSolved(p, b)).toBe(false);
  });

  test('two brains in a row, column, house or touching conflict', () => {
    const row: Cell[] = Array(n * n).fill(EMPTY); row[0] = BRAIN; row[3] = BRAIN;
    expect([...conflicts(p, row)].sort()).toEqual([0, 3]);
    const col: Cell[] = Array(n * n).fill(EMPTY); col[1] = BRAIN; col[4 * n + 1] = BRAIN;
    expect([...conflicts(p, col)].sort((a, b) => a - b)).toEqual([1, 4 * n + 1]);
    const touch: Cell[] = Array(n * n).fill(EMPTY); touch[0] = BRAIN; touch[n + 1] = BRAIN;
    expect(conflicts(p, touch).size).toBe(2);
    const far: Cell[] = Array(n * n).fill(EMPTY); far[0] = BRAIN; far[2 * n + 2] = BRAIN;
    const sameHouse = p.houses[0] === p.houses[2 * n + 2];
    expect(conflicts(p, far).size).toBe(sameHouse ? 2 : 0);
  });
});

describe('logic engine and hints', () => {
  const p = generateHood(createRng(11), 6);
  const n = p.size;

  test('a placed brain first rules out its row, column, house and neighbours', () => {
    const brain = Array(n * n).fill(false); const out = Array(n * n).fill(false);
    const at = p.solution[2]! + 2 * n;
    brain[at] = true;
    const step = nextStep(n, p.houses, brain, out)!;
    expect(step.kind).toBe('rule-out');
    expect(step.reason).toBe('taken');
    expect(step.cells).toContain(2 * n + (p.solution[2] === 0 ? 1 : 0)); // same row
    expect(step.cells).toContain(at + n); // same column, just below
    expect(step.cells).not.toContain(at);
  });

  test('steps never rule out or place against the solution', () => {
    const brain = Array(n * n).fill(false); const out = Array(n * n).fill(false);
    const sol = new Set(p.solution.map((c, r) => r * n + c));
    for (let guard = 0; guard < 200; guard++) {
      const step = nextStep(n, p.houses, brain, out);
      if (!step) break;
      for (const c of step.cells) {
        if (step.kind === 'place') { expect(sol.has(c)).toBe(true); brain[c] = true; } else { expect(sol.has(c)).toBe(false); out[c] = true; }
      }
    }
    expect(brain.filter(Boolean)).toHaveLength(n);
  });

  test('every step says which cells prove it (shown in blue)', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const q = generateHood(createRng(seed * 31 + 7), 6);
      const m = q.size;
      const brain = Array(m * m).fill(false); const out = Array(m * m).fill(false);
      for (;;) {
        const step = nextStep(m, q.houses, brain, out);
        if (!step) break;
        const free = (i: number) => !brain[i] && !out[i];
        if (step.reason === 'taken') expect(step.because.every((i) => brain[i])).toBe(true);
        if (step.reason.startsWith('last')) expect(step.because).toEqual([]);
        if (step.reason.startsWith('confined') || step.reason === 'blocks') {
          expect(step.because.length).toBeGreaterThan(0);
          expect(step.because.every(free)).toBe(true);
          expect(step.because.some((i) => step.cells.includes(i))).toBe(false);
        }
        if (step.reason === 'confinedRow') expect(new Set(step.because.map((i) => Math.floor(i / m))).size).toBe(1);
        if (step.reason === 'confinedCol') expect(new Set(step.because.map((i) => i % m)).size).toBe(1);
        if (step.reason === 'confinedHouse') expect(new Set(step.because.map((i) => q.houses[i])).size).toBe(1);
        for (const c of step.cells) (step.kind === 'place' ? brain : out)[c] = true;
      }
    }
  });

  test('hint points at a wrong brain first', () => {
    const b: Cell[] = Array(n * n).fill(EMPTY);
    const wrong = p.solution[0] === 0 ? 1 : 0;
    b[wrong] = BRAIN;
    expect(hint(p, b)).toEqual({ kind: 'wrongBrain', cell: wrong });
  });

  test('hint points at a dot on a solution cell', () => {
    const b: Cell[] = Array(n * n).fill(EMPTY);
    b[n + p.solution[1]!] = DOT;
    expect(hint(p, b)).toEqual({ kind: 'wrongDot', cell: n + p.solution[1]! });
  });

  test('on a clean board the hint is a real step past the obvious "taken" cells', () => {
    const b: Cell[] = Array(n * n).fill(EMPTY);
    b[p.solution[0]!] = BRAIN;
    const h = hint(p, b);
    expect(h?.kind).toBe('step');
    if (h?.kind === 'step') expect(h.step.reason).not.toBe('taken');
  });

  test('no hint once solved', () => {
    expect(hint(p, solvedBoard(p))).toBeNull();
  });
});

describe('stars', () => {
  test('1 with hints, 2 without, 3 without and within par', () => {
    expect(stars(6, 30, 1)).toBe(1);
    expect(stars(6, 200, 0)).toBe(2);
    expect(stars(6, 90, 0)).toBe(3);
    expect(stars(5, 61, 0)).toBe(2);
    expect(stars(8, 240, 0)).toBe(3);
  });
});
