import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';

let root: string;
const write = (file: string, text: string) => { mkdirSync(dirname(join(root, file)), { recursive: true }); writeFileSync(join(root, file), text); };
const run = () => spawnSync(process.execPath, [resolve('scripts/check-site.mjs'), root], { encoding: 'utf8' });
beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'mkhayakh-site-'));
  write('style.css', 'body { margin: 0; }');
  for (const lang of ['ar', 'fr', 'en']) for (const page of ['', 'privacy', 'support']) {
    const parts = [lang === 'ar' ? '' : lang, page].filter(Boolean);
    write([...parts, 'index.html'].join('/'), `<html lang="${lang}" dir="${lang === 'ar' ? 'rtl' : 'ltr'}"><head><link rel="stylesheet" href="${'../'.repeat(parts.length)}style.css"></head><body><a href="https://instagram.com/ouerfelli_raed">Contact</a></body></html>`);
  }
});
afterEach(() => rmSync(root, { recursive: true, force: true }));

test('accepts nine localized pages with local resources and external contact links', () => {
  const result = run();
  expect(result.stderr).toBe('');
  expect(result.status).toBe(0);
});

test.each([
  ['wrong direction', 'fr/index.html', '<html lang="fr" dir="rtl">', /lang.*dir/],
  ['external script', 'index.html', '<html lang="ar" dir="rtl"><script src="https://example.test/x.js"></script>', /script/],
  ['tracker', 'en/privacy/index.html', '<html lang="en" dir="ltr">gtag(', /tracking/],
  ['donation on support', 'fr/support/index.html', '<html lang="fr" dir="ltr"><a href="https://ba9chich.test">Support</a>', /ba9chich/i],
  ['missing resource', 'index.html', '<html lang="ar" dir="rtl"><img src="missing.png">', /missing.png/],
  ['remote image', 'index.html', '<html lang="ar" dir="rtl"><img src="https://example.test/pixel.png">', /external resource/],
  ['web copy punctuation', 'index.html', '<html lang="ar" dir="rtl">' + String.fromCodePoint(0x2014), /em dash/],
] as const)('rejects %s with the offending page and reason', (_, file, html, reason) => {
  write(file, html);
  const result = run();
  expect(result.status).toBe(1);
  expect(result.stderr).toContain(file);
  expect(result.stderr).toMatch(reason);
});

test('allows an explicit mailto contact without fetching it as an asset', () => {
  write('en/support/index.html', '<html lang="en" dir="ltr"><a href="mailto:contact@ouerfelli-raed.com">Email</a>');
  expect(run().status).toBe(0);
});

test('reports a missing page', () => {
  rmSync(join(root, 'en/support/index.html'));
  expect(run().stderr).toMatch(/en\/support\/index.html.*missing/);
});

test('checks local CSS font URLs too', () => {
  write('style.css', '@font-face { src: url("assets/missing.ttf"); }');
  expect(run().stderr).toMatch(/style.css.*assets\/missing.ttf/);
});

test('the real site passes the same checks', () => {
  const result = spawnSync(process.execPath, [resolve('scripts/check-site.mjs')], { encoding: 'utf8' });
  expect(result.stderr).toBe('');
  expect(result.status).toBe(0);
});
