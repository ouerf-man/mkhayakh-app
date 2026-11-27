# Reminders, brain widget — real-device checklist (D-059, D-060)

Branch `claude/nudges-widget-icon`. Simulator/emulator can't fire Screen Time or usage events, so these need a real iPhone and Android phone with a dev build. Tick each and note the date and device.

## Reminders (both platforms)
- [ ] After opening the app, the 4 reminders are scheduled (check-in tomorrow, comeback days 2–3, last call day 4) at the usual open hour, inside 09:00–21:30. Dev: log `getAllScheduledNotificationsAsync()`.
- [ ] Opening the app again the same day keeps one set (old `nudge.*` cancelled, no duplicates).
- [ ] Turning «تذكير مخيّخ» off removes them; turning notifications off greys the switch.
- [ ] A check-in arrives the next day if the app isn't opened (set the phone clock forward or wait).

## Inside TikTok / Instagram
- [ ] Puzzle alert fires once when HP crosses below 40 and today's puzzle is unsolved; not at all after solving it.
- [ ] At 3+ days under the limit, the 80 % alert is the streak line with the right number.
- [ ] After «دقايق أخرين», the over-limit alerts fire at limit + 30 and + 60 minutes.
- [ ] Android: same three with the guard service running.

## Brain widget
- [ ] iOS: add the small home-screen widget and both lock-screen widgets; mood, HP and «باقيلك n د» match the app.
- [ ] iOS: while scrolling TikTok the widget changes mood when a band is crossed (without opening the app).
- [ ] Android: add the 2×2 widget; it follows HP while scrolling; tap opens the app.
- [ ] Midnight: the widget resets to a fresh day.
- [ ] Widget gallery name/description read right in darija, French and English (owner review).
