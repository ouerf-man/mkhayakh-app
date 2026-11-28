import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const monitor = readFileSync('targets/ActivityMonitorExtension/MkCounters.swift', 'utf8');
assert.equal(monitor, readFileSync('targets/ShieldAction/MkCounters.swift', 'utf8'));
const dir = mkdtempSync(join(tmpdir(), 'mk-counters-'));
try {
  const harness = `
import Foundation
let userDefaults: UserDefaults? = UserDefaults(suiteName: "mkhayakh.counter-test")
${monitor}
userDefaults!.removePersistentDomain(forName: "mkhayakh.counter-test")
MkCounters.onThreshold(activity: "mkday", event: "m10")
MkCounters.onThreshold(activity: "mkday", event: "m5")
assert(userDefaults!.integer(forKey: MkCounters.key("mk.min")) == 10)
MkCounters.onThreshold(activity: "mkday", event: "l100")
MkCounters.onThreshold(activity: "other", event: "m50")
assert(userDefaults!.integer(forKey: MkCounters.key("mk.min")) == 10)
MkCounters.onThreshold(activity: "mknighta", event: "n5")
MkCounters.onThreshold(activity: "mknightb", event: "n15")
assert(userDefaults!.integer(forKey: MkCounters.key("mk.nighta")) == 5)
assert(userDefaults!.integer(forKey: MkCounters.key("mk.nightb")) == 15)
MkCounters.increment("mk.back")
MkCounters.increment("mk.extra")
MkCounters.increment("mk.extra")
assert(userDefaults!.integer(forKey: MkCounters.key("mk.back")) == 1)
assert(userDefaults!.integer(forKey: MkCounters.key("mk.extra")) == 2)
assert(MkCounters.minutes("wrong", prefix: "m") == nil)
assert(MkCounters.minutes("mno", prefix: "m") == nil)
assert(MkCounters.key("mk.min").count == 17)
let table = #"{"days":{"2026-11-26":[[0,100],[30,70]],"2026-11-27":[[0,100]]},"limit":60,"limits":{"2026-11-26":60,"2026-11-27":45}}"#
assert(MkCounters.widgetState(json: table, date: "2026-11-26", minutes: 59) == 2)
assert(MkCounters.widgetState(json: table, date: "2026-11-26", minutes: 60) == 3)
assert(MkCounters.widgetState(json: table, date: "2026-11-27", minutes: 45) == 1)
assert(MkCounters.widgetState(json: table, date: "2026-11-27", minutes: 44) == 0)
let oldTable = #"{"days":{"2026-11-26":[[0,100]]},"limit":60}"#
assert(MkCounters.widgetState(json: oldTable, date: "2026-11-26", minutes: 61) == 1)
assert(MkCounters.widgetState(json: oldTable, date: "2026-11-25", minutes: 61) == nil)
userDefaults!.removePersistentDomain(forName: "mkhayakh.counter-test")
print("Swift counter checks passed")
`;
  const path = join(dir, 'main.swift');
  writeFileSync(path, harness);
  process.stdout.write(execFileSync('swift', [path], { encoding: 'utf8' }));
} finally {
  rmSync(dir, { recursive: true, force: true });
}
