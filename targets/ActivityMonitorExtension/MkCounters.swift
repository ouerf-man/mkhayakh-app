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

  /// Keeps the highest value seen today (events can fire again after a monitor restart).
  static func recordMax(_ prefix: String, _ value: Int) {
    guard let store = userDefaults else { return }
    let k = key(prefix)
    if value > store.integer(forKey: k) { store.set(value, forKey: k) }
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
    switch activity {
    case "mkday": if let m = minutes(event, prefix: "m") { recordMax("mk.min", m) }
    case "mknighta": if let m = minutes(event, prefix: "n") { recordMax("mk.nighta", m) }
    case "mknightb": if let m = minutes(event, prefix: "n") { recordMax("mk.nightb", m) }
    default: break
    }
  }
}
