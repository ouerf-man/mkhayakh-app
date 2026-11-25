import Foundation

/// Mkhayakh per-day counters in the shared App Group. Read by src/platform/ios/readUsage.ts.
enum MkCounters {
  private static let formatter: DateFormatter = {
    let f = DateFormatter()
    f.calendar = Calendar(identifier: .gregorian)
    f.locale = Locale(identifier: "en_US_POSIX")
    f.timeZone = .current
    f.dateFormat = "yyyy-MM-dd"
    return f
  }()

  static func key(_ prefix: String, _ date: Date = Date()) -> String {
    "\(prefix).\(formatter.string(from: date))"
  }

  /// Usage can't grow faster than the clock (D-057). iOS sometimes fires threshold events early,
  /// e.g. all of them when the daily window starts again at midnight. `anchor` is the clock time
  /// (seconds) already spent on `current` minutes; a higher value is taken only up to the real
  /// minutes since then, and spends that much clock. Lower or equal values change nothing.
  static func guarded(current: Int, anchor: Double, proposed: Int, now: Double) -> (value: Int, anchor: Double) {
    guard proposed > current else { return (current, anchor) }
    let budget = max(0, Int((now - anchor) / 60))
    let value = min(proposed, current + budget)
    guard value > current else { return (current, anchor) }
    return (value, anchor + Double(value - current) * 60)
  }

  /// Keeps the highest value seen today, within the clock budget of `guarded`.
  /// Events can also fire again after a monitor restart; those are never higher than what is stored.
  static func recordGuarded(_ prefix: String, _ value: Int, windowStart: Date, now: Date = Date()) {
    guard let store = userDefaults else { return }
    let k = key(prefix, now)
    let ak = key("\(prefix).at", now)
    let current = store.integer(forKey: k)
    // No anchor yet (first event today, or counted by an older build): the clock spent so far is `current`.
    let anchor = store.object(forKey: ak) as? Double ?? windowStart.timeIntervalSince1970 + Double(current) * 60
    let next = guarded(current: current, anchor: anchor, proposed: value, now: now.timeIntervalSince1970)
    guard next.value > current else { return }
    store.set(next.value, forKey: k)
    store.set(next.anchor, forKey: ak)
  }

  static func increment(_ prefix: String) {
    guard let store = userDefaults else { return }
    let k = key(prefix)
    store.set(store.integer(forKey: k) + 1, forKey: k)
  }

  /// "m45" → 45 when prefix is "m"; nil for any other name.
  static func minutes(_ eventName: String, prefix: Character) -> Int? {
    guard eventName.first == prefix else { return nil }
    return Int(eventName.dropFirst())
  }

  /// Called from DeviceActivityMonitorExtension.eventDidReachThreshold.
  static func onThreshold(activity: String, event: String) {
    let now = Date()
    let midnight = Calendar.current.startOfDay(for: now)
    switch activity {
    case "mkday":
      if let m = minutes(event, prefix: "m") { recordGuarded("mk.min", m, windowStart: midnight, now: now) }
    case "mknighta":
      let eleven = Calendar.current.date(bySettingHour: 23, minute: 0, second: 0, of: now) ?? midnight
      if let m = minutes(event, prefix: "n") { recordGuarded("mk.nighta", m, windowStart: eleven, now: now) }
    case "mknightb":
      if let m = minutes(event, prefix: "n") { recordGuarded("mk.nightb", m, windowStart: midnight, now: now) }
    default: break
    }
  }
}
