// Android launcher (adaptive) icon and notification glyph, exported from identity/logo (D-050).
// The marks are never redrawn: the app icon and the one-color glyph are placed and scaled only.
import { Buffer } from 'node:buffer';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Resvg } from '@resvg/resvg-js';

const SIZE = 1024;
// Adaptive icons are 108 dp; launchers mask them to a 72 dp shape and keep a 66 dp safe circle.
// The mark (mascot + jasmine) reaches ~470 px from the center of the 1024 master, so this scale
// keeps it inside the safe circle (radius 0.305 × 1024 ≈ 312 px).
const FOREGROUND_SCALE = 0.64;

const uri = svg => `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
const render = (svg, width) => new Resvg(svg, { fitTo: { mode: 'width', value: width }, font: { loadSystemFonts: false } }).render().asPng();

export async function exportAndroidIcons(root = '.') {
  const write = async (file, data) => {
    const path = resolve(root, file);
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, data);
  };
  const icon = await readFile(new URL('../identity/logo/app-icon.svg', import.meta.url), 'utf8');
  const glyph = await readFile(new URL('../identity/logo/glyph-mono.svg', import.meta.url), 'utf8');
  const sky = '<rect width="1024" height="1024" fill="url(#sky)"/>';
  if (!icon.includes(sky)) throw new Error('identity/logo/app-icon.svg: sky background rect not found');

  // Foreground: the icon without its sky, scaled around the center onto a transparent canvas.
  const mark = icon.replace(sky, '');
  const offset = (SIZE * (1 - FOREGROUND_SCALE)) / 2;
  await write('assets/android-icon-foreground.png', render(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}"><image href="${uri(mark)}" x="${offset}" y="${offset}" width="${SIZE * FOREGROUND_SCALE}" height="${SIZE * FOREGROUND_SCALE}"/></svg>`, SIZE));

  // Background: the same sky gradient, edge to edge.
  const defs = icon.slice(icon.indexOf('<defs>'), icon.indexOf('</defs>') + 7);
  await write('assets/android-icon-background.png', render(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}">${defs}${sky}</svg>`, SIZE));

  // Monochrome (Android 13 themed icons use the alpha only): the glyph inside the safe circle.
  const mono = glyph.replace('<svg ', '<svg color="#000000" ');
  const gw = SIZE * 0.5, gh = gw * 110 / 120;
  await write('assets/android-icon-monochrome.png', render(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}"><image href="${uri(mono)}" x="${(SIZE - gw) / 2}" y="${(SIZE - gh) / 2}" width="${gw}" height="${gh}"/></svg>`, SIZE));

  // Notification small icon: white on transparent, tight crop, strokes a little bolder so the
  // face survives the 24 dp status bar.
  const notify = glyph
    .replace('<svg ', '<svg color="#FFFFFF" ')
    .replace(/viewBox="[^"]+"/, 'viewBox="-52 -56 104 104"')
    .replace('stroke-width="6"', 'stroke-width="8"')
    .replaceAll('stroke-width="4"', 'stroke-width="6"');
  await write('modules/usage-android/android/src/main/res/drawable-nodpi/mk_notify.png', render(notify, 96));
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await exportAndroidIcons(process.argv[2] ?? '.');
  console.log('Android adaptive icon (3 layers) and notification glyph exported.');
}
