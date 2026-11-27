package expo.modules.mkusage

import org.json.JSONObject

/** The `live` block of the widget JSON (src/core/live/live.ts, D-064). */
data class LiveConfig(
  val on: Boolean, val from: Int, val limit: Int,
  val title: String, val chipLeft: String, val chipOver: String,
) {
  companion object {
    fun parse(json: String?): LiveConfig? = try {
      val root = JSONObject(json ?: return null)
      val live = root.optJSONObject("live") ?: return null
      val text = live.optJSONObject("text") ?: JSONObject()
      if (!live.optBoolean("on", false) || live.isNull("from") || root.isNull("limit")) null
      else LiveConfig(
        true, live.getInt("from"), root.getInt("limit"),
        text.optString("title", "{hp} HP"), text.optString("chipLeft", "{n}"), text.optString("chipOver", "+{n}"),
      )
    } catch (e: Exception) { null }
  }
}

/**
 * What the guard notification shows when the camera-bar switch is on (D-064): مخيّخ's mood as the
 * small icon, «مخيّخ: 72 HP» and the minutes line. From 80 % of the limit it asks Android 16+ to
 * promote it to a Live Update (status-bar chip). Pure, so it is unit tested without Android.
 */
data class LiveNote(
  val mood: BrainMood, val title: String, val line: String, val over: Boolean,
  val promote: Boolean, val chip: String, val progress: Int, val max: Int,
) {
  /** Changes only when what the notification shows changes, so the service skips identical re-posts. */
  val key: String get() = "${mood.name}|$title|$line|$promote|$chip"

  companion object {
    fun of(state: BrainState, config: LiveConfig, minutes: Int): LiveNote {
      val left = config.limit - minutes
      return LiveNote(
        mood = state.mood,
        title = config.title.replace("{hp}", state.hp.toString()),
        line = state.line,
        over = state.over,
        promote = minutes >= config.from,
        chip = chipText(config, left),
        progress = minutes.coerceIn(0, config.limit),
        max = config.limit,
      )
    }

    /** Same rule as chipText in src/core/live/live.ts: at most 7 characters, so the chip never cuts it. */
    fun chipText(config: LiveConfig, minutesLeft: Int): String {
      val n = Math.min(999, Math.abs(minutesLeft)).toString()
      return (if (minutesLeft > 0) config.chipLeft else config.chipOver).replace("{n}", n).take(7)
    }
  }
}
