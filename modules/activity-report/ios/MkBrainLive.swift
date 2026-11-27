import Foundation
#if os(iOS)
import ActivityKit
#endif

// Camera bar (docs/specs/2026-11-27-mood-live-activity-design.md, D-064).
// This file exists twice, identical: modules/activity-report/ios (the app starts and updates the
// activity) and targets/BrainWidget (draws it). ActivityKit matches the two by type name.
// `npm run test:swift` checks the copies are the same.

/// What the Live Activity shows. The app fills every text, so the widget needs no strings file.
struct MkBrainState: Codable, Hashable {
  var hp: Int
  /// happy, ok, tired, rotting or yogurt (the widget image names are `mood-<mood>`).
  var mood: String
  var hpLabel: String
  /// «باقيلك 12 د» or «فات الحدّ».
  var line: String
  var over: Bool
  /// Shown instead of the HP when no update came for 30 min («حلّ باش نحدّث»).
  var staleLine: String
  /// Prefix before the last-update time («تحدّث»).
  var updatedLabel: String
  var updatedAt: Date
  var rtl: Bool
  var url: String

  /// Same picture, ignoring when it was computed.
  func sameView(as other: MkBrainState) -> Bool {
    var a = self; a.updatedAt = other.updatedAt
    return a == other
  }
}

#if os(iOS)
@available(iOS 16.1, *)
struct MkBrainAttributes: ActivityAttributes {
  typealias ContentState = MkBrainState
  /// Local day (YYYY-MM-DD) the activity belongs to: one activity a day, ended after midnight.
  var day: String
}
#endif
