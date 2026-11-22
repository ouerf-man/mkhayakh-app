import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';

let root: string;
const writePngHeader = (file: string, w: number, h: number, type = 2) => {
  const bytes = Buffer.alloc(33);
  Buffer.from('89504e470d0a1a0a0000000d49484452', 'hex').copy(bytes);
  bytes.writeUInt32BE(w, 16); bytes.writeUInt32BE(h, 20); bytes[24] = 8; bytes[25] = type;
  mkdirSync(dirname(join(root, file)), { recursive: true }); writeFileSync(join(root, file), bytes);
};
const run = () => spawnSync(process.execPath, ['--input-type=module', '-e', `import { checkStoreImages } from ${JSON.stringify('file://' + resolve('scripts/check-store.mjs'))};const issues=await checkStoreImages(process.argv[1]);console.log(issues.join('\\n'));process.exitCode=issues.length?1:0;`, root], { encoding: 'utf8' });
beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'mkhayakh-images-'));
  for (const lang of ['ar', 'fr', 'en']) {
    for (let n = 1; n <= 5; n++) writePngHeader(`app-store/${lang}/screenshots/0${n}.png`, 1320, 2868);
    for (let n = 1; n <= 6; n++) writePngHeader(`google-play/${lang}/screenshots/0${n}.png`, 1080, 2160);
    writePngHeader(`social/post-1080x1350-${lang}.png`, 1080, 1350);
    writePngHeader(`social/story-1080x1920-${lang}.png`, 1080, 1920);
    writePngHeader(`web/og-image-1200x630-${lang}.png`, 1200, 630);
  }
  writePngHeader('google-play/feature-graphic-1024x500.png', 1024, 500);
});
afterEach(() => rmSync(root, { recursive: true, force: true }));
test('accepts every expected image at its exact dimensions', () => expect(run().status).toBe(0));
test('rejects a missing language screenshot with its filename', () => {
  rmSync(join(root, 'app-store/fr/screenshots/03.png'));
  expect(run().stdout).toMatch(/fr\/screenshots\/03.png.*missing/);
});
test('rejects wrong dimensions and alpha screenshots', () => {
  writePngHeader('app-store/en/screenshots/01.png', 1320, 2868, 6);
  writePngHeader('social/post-1080x1350-ar.png', 1080, 1920);
  expect(run().stdout).toMatch(/en\/screenshots\/01.png.*RGB/);
  expect(run().stdout).toMatch(/post-1080x1350-ar.png.*1080.*1350/);
});
test('rejects malformed non-PNG bytes', () => {
  writeFileSync(join(root, 'google-play/feature-graphic-1024x500.png'), 'not a png');
  expect(run().stdout).toMatch(/feature-graphic.*PNG/);
});
test('requires six 1080 × 2160 RGB Play screenshots per language', () => {
  rmSync(join(root, 'google-play/en/screenshots/06.png'));
  writePngHeader('google-play/ar/screenshots/02.png', 1320, 2868);
  writePngHeader('google-play/fr/screenshots/03.png', 1080, 2160, 6);
  const out = run().stdout;
  expect(out).toMatch(/google-play\/en\/screenshots\/06.png.*missing/);
  expect(out).toMatch(/google-play\/ar\/screenshots\/02.png.*1080 × 2160/);
  expect(out).toMatch(/google-play\/fr\/screenshots\/03.png.*RGB/);
});
