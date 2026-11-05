import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const root = mkdtempSync(join(tmpdir(), 'mkhayakh-brand-'));
afterAll(() => rmSync(root, { recursive: true, force: true }));

test('brand exports preserve masters, sizes, opaque store pixels and reproducibility', () => {
  const outputs = [join(root, 'one'), join(root, 'two')];
  for (const output of outputs) execFileSync(process.execPath, [resolve('scripts/export-brand-assets.mjs'), output]);
  const pngs: [string, number, number][] = [
    ...[16, 32, 64, 128, 180, 256, 512, 1024].map((n): [string, number, number] => [`logo/png/app-icon-${n}.png`, n, n]),
    ...[256, 512, 1024].map((n): [string, number, number] => [`logo/png/glyph-mono-${n}.png`, n, Math.round(n * 110 / 120)]),
    ['logo/app-icon-1024-store.png', 1024, 1024],
    ['logo/favicon/favicon-32.png', 32, 32],
    ['logo/favicon/apple-touch-icon-180.png', 180, 180],
    ['google-play/icon-512.png', 512, 512],
  ];
  for (const [file, width, height] of pngs) {
    const png = readFileSync(join(outputs[0]!, file));
    expect(png.subarray(0, 8)).toEqual(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([width, height]);
  }
  for (const file of [...pngs.map(([f]) => f), 'logo/svg/app-icon.svg', 'logo/svg/glyph-mono.svg', 'logo/favicon/favicon.ico']) {
    expect(readFileSync(join(outputs[0]!, file))).toEqual(readFileSync(join(outputs[1]!, file)));
  }
  for (const name of ['app-icon', 'glyph-mono']) {
    expect(readFileSync(join(outputs[0]!, `logo/svg/${name}.svg`))).toEqual(readFileSync(`identity/logo/${name}.svg`));
  }
  expect(readFileSync(join(outputs[0]!, 'logo/app-icon-1024-store.png'))[25]).toBe(2);
  const ico = readFileSync(join(outputs[0]!, 'logo/favicon/favicon.ico'));
  expect([ico.readUInt16LE(2), ico.readUInt16LE(4), ico[6], ico[7]]).toEqual([1, 1, 32, 32]);
  expect(ico.subarray(ico.readUInt32LE(18))).toEqual(readFileSync(join(outputs[0]!, 'logo/favicon/favicon-32.png')));
}, 20000);

test('the app uses the master-derived store icon', () => {
  const config = JSON.parse(readFileSync('app.json', 'utf8'));
  expect(config.expo.icon).toBe('./store/logo/app-icon-1024-store.png');
});
