# مخيّخ (Mkhayakh)

Free iOS-first (Android later) React Native app that helps users cut TikTok / Instagram use.
It tracks usage, turns it into a daily "Brain HP" score, and shows it through a brain mascot
named مخيّخ. The main UI language is Tunisian darija written in Arabic script (RTL); French and
English are added in wave 3 (D-029).

Several AI agents (Claude Code, Codex) and the owner work on this repo. The files in `docs/`
are the shared memory between them — keep them current.

## Read before working

| File | What it holds |
|---|---|
| `docs/decisions.md` | Every product/tech decision made so far, with the reason. Source of truth. |
| `docs/roadmap.md` | MVP scope, the "later" backlog, and what is explicitly not planned. |
| `docs/research.md` | Competitor review, iOS/Android platform limits, research behind the score. |
| `docs/specs/` | Design specs (one file per spec, dated). Current: `2026-10-28-mkhayakh-mvp-design.md`, `2026-11-03-healing-design.md` and `2026-11-05-wave-3-release-design.md` and `2026-11-21-android-parity-design.md` (D-050, Android) and `2026-11-22-stats-insights-design.md` (D-052, stats) and `2026-11-27-mood-live-activity-design.md` (D-064, camera bar) and `2026-11-27-story-share-design.md` (D-068, Instagram story share) and `2026-11-27-tea-or-coffee-design.md` (D-067, second daily puzzle). |
| `docs/plans/` | Done: wave 1, healing, and `2026-11-05-wave-3-release-prep.md` (simulator prep; owner-only public publishing step remains open). Current: `2026-10-28-wave-2-ios-screen-time.md` real-device gates and `docs/qa/launch-checklist.md` (paid team, iPhone, Inspector, publishing/submission). |
| [Limit from day 1](docs/plans/2026-11-18-limit-from-day-1.md) | D-038 implementation and simulator checks. |
| [Daily puzzle](docs/plans/2026-11-21-hood-puzzle.md) | D-048 «مخاخ الحومة»: spec `docs/specs/2026-11-21-hood-puzzle-design.md`, mockup `design/mockups/puzzle/`. |
| [Tea or coffee](docs/plans/2026-11-27-tea-or-coffee.md) | D-067 «تاي ولا قهوة», second daily puzzle: spec `docs/specs/2026-11-27-tea-or-coffee-design.md`, mockup `design/mockups/tea/`. Built on `feat/tea-or-coffee`; simulator check `docs/qa/tea-simulator-checklist.md`. |
| [Android parity](docs/plans/2026-11-21-android-parity.md) | Current. D-050: built and emulator-checked; owner Play steps in `store/google-play/README.md` and `docs/qa/launch-checklist.md` § Android. |
| [Story share](docs/plans/2026-11-27-story-share.md) | D-068 «نهارك» Instagram story: spec `docs/specs/2026-11-27-story-share-design.md`, mockup `design/mockups/story/`. Built and simulator-checked (Tasks 1–8); owner steps left: Meta App ID + device spike, darija review `docs/qa/story-share-copy-review.md`, scene art approval. |
| `docs/qa/` | Test checklists and spike reports (simulator, device). |
| `targets/` | Our iOS extension Swift (copied once from react-native-device-activity, then ours). `ios/` is generated: never edit it. |
| `identity/` | Brand identity: colors, type, logo, imagery, icons, motion. UI must match it. |
| `store/` | Store, brand and social images + listing texts (wave 3, D-027). Logo files are exported from `identity/logo/`, never redrawn. |
| `design/mockups/` | Approved screen mockups: `png/` to look at, `source/` for exact values. See its README. |

## Working on a plan

- Do the tasks in order. Tick each checkbox in the plan file as you finish the step, so the next agent sees where you stopped.
- One commit per task, with the message the plan gives.
- `npm test`, `npm run typecheck` and `npm run lint` must pass before a task counts as done.
- If a plan step is wrong (an API changed, a test expectation is off), fix it in code, then correct the plan file in the same commit and say so in the commit message.

## Rules for agents

- Do not contradict `docs/decisions.md`. To change a decision, ask the owner, then add a new
  entry that supersedes the old one (keep the old entry, mark it superseded).
- When the owner makes a new decision, append it to `docs/decisions.md` in the same session.
- New feature ideas go to the "Later" section of `docs/roadmap.md`, not straight into code.
- Never hardcode user-facing strings; all darija copy lives in the i18n files.
- Darija word choices follow `docs/decisions.md` D-025 (e.g. «انزل على» not «دوس», «كمّلت» not «وفيت»).
- Platform code stays behind the shared `UsageSource` interface (see decisions D-004) so
  Android can be added without touching the core.
- No backend, no accounts, no ads, no analytics that send usage data off the device.
