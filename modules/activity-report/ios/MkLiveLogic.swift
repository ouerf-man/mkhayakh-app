import Foundation

/// Pure rules of the camera bar (D-064), Foundation only so `npm run test:swift` can run them.
/// Input: the `mk.widget` JSON the app writes (src/core/widget/table.ts) and today's tracked minutes.
enum MkLiveLogic {
  static let staleAfter: TimeInterval = 30 * 60
  /// Re-send an unchanged state after this long, so a right number never turns stale.
  static let refreshAfter: TimeInterval = 10 * 60

  /// The state to show today, or nil when no activity should exist (switch off, no limit, no
  /// table for today, or under 80 % of the limit).
  static func desired(json: String?, date: String, minutes: Int, now: Date) -> MkBrainState? {
    guard let data = json?.data(using: .utf8),
          let root = (try? JSONSerialization.jsonObject(with: data)) as? [String: Any],
          let live = root["live"] as? [String: Any], live["on"] as? Bool == true,
          let from = (live["from"] as? NSNumber)?.intValue, minutes >= from,
          let limit = (root["limit"] as? NSNumber)?.intValue, limit > 0,
          let days = root["days"] as? [String: Any], let rows = days[date] as? [[Any]], !rows.isEmpty else { return nil }
    var hp = 100
    for row in rows {
      guard row.count >= 2, let m = (row[0] as? NSNumber)?.intValue, let h = (row[1] as? NSNumber)?.intValue else { continue }
      if m > minutes { break }
      hp = h
    }
    hp = min(100, max(0, hp))
    let text = root["text"] as? [String: Any] ?? [:]
    let liveText = live["text"] as? [String: Any] ?? [:]
    let left = limit - minutes
    let line = left > 0
      ? (text["left"] as? String ?? "{n}").replacingOccurrences(of: "{n}", with: String(left))
      : text["over"] as? String ?? ""
    return MkBrainState(
      hp: hp, mood: mood(hp: hp), hpLabel: text["hp"] as? String ?? "HP", line: line, over: left <= 0,
      staleLine: liveText["stale"] as? String ?? "", updatedLabel: liveText["updated"] as? String ?? "",
      updatedAt: now, rtl: root["rtl"] as? Bool ?? true, url: root["url"] as? String ?? "mkhayakh://")
  }

  static func mood(hp: Int) -> String {
    switch hp {
    case 80...: return "happy"
    case 60..<80: return "ok"
    case 40..<60: return "tired"
    case 20..<40: return "rotting"
    default: return "yogurt"
    }
  }

  /// Whether a running activity needs `update`: the picture changed, or it was last sent long enough
  /// ago that it would soon look stale.
  static func needsUpdate(current: MkBrainState, next: MkBrainState) -> Bool {
    !current.sameView(as: next) || next.updatedAt.timeIntervalSince(current.updatedAt) >= refreshAfter
  }

  /// 30 min after the update, but never after midnight: a new day always looks stale until the app runs.
  static func staleDate(now: Date, calendar: Calendar = .current) -> Date {
    let midnight = calendar.date(byAdding: .day, value: 1, to: calendar.startOfDay(for: now)) ?? now.addingTimeInterval(86_400)
    return min(now.addingTimeInterval(staleAfter), midnight)
  }

  static func dayKey(_ date: Date) -> String {
    let f = DateFormatter()
    f.calendar = Calendar(identifier: .gregorian)
    f.locale = Locale(identifier: "en_US_POSIX")
    f.timeZone = .current
    f.dateFormat = "yyyy-MM-dd"
    return f.string(from: date)
  }
}
