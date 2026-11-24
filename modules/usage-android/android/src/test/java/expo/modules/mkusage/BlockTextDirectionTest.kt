package expo.modules.mkusage

import android.view.View
import org.junit.Assert.assertEquals
import org.junit.Test

class BlockTextDirectionTest {
  @Test fun rtlPlanForcesRtlEvenWhenATextStartsWithALatinWord() {
    assertEquals(View.TEXT_DIRECTION_RTL, BlockActivity.textDirectionFor(true))
  }

  @Test fun ltrPlanKeepsFirstStrong() {
    assertEquals(View.TEXT_DIRECTION_FIRST_STRONG, BlockActivity.textDirectionFor(false))
  }
}
