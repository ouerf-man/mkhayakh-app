// modules/usage-android/android/src/main/java/expo/modules/mkusage/BlockActivity.kt
package expo.modules.mkusage

import android.app.Activity
import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.os.Build
import android.os.Bundle
import android.util.TypedValue
import android.view.Gravity
import android.view.View
import android.view.ViewGroup
import android.view.WindowInsets
import android.view.WindowInsetsController
import android.window.OnBackInvokedDispatcher
import android.widget.ScrollView
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.TextView

/** Our shield (D-050): same texts, art and buttons as the iOS shield, drawn from the stored plan. Colors: identity/colors.md. */
class BlockActivity : Activity() {
  companion object {
    @Volatile var visible = false
    private val BG = Color.rgb(251, 246, 238)
    private val INK = Color.rgb(36, 22, 29)
    private val INK2 = Color.rgb(107, 90, 98)
    private val BLUE = Color.rgb(29, 92, 158)

    /**
     * Darija texts can start with a Latin word («Brain rot» …): first-strong detection would then lay the whole
     * paragraph out left-to-right and scramble the words. An RTL plan forces RTL; otherwise keep first-strong.
     */
    fun textDirectionFor(rtl: Boolean) = if (rtl) View.TEXT_DIRECTION_RTL else View.TEXT_DIRECTION_FIRST_STRONG

    fun show(ctx: Context) {
      ctx.startActivity(Intent(ctx, BlockActivity::class.java)
        .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_NO_ANIMATION))
    }
  }

  private fun dp(v: Int) = TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_DIP, v.toFloat(), resources.displayMetrics).toInt()

  private var acted = false

  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    if (Build.VERSION.SDK_INT >= 33) {
      onBackInvokedDispatcher.registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT) { goHome() }
    }
    render()
  }
  override fun onNewIntent(intent: Intent) { super.onNewIntent(intent); setIntent(intent); render() }

  override fun onResume() {
    super.onResume()
    // The block no longer applies (new day, or an extra is running): close without counting a tap.
    val store = Store(this)
    val now = System.currentTimeMillis()
    if (store.day != Day.key(now) || now < store.extraUntil) { finish(); return }
    visible = true
  }

  override fun onPause() { super.onPause(); visible = false }

  @Deprecated("Back leaves the blocked app like «نرجع», without a tap")
  override fun onBackPressed() { goHome() }

  private fun render() {
    acted = false
    val store = Store(this)
    val plan = GuardPlan.parse(store.planJson) ?: run { finish(); return }
    val s = plan.shield(store.shieldId)
    val art = when (s.mood) { "yogurt" -> R.drawable.mk_shield_yogurt; "rotting" -> R.drawable.mk_shield_rotting; else -> R.drawable.mk_shield_tired }

    val root = LinearLayout(this).apply {
      orientation = LinearLayout.VERTICAL
      gravity = Gravity.CENTER
      setBackgroundColor(BG)
      setPadding(dp(28), dp(48), dp(28), dp(40))
      layoutDirection = if (plan.rtl) View.LAYOUT_DIRECTION_RTL else View.LAYOUT_DIRECTION_LTR
      textDirection = textDirectionFor(plan.rtl) // inherited by every TextView below
    }
    // Mascot, title and subtitle sit centered in the space above the buttons, like the iOS shield.
    root.addView(space(), LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, 0, 1f))
    root.addView(ImageView(this).apply { setImageResource(art); importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_NO }, LinearLayout.LayoutParams(dp(160), dp(160)))
    root.addView(text(s.title, 24f, INK, bold = true), wrap(top = 24))
    root.addView(text(s.subtitle, 16f, INK2), wrap(top = 10))
    root.addView(space(), LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, 0, 1f))
    root.addView(text(s.back, 17f, Color.WHITE, bold = true).apply {
      background = GradientDrawable().apply { setColor(BLUE); cornerRadius = dp(28).toFloat() }
      setPadding(dp(20), dp(16), dp(20), dp(16))
      minHeight = dp(48)
      asButton()
      setOnClickListener { onBack(store, s) }
    }, LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT))
    root.addView(text(s.extra, 16f, BLUE, bold = true).apply {
      setPadding(dp(20), dp(16), dp(20), dp(8))
      minHeight = dp(48)
      asButton()
      setOnClickListener { onExtra(store, s) }
    }, LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT))
    val scroll = ScrollView(this).apply {
      isFillViewport = true
      setBackgroundColor(BG)
      addView(root, ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT))
    }
    // The window's decor view exists only after setContentView: set it first, then the bar appearance (else NPE).
    setContentView(scroll)
    // Edge-to-edge (API 35+): keep content clear of the system bars and cutout; dark bar icons on the light background.
    val base = intArrayOf(dp(28), dp(48), dp(28), dp(40))
    if (Build.VERSION.SDK_INT >= 30) {
      scroll.setOnApplyWindowInsetsListener { _, insets ->
        val i = insets.getInsets(WindowInsets.Type.systemBars() or WindowInsets.Type.displayCutout())
        root.setPadding(base[0] + i.left, base[1] + i.top, base[2] + i.right, base[3] + i.bottom)
        insets
      }
      window.insetsController?.setSystemBarsAppearance(
        WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS or WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS,
        WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS or WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS,
      )
      scroll.requestApplyInsets()
    }
  }

  private fun TextView.asButton() {
    accessibilityDelegate = object : View.AccessibilityDelegate() {
      override fun onInitializeAccessibilityNodeInfo(host: View, info: android.view.accessibility.AccessibilityNodeInfo) {
        super.onInitializeAccessibilityNodeInfo(host, info)
        info.className = android.widget.Button::class.java.name
      }
    }
  }

  private fun text(value: String, sp: Float, color: Int, bold: Boolean = false) = TextView(this).apply {
    text = value
    setTextSize(TypedValue.COMPLEX_UNIT_SP, sp)
    setTextColor(color)
    gravity = Gravity.CENTER // horizontal for the texts, vertical inside the buttons
    textAlignment = View.TEXT_ALIGNMENT_CENTER // every wrapped line centered, also in RTL
    if (bold) typeface = Typeface.DEFAULT_BOLD
  }

  private fun space() = View(this)
  private fun wrap(top: Int) = LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT).apply { topMargin = dp(top) }

  private fun onBack(store: Store, s: Shield) {
    if (acted) return; acted = true
    store.addTap("back", Day.key(System.currentTimeMillis()))
    s.backTwin?.let { store.shieldId = it }
    goHome()
  }

  private fun onExtra(store: Store, s: Shield) {
    if (acted) return; acted = true
    store.addTap("extra", Day.key(System.currentTimeMillis()))
    store.extraUntil = System.currentTimeMillis() + s.extraMinutes * 60_000L
    store.shieldId = s.nextId
    GuardService.start(this)
    finish()
  }

  private fun goHome() {
    startActivity(Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
    finish()
  }
}
