package expo.modules.mkusage

import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.drawable.Drawable
import android.util.Base64
import java.io.ByteArrayOutputStream

object Apps {
  private const val ICON_PX = 96

  fun launcher(ctx: Context): List<Map<String, String>> {
    val pm = ctx.packageManager
    val intent = Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER)
    return pm.queryIntentActivities(intent, 0)
      .map { it.activityInfo.packageName }
      .distinct()
      .filter { it != ctx.packageName }
      .mapNotNull { info(ctx, it) }
      .sortedBy { it["label"]?.lowercase() }
  }

  fun info(ctx: Context, pkg: String): Map<String, String>? = try {
    val pm = ctx.packageManager
    val ai = pm.getApplicationInfo(pkg, 0)
    mapOf("packageName" to pkg, "label" to pm.getApplicationLabel(ai).toString(), "icon" to dataUri(pm.getApplicationIcon(ai)))
  } catch (e: PackageManager.NameNotFoundException) { null }

  fun installed(ctx: Context, pkg: String): Boolean = try {
    ctx.packageManager.getApplicationInfo(pkg, 0); true
  } catch (e: PackageManager.NameNotFoundException) { false }

  private fun dataUri(d: Drawable): String {
    val bmp = Bitmap.createBitmap(ICON_PX, ICON_PX, Bitmap.Config.ARGB_8888)
    val c = Canvas(bmp)
    d.setBounds(0, 0, ICON_PX, ICON_PX)
    d.draw(c)
    val out = ByteArrayOutputStream()
    bmp.compress(Bitmap.CompressFormat.PNG, 100, out)
    return "data:image/png;base64," + Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP)
  }
}
