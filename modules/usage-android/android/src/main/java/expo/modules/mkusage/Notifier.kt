// modules/usage-android/android/src/main/java/expo/modules/mkusage/Notifier.kt
package expo.modules.mkusage

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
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

  fun ongoing(ctx: Context, plan: GuardPlan): Notification = builder(ctx, GUARD)
    .setSmallIcon(R.drawable.mk_notify)
    .setContentTitle(plan.ongoingTitle)
    .setContentText(plan.ongoingBody)
    .setOngoing(true)
    .setContentIntent(openApp(ctx))
    .build()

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
