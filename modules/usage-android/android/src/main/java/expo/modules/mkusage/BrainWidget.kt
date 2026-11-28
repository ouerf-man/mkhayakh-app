package expo.modules.mkusage

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.net.Uri
import android.view.View
import android.widget.RemoteViews
import org.json.JSONObject

/**
 * 2×2 brain widget (docs/specs/2026-11-26-nudges-and-brain-widget-design.md): مخيّخ in today's
 * mood, HP and the minutes-left line. The app sends the minutes→HP table with `setWidget` (the HP
 * formula stays in TypeScript); GuardService passes today's tracked minutes to [update].
 */
class BrainWidget : AppWidgetProvider() {
  override fun onUpdate(ctx: Context, manager: AppWidgetManager, ids: IntArray) = refresh(ctx)

  companion object {
    /**
     * Called by GuardService on every check. Re-renders only when what the widget shows changes:
     * the mood band, or the minutes-left line (at most once a tracked minute). A new day always
     * renders once, so this also covers midnight.
     */
    fun update(ctx: Context, minutes: Int) {
      val store = Store(ctx)
      val day = Day.key(System.currentTimeMillis())
      store.setWidgetMinutes(day, minutes)
      val state = BrainState.from(store.widgetJson, day, minutes)
      if (store.widgetShown(day) == state.key) return
      render(ctx, store, day, state)
    }

    /** Redraws now with the last minutes seen today (after `setWidget`, on placement, periodic update). */
    fun refresh(ctx: Context) {
      val store = Store(ctx)
      val day = Day.key(System.currentTimeMillis())
      render(ctx, store, day, BrainState.from(store.widgetJson, day, store.widgetMinutes(day)))
    }

    private fun render(ctx: Context, store: Store, day: String, state: BrainState) {
      val manager = AppWidgetManager.getInstance(ctx)
      val ids = manager.getAppWidgetIds(ComponentName(ctx, BrainWidget::class.java))
      store.setWidgetShown(day, state.key)
      if (ids.isEmpty()) return
      val views = RemoteViews(ctx.packageName, R.layout.mk_brain_widget).apply {
        setImageViewResource(R.id.mk_widget_mascot, state.mood.drawable)
        setTextViewText(R.id.mk_widget_hp, state.hp.toString())
        setTextViewText(R.id.mk_widget_hp_label, state.hpLabel)
        setTextViewText(R.id.mk_widget_line, state.line)
        setTextColor(R.id.mk_widget_line, if (state.over) PINK_DEEP else INK)
        setViewVisibility(R.id.mk_widget_line, if (state.line.isEmpty()) View.GONE else View.VISIBLE)
        setContentDescription(R.id.mk_widget_root, "${state.hp} ${state.hpLabel}. ${state.line}")
        setOnClickPendingIntent(R.id.mk_widget_root, openApp(ctx, state.url))
      }
      manager.updateAppWidget(ids, views)
    }

    private fun openApp(ctx: Context, url: String): PendingIntent? {
      val deepLink = Intent(Intent.ACTION_VIEW, Uri.parse(url)).setPackage(ctx.packageName)
      val intent = if (deepLink.resolveActivity(ctx.packageManager) != null) deepLink
        else ctx.packageManager.getLaunchIntentForPackage(ctx.packageName) ?: return null
      intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      return PendingIntent.getActivity(ctx, 7301, intent, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
    }

    private val INK = Color.parseColor("#24161D")
    private val PINK_DEEP = Color.parseColor("#B8386E")
  }
}

enum class BrainMood(val drawable: Int, val notifyIcon: Int) {
  HAPPY(R.drawable.mk_widget_happy, R.drawable.mk_notify_happy),
  OK(R.drawable.mk_widget_ok, R.drawable.mk_notify_ok),
  TIRED(R.drawable.mk_widget_tired, R.drawable.mk_notify_tired),
  ROTTING(R.drawable.mk_widget_rotting, R.drawable.mk_notify_rotting),
  YOGURT(R.drawable.mk_widget_yogurt, R.drawable.mk_notify_yogurt);

  companion object {
    fun of(hp: Int): BrainMood = when {
      hp >= 80 -> HAPPY
      hp >= 60 -> OK
      hp >= 40 -> TIRED
      hp >= 20 -> ROTTING
      else -> YOGURT
    }
  }
}

/** What the widget shows, read from the app's `mk.widget` JSON (same contract as iOS). */
data class BrainState(
  val hp: Int,
  val mood: BrainMood,
  val hpLabel: String,
  val line: String,
  val over: Boolean,
  val url: String,
) {
  /** Changes only when the picture changes, so GuardService can skip identical redraws. */
  val key: String get() = "${mood.name}|$hp|$line"

  companion object {
    private const val DEFAULT_URL = "mkhayakh://"

    fun from(json: String?, day: String, minutes: Int): BrainState {
      val root = try { json?.let { JSONObject(it) } } catch (e: Exception) { null } ?: JSONObject()
      val text = root.optJSONObject("text") ?: JSONObject()
      val hpLabel = text.optString("hp", "HP")
      val url = root.optString("url", DEFAULT_URL).ifEmpty { DEFAULT_URL }
      val rows = root.optJSONObject("days")?.optJSONArray(day)
      if (rows == null || rows.length() == 0) {
        return BrainState(100, BrainMood.HAPPY, hpLabel, text.optString("empty", ""), false, url)
      }
      var hp = 100
      for (i in 0 until rows.length()) {
        val row = rows.optJSONArray(i) ?: continue
        if (row.length() < 2) continue
        if (row.optInt(0) > minutes) break
        hp = row.optInt(1, hp)
      }
      hp = hp.coerceIn(0, 100)
      // Each day's own limit (a taper's new limit starts tomorrow); older tables have only "limit".
      val limits = root.optJSONObject("limits")
      val limit = if (limits != null && limits.has(day)) limits.optInt(day, 0) else root.optInt("limit", 0)
      val left = limit - minutes
      val line = if (left > 0) text.optString("left", "{n}").replace("{n}", left.toString()) else text.optString("over", "")
      return BrainState(hp, BrainMood.of(hp), hpLabel, line, left <= 0, url)
    }
  }
}
