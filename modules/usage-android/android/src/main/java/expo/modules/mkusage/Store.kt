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
