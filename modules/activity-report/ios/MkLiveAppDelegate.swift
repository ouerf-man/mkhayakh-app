import ExpoModulesCore
import UIKit

/// Registers the Live Activity background refresh before launch ends (BGTaskScheduler requires it)
/// and asks for one each time the app goes to the background (D-064).
public class MkLiveAppDelegate: ExpoAppDelegateSubscriber {
  public func application(_ application: UIApplication, didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]? = nil) -> Bool {
    MkLiveActivity.registerRefresh()
    return true
  }

  public func applicationDidEnterBackground(_ application: UIApplication) {
    MkLiveActivity.scheduleRefresh()
  }
}
