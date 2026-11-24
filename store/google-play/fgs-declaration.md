# Foreground service declaration — special use (D-050)

Play Console → App content → Foreground service permissions → `FOREGROUND_SERVICE_SPECIAL_USE`. The manifest's `PROPERTY_SPECIAL_USE_FGS_SUBTYPE` says: "Digital wellbeing: checks which app the user picked is in front to enforce the user's own daily limit".

**Use case:** Digital wellbeing. The user picks apps (usually TikTok and Instagram) and sets a daily limit. The service checks which picked app is in front (every 30 seconds, every 2 seconds near the limit, paused while the screen is off) so the app can count the user's time and show the user's own break screen when the limit is reached.

**Why a foreground service:** Android has no event for "the user switched apps"; the limit must be enforced while the user is inside another app, so the check must keep running. WorkManager runs at most every 15 minutes, which would let the user pass the limit by up to 15 minutes. No other foreground service type fits (it is not media, location, data sync, health or a phone call).

**User-visible:** a low-priority ongoing notification («Mkhayakh يراقب» / "Mkhayakh is watching") that opens the app. The service stops when Mkhayakh is uninstalled, or the next time Mkhayakh is opened after every picked app has been uninstalled (the app always keeps at least one picked app); without Usage access it keeps the notification but blocks nothing, and the home screen asks for the permission again.

**User impact if the system stops it:** the limit is not enforced until the app or the service restarts (boot receiver, app launch); no data is lost.

**Video (owner records):** 30–60 s screen recording on a phone, uploaded unlisted to YouTube: open Mkhayakh → picked apps and limit → the ongoing notification in the shade → open TikTok → limit reached → break screen with «نرجع» and «5 دقايق أخرين». A 5-minute limit makes it short.

**Video (done 2026-11-24):** https://www.youtube.com/watch?v=ztcuZkfOdRw — unlisted on the «werfelli raed» channel, recorded on the Pixel_9 emulator (57 s). Declaration saved in Play Console with the use case text above.
