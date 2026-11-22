import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

let root: string;
const sections = ['Name', 'Subtitle', 'Promotional text', 'Description', 'Keywords'];
const listing = (overrides: Record<string, string> = {}) => sections.map(h => `## ${h}\n${overrides[h] ?? 'Example'}\n`).join('\n');
const write = (lang: string, body: string) => writeFileSync(join(root, 'app-store', lang, 'listing.md'), body);
const playSections = ['Title', 'Short description', 'Full description'];
const playListing = (overrides: Record<string, string> = {}) => playSections.map(h => `## ${h}\n${overrides[h] ?? 'Example'}\n`).join('\n');
const writePlay = (lang: string, body: string) => writeFileSync(join(root, 'google-play', lang, 'listing.md'), body);
const run = () => spawnSync(process.execPath, [resolve('scripts/check-store.mjs'), root, '--metadata-only'], { encoding: 'utf8' });
beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'mkhayakh-store-'));
  for (const lang of ['ar', 'fr', 'en']) {
    mkdirSync(join(root, 'app-store', lang), { recursive: true });
    write(lang, listing());
    mkdirSync(join(root, 'google-play', lang), { recursive: true });
    writePlay(lang, playListing());
  }
});
afterEach(() => rmSync(root, { recursive: true, force: true }));
test('accepts localized metadata within all limits', () => expect(run().status).toBe(0));
test.each([['Name', 30], ['Subtitle', 30], ['Promotional text', 170], ['Description', 4000], ['Keywords', 100]] as const)('rejects an oversized %s with file and reason', (heading, limit) => {
  write('fr', listing({ [heading]: 'x'.repeat(limit + 1) }));
  const result = run();
  expect(result.status).toBe(1);
  expect(result.stderr).toContain('fr/listing.md');
  expect(result.stderr).toContain(heading);
});
test('counts Unicode code points rather than UTF-16 code units', () => {
  write('en', listing({ Name: String.fromCodePoint(0x1f9e0).repeat(30) }));
  expect(run().status).toBe(0);
});
test('keywords also respect Apple’s UTF-8 byte limit', () => {
  write('fr', listing({ Keywords: 'é'.repeat(51) }));
  expect(run().stderr).toMatch(/Keywords.*100 bytes/);
});
test('reports an absent heading', () => {
  write('ar', '## Name\nExample');
  expect(run().stderr).toMatch(/ar\/listing.md.*Subtitle.*missing/);
});
test('reports empty and duplicate fields', () => {
  write('en', listing({ Name: '' }) + '\n## Keywords\nother');
  expect(run().stderr).toMatch(/Name.*empty/);
  expect(run().stderr).toMatch(/Keywords.*duplicate/);
});
test('reports a missing localized listing', () => {
  rmSync(join(root, 'app-store/en/listing.md'));
  expect(run().stderr).toMatch(/en\/listing.md.*missing/);
});
test.each([['Title', 30], ['Short description', 80], ['Full description', 4000]] as const)('rejects an oversized Play %s', (heading, limit) => {
  writePlay('ar', playListing({ [heading]: 'x'.repeat(limit + 1) }));
  const result = run();
  expect(result.status).toBe(1);
  expect(result.stderr).toContain(`google-play/ar/listing.md: ${heading}: ${limit + 1} characters exceeds ${limit}`);
});
test('reports a missing Play listing', () => {
  rmSync(join(root, 'google-play', 'fr', 'listing.md'));
  expect(run().stderr).toContain('google-play/fr/listing.md: missing listing');
});
test('all three support pages expose the approved email contact', () => {
  for (const prefix of ['', 'fr/', 'en/']) expect(readFileSync(`site/${prefix}support/index.html`, 'utf8')).toContain('mailto:contact@ouerfelli-raed.com');
});
test('repository listing metadata passes', () => {
  const result = spawnSync(process.execPath, [resolve('scripts/check-store.mjs')], { encoding: 'utf8' });
  expect(result.stderr).toBe('');
  expect(result.status).toBe(0);
});
