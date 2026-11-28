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

// Each try costs a fixed n² + n solver checks, so tries is the work. Observed: 1 try for every seed.
test('8×8 generation stays cheap: at most 3 tries per seed (20 seeds, no clock)', () => {
  for (let s = 1; s <= 20; s++) {
    const stats = { tries: 0 };
    generateTea(createRng(s * 104729), 8, 'medium', stats);
    expect(stats.tries).toBeGreaterThanOrEqual(1);
    expect(stats.tries).toBeLessThanOrEqual(3);
  }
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
  expect(step!.because.every((j) => board[j] !== EMPTY)).toBe(true);
  expect(step!.because.every((j) => step!.unit.includes(j))).toBe(true);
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
