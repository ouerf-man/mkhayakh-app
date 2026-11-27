import ExpoModulesCore
import WidgetKit

public class MkActivityReportModule: Module {
  public func definition() -> ModuleDefinition {
    Name("MkActivityReport")

    // The brain widget (targets/BrainWidget, D-060) redraws after the app writes a new HP table.
    Function("reloadWidgets") {
      WidgetCenter.shared.reloadTimelines(ofKind: "BrainWidget")
    }

    // Camera bar (D-064): start, update or end مخيّخ's Live Activity from the table just written.
    // Called from JS only while the app is open, so a start is allowed.
    AsyncFunction("syncLive") {
      await MkLiveActivity.sync(canStart: true)
    }

    View(ActivityReportView.self) {
      // Base64 JSON FamilyActivitySelection, as stored by react-native-device-activity.
      Prop("familyActivitySelection") { (view: ActivityReportView, value: String?) in
        view.update(selection: value, context: nil)
      }
      // Report scene name: "byApp-<lang>-<light|dark>" (targets/ActivityReport).
      Prop("context") { (view: ActivityReportView, value: String?) in
        view.update(selection: nil, context: value)
      }
    }
  }
}
