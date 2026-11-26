import { Buffer } from 'node:buffer';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { deflateSync } from 'node:zlib';
import { Resvg } from '@resvg/resvg-js';

const crcTable = Array.from({ length: 256 }, (_, n) => {
  for (let i = 0; i < 8; i++) n = (n & 1) ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
  return n >>> 0;
});
function chunk(type, data) {
  const content = Buffer.concat([Buffer.from(type), data]);
  let crc = 0xffffffff;
  for (const byte of content) crc = crcTable[(crc ^ byte) & 255] ^ (crc >>> 8);
  const out = Buffer.alloc(data.length + 12);
  out.writeUInt32BE(data.length, 0);
  content.copy(out, 4);
  out.writeUInt32BE((crc ^ 0xffffffff) >>> 0, out.length - 4);
  return out;
}

/** RGB PNG, without an alpha channel. Render onto an opaque background first. */
export function encodeRgbPng({ width, height, pixels }) {
  const rows = Buffer.alloc((width * 3 + 1) * height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const from = (y * width + x) * 4;
      if (pixels[from + 3] !== 255) throw new Error('Render on an opaque background before RGB export.');
      const to = y * (width * 3 + 1) + 1 + x * 3;
      rows[to] = pixels[from]; rows[to + 1] = pixels[from + 1]; rows[to + 2] = pixels[from + 2];
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0); ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; ihdr[9] = 2;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr), chunk('IDAT', deflateSync(rows)), chunk('IEND', Buffer.alloc(0)),
  ]);
}

function ico(png) {
  const header = Buffer.alloc(22);
  header.writeUInt16LE(1, 2); header.writeUInt16LE(1, 4);
  header[6] = 32; header[7] = 32;
  header.writeUInt16LE(1, 10); header.writeUInt16LE(32, 12);
  header.writeUInt32LE(png.length, 14); header.writeUInt32LE(22, 18);
  return Buffer.concat([header, png]);
}

export async function exportBrandAssets(outDir = 'store') {
  const write = async (file, data) => {
    const path = resolve(outDir, file);
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, data);
  };
  const icon = await readFile(new URL('../identity/logo/app-icon.svg', import.meta.url));
  const glyph = await readFile(new URL('../identity/logo/glyph-mono.svg', import.meta.url));
  const render = (svg, size, background) => new Resvg(svg, {
    fitTo: { mode: 'width', value: size }, background, font: { loadSystemFonts: false },
  }).render();
  await write('logo/svg/app-icon.svg', icon);
  await write('logo/svg/glyph-mono.svg', glyph);
  for (const size of [16, 32, 64, 128, 180, 256, 512, 1024]) {
    await write(`logo/png/app-icon-${size}.png`, render(icon, size).asPng());
  }
  for (const size of [256, 512, 1024]) {
    await write(`logo/png/glyph-mono-${size}.png`, render(glyph, size).asPng());
  }
  await write('logo/app-icon-1024-store.png', encodeRgbPng(render(icon, 1024, '#1D5C9E')));
  const small = render(icon, 32).asPng();
  await write('logo/favicon/favicon-32.png', small);
  await write('logo/favicon/favicon.ico', ico(small));
  await write('logo/favicon/apple-touch-icon-180.png', render(icon, 180).asPng());
  await write('google-play/icon-512.png', render(icon, 512).asPng());
  // D-060 opt-in mood icon (iOS alternate icons): same export path as the main store icon.
  for (const mood of ['tired', 'rotting']) {
    const moodIcon = await readFile(new URL(`../identity/logo/app-icon-${mood}.svg`, import.meta.url));
    await write(`logo/svg/app-icon-${mood}.svg`, moodIcon);
    await write(`logo/app-icon-${mood}-1024-store.png`, encodeRgbPng(render(moodIcon, 1024, '#1D5C9E')));
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await exportBrandAssets(process.argv[2] ?? 'store');
}
