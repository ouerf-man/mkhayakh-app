import { Buffer } from 'node:buffer';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const LIMITS = { Name: 30, Subtitle: 30, 'Promotional text': 170, Description: 4000, Keywords: 100 };
export async function checkStore(directory = 'store') {
  const issues = [];
  for (const lang of ['ar', 'fr', 'en']) {
    const file = `app-store/${lang}/listing.md`;
    const fail = (reason) => issues.push(`${file}: ${reason}`);
    let text;
    try { text = await readFile(resolve(directory, file), 'utf8'); }
    catch { fail('missing listing'); continue; }
    const fields = new Map();
    for (const match of text.matchAll(/^## ([^\n]+)\n([\s\S]*?)(?=^## |$(?![\s\S]))/gm)) {
      const name = match[1].trim();
      if (fields.has(name)) fail(`${name}: duplicate section`);
      fields.set(name, match[2].trim());
    }
    for (const [name, limit] of Object.entries(LIMITS)) {
      const value = fields.get(name);
      if (value === undefined) { fail(`${name}: missing section`); continue; }
      if (!value) fail(`${name}: empty section`);
      if ([...value].length > limit) fail(`${name}: ${[...value].length} characters exceeds ${limit}`);
      if (name === 'Keywords' && Buffer.byteLength(value, 'utf8') > 100) fail('Keywords: exceeds 100 bytes (UTF-8)');
    }
  }
  return issues;
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const issues = await checkStore(process.argv[2] ?? 'store');
  if (issues.length) { console.error(issues.join('\n')); process.exitCode = 1; }
  else console.log('3 localized store listings OK');
}
