package expo.modules.mkusage

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotEquals
import org.junit.Assert.assertTrue
import org.junit.Test

/** Camera bar on Android (D-064). LiveConfig.parse needs org.json, so it is covered by the device checklist. */
class LiveNoteTest {
  private val config = LiveConfig(true, 48, 60, "مخيّخ: {hp} HP", "{n}د", "+{n}د")
  private fun state(hp: Int, line: String, over: Boolean = false) = BrainState(hp, BrainMood.of(hp), "HP", line, over, "mkhayakh://")

  @Test fun under80PercentShowsMoodButIsNotPromoted() {
    val n = LiveNote.of(state(70, "باقيلك 20 د"), config, 40)
    assertEquals(BrainMood.OK, n.mood)
    assertEquals("مخيّخ: 70 HP", n.title)
    assertEquals("باقيلك 20 د", n.line)
    assertFalse(n.promote)
  }

  @Test fun from80PercentPromotedWithChip() {
    val n = LiveNote.of(state(55, "باقيلك 12 د"), config, 48)
    assertTrue(n.promote)
    assertEquals("12د", n.chip)
    assertEquals(48, n.progress)
    assertEquals(60, n.max)
  }

  @Test fun overTheLimitChipAndProgressCapped() {
    val n = LiveNote.of(state(10, "فات الحدّ", over = true), config, 75)
    assertEquals("+15د", n.chip)
    assertEquals(60, n.progress)
    assertTrue(n.over)
  }

  @Test fun chipNeverLongerThanSevenCharacters() {
    for (left in listOf(1, 59, 600, -600, -5000)) assertTrue(LiveNote.chipText(config, left).length <= 7)
    assertEquals("+999د", LiveNote.chipText(config, -5000))
  }

  @Test fun keyChangesOnlyWithWhatIsShown() {
    val a = LiveNote.of(state(55, "باقيلك 12 د"), config, 48)
    assertEquals(a.key, LiveNote.of(state(55, "باقيلك 12 د"), config, 48).key)
    assertNotEquals(a.key, LiveNote.of(state(55, "باقيلك 11 د"), config, 49).key)
  }
}
