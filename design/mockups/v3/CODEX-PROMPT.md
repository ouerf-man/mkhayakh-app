# Prompt for Codex: build the UI refresh (v2 + v3)

Paste everything below the line into Codex, from the repo root.

---

You are working in the مخيّخ (Mkhayakh) repo. Read `AGENTS.md` first and follow it exactly: the plan workflow, one commit per task, `npm test`, `npm run typecheck` and `npm run lint` green before a task counts as done, no hardcoded strings, darija word rules (D-025), `UsageSource` boundary (D-004), no backend, and never edit `ios/` (generated).

## What I want

I (the owner) approve the UI refresh drawn in `design/mockups/v2/` and `design/mockups/v3/`. Implement it in the app. Where v3 and v2 cover the same screen, v3 wins.

Read these before planning, and look at every PNG:
- `design/mockups/v3/README.md`: direction, every screen, the handoff numbers (layers, sizes, positions per mood), new strings, open points. Boards: `design/mockups/v3/index.html` (open `?s=<id>`), exports in `design/mockups/v3/png/`.
- `design/mockups/v2/README.md`: the critique (issues 1–8) and the v2 boards. v2 is the source for Settings and the stats calendar.
- `identity/` (colors, typography, motion, iconography, imagery), `docs/decisions.md`, `docs/specs/`.
- The current UI: `app/(tabs)/index.tsx`, `app/(onboarding)/*`, `app/break.tsx`, `app/heal.tsx`, `app/game/*`, `src/ui/components/*` (`Scene.tsx`, `HpBadge.tsx`, `UsageBar.tsx`, `SpeechBubble.tsx`), `src/ui/heal/HealCard.tsx`, `src/ui/mascot/Mascot.tsx`, `src/ui/theme/index.ts`, copy in `src/core/copy/` (ar-TN, fr, en).

## Step 0: record the decision (before any code)

Append to `docs/decisions.md` a new entry, D-036 (or the next free number), dated today, "UI refresh: Sidi Bou terrace (v3) + critique fixes (v2)":
- It supersedes the screen look of D-013 for the screens listed in the v3 README; the brand tokens, fonts and mascot (D-008) stay.
- Illustrated raster scenes are now allowed behind the code-drawn mascot: one terrace scene per mood (`scene-day` for happy and ok, `scene-tired`, `scene-night` for rotting, `scene-yogurt`). Sticker icons (raster, transparent) are allowed for content and actions; the tab bar keeps Tabler outline icons.
- Update `identity/imagery.md` and `identity/iconography.md` to match, and mark the v2/v3 READMEs as approved.
- The streak pill on home is NOT part of this work: streaks are still a roadmap item. Leave the pill out of the build (keep room for it in the header).

## Step 1: write the plan

Write `docs/plans/2026-11-18-ui-refresh.md` in the same style as the earlier plans (checkbox tasks, exact files, a commit message per task, tests first where logic is involved). Then do the tasks in order. Suggested tasks; split or merge as you see fit:

1. **Bidi-safe signed HP.** A copy helper that wraps signed HP tokens («+5 HP», «−5 HP», «+0 / 15 HP») in U+2066 … U+2069 (LRI … PDI), used everywhere a signed number appears: heal progress, picker line, game result, break button, settings extra-cost, shield buttons (the Swift shield reads copy from the App Group; isolate there too, in `targets/`). Unit tests for ar, fr, en.
2. **Art pipeline.** Export app sizes (@2x and @3x, WebP or PNG) from the 1024 px originals in `design/mockups/v3/art/` into `assets/ui/` with a script (`npm run ui:art` or similar), and one typed registry module mapping mood → scene and name → icon. Keep the originals out of the app bundle.
3. **Scene + mascot on the ledge.** Rework `Scene.tsx`: full-width scene image per mood, the sky-tinted top fade (night and dusk variants), mascot at 196 pt with its bottom on the ledge (per-mood offsets in the v3 README), speech bubble with its tail on the mascot. Crossfade scenes on mood change (500 ms; 250 ms plain with Reduce Motion).
4. **Home.** The bottom sheet (top 506), the HP sticker (outlined Baloo number, HP bar in the mood colour, mood chip; replaces `HpBadge`'s look), trend line, usage card with the phone sticker and the limit mark when over, the heal row (dumbbell + tea stickers; blue ring on the games button when HP < 60; healed-for-today card with the mechmoum when 15/15), the heal note with 3 steps. Night theme ("Tunis night" tokens in `identity/colors.md`) for rotting and yogurt. Remove the header gear (Settings is a tab).
5. **Onboarding.** Welcome on the terrace with the free sticker chip; permissions and baseline with the terrace strip, step stickers, the 7 jasmine buds.
6. **Break and game result.** As the `break` and `result` boards.
7. **Game picker and stats.** Picker sheet over the dimmed terrace with live game previews and medal stickers; stats with the sticker average, the v2 calendar (HP big, date small), sticker chips.
8. **Settings.** v2 board: iOS inset grouped list, native `Switch` (brand tint), stepper, privacy and disclaimer as group footers.
9. **New copy.** The new strings listed in the v3 README in ar-TN, fr and en (same keys, D-025 rules; adapt the humour, not word for word).
10. **QA.** Run on the iOS simulator (iPhone 15/16 size), screenshot every changed screen in light state and every home mood into `docs/qa/ui-refresh-screenshots/`, and compare each with `design/mockups/v3/png/`. Check Reduce Motion, the largest Dynamic Type size (nothing clipped; the HP number may cap at 80 pt), and fr/en text fit. Write `docs/qa/ui-refresh-checklist.md` with what passed and any gap.

## Rules for this work

- The mockups are web drawings: build with native components (`Image`, `Pressable`, `Switch`, `ScrollView`, safe areas), not web lookalikes. Respect the safe area under the status bar and above the home indicator.
- Text sizes from `src/ui/theme`; no new hardcoded colours outside the theme (add tokens if needed).
- Keep every existing behaviour and test: score, healing caps, block screen logic, notifications. This is a look change.
- If a mockup value fights the platform (touch target under 44 pt, text that won't fit in French), fix it in code, note it in the plan file, and say so in the commit message.
- Ask me before changing any decision other than the one in Step 0.
