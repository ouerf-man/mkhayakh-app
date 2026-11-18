# v3: the Sidi Bou terrace (proposal, not approved)

Status: **proposal** (2026-11-18). It replaces the home board of `../v2/` only. The approved reference is still D-013 (`../png`). Building this needs a new owner decision on illustrated raster backgrounds.

- `index.html`: open it in a browser. `?s=<id>` shows one screen at 390 × 844. Ids: `day`, `tired`, `night`, `yogurt` (home), `welcome`, `permissions`, `baseline`, `break`, `result`, `picker`, `stats`.
- `png/`: 2× exports. `home-v3-overview.png`: the four home moods side by side. `screens-v3-overview.png`: the other seven screens.
- `assets/`: the web-sized art the board uses (WebP).
- `art/`: full-size originals (1024 px) and the exact prompts, so the art can be regenerated or extended.

## Direction

Brainrot's home works because the whole top half is a world that reacts to your score. We keep that idea, not their look: no hill, no flowers in a field, no % bar, no outlined score.

Ours is a rooftop terrace in Sidi Bou Said, seen from the inside, eye level:
- Across the Gulf of Tunis stands Bou Kornine, the twin-peaked mountain everyone in Tunis knows.
- On the right, the curved blue wrought-iron window cage (chebbak) with jasmine climbing it.
- On the left, a studded blue door under bougainvillea.
- On the ledge: a jasmine pot and a glass of mint tea with pine nuts on a blue-white saucer.
- مخيّخ sits on the ledge.

The research came from Pinterest searches on Sidi Bou doors and windows, the sea view, the mechmoum jasmine sellers, and flat Tunisian travel posters. The art rules in `identity/imagery.md` stay: flat fills, outlines, muted, no flags, no camels, no Greek blue domes.

## What carries the Tunisian touch

| Element | What it does |
|---|---|
| **Terrace scene** | Day: sun, sailboat, fresh jasmine, full tea glass. Tired dusk: the sun sets behind Bou Kornine, the jasmine droops, the tea glass is empty. Rot night: crescent moon, wilted jasmine, fallen petals, the tea knocked over and spilled. Yogurt 3 AM: bare bougainvillea, a dead pot, the glass broken, a phone glow on the ledge. The mood shows in the world, not only on the face. |
| **HP sticker** | A big blue «86 HP» with a white sticker outline sits on the terrace wall under the mascot, with a short HP bar in the mood's colour and the mood name. No box around it. |
| **Mechmoum streak** | The streak counter is a jasmine mechmoum, not a flame. At 0 it turns grey. Streaks are still a roadmap item. |
| **Sticker icons** | Tea glass for a break (+3 HP), a brain dumbbell for brain games (+5 HP), a plain phone for screen time (no TikTok or Instagram logos), and the mechmoum. They match the mascot's outlines and palette. The tab bar keeps Tabler outline icons, per `identity/iconography.md`. |

## How it was made

- Scenes and icons: Codex CLI image generation (`art/prompt-*.md`), with our brand sheet and the Pinterest moodboards as references. The night scene is an edit of the day scene, so the framing matches exactly.
- The mascot stays the code-drawn SVG (D-008), placed on top of the scene so it can still breathe, blink and react.
- In the app, the scene would be one `Image` per mood (a dusk variant for tired is still to be made). The mascot, plaque and sheet stay native views.

## The other screens

| Screen | v3 board | What changes from v1 |
|---|---|---|
| Welcome | `welcome` | Opens on the day terrace with مخيّخ on the ledge and a speech bubble; «مجّاني 100%، بلاش اشتراك» becomes a sticker chip with the lock icon. |
| Permissions | `permissions` | A short terrace strip with مخيّخ peeking over the wall. The 3 steps keep their order, each with a sticker (hourglass, app grid, bell) instead of a number in a circle. Privacy line with the lock sticker. |
| Baseline week | `baseline` | Same strip. The 7-day progress becomes 7 jasmine buds; one opens each day. |
| Break | `break` | مخيّخ waits on the terrace («نستنّاك هوني»). The tip sits in a big card; the 10 s timer is the hourglass sticker; «عملتها (+3 HP)» is the main button. |
| Game result | `result` | The reward is the outlined sticker number «+5 HP» on the ledge under the cheering mascot; record (medal) and healed today (mechmoum) are two sticker chips. |
| Game picker | `picker` | The sheet rises over the dimmed terrace. Game previews stay (from v2); records carry the medal sticker; title has the dumbbell sticker. |
| Stats | `stats` | The month average uses the outlined sticker number; best day and days since start become sticker chips. Calendar from v2. |
| Settings | (v2 board) | Stays a plain iOS inset grouped list on purpose. |
| The 4 games | (v1 boards) | Unchanged, except the bidi fix for signed HP. |
| Block screen, notifications | (v1 boards) | Apple fixes the layout; only the copy and the bidi fix apply. |

New strings these boards use (not yet in `src/core/copy`; add darija, French and English, and check D-025):
- Welcome bubble: «أهلا! أنا اللي في راسك»
- Break bubble: «نستنّاك هوني»
- Break timer done: «10 ثواني · خلاص»
- Healed-today card on home: «غدوة نعاودو» (after «مخّك داوى اليوم، برافو»)
- Streak pill label (accessibility): «{n} نهارات تحت الحدّ»

Sticker icons (all in `art/`, transparent, 1024 px): tea, gym, phone, mechmoum, hourglass, apps, bell, lock, medal.

## Handoff for the build (Codex)

Read the exact values in `index.html`; the summary below is for planning. iPhone 390 × 844 points, RTL.

**Mood → scene** (one full-width image per mood, `resizeMode="cover"`, anchored so the ledge top lands at y ≈ 401):

| HP | Mood | Scene | Theme of the bottom sheet |
|---|---|---|---|
| 80–100 | مخّ فرحان | `scene-day` | light |
| 60–79 | لاباس | `scene-day` | light |
| 40–59 | تعبان | `scene-tired` | light |
| 20–39 | يتعفّن | `scene-night` | night ("Tunis night" tokens) |
| 0–19 | ولّى ياغورت | `scene-yogurt` | night |

After 23:00 any mood could switch to its night scene (`identity/imagery.md`). That is not drawn yet.

**Layers, top to bottom:**
1. Scene: height 520, full bleed under the status bar. On top of it, a top fade 170 tall, sky-tinted, so the status bar and greeting stay readable.
2. Header: greeting in Baloo 800 30/38, date in Plex 500 14/20, 20 pt side padding. The streak pill sits on the start-opposite side: 40 tall, white at 88%, the mechmoum icon at 32, then the number. At 0, the icon is greyed out.
3. Speech bubble: white, radius 20, tail pointing down at the mascot, max width 210, top at about 196.
4. Mascot: the existing SVG at 196 pt, centred, its bottom on the ledge (top 252 for happy, 248 for tired, 246 for rotting, 212 for yogurt). It is the hero: nothing else on the screen should compete with it.
5. Bottom sheet: top at 506, radius 30 on the top corners, page background.
6. HP sticker: no card around it. Centred under the mascot, top at sheet − 96.
   - The HP number in Baloo 800 66, colour `blue`, with a 3.5 pt white outline and a soft drop shadow (a sticker look); «HP» in Baloo 800 22 beside it.
   - Below it: a 150 × 16 white pill with the HP filled in the mood's colour and outline (`identity/colors.md`), filling from the right (RTL); next to it, the mood name on a small white chip.
   - The mascot stays the biggest thing on the screen. A boxed plaque was tried and pulled the eye away from it.
7. Trend line, then the usage card: phone icon 46, «اليوم», minutes, a 10 pt bar with a limit mark when over.
8. Heal row: two 76 pt buttons in a 2-column grid.
   - «تمرين مخّ» is primary blue, with the dumbbell icon.
   - «استراحة» is a white card, with the tea icon.
   - When HP < 60, the primary button gets a blue ring.
   - When healing is used up (15/15), the row becomes one card: mechmoum + «مخّك داوى اليوم، برافو».
9. Heal note: «داوي مخّك اليوم», 3 progress steps, and `+n / 15 HP`.
10. Tab bar: unchanged.

**Assets:** `assets/*.webp` are web-sized. Export app sizes (@2x, @3x) from the 1024 px originals in `art/`. The icons have transparent backgrounds.

**Text:** every string already exists in `src/core/copy/ar-TN.ts` except the streak label. Wrap signed HP in U+2066 … U+2069 (see `../v2/README.md`, issue 1).

**Motion** (`identity/motion.md`):
- The mascot keeps breathing and blinking.
- When the mood changes, crossfade the scene over 500 ms.
- The plaque number counts up or down.
- With Reduce Motion on: a plain 250 ms crossfade.

## Open points

- The date line sits close to the window cage at the top right. In the app, a lighter top fade or a slightly lower crop of the scene would fix it.
- Dark-mode text on the bright plaque at night was not checked against dark-mode tokens.
