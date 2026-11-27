package expo.modules.mkusage

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

/**
 * The user swiped the guard notification away (Android 14+ allows it). Live Update rules say a
 * dismissed notification must not be re-posted, so GuardService stops changing it for the rest of
 * the day (D-064).
 */
class LiveDismissReceiver : BroadcastReceiver() {
  override fun onReceive(ctx: Context, intent: Intent) {
    Store(ctx).setLiveDismissed(Day.key(System.currentTimeMillis()))
  }
}
