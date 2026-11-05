import { ar } from '@/src/core/copy/ar-TN';
import { FACT_SOURCES } from '@/src/core/facts';

test('one source per fact, every url is https', () => {
  expect(FACT_SOURCES).toHaveLength(ar.facts.length);
  for (const s of FACT_SOURCES) expect(s.url).toMatch(/^https:\/\//);
});
