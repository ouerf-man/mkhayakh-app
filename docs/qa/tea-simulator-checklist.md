# «تاي ولا قهوة» simulator checklist (D-067)

Date: 2026-11-27 · iPhone 17 Pro simulator, iOS 26.3 · debug dev-client build rebuilt from branch `feat/tea-or-coffee` (main + tea) · mock usage source · darija (RTL).

- [x] Picker: both daily puzzles are wide cards. Hood first, then tea with a 4×4 preview (tea glasses and fenjen cups) and «لغز التعلّم 1/3 · 4×4». Both have the blue border on a first play (blue now means "today's puzzle not solved yet"). «ركّز», «تفكّر», «الغريب» follow.
- [x] First play is the 4×4 learning puzzle 1/3: the long rule under the header, the how-to tip with «= نفس الشي · ≠ موش كيف كيف» and the lesson-1 tip.
- [x] Board: LTR, «=» and «≠» chips sit on the line between the two cells, locked cells have the cream fill and ignore taps.
- [x] Tap cycles empty → tea → coffee → empty.
- [x] Hint «عاوني»: the line is tinted, the cell that proves it has a blue ring, the answer a yellow ring, and the darija line names the drink («العلامة تقول: المحوّطة بالأصفر لازم قهوة»).
- [x] Conflict: three coffees in a row get pink rings and the pink warning card.
- [x] Solve: the result shows +5 HP (healing 5/15), 1 star (one hint used), «وقتك 1:25», «ابعثها لصاحبك», «نرجع للدار» and «لغز التعلّم 2/3».
- [x] Share opens the iOS share sheet with «مخيّخ · تاي ولا قهوة · لغز التعلّم 1/3 (4×4)», stars, time, help and the site link.
- [x] The next button opens learning puzzle 2/3 as a 6×6 board with the lesson-2 tip line.

Findings:
- Taps sometimes need a second press right after a screen opens or after the share sheet closes (seen on «عاوني», on the share button and on one fast double-tap). Hood uses the same Pressable pattern; worth a check on a real phone before release.
- The jasmine tint on a full, conflict-free line is very faint on the white board (`terrace.petal` at 0.5 opacity). Readable, but the owner may want it stronger.

Not checked here:
- Dark mode: the app has no dark theme yet (light only), so there is nothing to check.
- Large text, VoiceOver navigation of the board, real-phone haptics.
- The 8×8 Sunday board on the simulator. Node timing over 730 days: median 12 ms, worst 113 ms. Hermes on an old phone may be slower.
- French and English on the simulator (the copy parity test covers the keys).
- Real solve times for the ★★★ par (30 s / 75 s / 180 s).

| Screen | Capture |
|---|---|
| Picker (first play) | [01-picker](tea-screenshots/01-picker.jpg) |
| Learning puzzle 1, 4×4 | [02-board](tea-screenshots/02-board.jpg) |
| Hint («≠» step) | [03-hint](tea-screenshots/03-hint.jpg) |
| Conflict | [04-conflict](tea-screenshots/04-conflict.jpg) |
| Result | [05-result](tea-screenshots/05-result.jpg) |
| Share sheet | [06-share](tea-screenshots/06-share.jpg) |
| Learning puzzle 2, 6×6 | [07-lesson2-6x6](tea-screenshots/07-lesson2-6x6.jpg) |
