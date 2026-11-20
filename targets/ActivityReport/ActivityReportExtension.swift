import DeviceActivity
import FamilyControls
import ManagedSettings
import SwiftUI

// Per-app minutes for today (docs/specs/2026-11-20-per-app-usage-design.md).
// iOS runs this extension in a sandbox and draws its view inside مخيّخ; the numbers never leave it.
// The context name carries the app language and the card theme, because the extension can't read
// our JS copy: "byApp-<ar|fr|en>-<light|dark>".

@main
struct MkActivityReportExtension: DeviceActivityReportExtension {
  var body: some DeviceActivityReportScene {
    ByAppReport(lang: .ar, dark: false) { ByAppView(model: $0) }
    ByAppReport(lang: .ar, dark: true) { ByAppView(model: $0) }
    ByAppReport(lang: .fr, dark: false) { ByAppView(model: $0) }
    ByAppReport(lang: .fr, dark: true) { ByAppView(model: $0) }
    ByAppReport(lang: .en, dark: false) { ByAppView(model: $0) }
    ByAppReport(lang: .en, dark: true) { ByAppView(model: $0) }
  }
}

enum ReportLang: String {
  case ar, fr, en

  func minutes(_ n: Int) -> String {
    switch self {
    case .ar: return "\(n) د"
    case .fr, .en: return "\(n) min"
    }
  }

  var empty: String {
    switch self {
    case .ar: return "ما حلّيت حتّى تطبيق اليوم."
    case .fr: return "Aucune app ouverte aujourd’hui."
    case .en: return "No app opened today."
    }
  }

  var isRtl: Bool { self == .ar }
}

struct AppRow: Identifiable {
  let id: String
  let token: ApplicationToken?
  let name: String
  let minutes: Int
}

struct ByAppModel {
  let lang: ReportLang
  let dark: Bool
  let rows: [AppRow]
}

struct ByAppReport: DeviceActivityReportScene {
  let context: DeviceActivityReport.Context
  let content: (ByAppModel) -> ByAppView
  private let lang: ReportLang
  private let dark: Bool

  init(lang: ReportLang, dark: Bool, content: @escaping (ByAppModel) -> ByAppView) {
    self.lang = lang
    self.dark = dark
    self.context = DeviceActivityReport.Context("byApp-\(lang.rawValue)-\(dark ? "dark" : "light")")
    self.content = content
  }

  func makeConfiguration(representing data: DeviceActivityResults<DeviceActivityData>) async -> ByAppModel {
    var seconds: [String: (token: ApplicationToken?, name: String, total: TimeInterval)] = [:]
    for await day in data {
      for await segment in day.activitySegments {
        for await category in segment.categories {
          for await app in category.applications {
            let name = app.application.localizedDisplayName ?? app.application.bundleIdentifier ?? "?"
            let key = app.application.bundleIdentifier ?? name
            let previous = seconds[key]?.total ?? 0
            seconds[key] = (app.application.token, name, previous + app.totalActivityDuration)
          }
        }
      }
    }
    let rows = seconds
      .map { AppRow(id: $0.key, token: $0.value.token, name: $0.value.name, minutes: Int($0.value.total / 60)) }
      .filter { $0.minutes > 0 }
      .sorted { $0.minutes > $1.minutes }
    return ByAppModel(lang: lang, dark: dark, rows: rows)
  }
}

// identity/colors.md, same values as src/ui/theme (colors / night)
private enum Palette {
  static func hex(_ v: UInt32) -> Color {
    Color(red: Double((v >> 16) & 0xFF) / 255, green: Double((v >> 8) & 0xFF) / 255, blue: Double(v & 0xFF) / 255)
  }
  static let ink = hex(0x24161D)
  static let ink2 = hex(0x6B5A62)
  static let blue = hex(0x1D5C9E)
  static let track = hex(0xE9DFD3)
  static let nightInk = hex(0xF5EEE6)
  static let nightInk2 = hex(0xB4A9B0)
  static let nightBlue = hex(0x8DB8EE)
  static let nightTrack = hex(0x2A3558)
}

struct ByAppView: View {
  let model: ByAppModel

  var body: some View {
    let ink = model.dark ? Palette.nightInk : Palette.ink
    let ink2 = model.dark ? Palette.nightInk2 : Palette.ink2
    let track = model.dark ? Palette.nightTrack : Palette.track
    let bar = model.dark ? Palette.nightBlue : Palette.blue
    let top = max(1, model.rows.first?.minutes ?? 1)

    ScrollView(showsIndicators: false) {
      VStack(alignment: .leading, spacing: 10) {
        if model.rows.isEmpty {
          Text(model.lang.empty)
            .font(.system(.subheadline, design: .rounded))
            .foregroundStyle(ink2)
            .frame(maxWidth: .infinity, alignment: .leading)
        }
        ForEach(model.rows) { row in
          VStack(alignment: .leading, spacing: 5) {
            HStack(spacing: 8) {
              if let token = row.token {
                Label(token)
                  .labelStyle(.titleAndIcon)
                  .font(.system(.subheadline, design: .rounded).weight(.semibold))
                  .foregroundStyle(ink)
                  .lineLimit(1)
              } else {
                Text(row.name)
                  .font(.system(.subheadline, design: .rounded).weight(.semibold))
                  .foregroundStyle(ink)
                  .lineLimit(1)
              }
              Spacer(minLength: 8)
              Text(model.lang.minutes(row.minutes))
                .font(.system(.subheadline, design: .rounded).monospacedDigit())
                .foregroundStyle(ink2)
            }
            GeometryReader { geo in
              ZStack(alignment: .leading) {
                Capsule().fill(track)
                Capsule().fill(bar)
                  .frame(width: max(6, geo.size.width * CGFloat(row.minutes) / CGFloat(top)))
              }
            }
            .frame(height: 6)
            .accessibilityHidden(true)
          }
          .accessibilityElement(children: .combine)
        }
      }
      .padding(.vertical, 2)
    }
    .environment(\.layoutDirection, model.lang.isRtl ? .rightToLeft : .leftToRight)
    .background(Color.clear)
  }
}
