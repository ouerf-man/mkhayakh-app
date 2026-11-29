import SwiftUI
import WidgetKit

// Brain widget (docs/specs/2026-11-26-nudges-and-brain-widget-design.md).
// The app writes `mk.widget` (JSON: minutes→HP table per day, texts, limit, direction, tap URL) to
// the App Group; MkCounters writes today's tracked minutes to `mk.min.<YYYY-MM-DD>` and reloads this
// widget when the mood band changes. The HP formula stays in TypeScript: here we only look it up.

private let appGroup = "group.com.raedouerfelli.mkhayakh"
private let kind = "BrainWidget" // MkCounters.reloadWidgetIfMoodChanged reloads this kind

enum Palette {
  static let cream = Color(red: 0xFB / 255, green: 0xF6 / 255, blue: 0xEE / 255) // bg
  static let blue = Color(red: 0x1D / 255, green: 0x5C / 255, blue: 0x9E / 255) // Sidi Bou blue
  static let ink = Color(red: 0x24 / 255, green: 0x16 / 255, blue: 0x1D / 255)
  static let ink2 = Color(red: 0x6B / 255, green: 0x5A / 255, blue: 0x62 / 255)
  static let pinkDeep = Color(red: 0xB8 / 255, green: 0x38 / 255, blue: 0x6E / 255) // "over" line
  // Dark theme values (src/ui/theme), for the black Dynamic Island.
  static let blueLight = Color(red: 0x8D / 255, green: 0xB8 / 255, blue: 0xEE / 255)
  static let pink = Color(red: 0xF4 / 255, green: 0xA6 / 255, blue: 0xC1 / 255)
  // "Tunis night" (identity/colors.md): the home-screen widget follows the phone's dark mode.
  static let nightCard = Color(red: 0x1C / 255, green: 0x24 / 255, blue: 0x40 / 255)
  static let nightInk = Color(red: 0xF5 / 255, green: 0xEE / 255, blue: 0xE6 / 255)
  static let nightInk2 = Color(red: 0xB4 / 255, green: 0xA9 / 255, blue: 0xB0 / 255)
}

enum BrainMood: String {
  case happy, ok, tired, rotting, yogurt

  init(hp: Int) {
    switch hp {
    case 80...: self = .happy
    case 60..<80: self = .ok
    case 40..<60: self = .tired
    case 20..<40: self = .rotting
    default: self = .yogurt
    }
  }

  var imageName: String { "mood-\(rawValue)" }
}

struct BrainEntry: TimelineEntry {
  let date: Date
  let hp: Int
  let mood: BrainMood
  let hpLabel: String
  let line: String
  let over: Bool
  let rtl: Bool
  let url: URL?

  static let placeholder = BrainEntry(
    date: Date(), hp: 100, mood: .happy, hpLabel: "HP", line: "", over: false, rtl: true, url: nil
  )
}

/// Reads the App Group and builds the entry for `date` (today, or the next midnight).
enum BrainData {
  private static let formatter: DateFormatter = {
    let f = DateFormatter()
    f.calendar = Calendar(identifier: .gregorian)
    f.locale = Locale(identifier: "en_US_POSIX")
    f.timeZone = .current
    f.dateFormat = "yyyy-MM-dd"
    return f
  }()

  static func entry(for date: Date, minutesOverride: Int? = nil) -> BrainEntry {
    let store = UserDefaults(suiteName: appGroup)
    let day = formatter.string(from: date)
    let minutes = minutesOverride ?? store?.integer(forKey: "mk.min.\(day)") ?? 0
    let root = store?.string(forKey: "mk.widget")
      .flatMap { $0.data(using: .utf8) }
      .flatMap { try? JSONSerialization.jsonObject(with: $0) as? [String: Any] } ?? [:]
    let text = root["text"] as? [String: Any] ?? [:]
    let rtl = root["rtl"] as? Bool ?? true
    let url = URL(string: root["url"] as? String ?? "mkhayakh://")
    let hpLabel = text["hp"] as? String ?? "HP"

    guard let days = root["days"] as? [String: Any], let rows = days[day] as? [[Any]], !rows.isEmpty else {
      return BrainEntry(date: date, hp: 100, mood: .happy, hpLabel: hpLabel,
                        line: text["empty"] as? String ?? "", over: false, rtl: rtl, url: url)
    }
    var hp = 100
    for row in rows {
      guard row.count >= 2, let m = (row[0] as? NSNumber)?.intValue, let h = (row[1] as? NSNumber)?.intValue else { continue }
      if m > minutes { break }
      hp = h
    }
    hp = min(100, max(0, hp))
    // Each day's own limit (a taper's new limit starts tomorrow); older tables have only "limit".
    let limit = (((root["limits"] as? [String: Any])?[day] ?? root["limit"]) as? NSNumber)?.intValue ?? 0
    let left = limit - minutes
    let line = left > 0
      ? (text["left"] as? String ?? "{n}").replacingOccurrences(of: "{n}", with: String(left))
      : text["over"] as? String ?? ""
    return BrainEntry(date: date, hp: hp, mood: BrainMood(hp: hp), hpLabel: hpLabel,
                      line: line, over: left <= 0, rtl: rtl, url: url)
  }
}

struct BrainProvider: TimelineProvider {
  func placeholder(in context: Context) -> BrainEntry { .placeholder }

  func getSnapshot(in context: Context, completion: @escaping (BrainEntry) -> Void) {
    completion(context.isPreview ? .placeholder : BrainData.entry(for: Date()))
  }

  /// Now, plus the next local midnight (new day: 0 minutes, tomorrow's row list if the app wrote
  /// one). After midnight WidgetKit asks again; in between MkCounters reloads on a mood change.
  func getTimeline(in context: Context, completion: @escaping (Timeline<BrainEntry>) -> Void) {
    let now = Date()
    let calendar = Calendar.current
    let midnight = calendar.date(byAdding: .day, value: 1, to: calendar.startOfDay(for: now)) ?? now.addingTimeInterval(86_400)
    let entries = [BrainData.entry(for: now), BrainData.entry(for: midnight, minutesOverride: 0)]
    completion(Timeline(entries: entries, policy: .atEnd))
  }
}

// MARK: Views

struct BrainWidgetView: View {
  @Environment(\.widgetFamily) private var family
  @Environment(\.colorScheme) private var scheme
  let entry: BrainEntry

  var body: some View {
    content
      .environment(\.layoutDirection, entry.rtl ? .rightToLeft : .leftToRight)
      .widgetURL(entry.url)
  }

  @ViewBuilder private var content: some View {
    switch family {
    case .accessoryCircular: circular
    case .accessoryRectangular: rectangular
    default: small
    }
  }

  private var small: some View {
    VStack(spacing: 2) {
      Image(entry.mood.imageName)
        .resizable()
        .keepColourWhenTinted()
        .scaledToFit()
        .frame(maxWidth: 72, maxHeight: 72)
        .accessibilityHidden(true)
      HStack(alignment: .firstTextBaseline, spacing: 3) {
        Text(String(entry.hp))
          .font(.system(size: 34, weight: .heavy, design: .rounded))
          .foregroundColor(dark ? Palette.blueLight : Palette.blue)
          .widgetAccentable()
        Text(entry.hpLabel)
          .font(.system(size: 14, weight: .bold, design: .rounded))
          .foregroundColor(dark ? Palette.nightInk2 : Palette.ink2)
      }
      .environment(\.layoutDirection, .leftToRight) // "72 HP" reads the same in every language
      if !entry.line.isEmpty {
        Text(entry.line)
          .font(.system(size: 13, weight: .semibold))
          .foregroundColor(entry.over ? (dark ? Palette.pink : Palette.pinkDeep) : (dark ? Palette.nightInk : Palette.ink))
          .lineLimit(1)
          .minimumScaleFactor(0.7)
      }
    }
    .frame(maxWidth: .infinity, maxHeight: .infinity)
    // Clear and Tinted home screens (iOS 18/26 glass) drop this background and tint the text;
    // the mascot keeps its colour, since its colour is the mood.
    .widgetBackground(dark ? Palette.nightCard : Palette.cream)
  }

  private var dark: Bool { scheme == .dark }

  private var circular: some View {
    Gauge(value: Double(entry.hp), in: 0...100) {
      Text(entry.hpLabel)
    } currentValueLabel: {
      Text(String(entry.hp))
        .font(.system(.body, design: .rounded).weight(.bold))
    }
    .gaugeStyle(.accessoryCircular)
    .widgetBackground(Color.clear)
  }

  private var rectangular: some View {
    VStack(alignment: .leading, spacing: 1) {
      HStack(alignment: .firstTextBaseline, spacing: 3) {
        Text(String(entry.hp))
          .font(.system(size: 26, weight: .heavy, design: .rounded))
        Text(entry.hpLabel)
          .font(.system(size: 13, weight: .bold, design: .rounded))
      }
      .environment(\.layoutDirection, .leftToRight)
      Gauge(value: Double(entry.hp), in: 0...100) { EmptyView() }
        .gaugeStyle(.accessoryLinearCapacity)
      if !entry.line.isEmpty {
        Text(entry.line)
          .font(.system(size: 13, weight: .semibold))
          .lineLimit(1)
          .minimumScaleFactor(0.7)
      }
    }
    .frame(maxWidth: .infinity, alignment: .leading)
    .widgetBackground(Color.clear)
  }
}

private extension Image {
  /// In accented (Tinted / Clear) home screens iOS would flatten the mascot to one tint.
  @ViewBuilder func keepColourWhenTinted() -> some View {
    if #available(iOS 18.0, *) {
      widgetAccentedRenderingMode(.fullColor)
    } else {
      self
    }
  }
}

private extension View {
  /// iOS 17 wants the background through containerBackground; iOS 16 takes a plain background.
  @ViewBuilder func widgetBackground(_ color: Color) -> some View {
    if #available(iOS 17.0, *) {
      containerBackground(for: .widget) { color }
    } else {
      background(color)
    }
  }
}

// MARK: Widget

@main
struct BrainWidgets: WidgetBundle {
  var body: some Widget {
    BrainWidget()
    BrainLiveActivity() // camera bar, D-064 (BrainLiveActivity.swift)
  }
}

struct BrainWidget: Widget {
  var body: some WidgetConfiguration {
    StaticConfiguration(kind: kind, provider: BrainProvider()) { entry in
      BrainWidgetView(entry: entry)
    }
    .configurationDisplayName(Text("widget.name"))
    .description(Text("widget.description"))
    .supportedFamilies([.systemSmall, .accessoryCircular, .accessoryRectangular])
  }
}
