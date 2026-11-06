import { mkdir, readFile, writeFile, copyFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { Resvg } from '@resvg/resvg-js';
import { ar } from '../src/core/copy/ar-TN.ts';
import { fr } from '../src/core/copy/fr.ts';
import { en } from '../src/core/copy/en.ts';
import { encodeRgbPng } from './export-brand-assets.mjs';

const fonts = [
  'node_modules/@expo-google-fonts/baloo-bhaijaan-2/800ExtraBold/BalooBhaijaan2_800ExtraBold.ttf',
  'node_modules/@expo-google-fonts/ibm-plex-sans-arabic/400Regular/IBMPlexSansArabic_400Regular.ttf',
].map(p => resolve(p));
const esc = s => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');
const uri = async file => `data:image/${file.endsWith('.svg') ? 'svg+xml' : 'png'};base64,${(await readFile(file)).toString('base64')}`;
const mark = await uri('store/logo/svg/app-icon.svg');
const backgrounds = Object.fromEntries(await Promise.all(['portrait', 'post', 'landscape'].map(async name => [name, await uri(`store/source/backgrounds/${name}.png`)])));
const text = (s, x, y, size, lang, color = '#24161D') => `<text x="${x}" y="${y}" text-anchor="middle" direction="${lang === 'ar' ? 'rtl' : 'ltr'}" font-family="Baloo Bhaijaan 2" font-weight="800" font-size="${size}" fill="${color}">${esc(s)}</text>`;
async function render(file, w, h, background, content) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs><filter id="shadow" x="-20%" y="-10%" width="140%" height="130%"><feDropShadow dx="0" dy="12" stdDeviation="18" flood-color="#24161D" flood-opacity="0.15"/></filter><clipPath id="capture"><rect x="${w * .09}" y="360" width="${w * .82}" height="${2868 * .82}" rx="48"/></clipPath></defs><rect width="100%" height="100%" fill="#FBF6EE"/><image href="${backgrounds[background]}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid slice"/>${content}</svg>`;
  const output = new Resvg(svg, { background: '#FBF6EE', font: { fontFiles: fonts, loadSystemFonts: false } }).render();
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, encodeRgbPng(output));
}
for (const [lang, dictionary] of Object.entries({ ar, fr, en })) {
  for (const [i, title] of dictionary.marketing.screenshots.entries()) {
    if ([...title].length > 30) throw Error(`${lang}: title over 30 characters`);
    const num = String(i + 1).padStart(2, '0');
    const capture = await readFile(`store/source/captures/${lang}/${num}.png`);
    if (capture.readUInt32BE(16) !== 1320 || capture.readUInt32BE(20) !== 2868) throw Error(`${lang}/${num}: capture must be 1320 × 2868`);
    await render(`store/app-store/${lang}/screenshots/${num}.png`, 1320, 2868, 'portrait',
      text(title, 660, 165, lang === 'ar' ? 80 : 66, lang) + text(dictionary.appName, 660, 265, 44, lang, '#1D5C9E') +
      '<rect x="118.8" y="360" width="1082.4" height="2351.76" rx="48" fill="#FFFFFF" filter="url(#shadow)"/>' +
      `<image href="data:image/png;base64,${capture.toString('base64')}" x="118.8" y="360" width="1082.4" height="2351.76" clip-path="url(#capture)"/>`);
  }
  for (const [kind, h] of [['post', 1350], ['story', 1920]]) {
    const w = 1080;
    await render(`store/social/${kind}-1080x${h}-${lang}.png`, w, h, kind === 'post' ? 'post' : 'portrait',
      text(dictionary.appName, 540, h * .18, 120, lang) + text(dictionary.marketing.tagline, 540, h * .27, 48, lang, '#1D5C9E') +
      `<image href="${mark}" x="310" y="${h * .36}" width="460" height="460"/>` +
      `<rect x="330" y="${h * .79}" width="420" height="88" rx="44" fill="#1D5C9E"/>` + text(dictionary.marketing.store, 540, h * .79 + 58, 44, 'en', '#FFFFFF'));
  }
  const landscape = (w, h) => `<image href="${mark}" x="${w * .07}" y="${h * .23}" width="${h * .48}" height="${h * .48}"/>` +
    text(dictionary.appName, w * .64, h * .43, h * .13, lang) + text(dictionary.marketing.tagline, w * .64, h * .57, h * .055, lang, '#1D5C9E');
  const og = `store/web/og-image-1200x630-${lang}.png`;
  await render(og, 1200, 630, 'landscape', landscape(1200, 630));
  await copyFile(og, `site/assets/og-image-${lang}.png`);
  if (lang === 'ar') await render('store/google-play/feature-graphic-1024x500.png', 1024, 500, 'landscape', landscape(1024, 500));
}
console.log('15 screenshots, 6 social images, 3 Open Graph images and feature graphic exported.');
