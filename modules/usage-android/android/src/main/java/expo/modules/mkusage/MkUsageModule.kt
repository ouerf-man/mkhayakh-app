package expo.modules.mkusage

import android.content.Context
import android.content.Intent
import android.net.Uri
import android.provider.Settings
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class MkUsageModule : Module() {
  private val ctx: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  /** Opens a settings page for this app, then the generic page, then general settings. Never throws to JS. */
  private fun open(action: String, withPackage: Boolean = true) {
    val base = Intent(action).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    val tries = buildList {
      if (withPackage) add(Intent(base).setData(Uri.parse("package:${ctx.packageName}")))
      add(base)
      add(Intent(Settings.ACTION_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
    }
    for (i in tries) {
      try { ctx.startActivity(i); return } catch (e: Exception) { /* try the next page */ }
    }
  }

  override fun definition() = ModuleDefinition {
    Name("MkUsage")

    Function("hasUsageAccess") { Perms.usage(ctx) }
    Function("canDrawOverlays") { Perms.overlay(ctx) }
    Function("openUsageAccessSettings") { open(Settings.ACTION_USAGE_ACCESS_SETTINGS) }
    Function("openOverlaySettings") { open(Settings.ACTION_MANAGE_OVERLAY_PERMISSION) }
    Function("openBatterySettings") { open(Settings.ACTION_APPLICATION_DETAILS_SETTINGS) }
    Function("wasAsked") { Store(ctx).asked }
    Function("markAsked") { Store(ctx).asked = true }

    AsyncFunction("listLauncherApps") { Apps.launcher(ctx) }
    AsyncFunction("getApps") { pkgs: List<String> -> pkgs.mapNotNull { Apps.info(ctx, it) } }

    Function("getPickedApps") {
      val store = Store(ctx)
      val kept = store.picked().filter { Apps.installed(ctx, it.first) }
      if (kept.size != store.picked().size) store.setPicked(kept)
      kept.map { mapOf("packageName" to it.first, "label" to it.second) }
    }
    Function("setPickedApps") { apps: List<Map<String, String>>, today: String ->
      val store = Store(ctx)
      store.setPicked(apps.mapNotNull { a -> a["packageName"]?.let { it to (a["label"] ?: it) } })
      if (store.since == null) store.since = today
      GuardService.start(ctx)
    }
    Function("monitoringSince") { Store(ctx).since }

    Function("queryEvents") { from: Double, to: Double ->
      Events.read(ctx, from.toLong(), to.toLong()).map {
        mapOf("pkg" to it.pkg, "cls" to it.cls, "kind" to it.kind.name.lowercase(), "t" to it.t.toDouble())
      }
    }

    Function("setPlan") { json: String ->
      Store(ctx).planJson = json
      GuardService.start(ctx)
    }
    Function("setWidget") { json: String ->
      Store(ctx).widgetJson = json
      BrainWidget.refresh(ctx)
    }
    Function("getTaps") { date: String ->
      val (back, extra) = Store(ctx).taps(date)
      mapOf("back" to back, "extra" to extra)
    }
  }
}
