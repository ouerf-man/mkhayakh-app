import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const root = mkdtempSync(join(tmpdir(), 'mkhayakh-android-icons-'));
afterAll(() => rmSync(root, { recursive: true, force: true }));

const files: [string, number][] = [
  ['assets/android-icon-foreground.png', 1024],
  ['assets/android-icon-background.png', 1024],
  ['assets/android-icon-monochrome.png', 1024],
  ['modules/usage-android/android/src/main/res/drawable-nodpi/mk_notify.png', 96],
];

test('Android icons are exported from identity/logo and the committed files match the export', () => {
  execFileSync(process.execPath, [resolve('scripts/export-android-icons.mjs'), root]);
  for (const [file, size] of files) {
    const png = readFileSync(join(root, file));
    expect(png.subarray(0, 8)).toEqual(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([size, size]);
    expect(png[25]).toBe(6); // RGBA: launcher layers and the status-bar glyph need transparency
    expect(png).toEqual(readFileSync(file));
  }
});
