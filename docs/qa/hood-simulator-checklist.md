# «مخاخ الحومة» simulator checklist (D-048)

Date: 2026-11-21 · iPhone 17 Pro simulator, iOS 26.3 · debug dev-client build from 2026-11-20 with this branch's JS (Metro) · mock usage source · darija (RTL).

- [x] Picker: the puzzle card leads, with the blue border, a 4×4 preview and «لغز التعلّم · 5×5» on first play; «ركّز», «تفكّر», «الغريب» follow; math is gone.
- [x] First play is the 5×5 starter with the how-to tip and the starter tip.
- [x] Tap cycles empty → dot → مخيّخ; dragging across a row paints dots; a house with a brain fades to the jasmine tint.
- [x] Hint on a wrong brain: pink ring + «هالمخيّخ موش في بلاصتو».
- [x] Logic hint: the house it is about is tinted, the cells that prove it are circled in blue, the cells it rules out in yellow, and the text names both colors (owner found the first version, yellow rings only, hard to follow).
- [x] A vertical drag down a column paints dots and the screen does not scroll.
- [x] Solving: celebration, then the result with +5 HP, 3 stars, «وقتك», «ابعثها لصاحبك»; after the starter the next button offers «لغز اليوم #1».
- [x] Daily #1 (Saturday → 7×7) solved: +5 HP (healing 10/15, home HP 93 → 100), button «لغز آخر (باقي 2)» (was «لغز زادة» when captured; the owner's word is «آخر/أخرين»).
- [x] Share opens the iOS share sheet with «مخيّخ · مخاخ الحومة #1 (7×7)», stars, time, help and the site link.
- [x] Picker after solving: stars, «حلّيت لغز اليوم», «باقيلك 2 ألغاز أخرين اليوم»; the next open is the 6×6 «لغز آخر».
- [x] Accessibility-large text: picker cards stack; the game header wraps, the board keeps its size and the screen scrolls.
- [x] «#1» stays «#1» in RTL text (LTR isolate in the copy).

Fixed during this check: drags that scrolled the screen (the board now claims the touch at once and blocks the native scroller), quick taps on the board were lost (toggling the screen's scroll on every touch cancelled the touch), hairlines crossed the white walls, the result's third button was cut off and offered a bonus puzzle after the starter.

Not checked here: French and English on the simulator (copy keys are covered by the parity test), the 8×8 Sunday board, haptics on a real phone, VoiceOver navigation of the board.

| Screen | Capture |
|---|---|
| Picker (first play) | [ar-picker](hood-screenshots/ar-picker.jpg) |
| Wrong-brain hint | [ar-hint-wrong](hood-screenshots/ar-hint-wrong.jpg) |
| Logic-step hint | [ar-hint-step](hood-screenshots/ar-hint-step.jpg) |
| Daily 7×7 | [ar-daily-7x7](hood-screenshots/ar-daily-7x7.jpg) |
| Playing | [ar-playing](hood-screenshots/ar-playing.jpg) |
| Result | [ar-result](hood-screenshots/ar-result.jpg) |
| Share sheet | [ar-share](hood-screenshots/ar-share.jpg) |
| Picker after solving | [ar-picker-solved](hood-screenshots/ar-picker-solved.jpg) |
| Large text: picker | [ar-picker-large-text](hood-screenshots/ar-picker-large-text.jpg) |
| Large text: game | [ar-game-large-text](hood-screenshots/ar-game-large-text.jpg) |
