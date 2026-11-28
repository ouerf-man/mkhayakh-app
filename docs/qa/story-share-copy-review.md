# «نهارك» story share — darija copy review (D-068)

Date: 2026-11-27. Every new user-facing line of the story share feature (Task 1 of
`docs/plans/2026-11-27-story-share.md`), generated from `src/core/copy/{ar-TN,fr,en}.ts`.
Word choices follow D-025 and D-041 (no emoji, Western digits, «انزل على» style).

How to review: write «OK» or the new darija text in the **owner** column. Darija edits change
`src/core/copy/ar-TN.ts` only; the key paths and list lengths stay the same in all three files
(`__tests__/core/copyParity.test.ts`). Placeholders `{n}`, `{link}`, `{mood}`, `{hp}`, `{line}`
must stay.

Open point from the Task 1 review: «إنتي» in `share.ask` and `share.shareText` — in Tunisian it
addresses everyone (not only women); confirm or change.

The 20 mood lines are roast lines (shown when «تمسخير مخيّخ» is on, all moods). The 4 gentle
lines replace the tired / rotting / yogurt lines when «تمسخير مخيّخ» is off. The 3 evening hints
are the new fourth line of each 21:00 notification tone.

| Key | Darija (ar-TN) | French | English | Owner |
|---|---|---|---|---|
| `share.title` | نهارك | Ta journée | Your day |  |
| `share.titleEarly` | نهارك لتوّا | Ta journée pour l’instant | Your day so far |  |
| `share.toStory` | حطّها في الستوري | Mettre en story | Add to story |  |
| `share.send` | ابعثها | Envoyer | Send |  |
| `share.hideMinutes` | خبّي الدقايق | Cacher les minutes | Hide minutes |  |
| `share.homeButton` | شارك نهارك | Partager ta journée | Share your day |  |
| `share.eveningTitle` | نهارك حاضر | Ta journée est prête | Your day is ready |  |
| `share.eveningBody` | مخيّخ حضّرلك ستوري. انزل على الزرّ و حطّها في الستوري. | Mkhayakh t’a préparé une story. Touche pour la poster. | Mkhayakh made you a story. Tap to post it. |  |
| `share.ask` | و إنتي، قدّاش HP متاعك اليوم؟ | Et toi, combien de HP aujourd’hui ? | And you, how much HP today? |  |
| `share.minutes` | {n} دقيقة سكرول | {n} min de scroll | {n} min of scrolling |  |
| `share.streak` | {n} أيّام تحت الحدّ | {n} jours sous la limite | {n} days under the limit |  |
| `share.puzzle` | مخاخ الحومة #{n} | Cerveaux du quartier #{n} | Neighborhood Brains #{n} |  |
| `share.streakOne` | نهار واحد تحت الحدّ | 1 jour sous la limite | 1 day under the limit |  |
| `share.quote` | «{line}» | «{line}» | “{line}” |  |
| `share.stores` | في App Store و Play | sur l’App Store et Play | on the App Store and Play |  |
| `share.shareText` | و إنتي، قدّاش HP متاعك اليوم؟ {link} | Et toi, combien de HP aujourd’hui ? {link} | And you, how much HP today? {link} |  |
| `share.captureFailed` | ما نجّمتش نحضّر الصورة، عاود | Impossible de préparer l’image. Réessaie. | Couldn’t make the picture. Try again. |  |
| `share.previewA11y` | ستوري: {mood}، {hp} HP. «{line}» | Story : {mood}, {hp} HP. « {line} » | Story: {mood}, {hp} HP. “{line}” |  |
| `share.lines.happy[0]` | اليوم أنا اللي غلبت السكرول | Aujourd’hui, c’est moi qui ai battu le scroll | Today I beat the scroll |  |
| `share.lines.happy[1]` | مخّي يلمع اليوم، و السكرول خسر | Mon cerveau brille, le scroll a perdu | My brain shines, the scroll lost |  |
| `share.lines.happy[2]` | نهار كامل و مخّي فرحان | Journée entière, cerveau content | A whole day, a happy brain |  |
| `share.lines.happy[3]` | السكرول حاول، أما ما نجّمش عليّا | Le scroll a essayé, raté | The scroll tried. It failed. |  |
| `share.lines.ok[0]` | مخّي باقي يخدم، الحمد لله | Mon cerveau tourne encore | My brain still works |  |
| `share.lines.ok[1]` | نهار عادي و مخّي متماسك | Journée normale, cerveau solide | Normal day, solid brain |  |
| `share.lines.ok[2]` | شويّة سكرول، أما مخّي واقف | Un peu de scroll, mais je tiens | A bit of scrolling, still standing |  |
| `share.lines.ok[3]` | نهار متوسّط، و مخّي باقي معايا | Journée moyenne, cerveau toujours là | Average day, brain still here |  |
| `share.lines.tired[0]` | الريلز كلاو من مخّي شويّة | Les reels m’ont grignoté le cerveau | The reels nibbled my brain |  |
| `share.lines.tired[1]` | مخّي تاعب، يلزمو كاس تاي | Cerveau fatigué, il lui faut un thé | Tired brain, needs a tea |  |
| `share.lines.tired[2]` | برشا سكرول اليوم، و مخّي يتثاوب | Beaucoup de scroll, mon cerveau bâille | Lots of scrolling, my brain is yawning |  |
| `share.lines.tired[3]` | مخّي قاعد يطلب في الراحة | Mon cerveau réclame une pause | My brain is asking for a break |  |
| `share.lines.rotting[0]` | مخّي يتعفّن، و الذبّان بدا يدور | Mon cerveau pourrit, les mouches arrivent | My brain is rotting, the flies are coming |  |
| `share.lines.rotting[1]` | السكرول عمل في مخّي العجب | Le scroll a fait des ravages | The scroll did a number on me |  |
| `share.lines.rotting[2]` | مخّي قاعد يتعفّن على مهلو | Mon cerveau pourrit tranquillement | My brain is slowly rotting |  |
| `share.lines.rotting[3]` | حتّى الذبّان ملّ من مخّي | Même les mouches s’ennuient | Even the flies are bored |  |
| `share.lines.yogurt[0]` | حطّوني في الفريجيدار خير | Mettez-moi au frigo | Put me in the fridge |  |
| `share.lines.yogurt[1]` | مخّي ولّى ياغورت بالفراولة | Mon cerveau est devenu un yaourt à la fraise | My brain turned into strawberry yogurt |  |
| `share.lines.yogurt[2]` | مخّي ذاب، لمّوه بالمغرفة | Cerveau fondu, sortez la louche | Brain melted, grab a ladle |  |
| `share.lines.yogurt[3]` | اليوم ما ثمّاش مخّ، ثمّا ياغورت | Aujourd’hui pas de cerveau, juste un yaourt | No brain today, just yogurt |  |
| `share.linesGentle[0]` | نهار ثقيل، غدوة خير | Journée lourde, demain ira mieux | Heavy day, tomorrow will be better |  |
| `share.linesGentle[1]` | مخّي يحبّ يرتاح شويّة | Mon cerveau veut se reposer | My brain wants some rest |  |
| `share.linesGentle[2]` | غدوة نرجع خير | Demain, je reviens en forme | Back in shape tomorrow |  |
| `share.linesGentle[3]` | نهار تعدّى، و غدوة نهار جديد | Journée finie, demain est neuf | Day done, tomorrow is new |  |
| `messages.evening.praise[3]` | نهار باهي! مخيّخ حاضر للستوري متاعك | Belle journée ! Mkhayakh est prêt pour ta story | Great day! Mkhayakh is ready for your story |  |
| `messages.evening.neutral[3]` | ملخّص اليوم حاضر، ايجا حطّ مخيّخ في الستوري | Ton résumé est prêt, mets Mkhayakh en story | Your summary is ready, put Mkhayakh in your story |  |
| `messages.evening.roast[3]` | مخيّخ حالتو تضحّك اليوم، ايجا حطّو في الستوري | Mkhayakh fait peine à voir, mets-le en story | Mkhayakh looks rough today, put it in your story |  |
| `NSPhotoLibraryAddUsageDescription` (`app.json`, `locales/*.json`) | مخيّخ يسجّل صورة نهارك في الصور متاعك. | Mkhayakh enregistre l’image de ta journée dans tes photos. | Mkhayakh saves the picture of your day to your photos. |  |

The last row is new in Task 8: iOS hides «Save Image» in the share sheet (and asks for Photos
access) only when the app declares why it adds photos. It is the text of the iOS permission alert.

## Found in the simulator check (owner decides)

1. Fixed in review round 1: a 1-day streak now uses `share.streakOne` («نهار واحد تحت الحدّ»,
   «1 jour sous la limite», «1 day under the limit»). Please check the darija.
2. Fixed in review round 1: the quote marks around the line are copy (`share.quote`): «» in darija
   and French, “ ” in English.
3. The shadda of the mood name («مخّ فرحان», «ولّى ياغورت») was clipped on iOS; fixed in code
   (Task 8), no copy change.
