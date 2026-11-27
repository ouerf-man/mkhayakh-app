import ActivityKit
import BackgroundTasks
import Foundation

/// Starts, updates and ends مخيّخ's Live Activity (D-064). Only the app process can do this: the
/// Screen Time monitor extension can't see the app's activities (Apple forum 761577), and push needs
/// a server (D-001). So it runs on each app refresh and on background app refresh.
enum MkLiveActivity {
  static let appGroup = "group.com.raedouerfelli.mkhayakh"
  static let refreshTask = "com.raedouerfelli.mkhayakh.live"

  /// `canStart`: true only while the app is in the foreground (ActivityKit refuses a start otherwise).
  static func sync(canStart: Bool) async {
    guard #available(iOS 16.2, *) else { return }
    let now = Date()
    let today = MkLiveLogic.dayKey(now)
    let store = UserDefaults(suiteName: appGroup)
    let next = ActivityAuthorizationInfo().areActivitiesEnabled
      ? MkLiveLogic.desired(json: store?.string(forKey: "mk.widget"), date: today,
                            minutes: store?.integer(forKey: "mk.min.\(today)") ?? 0, now: now)
      : nil
    var running = false
    for activity in Activity<MkBrainAttributes>.activities {
      guard let next, activity.attributes.day == today, !running,
            activity.activityState == .active || activity.activityState == .stale else {
        await activity.end(nil, dismissalPolicy: .immediate)
        continue
      }
      running = true
      if MkLiveLogic.needsUpdate(current: activity.content.state, next: next) {
        await activity.update(ActivityContent(state: next, staleDate: MkLiveLogic.staleDate(now: now)))
      }
    }
    guard let next, !running, canStart else { return }
    do {
      _ = try Activity.request(attributes: MkBrainAttributes(day: today),
                               content: ActivityContent(state: next, staleDate: MkLiveLogic.staleDate(now: now)),
                               pushType: nil)
    } catch { /* turned off, too many activities, or not in the foreground: the widget still shows the brain */ }
  }

  /// Ask iOS for a background refresh while an activity runs. iOS picks the time (maybe never).
  static func scheduleRefresh() {
    guard #available(iOS 16.2, *), !Activity<MkBrainAttributes>.activities.isEmpty else { return }
    let request = BGAppRefreshTaskRequest(identifier: refreshTask)
    request.earliestBeginDate = Date(timeIntervalSinceNow: 15 * 60)
    try? BGTaskScheduler.shared.submit(request)
  }

  /// Registered at launch (MkLiveAppDelegate): reads today's minutes from the App Group, updates or
  /// ends the activity, asks for the next refresh.
  static func registerRefresh() {
    _ = BGTaskScheduler.shared.register(forTaskWithIdentifier: refreshTask, using: nil) { task in
      let work = Task {
        await sync(canStart: false)
        scheduleRefresh()
        task.setTaskCompleted(success: true)
      }
      task.expirationHandler = { work.cancel() }
    }
  }
}
