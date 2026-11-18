import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const originals = 'design/mockups/v3/art';
const destination = 'assets/ui';
const scenes = ['day', 'tired', 'night', 'yogurt'];
const stickers = ['tea', 'gym', 'phone', 'mechmoum', 'hourglass', 'apps', 'bell', 'lock', 'medal'];

mkdirSync(new URL(`../${destination}/`, import.meta.url), { recursive: true });

for (const scale of [1, 2, 3]) {
  const density = scale === 1 ? '' : `@${scale}x`;
  for (const name of scenes) {
    const width = 390 * scale;
    execFileSync('cwebp', [
      '-quiet', '-q', '85', '-resize', String(width), String(width * 1.5),
      `${originals}/scene-${name}.png`, '-o', `${destination}/scene-${name}${density}.webp`,
    ], { cwd: root, stdio: 'inherit' });
  }
  for (const name of stickers) {
    const size = 52 * scale;
    execFileSync('ffmpeg', [
      '-loglevel', 'error', '-y', '-i', `${originals}/icon-${name}.png`,
      '-vf', `scale=${size}:${size}:flags=lanczos`, '-frames:v', '1', '-threads', '1', '-pix_fmt', 'rgba',
      `${destination}/icon-${name}${density}.png`,
    ], { cwd: root, stdio: 'inherit' });
  }
}
