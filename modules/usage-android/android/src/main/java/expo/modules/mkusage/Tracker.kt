package expo.modules.mkusage

enum class Kind { FG, BG, OFF }
data class Ev(val pkg: String, val cls: String, val kind: Kind, val t: Long)

/** Today's foreground time of the picked apps, fed with usage events. Same rules as src/platform/android/usageMath.ts. */
class Tracker(private val picked: Set<String>, private val from: Long) {
  private var doneMs = 0L
  private var front: String? = null
  private var start = 0L
  private val open = mutableSetOf<String>()
  var lastT = from
    private set

  fun feed(events: List<Ev>) {
    for (e in events.sortedBy { it.t }) {
      step(e)
      if (e.t > lastT) lastT = e.t
    }
  }

  private fun step(e: Ev) {
    when (e.kind) {
      Kind.FG -> {
        if (front != e.pkg) { end(e.t); front = e.pkg; start = e.t }
        open.add(e.cls)
      }
      Kind.BG -> if (front == e.pkg) { open.remove(e.cls); if (open.isEmpty()) end(e.t) }
      Kind.OFF -> end(e.t)
    }
  }

  private fun end(t: Long) {
    val p = front
    if (p != null && p in picked) doneMs += maxOf(0L, t - maxOf(start, from))
    front = null
    open.clear()
  }

  fun pickedInFront(): String? = front?.takeIf { it in picked }

  fun totalMs(now: Long): Long =
    doneMs + if (pickedInFront() != null) maxOf(0L, now - maxOf(start, from)) else 0L
}
