import { readFile, stat } from 'node:fs/promises';
import { dirname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

export async function checkSite(directory = 'site') {
  const root = resolve(directory);
  const issues = [];
  const fail = (file, reason) => issues.push(`${file}: ${reason}`);
  async function checkResource(file, url) {
    if (!url || url.startsWith('#') || url.startsWith('data:')) return;
    if (/^(?:https?:)?\/\//i.test(url)) { fail(file, `external resource ${url}`); return; }
    const path = resolve(dirname(resolve(root, file)), decodeURIComponent(url.split(/[?#]/)[0]));
    if (path !== root && !path.startsWith(root + sep)) { fail(file, `resource escapes site: ${url}`); return; }
    try {
      const info = await stat(path);
      if (info.isDirectory()) await stat(resolve(path, 'index.html'));
    } catch { fail(file, `missing resource ${url}`); }
  }
  for (const lang of ['ar', 'fr', 'en']) for (const page of ['', 'privacy', 'support']) {
    const file = [lang === 'ar' ? '' : lang, page, 'index.html'].filter(Boolean).join('/');
    let html;
    try { html = await readFile(resolve(root, file), 'utf8'); }
    catch { fail(file, 'missing page'); continue; }
    const tag = html.match(/<html\b([^>]*)>/i)?.[1] ?? '';
    const attribute = (name) => tag.match(new RegExp(`\\b${name}\\s*=\\s*["']([^"']+)["']`, 'i'))?.[1];
    if (attribute('lang') !== lang || attribute('dir') !== (lang === 'ar' ? 'rtl' : 'ltr')) fail(file, 'lang / dir do not match the folder');
    if (/<script\b/i.test(html)) fail(file, 'script is not allowed on these static pages');
    if (['facebook', 'fbq(', 'posthog', 'googletagmanager', 'gtag(', 'google-analytics', 'fonts.googleapis'].some((word) => html.toLowerCase().includes(word))) fail(file, 'tracking or remote font token');
    if (page && /ba9chich/i.test(html)) fail(file, 'ba9chich must not appear on privacy or support');
    if (html.includes(String.fromCodePoint(0x2014))) fail(file, 'em dash in web copy');
    for (const element of html.matchAll(/<(a|link|img|source|script|iframe)\b([^>]*)>/gi)) {
      for (const attr of element[2].matchAll(/\b(href|src)\s*=\s*["']([^"']+)["']/gi)) {
        const url = attr[2];
        if (/^javascript:/i.test(url)) { fail(file, 'script URL'); continue; }
        if (element[1].toLowerCase() === 'a' && (/^(?:https?:)?\/\//i.test(url) || /^mailto:/i.test(url))) continue;
        await checkResource(file, url);
      }
    }
  }
  try {
    const css = await readFile(resolve(root, 'style.css'), 'utf8');
    if (/@import/i.test(css)) fail('style.css', 'CSS imports are not allowed; use the shared local stylesheet');
    for (const match of css.matchAll(/url\(\s*['"]?([^)'"\s]+)['"]?\s*\)/gi)) await checkResource('style.css', match[1]);
  } catch { fail('style.css', 'missing shared stylesheet'); }
  return issues;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const issues = await checkSite(process.argv[2] ?? 'site');
  if (issues.length) { console.error(issues.join('\n')); process.exitCode = 1; }
  else console.log('9 localized site pages OK');
}
