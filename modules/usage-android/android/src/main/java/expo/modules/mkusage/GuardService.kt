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
import android.os.HandlerThread
import android.os.IBinder
import android.os.PowerManager
import android.util.Log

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
      val i = Intent(ctx, GuardService::class.java)
      if (GuardPlan.parse(store.planJson) == null || store.pickedPackages().isEmpty()) {
        try { ctx.stopService(i) } catch (e: Exception) { }
        return
      }
      try {
        if (Build.VERSION.SDK_INT >= 26) ctx.startForegroundService(i) else ctx.startService(i)
      } catch (e: Exception) { /* not allowed right now (background start); the next app open retries */ }
    }
  }

  private lateinit var thread: HandlerThread
  private lateinit var handler: Handler
  private lateinit var store: Store
  private var tracker: Tracker? = null
  private var trackerDay: String? = null
  private var trackerPicked: Set<String> = emptySet()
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
    thread = HandlerThread("mk-guard").also { it.start() }
    handler = Handler(thread.looper)
    screenOn = getSystemService(PowerManager::class.java)?.isInteractive ?: true
    val filter = IntentFilter().apply { addAction(Intent.ACTION_SCREEN_ON); addAction(Intent.ACTION_SCREEN_OFF) }
    if (Build.VERSION.SDK_INT >= 33) registerReceiver(screen, filter, Context.RECEIVER_NOT_EXPORTED) else registerReceiver(screen, filter)
  }

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    val plan = GuardPlan.parse(store.planJson)
    try {
      val n = if (plan != null) {
        Notifier.channels(this, plan)
        // Swiped away today (D-064): keep the plain line, like refreshOngoing does.
        val dismissed = store.liveDismissed(Day.key(System.currentTimeMillis()))
        Notifier.ongoing(this, plan, if (dismissed) null else Notifier.liveNow(this))
      } else {
        val label = applicationInfo.loadLabel(packageManager).toString()
        Notifier.fallback(this, label)
      }
      if (Build.VERSION.SDK_INT >= 34) startForeground(Notifier.ONGOING_ID, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE)
      else startForeground(Notifier.ONGOING_ID, n)
    } catch (e: Exception) { // e.g. Android 15 refuses a foreground start from the background: do not crash-loop
      stopSelf(); return START_NOT_STICKY
    }
    if (plan == null || store.pickedPackages().isEmpty()) { stopSelf(); return START_NOT_STICKY }
    handler.removeCallbacks(tick)
    handler.post(tick)
    return START_STICKY
  }

  override fun onDestroy() {
    handler.removeCallbacks(tick)
    thread.quitSafely()
    try { unregisterReceiver(screen) } catch (e: IllegalArgumentException) { }
    super.onDestroy()
  }

  override fun onBind(intent: Intent?): IBinder? = null

  private fun runTick() {
    if (!screenOn) return
    var delay = SLOW_MS
    try { delay = check(); if (delay == Long.MAX_VALUE) return } catch (e: Exception) { Log.w("MkGuard", "tick failed", e) }
    handler.postDelayed(tick, delay)
  }

  /** One check; returns the wait before the next one (0 = stopped, do not repost). */
  private fun check(): Long {
    val plan = GuardPlan.parse(store.planJson)
    if (plan == null || store.pickedPackages().isEmpty()) { stopSelf(); return Long.MAX_VALUE }
    if (!Perms.usage(this)) return SLOW_MS // access revoked: no counting, no blocking
    val now = System.currentTimeMillis()
    val day = Day.key(now)
    if (store.day != day) { store.resetDay(day, plan.firstShieldId); tracker = null }
    val t = trackerFor(day, now)
    t.feed(Events.read(this, t.lastT + 1, now))
    val minutes = (t.totalMs(now) / 60_000L).toInt()

    thresholds(plan, day, minutes)
    BrainWidget.update(this, minutes) // no-op unless what the widget shows changed (D-060)
    Notifier.refreshOngoing(this, plan, minutes) // camera bar (D-064): same rule, own key
    catchUp = false
    if (Day.hour(now) in 21..22 && store.markSent("evening")) plan.pick(plan.eveningTexts, day, "evening")?.let { Notifier.alert(this, plan.appName, it, 4210) }

    val blocked = minutes >= plan.limitMinutes && now >= store.extraUntil
    if (blocked && t.pickedInFront() != null && Perms.overlay(this) && !BlockActivity.visible) BlockActivity.show(this)

    val extraLeft = store.extraUntil - now
    val near = (minutes >= plan.limitMinutes - 2 && now >= store.extraUntil) || extraLeft in 1..NEAR_MS
    return if (near) FAST_MS else SLOW_MS
  }

  private fun trackerFor(day: String, now: Long): Tracker {
    val picked = store.pickedPackages()
    tracker?.let { if (trackerDay == day && trackerPicked == picked) return it }
    val from = Day.start(now)
    val t = Tracker(picked, from)
    t.feed(Events.read(this, from - LOOKBACK_MS, now))
    tracker = t
    trackerDay = day
    trackerPicked = picked
    catchUp = true
    return t
  }

  /** After a fresh count, 50 % and 80 % already passed stay silent; 100 % still speaks (iOS quietUntil). */
  private fun thresholds(plan: GuardPlan, day: String, minutes: Int) {
    // A plan from an earlier day (app not opened since): its puzzle minute and streak count are stale.
    val stale = plan.day != null && plan.day != day
    val at80Texts = if (stale && plan.at80ForDay) emptyList() else plan.at80Texts
    val slots = listOfNotNull(
      Triple("at50", plan.at50, plan.at50Texts), Triple("at80", plan.at80, at80Texts), Triple("at100", plan.limitMinutes, plan.at100Texts),
      // D-059: low-HP puzzle nudge and over-limit alerts (iOS puts them on the 5-minute events).
      plan.lowHp?.takeIf { !stale }?.let { Triple("puzzle", it, plan.puzzleTexts) },
      Triple("over30", plan.limitMinutes + 30, plan.over30Texts), Triple("over60", plan.limitMinutes + 60, plan.over60Texts),
    )
    for ((slot, at, texts) in slots) {
      if (texts.isEmpty() || minutes < at || !store.markSent(slot)) continue
      if (catchUp && slot != "at100") continue
      val id = when (slot) { "at50" -> 4202; "at80" -> 4203; "at100" -> 4204; "puzzle" -> 4205; "over30" -> 4206; else -> 4207 }
      plan.pick(texts, day, slot)?.let { Notifier.alert(this, plan.appName, it, id) }
    }
  }
}
