// modules/usage-android/android/src/main/java/expo/modules/mkusage/GuardService.kt
package expo.modules.mkusage

import android.app.Service
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.ServiceInfo
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.os.PowerManager

/**
 * Light guard (D-050): sleeps with the screen off, checks every 30 s under the limit and every 2 s
 * near or past it. Counts today's time, sends the 50/80/100 % and evening messages and opens the block screen.
 */
class GuardService : Service() {
  companion object {
    private const val SLOW_MS = 30_000L
    private const val FAST_MS = 2_000L
    private const val NEAR_MS = 2 * 60_000L
    private const val LOOKBACK_MS = 3 * 60 * 60_000L

    fun start(ctx: Context) {
      val store = Store(ctx)
      if (GuardPlan.parse(store.planJson) == null || store.pickedPackages().isEmpty()) return
      val i = Intent(ctx, GuardService::class.java)
      try {
        if (Build.VERSION.SDK_INT >= 26) ctx.startForegroundService(i) else ctx.startService(i)
      } catch (e: Exception) { /* not allowed right now (background start); the next app open retries */ }
    }
  }

  private val handler = Handler(Looper.getMainLooper())
  private lateinit var store: Store
  private var tracker: Tracker? = null
  private var trackerDay: String? = null
  private var catchUp = false
  private var screenOn = true
  private val tick = Runnable { runTick() }
  private val screen = object : BroadcastReceiver() {
    override fun onReceive(c: Context, i: Intent) {
      screenOn = i.action == Intent.ACTION_SCREEN_ON
      handler.removeCallbacks(tick)
      if (screenOn) handler.post(tick)
    }
  }

  override fun onCreate() {
    super.onCreate()
    store = Store(this)
    screenOn = getSystemService(PowerManager::class.java)?.isInteractive ?: true
    val filter = IntentFilter().apply { addAction(Intent.ACTION_SCREEN_ON); addAction(Intent.ACTION_SCREEN_OFF) }
    if (Build.VERSION.SDK_INT >= 33) registerReceiver(screen, filter, Context.RECEIVER_NOT_EXPORTED) else registerReceiver(screen, filter)
  }

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    val plan = GuardPlan.parse(store.planJson)
    if (plan == null || store.pickedPackages().isEmpty()) { stopSelf(); return START_NOT_STICKY }
    Notifier.channels(this, plan)
    val n = Notifier.ongoing(this, plan)
    if (Build.VERSION.SDK_INT >= 34) startForeground(Notifier.ONGOING_ID, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE)
    else startForeground(Notifier.ONGOING_ID, n)
    tracker = null // the plan or the picked apps may have changed: count again from midnight
    handler.removeCallbacks(tick)
    handler.post(tick)
    return START_STICKY
  }

  override fun onDestroy() {
    handler.removeCallbacks(tick)
    try { unregisterReceiver(screen) } catch (e: IllegalArgumentException) { }
    super.onDestroy()
  }

  override fun onBind(intent: Intent?): IBinder? = null

  private fun runTick() {
    if (!screenOn) return
    val plan = GuardPlan.parse(store.planJson) ?: run { stopSelf(); return }
    if (!Perms.usage(this)) { handler.postDelayed(tick, SLOW_MS); return } // access revoked: no counting, no blocking
    val now = System.currentTimeMillis()
    val day = Day.key(now)
    if (store.day != day) { store.resetDay(day, plan.firstShieldId); tracker = null }
    val t = trackerFor(day, now)
    t.feed(Events.read(this, t.lastT + 1, now))
    val minutes = (t.totalMs(now) / 60_000L).toInt()

    thresholds(plan, day, minutes)
    catchUp = false
    if (Day.hour(now) in 21..22 && store.markSent("evening")) plan.pick(plan.eveningTexts, day, "evening")?.let { Notifier.alert(this, plan.appName, it, 4210) }

    val blocked = minutes >= plan.limitMinutes && now >= store.extraUntil
    if (blocked && t.pickedInFront() != null && Perms.overlay(this) && !BlockActivity.visible) BlockActivity.show(this)

    val extraLeft = store.extraUntil - now
    val near = minutes >= plan.limitMinutes - 2 || (extraLeft in 1..NEAR_MS)
    handler.postDelayed(tick, if (near) FAST_MS else SLOW_MS)
  }

  private fun trackerFor(day: String, now: Long): Tracker {
    tracker?.let { if (trackerDay == day) return it }
    val from = Day.start(now)
    val t = Tracker(store.pickedPackages(), from)
    t.feed(Events.read(this, from - LOOKBACK_MS, now))
    tracker = t
    trackerDay = day
    catchUp = true
    return t
  }

  /** After a fresh count, 50 % and 80 % already passed stay silent; 100 % still speaks (iOS quietUntil). */
  private fun thresholds(plan: GuardPlan, day: String, minutes: Int) {
    val slots = listOf(Triple("at50", plan.at50, plan.at50Texts), Triple("at80", plan.at80, plan.at80Texts), Triple("at100", plan.limitMinutes, plan.at100Texts))
    for ((slot, at, texts) in slots) {
      if (minutes < at || !store.markSent(slot)) continue
      if (catchUp && slot != "at100") continue
      val id = when (slot) { "at50" -> 4202; "at80" -> 4203; else -> 4204 }
      plan.pick(texts, day, slot)?.let { Notifier.alert(this, plan.appName, it, id) }
    }
  }
}
