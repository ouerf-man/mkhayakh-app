// iOS must not change while Android is built (D-050). This captures what the iOS build is made of:
// the resolved ios config (Info.plist, entitlements), the iOS config mods, and the native modules linked on Apple.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

const FILE = 'docs/qa/android/ios-fingerprint.json';
const run = (args) => JSON.parse(execFileSync('npx', args, { encoding: 'utf8', maxBuffer: 256 * 1024 * 1024, stdio: ['ignore', 'pipe', 'ignore'] }));

const cfg = run(['expo', 'config', '--type', 'introspect', '--json']);
const linked = run(['expo-modules-autolinking', 'resolve', '--platform', 'apple', '--json']);
const ios = { ...cfg.ios };
delete ios.buildNumber; // bumped by release sessions, not by Android work
const fingerprint = {
  ios,
  iosMods: Object.keys(cfg.mods?.ios ?? {}).sort(),
  appleModules: linked.modules
    .map((m) => ({ name: m.packageName, pods: (m.pods ?? []).map((p) => p.podName).sort() }))
    .sort((a, b) => a.name.localeCompare(b.name)),
};
const text = JSON.stringify(fingerprint, null, 2) + '\n';

if (process.argv.includes('--write')) {
  mkdirSync(dirname(FILE), { recursive: true });
  writeFileSync(FILE, text);
  console.log(`iOS fingerprint written to ${FILE}`);
} else {
  const base = readFileSync(FILE, 'utf8');
  if (base !== text) {
    writeFileSync('/tmp/ios-fingerprint.now.json', text);
    console.error(`iOS fingerprint changed. Compare: diff ${FILE} /tmp/ios-fingerprint.now.json`);
    process.exitCode = 1;
  } else console.log('iOS fingerprint unchanged');
}
