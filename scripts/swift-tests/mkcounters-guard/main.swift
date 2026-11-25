// Run: npm run test:swift
// Checks MkCounters.guarded (D-057): usage can't grow faster than the clock.
import Foundation

let userDefaults: UserDefaults? = nil // MkCounters.swift reads the App Group through this global

var failures = 0
func expect(_ name: String, _ got: (value: Int, anchor: Double), _ value: Int, _ anchor: Double) {
  if got.value != value || abs(got.anchor - anchor) > 0.001 {
    failures += 1
    print("FAIL \(name): got (\(got.value), \(got.anchor)), want (\(value), \(anchor))")
  } else {
    print("ok   \(name)")
  }
}

let start = 1_000_000.0 // window start, seconds
let minute = 60.0

// Normal use: m5 after five minutes of real time.
expect("m5 at 5 min", MkCounters.guarded(current: 0, anchor: start, proposed: 5, now: start + 5 * minute), 5, start + 5 * minute)
// The midnight burst: m600 fires 30 s after the window starts.
expect("m600 at 30 s is ignored", MkCounters.guarded(current: 0, anchor: start, proposed: 600, now: start + 30), 0, start)
// A burst later in the day is capped at the real time since the last count.
expect("m600 capped by clock", MkCounters.guarded(current: 55, anchor: start + 55 * minute, proposed: 600, now: start + 85 * minute), 85, start + 85 * minute)
// Events in one batch share the same clock: m60 then m65 at once after 5 minutes.
let first = MkCounters.guarded(current: 55, anchor: start + 100 * minute, proposed: 60, now: start + 105 * minute)
expect("m60 in batch", first, 60, start + 105 * minute)
expect("m65 in same batch is ignored", MkCounters.guarded(current: first.value, anchor: first.anchor, proposed: 65, now: start + 105 * minute), 60, start + 105 * minute)
// Idle time counts as budget, so a late, real event still lands.
expect("m60 after idle", MkCounters.guarded(current: 55, anchor: start + 55 * minute, proposed: 60, now: start + 300 * minute), 60, start + 60 * minute)
// Lower or equal values never change anything.
expect("lower value", MkCounters.guarded(current: 60, anchor: start + 60 * minute, proposed: 45, now: start + 300 * minute), 60, start + 60 * minute)

if failures > 0 { print("\(failures) failing"); exit(1) }
print("all passed")
