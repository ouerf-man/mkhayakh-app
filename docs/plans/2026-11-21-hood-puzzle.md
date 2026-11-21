# Plan — «مخاخ الحومة» daily puzzle (D-048)

Spec: `docs/specs/2026-11-21-hood-puzzle-design.md`. One commit per task. `npm test`, `npm run typecheck`, `npm run lint` pass after each.

- [x] **1. Spec, decision, mockup** — `docs(hood): spec, D-048 and mockup for the daily puzzle`
- [x] **2. Puzzle core** — `src/core/games/hood.ts`: generator, solution counter, logic engine, board state checks (conflicts, solved), hints, stars. Tests in `__tests__/core/hood.test.ts`. — `feat(hood): seeded unique puzzles with a logic engine and hints`
- [x] **3. Daily schedule and stored day** — daily number/size/seed, starter, extras; `hood.day` read/write in the repo with validation; AppProvider exposes it. — `feat(hood): daily puzzle, extras and stored day state`
- [x] **4. Copy** — `hood` keys in ar-TN, fr, en; `math` keys go with the GameId switch in task 6. — `copy(hood): darija, French and English text`
- [x] **5. Game screen** — `src/ui/games/HoodGame.tsx` (+ board), GameFrame clock mode, haptics; UI tests. — `feat(hood): playable board with hints, undo and drag-to-dot`
- [x] **6. Wire-up and remove math** (one commit with task 5: the route cannot compile with `hood` in GameId until it handles it) — GameId `hood`, rules, route, result view (stars, time, share, extras), picker card and preview; delete math files and tests. — `feat(hood): replace quick math in the picker, route and result`
- [ ] **7. Simulator check** — play from the heal card to the result; screenshots in `docs/qa/hood-screenshots/`. — `docs(qa): simulator check of the daily puzzle`
