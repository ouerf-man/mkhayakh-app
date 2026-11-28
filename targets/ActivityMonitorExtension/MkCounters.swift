import Foundation
#if canImport(WidgetKit)
import WidgetKit
#endif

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
      if let m = minutes(event, prefix: "m") {
        recordGuarded("mk.min", m, windowStart: midnight, now: now)
        reloadWidgetIfMoodChanged(now: now)
      }
    case "mknighta":
      let eleven = Calendar.current.date(bySettingHour: 23, minute: 0, second: 0, of: now) ?? midnight
      if let m = minutes(event, prefix: "n") { recordGuarded("mk.nighta", m, windowStart: eleven, now: now) }
    case "mknightb":
      if let m = minutes(event, prefix: "n") { recordGuarded("mk.nightb", m, windowStart: midnight, now: now) }
    default: break
    }
  }

  // MARK: Brain widget (docs/specs/2026-11-26-nudges-and-brain-widget-design.md)

  /// Mood band for `minutes` from the app's `mk.widget` table (0 happy, 1 ok, 2 tired, 3 rotting,
  /// 4 yogurt); nil when the table has no rows for `date`. Rows are [trackedMinutes, hp] sorted by
  /// minutes; the HP is the one of the last row at or below `minutes`.
  static func widgetBand(json: String?, date: String, minutes: Int) -> Int? {
    guard let data = json?.data(using: .utf8),
          let root = (try? JSONSerialization.jsonObject(with: data)) as? [String: Any],
          let days = root["days"] as? [String: Any],
          let rows = days[date] as? [[Any]], !rows.isEmpty else { return nil }
    var hp = 100
    for row in rows {
      guard row.count >= 2, let m = (row[0] as? NSNumber)?.intValue, let h = (row[1] as? NSNumber)?.intValue else { continue }
      if m > minutes { break }
      hp = h
    }
    return band(hp: hp)
  }

  static func band(hp: Int) -> Int {
    if hp >= 80 { return 0 }
    if hp >= 60 { return 1 }
    if hp >= 40 { return 2 }
    if hp >= 20 { return 3 }
    return 4
  }

  /// What the widget draws that minutes can change: `band * 2 + 1` once the day's limit is reached
  /// (the «باقيلك N د» line turns into the over line), else `band * 2`. nil without a table for `date`.
  static func widgetState(json: String?, date: String, minutes: Int) -> Int? {
    guard let band = widgetBand(json: json, date: date, minutes: minutes) else { return nil }
    let root = json?.data(using: .utf8).flatMap { try? JSONSerialization.jsonObject(with: $0) as? [String: Any] }
    // Same lookup as BrainWidget.swift: the day's own limit, else the table's "limit".
    let limit = (((root?["limits"] as? [String: Any])?[date] ?? root?["limit"]) as? NSNumber)?.intValue ?? 0
    return band * 2 + (minutes >= limit ? 1 : 0)
  }

  /// Asks WidgetKit to redraw the brain widget only when today's mood band or the over-limit line
  /// changes (a few times a day at most, inside the reload budget). No table from the app: the
  /// widget shows its "open the app" state, which minutes don't change, so nothing is reloaded.
  static func reloadWidgetIfMoodChanged(now: Date = Date()) {
    guard let store = userDefaults else { return }
    let date = formatter.string(from: now)
    guard let next = widgetState(json: store.string(forKey: "mk.widget"), date: date,
                                 minutes: store.integer(forKey: key("mk.min", now))) else { return }
    // Holds widgetState (band and over bit); older builds stored the bare band, so the first
    // check after an update may reload once.
    let bandKey = "mk.widget.band.\(date)"
    if store.object(forKey: bandKey) as? Int == next { return }
    store.set(next, forKey: bandKey)
    #if canImport(WidgetKit)
    if #available(iOS 14.0, macOS 11.0, *) {
      WidgetCenter.shared.reloadTimelines(ofKind: "BrainWidget")
    }
    #endif
  }
}
