import DeviceActivity
import ExpoModulesCore
import FamilyControls
import SwiftUI

/// Shows today's per-app minutes drawn by our ActivityReport extension (docs/specs/2026-11-20-per-app-usage-design.md).
class ActivityReportView: ExpoView {
  private var selection: String?
  private var context = "byApp-ar-light"
  private let host = UIHostingController<AnyView>(rootView: AnyView(EmptyView()))

  required init(appContext: AppContext? = nil) {
    super.init(appContext: appContext)
    clipsToBounds = true
    host.view.backgroundColor = .clear
    addSubview(host.view)
  }

  override func layoutSubviews() {
    super.layoutSubviews()
    host.view.frame = bounds
  }

  func update(selection: String?, context: String?) {
    if let selection { self.selection = selection }
    if let context { self.context = context }
    render()
  }

  private func render() {
    guard let selection, let decoded = Self.decode(selection) else {
      host.rootView = AnyView(EmptyView())
      return
    }
    let calendar = Calendar.current
    let start = calendar.startOfDay(for: Date())
    let end = calendar.date(byAdding: .day, value: 1, to: start) ?? Date()
    let filter = DeviceActivityFilter(
      segment: .daily(during: DateInterval(start: start, end: end)),
      users: .all,
      devices: .init([.iPhone]),
      applications: decoded.applicationTokens,
      categories: decoded.categoryTokens,
      webDomains: decoded.webDomainTokens
    )
    host.rootView = AnyView(
      DeviceActivityReport(DeviceActivityReport.Context(context), filter: filter)
        .background(Color.clear)
    )
  }

  private static func decode(_ base64: String) -> FamilyActivitySelection? {
    guard let data = Data(base64Encoded: base64) else { return nil }
    return try? JSONDecoder().decode(FamilyActivitySelection.self, from: data)
  }
}
