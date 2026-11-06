import { ar } from '@/src/core/copy/ar-TN';
import { en } from '@/src/core/copy/en';
import { fr } from '@/src/core/copy/fr';

type Leaf = { path: string; value: unknown };

function leaves(node: unknown, path = ''): Leaf[] {
  if (node !== null && typeof node === 'object') {
    return Object.entries(node).flatMap(([k, v]) => leaves(v, path ? `${path}.${k}` : k));
  }
  return [{ path, value: node }];
}

const placeholders = (s: unknown) => (typeof s === 'string' ? (s.match(/\{\w+\}/g) ?? []).sort() : []);
const base = leaves(ar);

describe.each([['fr', fr], ['en', en]] as const)('%s copy matches darija (D-029)', (_, other) => {
  const mine = new Map(leaves(other).map((l) => [l.path, l.value]));

  test('same key paths and array lengths', () => {
    expect([...mine.keys()].sort()).toEqual(base.map((l) => l.path).sort());
  });

  test('same placeholders in every string', () => {
    for (const { path, value } of base) expect([path, placeholders(mine.get(path))]).toEqual([path, placeholders(value)]);
  });

  test('language names are identical in every file', () => {
    expect(other.languageNames).toEqual(ar.languageNames);
  });
});

test('one finding per fact', () => {
  expect(ar.factFindings).toHaveLength(ar.facts.length);
});

test('five marketing titles per language fit the store composition', () => {
  for (const dictionary of [ar, fr, en]) {
    expect(dictionary.marketing.screenshots).toHaveLength(5);
    for (const title of dictionary.marketing.screenshots) expect([...title].length).toBeLessThanOrEqual(30);
  }
});
