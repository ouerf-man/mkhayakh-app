import { Buffer } from 'node:buffer';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const LIMITS = { Name: 30, Subtitle: 30, 'Promotional text': 170, Description: 4000, Keywords: 100 };
export const PLAY_LIMITS = { Title: 30, 'Short description': 80, 'Full description': 4000 };
async function checkListing(directory, file, limits, issues) {
  const fail = (reason) => issues.push(`${file}: ${reason}`);
  let text;
  try { text = await readFile(resolve(directory, file), 'utf8'); }
  catch { fail('missing listing'); return; }
  const fields = new Map();
  for (const match of text.matchAll(/^## ([^\n]+)\n([\s\S]*?)(?=^## |$(?![\s\S]))/gm)) {
    const name = match[1].trim();
    if (fields.has(name)) fail(`${name}: duplicate section`);
    fields.set(name, match[2].trim());
  }
  for (const [name, limit] of Object.entries(limits)) {
    const value = fields.get(name);
    if (value === undefined) { fail(`${name}: missing section`); continue; }
    if (!value) fail(`${name}: empty section`);
    if ([...value].length > limit) fail(`${name}: ${[...value].length} characters exceeds ${limit}`);
    if (name === 'Keywords' && Buffer.byteLength(value, 'utf8') > 100) fail('Keywords: exceeds 100 bytes (UTF-8)');
  }
}
export async function checkStore(directory = 'store') {
  const issues = [];
  for (const lang of ['ar', 'fr', 'en']) {
    await checkListing(directory, `app-store/${lang}/listing.md`, LIMITS, issues);
    await checkListing(directory, `google-play/${lang}/listing.md`, PLAY_LIMITS, issues);
  }
  return issues;
}
export async function checkStoreImages(directory = 'store') {
  const expected = [];
  for (const lang of ['ar', 'fr', 'en']) {
    for (let n = 1; n <= 5; n++) expected.push([`app-store/${lang}/screenshots/0${n}.png`, 1320, 2868, true]);
    // Play phone screenshots: at most 2:1, real Android captures (store/google-play/README.md).
    for (let n = 1; n <= 6; n++) expected.push([`google-play/${lang}/screenshots/0${n}.png`, 1080, 2160, true]);
    expected.push([`social/post-1080x1350-${lang}.png`, 1080, 1350], [`social/story-1080x1920-${lang}.png`, 1080, 1920], [`web/og-image-1200x630-${lang}.png`, 1200, 630]);
  }
  expected.push(['google-play/feature-graphic-1024x500.png', 1024, 500]);
  const issues = [];
  for (const [file, w, h, rgb] of expected) {
    let bytes;
    try { bytes = await readFile(resolve(directory, file)); }
    catch { issues.push(`${file}: missing image`); continue; }
    if (bytes.length < 33 || bytes.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a' || bytes.toString('ascii', 12, 16) !== 'IHDR') {
      issues.push(`${file}: invalid PNG header`); continue;
    }
    if (bytes.readUInt32BE(16) !== w || bytes.readUInt32BE(20) !== h) issues.push(`${file}: expected ${w} × ${h}`);
    if (rgb && bytes[25] !== 2) issues.push(`${file}: screenshots must be RGB color type 2, without alpha`);
  }
  return issues;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const directory = process.argv[2] ?? 'store';
  const issues = [...await checkStore(directory), ...(process.argv.includes('--metadata-only') ? [] : await checkStoreImages(directory))];
  if (issues.length) { console.error(issues.join('\n')); process.exitCode = 1; }
  else console.log('Store listings and requested assets OK');
}
