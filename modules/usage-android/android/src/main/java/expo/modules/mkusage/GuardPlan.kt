// modules/usage-android/android/src/main/java/expo/modules/mkusage/GuardPlan.kt
package expo.modules.mkusage

import org.json.JSONArray
import org.json.JSONObject

data class Shield(
  val id: String, val title: String, val subtitle: String, val mood: String,
  val back: String, val extra: String, val extraMinutes: Int, val nextId: String, val backTwin: String?,
)

/** Mirror of GuardPlan in src/platform/android/plan.ts (v1). */
data class GuardPlan(
  val rtl: Boolean, val appName: String, val limitMinutes: Int, val at50: Int, val at80: Int,
  val at50Texts: List<String>, val at80Texts: List<String>, val at100Texts: List<String>, val eveningTexts: List<String>,
  val firstShieldId: String, val shields: Map<String, Shield>, val ongoingTitle: String, val ongoingBody: String,
  // D-059 (absent in older plans): low-HP puzzle nudge and over-limit alerts.
  val lowHp: Int? = null, val puzzleTexts: List<String> = emptyList(),
  val over30Texts: List<String> = emptyList(), val over60Texts: List<String> = emptyList(),
  // The day the plan was built for (absent in older plans): the puzzle and a streak at80 line are for that day only.
  val day: String? = null, val at80ForDay: Boolean = false,
) {
  fun shield(id: String?): Shield = shields[id] ?: shields.getValue(firstShieldId)

  /** One variant per day and slot, like pickVariant on iOS. */
  fun pick(list: List<String>, day: String, slot: String): String? =
    if (list.isEmpty()) null else list[Math.floorMod("$day:$slot".hashCode(), list.size)]

  companion object {
    private fun strings(a: JSONArray) = (0 until a.length()).map { a.getString(it) }
    private fun optStrings(o: JSONObject, key: String) = o.optJSONArray(key)?.let { strings(it) } ?: emptyList()

    fun parse(json: String?): GuardPlan? = try {
      val o = JSONObject(json ?: return null)
      if (o.getInt("v") != 1) null else {
        val m = o.getJSONObject("messages")
        val arr = o.getJSONArray("shields")
        val shields = (0 until arr.length()).map { arr.getJSONObject(it) }.associate { s ->
          s.getString("id") to Shield(
            s.getString("id"), s.getString("title"), s.getString("subtitle"), s.getString("mood"),
            s.getString("back"), s.getString("extra"), s.getInt("extraMinutes"), s.getString("nextId"),
            if (s.isNull("backTwin")) null else s.getString("backTwin"),
          )
        }
        val ongoing = o.getJSONObject("ongoing")
        GuardPlan(
          o.getBoolean("rtl"), o.getString("appName"), o.getInt("limitMinutes"), o.getInt("at50"), o.getInt("at80"),
          strings(m.getJSONArray("at50")), strings(m.getJSONArray("at80")), strings(m.getJSONArray("at100")), strings(m.getJSONArray("evening")),
          o.getString("firstShieldId"), shields, ongoing.getString("title"), ongoing.getString("body"),
          if (o.isNull("lowHp") || !o.has("lowHp")) null else o.getInt("lowHp"),
          optStrings(m, "puzzle"), optStrings(m, "over30"), optStrings(m, "over60"),
          if (o.isNull("day")) null else o.getString("day"), o.optBoolean("at80ForDay", false),
        )
      }
    } catch (e: Exception) { null }
  }
}
