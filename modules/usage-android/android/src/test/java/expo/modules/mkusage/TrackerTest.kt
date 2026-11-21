package expo.modules.mkusage

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class TrackerTest {
  private val tt = "com.zhiliaoapp.musically"
  private val min = 60_000L
  private fun fg(p: String, t: Long, c: String = "M") = Ev(p, c, Kind.FG, t)
  private fun bg(p: String, t: Long, c: String = "M") = Ev(p, c, Kind.BG, t)

  @Test fun countsPickedTimeAndOpenSpan() {
    val t = Tracker(setOf(tt), 0)
    t.feed(listOf(fg(tt, 10 * min), bg(tt, 20 * min), fg(tt, 30 * min)))
    assertEquals(15 * min, t.totalMs(35 * min))
    assertEquals(tt, t.pickedInFront())
  }

  @Test fun otherAppEndsSessionAndIsNotCounted() {
    val t = Tracker(setOf(tt), 0)
    t.feed(listOf(fg(tt, 0), fg("com.whatsapp", 5 * min)))
    assertEquals(5 * min, t.totalMs(60 * min))
    assertNull(t.pickedInFront())
  }

  @Test fun twoActivitiesOfOneAppStayOneSession() {
    val t = Tracker(setOf(tt), 0)
    t.feed(listOf(fg(tt, 0, "A"), fg(tt, min, "B"), bg(tt, min + 1, "A"), bg(tt, 9 * min, "B")))
    assertEquals(9 * min, t.totalMs(60 * min))
  }

  @Test fun screenOffEnds() {
    val t = Tracker(setOf(tt), 0)
    t.feed(listOf(fg(tt, 0), Ev("android", "", Kind.OFF, 3 * min)))
    assertEquals(3 * min, t.totalMs(60 * min))
  }

  @Test fun clipsBeforeFromAndFeedsIncrementally() {
    val t = Tracker(setOf(tt), 10 * min)
    t.feed(listOf(fg(tt, 5 * min)))
    t.feed(listOf(bg(tt, 12 * min)))
    assertEquals(2 * min, t.totalMs(60 * min))
    assertEquals(12 * min, t.lastT)
  }
}
