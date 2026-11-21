package expo.modules.mkusage

import android.app.usage.UsageEvents
import android.app.usage.UsageStatsManager
import android.content.Context

object Events {
  // ACTIVITY_RESUMED (1) / ACTIVITY_PAUSED (2) keep the old MOVE_TO_* values; 16 = SCREEN_NON_INTERACTIVE, 26 = DEVICE_SHUTDOWN.
  fun read(ctx: Context, from: Long, to: Long): List<Ev> {
    if (to <= from) return emptyList()
    val usm = ctx.getSystemService(UsageStatsManager::class.java) ?: return emptyList()
    val q = usm.queryEvents(from, to) ?: return emptyList()
    val e = UsageEvents.Event()
    val out = ArrayList<Ev>()
    while (q.hasNextEvent()) {
      q.getNextEvent(e)
      val kind = when (e.eventType) { 1 -> Kind.FG; 2 -> Kind.BG; 16, 26 -> Kind.OFF; else -> null } ?: continue
      out.add(Ev(e.packageName ?: "", e.className ?: "", kind, e.timeStamp))
    }
    return out
  }
}
