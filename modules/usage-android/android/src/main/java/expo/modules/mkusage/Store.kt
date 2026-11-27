package expo.modules.mkusage

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject

/** Everything the service needs while JS sleeps, like the iOS App Group defaults. */
class Store(ctx: Context) {
  private val p = ctx.applicationContext.getSharedPreferences("mk.usage", Context.MODE_PRIVATE)

  var asked: Boolean
    get() = p.getBoolean("asked", false)
    set(v) { p.edit().putBoolean("asked", v).apply() }

  var since: String?
    get() = p.getString("since", null)
    set(v) { p.edit().putString("since", v).apply() }

  var planJson: String?
    get() = p.getString("plan", null)
    set(v) { p.edit().putString("plan", v).apply() }

  /** Brain widget table from the app (`setWidget`, same JSON as the iOS `mk.widget` key). */
  var widgetJson: String?
    get() = p.getString("w.json", null)
    set(v) { p.edit().putString("w.json", v).apply() }

  /** Last tracked minutes GuardService passed to BrainWidget.update today (0 on a new day). */
  fun widgetMinutes(day: String): Int = if (p.getString("w.minDay", null) == day) p.getInt("w.min", 0) else 0
  fun setWidgetMinutes(day: String, minutes: Int) {
    if (p.getString("w.minDay", null) == day && p.getInt("w.min", -1) == minutes) return
    p.edit().putString("w.minDay", day).putInt("w.min", minutes).apply()
  }

  /** What the widget last drew today (mood band, HP, line), so identical redraws are skipped. */
  fun widgetShown(day: String): String? = if (p.getString("w.shownDay", null) == day) p.getString("w.shown", null) else null
  fun setWidgetShown(day: String, key: String) { p.edit().putString("w.shownDay", day).putString("w.shown", key).apply() }

  /** What the guard notification last showed today (D-064), so identical re-posts are skipped. */
  fun liveShown(day: String): String? = if (p.getString("l.shownDay", null) == day) p.getString("l.shown", null) else null
  fun setLiveShown(day: String, key: String) { p.edit().putString("l.shownDay", day).putString("l.shown", key).apply() }

  /** The user swiped the guard notification away today: leave it alone until tomorrow. */
  fun liveDismissed(day: String): Boolean = p.getString("l.dismissed", null) == day
  fun setLiveDismissed(day: String) { p.edit().putString("l.dismissed", day).apply() }

  fun picked(): List<Pair<String, String>> {
    val arr = JSONArray(p.getString("picked", "[]"))
    return (0 until arr.length()).map { arr.getJSONObject(it).let { o -> o.getString("packageName") to o.optString("label") } }
  }

  fun setPicked(apps: List<Pair<String, String>>) {
    val arr = JSONArray()
    apps.forEach { (pkg, label) -> arr.put(JSONObject().put("packageName", pkg).put("label", label)) }
    p.edit().putString("picked", arr.toString()).apply()
  }

  fun pickedPackages(): Set<String> = picked().map { it.first }.toSet()

  fun taps(date: String): Pair<Int, Int> = p.getInt("back.$date", 0) to p.getInt("extra.$date", 0)
  fun addTap(kind: String, date: String) { p.edit().putInt("$kind.$date", p.getInt("$kind.$date", 0) + 1).apply() }

  // Guard state for the current day (GuardService, BlockActivity).
  val day: String? get() = p.getString("g.day", null)
  var shieldId: String?
    get() = p.getString("g.shield", null)
    set(v) { p.edit().putString("g.shield", v).apply() }
  var extraUntil: Long
    get() = p.getLong("g.extraUntil", 0L)
    set(v) { p.edit().putLong("g.extraUntil", v).apply() }

  fun resetDay(day: String, firstShieldId: String) {
    p.edit().putString("g.day", day).putString("g.shield", firstShieldId).putLong("g.extraUntil", 0L)
      .putStringSet("g.sent", emptySet()).apply()
  }

  /** True the first time `slot` is marked today. */
  fun markSent(slot: String): Boolean {
    val sent = p.getStringSet("g.sent", emptySet()) ?: emptySet()
    if (slot in sent) return false
    p.edit().putStringSet("g.sent", sent + slot).apply()
    return true
  }
}
