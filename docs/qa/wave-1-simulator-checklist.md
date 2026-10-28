# Wave 1 simulator checklist

Device: Mkhayakh Wave 1 — iPhone 16 Pro simulator, iOS 18.4 · Build: `npx expo run:ios` (Expo SDK 58 / React Native 0.88, Node 22.22) · Date: 2026-10-28

Automated checks: **19 suites, 116 tests passed**; `npm run typecheck` and `npm run lint` passed. Native build: **0 errors, 3 upstream warnings**.

- [x] Fresh install (delete the app first) opens on welcome; text is right-aligned and reads right-to-left
- [x] Fonts: titles in Baloo Bhaijaan 2, body in IBM Plex Sans Arabic (not the system font)
- [x] Permissions → baseline → home; relaunching skips onboarding
- [x] Home during baseline shows «النهار 1 من 7 · مازلنا نتعرّفو», no limit, trend «مازال بكري على المقارنة»
- [x] Mascot breathes; tapping it bounces and changes the speech bubble
- [x] Settings → Accessibility → Reduce Motion on: the mascot is still
- [x] Usage bar fills from the right
- [x] Stats: month tab calendar starts on Monday (ن on the right), today outlined, future dashed
- [x] Settings: stepper hidden during baseline; toggles persist after relaunch
- [x] Background the app and bring it back: the screen refreshes without a crash
- [x] Every screen compared with the canvas board; differences listed below

Additional checks:
- [x] Post-baseline history catches up chronologically from an onboarding date 20 days ago (21 real mock records, no invented earlier records).
- [x] Limit controls: 110 → 60 in five-minute steps; 60 → 55 → 60; next-week preview 50 at 60; override survives a full JS reload.
- [x] Under-limit, rotting and yogurt scenarios render correctly; temporary fixture code removed and the default dev source restored.
- [x] Release source guard is covered by tests; release throws until wave 2, per D-016.
- [x] Arabic source literals confined to `src/core/copy/ar-TN.ts`; layout source uses logical start/end.

Differences from the canvas:
- Native safe areas, status bar and tab bar adapt to the iPhone 16 Pro. Expo's floating gear and occasional pointer highlight in evidence are development tooling.
- Actual dates, usage, trends, HP and daily speech come from the core and D-016 tone selection. The PNG numbers are illustrative: 18 minutes at a 60-minute limit yields 100 HP, not 86; the 28/9 HP fixtures use 290/365 minutes. No score overrides were used.
- Day-one home shows the baseline message, no limit and the early-comparison message. Missing pre-onboarding dates stay empty. The month screenshot uses 21 days of deterministic mock history rather than the PNG's sample month.
- Settings uses native switches. The 60-minute limit previews 50 next week (D-014), rather than the mockup's 51. Quiet hours and extra-tap count are display-only in wave 1.
- The night moon appears at logical end (physical start in RTL), mirroring its PNG position; the plan's Scene code is retained. The night scene follows mood/time while the app remains light themed.
- HP retains the identity's 64-point display size with a taller native line box to prevent Baloo digit clipping. Speech uses a centered, measured text box to prevent native RTL clipping.
- Mascot taps change speech and bounce, keeping mood tied to HP. Improving users receive safe speech per D-016. Reduce Motion disables breathing and bounce, while speech remains tappable.
- Shield, no-extra shield and lock-screen notification boards are wave 2 references, not wave 1 screens. The production app-icon export is wave 3 work.

Evidence (unmodified simulator captures):
| Reference | Simulator evidence |
|---|---|
| Onboard1 | [Welcome](wave-1-screenshots/onboard1-fresh.jpg) |
| Onboard2 | [Permission steps](wave-1-screenshots/onboard2-fresh.jpg) |
| Onboard3 | [Baseline explanation](wave-1-screenshots/onboard3-fresh.jpg) |
| Main, baseline | [Day-one home](wave-1-screenshots/home-baseline.jpg) |
| Main, post-baseline | [Under limit / right-origin fill](wave-1-screenshots/home-under.jpg) |
| HomeRot | [28 HP / night / over limit](wave-1-screenshots/home-rot.jpg) |
| HomeYogurt | [9 HP / melted](wave-1-screenshots/home-yogurt.jpg) |
| Stats | [Populated month](wave-1-screenshots/stats-post-baseline.jpg) |
| Settings | [60 → 50 preview](wave-1-screenshots/settings-post-baseline.jpg) |
| Persistence | [Baseline toggles after cold launch](wave-1-screenshots/settings-baseline-persisted.jpg) |
| Motion | [OS Reduce Motion enabled](wave-1-screenshots/reduce-motion-setting.jpg), [still mascot](wave-1-screenshots/reduced-3.jpg) |

Reduce Motion was enabled in the simulator, then the app was cold-launched. Four captures had identical pixels in the mascot region; tapping changed speech without movement. The simulator setting was restored to off and the app reloaded.

Post-baseline setup temporarily seeded MMKV settings through `completeOnboarding(defaultSettings(), addDays(today, -20))` in the root store initializer. Separate temporary `MockUsageSource.setUsage()` fixtures exercised the three home states. All temporary source changes were reverted; a full reload confirmed the normal mock source and persisted 60-minute override. This QA history remains only on the dedicated simulator.

Result: **PASS — wave 1 simulator scope complete.** Real Screen Time, shield extensions and notifications require the wave 2 device spike.

