// iOS must not change while Android is built (D-050). This captures what the iOS build is made of:
// the resolved ios config (Info.plist, entitlements) and the native modules linked on Apple.
// Version fields are ignored: release sessions bump them, not Android work.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

const FILE = 'docs/qa/android/ios-fingerprint.json';
const run = (args) => JSON.parse(execFileSync('npx', args, { encoding: 'utf8', maxBuffer: 256 * 1024 * 1024, stdio: ['ignore', 'pipe', 'ignore'] }));

const cfg = run(['expo', 'config', '--type', 'introspect', '--json']);
const linked = run(['expo-modules-autolinking', 'resolve', '--platform', 'apple', '--json']);
const ios = { ...cfg.ios };
delete ios.buildNumber; // bumped by release sessions, not by Android work
if (ios.infoPlist) {
  ios.infoPlist = { ...ios.infoPlist };
  delete ios.infoPlist.CFBundleVersion; // derived from ios.buildNumber
  delete ios.infoPlist.CFBundleShortVersionString; // app version
}
const fingerprint = {
  ios,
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
  if (!existsSync(FILE)) {
    console.error(`No baseline at ${FILE}. Run: npm run ios:fingerprint -- --write`);
    process.exit(1);
  }
  const base = readFileSync(FILE, 'utf8');
  if (base !== text) {
    const now = join(tmpdir(), 'ios-fingerprint.now.json');
    writeFileSync(now, text);
    console.error(`iOS fingerprint changed. Compare: diff ${FILE} ${now}`);
    process.exitCode = 1;
  } else console.log('iOS fingerprint unchanged');
}
