// modules/usage-android/android/src/main/java/expo/modules/mkusage/BlockActivity.kt
package expo.modules.mkusage

import android.app.Activity
import android.content.Context

class BlockActivity : Activity() {
  companion object {
    @Volatile var visible = false
    fun show(ctx: Context) { }
  }
}
