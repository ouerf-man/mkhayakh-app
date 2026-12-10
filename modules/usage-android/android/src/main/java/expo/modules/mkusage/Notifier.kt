// modules/usage-android/android/src/main/java/expo/modules/mkusage/Notifier.kt
package expo.modules.mkusage

import android.annotation.TargetApi
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.graphics.drawable.Icon
import android.os.Build

object Notifier {
  const val ONGOING_ID = 4201
  private const val GUARD = "mk.guard"
  private const val ALERTS = "mk.alerts"

  fun channels(ctx: Context, plan: GuardPlan) {
    if (Build.VERSION.SDK_INT < 26) return
    val nm = ctx.getSystemService(NotificationManager::class.java)
    nm.createNotificationChannel(NotificationChannel(GUARD, plan.ongoingTitle, NotificationManager.IMPORTANCE_LOW).apply { setShowBadge(false) })
    nm.createNotificationChannel(NotificationChannel(ALERTS, plan.appName, NotificationManager.IMPORTANCE_DEFAULT))
  }

  private fun builder(ctx: Context, channel: String): Notification.Builder =
    if (Build.VERSION.SDK_INT >= 26) Notification.Builder(ctx, channel) else @Suppress("DEPRECATION") Notification.Builder(ctx)

  private fun openApp(ctx: Context): PendingIntent? =
    ctx.packageManager.getLaunchIntentForPackage(ctx.packageName)?.let {
      PendingIntent.getActivity(ctx, 0, it, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
    }

  /**
   * The guard service's notification. Without [live] (camera-bar switch off, or no table from the
   * app yet) it is the plain «Mkhayakh يراقب» line of D-050. With it (D-064): مخيّخ's mood icon,
   * HP and minutes line, and from 80 % on Android 16+ a promoted Live Update with a status-bar chip.
   */
  fun ongoing(ctx: Context, plan: GuardPlan, live: LiveNote? = null): Notification {
    val b = builder(ctx, GUARD).setOngoing(true).setContentIntent(openApp(ctx)).setShowWhen(false)
    if (live == null) {
      return b.setSmallIcon(R.drawable.mk_notify).setContentTitle(plan.ongoingTitle).setContentText(plan.ongoingBody).build()
    }
    b.setSmallIcon(live.mood.notifyIcon)
      .setContentTitle(live.title)
      .setContentText(live.line)
      .setDeleteIntent(dismissed(ctx))
    if (Build.VERSION.SDK_INT >= 36 && live.promote) {
      // Some Android 16 builds lack part of the Live Update API (setRequestPromotedOngoing is
      // missing on them: Play Vitals, 1.0.3 vc6). Fall back to the plain mood notification there
      // instead of crashing the guard service.
      try { promote(ctx, b, live) } catch (e: LinkageError) { /* not promoted */ }
    }
    return b.build()
  }

  /** Android 16+ Live Update (API 36): progress = minutes used of the limit, the mascot rides the bar. */
  @TargetApi(36)
  private fun promote(ctx: Context, b: Notification.Builder, live: LiveNote) {
    val color = if (live.over) PINK_DEEP else BLUE
    b.setStyle(
      Notification.ProgressStyle()
        .setProgressSegments(listOf(Notification.ProgressStyle.Segment(live.max).setColor(color)))
        .setProgress(live.progress)
        .setProgressTrackerIcon(Icon.createWithResource(ctx, live.mood.drawable)),
    )
      .setShortCriticalText(live.chip)
      .setRequestPromotedOngoing(true)
  }

  private fun dismissed(ctx: Context): PendingIntent = PendingIntent.getBroadcast(
    ctx, 7302, Intent(ctx, LiveDismissReceiver::class.java), PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT,
  )

  /** Re-posts the guard notification when the camera-bar picture changed (at most once a tracked minute). */
  fun refreshOngoing(ctx: Context, plan: GuardPlan, minutes: Int) {
    val store = Store(ctx)
    val day = Day.key(System.currentTimeMillis())
    if (store.liveDismissed(day)) return
    val config = LiveConfig.parse(store.widgetJson)
    val live = config?.let { LiveNote.of(BrainState.from(store.widgetJson, day, minutes), it, minutes) }
    val key = live?.key ?: "plain"
    if (store.liveShown(day) == key) return
    store.setLiveShown(day, key)
    try { ctx.getSystemService(NotificationManager::class.java).notify(ONGOING_ID, ongoing(ctx, plan, live)) } catch (e: SecurityException) { /* D-019 */ }
  }

  /** Today's camera-bar note with the last minutes seen, for the service start. */
  fun liveNow(ctx: Context): LiveNote? {
    val store = Store(ctx)
    val day = Day.key(System.currentTimeMillis())
    val config = LiveConfig.parse(store.widgetJson) ?: return null
    val minutes = store.widgetMinutes(day)
    return LiveNote.of(BrainState.from(store.widgetJson, day, minutes), config, minutes)
  }

  private val BLUE = Color.parseColor("#1D5C9E")
  private val PINK_DEEP = Color.parseColor("#B8386E")

  /** Minimal notification for a start without a plan: startForeground must still be called in time. */
  fun fallback(ctx: Context, title: String): Notification {
    if (Build.VERSION.SDK_INT >= 26) ctx.getSystemService(NotificationManager::class.java)
      .createNotificationChannel(NotificationChannel(GUARD, title, NotificationManager.IMPORTANCE_LOW).apply { setShowBadge(false) })
    return builder(ctx, GUARD).setSmallIcon(R.drawable.mk_notify).setContentTitle(title).setOngoing(true).build()
  }

  fun alert(ctx: Context, title: String, body: String, id: Int) {
    val n = builder(ctx, ALERTS).setSmallIcon(R.drawable.mk_notify).setContentTitle(title).setContentText(body)
      .setStyle(Notification.BigTextStyle().bigText(body)).setAutoCancel(true).setContentIntent(openApp(ctx)).build()
    try { ctx.getSystemService(NotificationManager::class.java).notify(id, n) } catch (e: SecurityException) { /* notifications are optional (D-019) */ }
  }
}
