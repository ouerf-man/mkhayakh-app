// Google Play phone screenshots (D-050): real Android emulator captures framed in the App Store
// style (title, app name, rounded capture on the brand background) at 1080 × 1920, the 9:16 ratio Play Console asks for.
// Captures: store/source/captures-android/<lang>/0N.png (1080 × 2424, Pixel 9 emulator, see README there).
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { Resvg } from '@resvg/resvg-js';
import { ar } from '../src/core/copy/ar-TN.ts';
import { fr } from '../src/core/copy/fr.ts';
import { en } from '../src/core/copy/en.ts';
import { encodeRgbPng } from './export-brand-assets.mjs';

const W = 1080, H = 1920, CW = 1080, CH = 2424;
const fonts = [
  'node_modules/@expo-google-fonts/baloo-bhaijaan-2/800ExtraBold/BalooBhaijaan2_800ExtraBold.ttf',
  'node_modules/@expo-google-fonts/ibm-plex-sans-arabic/400Regular/IBMPlexSansArabic_400Regular.ttf',
].map(p => resolve(p));
const esc = s => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');
const background = `data:image/png;base64,${(await readFile('store/source/backgrounds/portrait.png')).toString('base64')}`;
const text = (s, x, y, size, lang, color = '#24161D') => `<text x="${x}" y="${y}" text-anchor="middle" direction="${lang === 'ar' ? 'rtl' : 'ltr'}" font-family="Baloo Bhaijaan 2" font-weight="800" font-size="${size}" fill="${color}">${esc(s)}</text>`;

// Frame: below the title block, as tall as the canvas allows, the capture's own ratio.
const top = 270, bottom = 56;
const fh = H - top - bottom, fw = Math.round(fh * CW / CH), fx = (W - fw) / 2, rx = 40;

let count = 0;
for (const [lang, dictionary] of Object.entries({ ar, fr, en })) {
  const titles = [...dictionary.marketing.screenshots, dictionary.marketing.playBlockScreenshot];
  for (const [i, title] of titles.entries()) {
    if ([...title].length > 30) throw Error(`${lang}: title over 30 characters`);
    const num = String(i + 1).padStart(2, '0');
    const capture = await readFile(`store/source/captures-android/${lang}/${num}.png`);
    if (capture.readUInt32BE(16) !== CW || capture.readUInt32BE(20) !== CH) throw Error(`${lang}/${num}: capture must be ${CW} × ${CH}`);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs>` +
      `<filter id="shadow" x="-20%" y="-10%" width="140%" height="130%"><feDropShadow dx="0" dy="10" stdDeviation="16" flood-color="#24161D" flood-opacity="0.15"/></filter>` +
      `<clipPath id="capture"><rect x="${fx}" y="${top}" width="${fw}" height="${fh}" rx="${rx}"/></clipPath></defs>` +
      `<rect width="100%" height="100%" fill="#FBF6EE"/><image href="${background}" width="${W}" height="${H}" preserveAspectRatio="xMidYMid slice"/>` +
      text(title, W / 2, 128, lang === 'ar' ? 64 : 54, lang) + text(dictionary.appName, W / 2, 210, 36, lang, '#1D5C9E') +
      `<rect x="${fx}" y="${top}" width="${fw}" height="${fh}" rx="${rx}" fill="#FFFFFF" filter="url(#shadow)"/>` +
      `<image href="data:image/png;base64,${capture.toString('base64')}" x="${fx}" y="${top}" width="${fw}" height="${fh}" clip-path="url(#capture)"/></svg>`;
    const output = new Resvg(svg, { background: '#FBF6EE', font: { fontFiles: fonts, loadSystemFonts: false } }).render();
    const file = `store/google-play/${lang}/screenshots/${num}.png`;
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, encodeRgbPng(output));
    count++;
  }
}
console.log(`${count} Google Play screenshots exported (1080 × 1920).`);
