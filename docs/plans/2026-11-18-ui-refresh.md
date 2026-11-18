# Sidi Bou terrace UI refresh — implementation plan

> Work in order. Tick each step with its task commit after `npm test`, `npm run typecheck` and `npm run lint` pass. Keep the behavior in the MVP, healing and wave 3 specs. Read D-036 and compare the approved v2 and v3 PNGs.

**Goal:** Ship the approved v3 terrace screens and the v2 settings and stats calendar in the native app. Preserve the three languages, existing flows, tracking and healing rules. Streaks stay on the roadmap.

### Task 0 — Approval and plan

- [x] Record D-036 in `docs/decisions.md` and update `identity/imagery.md`, `identity/iconography.md` and `design/mockups/{v2,v3}/README.md`.
- [x] Write this plan and review the board exports and existing screens.

Commit: `docs: approve and plan the terrace UI refresh`

### Task 1 — Signed HP and translated copy

- [x] Add failing locale tests in `__tests__/core/signedHp.test.ts` for LTR isolation, including progress and shield labels.
- [x] Update `src/core/copy/{copy,plan,ar-TN,fr,en}.ts` and apply the helper in home healing, picker, result, break, settings and `src/platform/ios/setup.ts`. Handle App Group labels from older builds in `targets/ShieldConfiguration/ShieldConfigurationExtension.swift`.
- [x] Add the v3 copy and reward, timer and preview labels to all three dictionaries. Remove the trend glyphs from copy for the native icons in Task 3. Update existing text checks for the isolate characters.

Commit: `fix(copy): isolate signed HP and localize terrace copy`

### Task 2 — Artwork and shared scene

- [x] Create `scripts/export-ui-art.mjs`, `assets/ui/` and `src/ui/art.tsx`, and add `npm run ui:art` in `package.json` (uses `cwebp` and `ffmpeg`).
- [x] Rebuild `src/ui/components/{Scene,SpeechBubble,Screen}.tsx`. Align the mascot with the terrace ledge and migrate the home scene call. Crossfade the scene in 500 ms or 250 ms with Reduce Motion.
- [x] Add night and terrace tokens and type sizes in `src/ui/theme/index.ts`.

Commit: `feat(ui): add illustrated terrace and sticker assets`

### Task 3 — Home

- [x] Test usage meter proportions and the over-limit mark in `__tests__/ui/homeText.test.ts`.
- [x] Update `app/(tabs)/{index,_layout}.tsx`, `src/ui/homeText.ts`, `src/ui/components/{HpBadge,UsageBar,TabIcon,TrendLine}.tsx` and `src/ui/heal/HealCard.tsx` for the sheet, score, night styling, usage and healing. Keep the recovery paths and real-iOS totals. At accessibility sizes let the bubble and HP group expand vertically and stack the action buttons.

Commit: `feat(home): build the terrace dashboard with scalable actions`

### Task 4 — Onboarding, break and result

- [x] Rebuild `app/(onboarding)/{welcome,permissions,baseline}.tsx` with the terrace, permission stickers and seven jasmine buds. Keep authorization, selection and notification ordering.
- [x] Rebuild `app/break.tsx` and `src/ui/games/GameResultView.tsx`; keep the timer, award and navigation behavior. Add shared sticker chips and 44 pt close buttons, and restore the short blink in the happy and ok mascot poses.

Commit: `feat(ui): refresh onboarding, breaks and game results`

### Task 5 — Game picker and stats

- [x] Update `app/heal.tsx` and `src/ui/games/GamePreview.tsx` for the terrace-backed picker with native game previews and records. Keep the native detented presentation and dismiss gesture in `app/_layout.tsx`.
- [x] Update `app/(tabs)/stats.tsx` and `src/ui/components/Calendar.tsx` for the average sticker, calendar hierarchy and stat chips. Keep a horizontally scrollable calendar at accessibility sizes and 44 pt segmented controls.

Commit: `feat(ui): refresh the brain gym picker and stats`

### Task 6 — Settings

- [x] Update `app/(tabs)/settings.tsx` with inset groups, native Switch controls, a limit stepper and privacy and disclaimer footers. Retain the existing rows and actions, including the wave 3 language and Instagram rows. Show the change action because iOS app selection is opaque (D-017). Keep the stepper halves at 44 pt.

Commit: `feat(settings): adopt iOS inset groups and switches`

### Task 7 — Simulator QA

- [x] Capture all changed screens, light home and all home moods on an iPhone 15/16-size simulator under `docs/qa/ui-refresh-screenshots/`.
- [x] Compare against the approved boards. Verify Reduce Motion, largest Dynamic Type and French and English text fit.
- [x] Write `docs/qa/ui-refresh-checklist.md` with results, intentional layout accommodations and unresolved gates.

- [x] Resolve native layout differences in `app/(tabs)/{_layout,index,stats}.tsx`, `app/heal.tsx` and `src/ui/components/{Calendar,HpBadge,Scene,Screen}.tsx`. Measure the calendar viewport and stack picker cards at accessibility sizes. Increase the Baloo line box while retaining the 80 pt HP cap, tint the greeting area, protect the status bar while scrolling, and shift the welcome mascot onto the ledge. Crop the break scene for the native page sheet and keep its dismissal gesture.
- [x] Wrap healing chips at accessibility sizes, use the short total in the game result chip, and retire the old picker icon component.

Commit: `fix(ui): polish native layout and verify the terrace refresh`
