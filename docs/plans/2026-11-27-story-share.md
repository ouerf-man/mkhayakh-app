# «نهارك» Story Share Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A «نهارك» screen that renders today's brain as an Instagram story (sticker over the mood's Sidi Bou scene) and opens Instagram's story editor with it, plus a share-sheet fallback, reachable from home (prominent after 21:00) and stats «اليوم».

**Architecture:** A pure core function `buildStoryCard` decides what the story says. Two React Native views draw it (`StoryBackground`, `StorySticker`); `react-native-view-shot` captures them to PNG. A `StoryShare` platform interface (native impl on `react-native-share`, mock for tests) opens Instagram or the share sheet. The screen wires these together; home and stats only link to it.

**Tech Stack:** Expo SDK 58, React Native 0.88, expo-router, TypeScript, Jest + @testing-library/react-native, `react-native-view-shot`, `react-native-share` 12.3.1.

**Spec:** `docs/specs/2026-11-27-story-share-design.md` (D-068). Mockup: `design/mockups/story/index.html`. Research: `docs/research.md` § "Instagram story sharing".

## Global Constraints

- All user-facing strings live in `src/core/copy/{ar-TN,fr,en}.ts` with identical key paths and array lengths (`__tests__/core/copyParity.test.ts`). No hardcoded strings.
- Darija follows D-025 and D-041: «انزل على», «كمّلت», «تاعب», «اغزر» not «شوف», «اعمل», no gendered nouns. No emoji in app text (D-041).
- Western digits everywhere (D-005).
- Fonts: `fonts.display` (Baloo 800), `fonts.displaySemi`, `fonts.body*` (IBM Plex Sans Arabic) from `src/ui/theme`.
- Mood bands come from `moodFor(hp)` in `src/core/score/score.ts`; never re-implement them.
- No analytics, no share counting, nothing sent off the device except the picture the user posts (AGENTS.md).
- Platform code stays behind an interface (D-004 pattern): `src/platform/StoryShare.ts`.
- Unknown usage (`app.todayRecord === null`) never shows a card or a share button (D-031).
- `ios/` and `android/` are generated: never edit them; native config goes through `app.json` plugins.
- `npm test`, `npm run typecheck`, `npm run lint` pass before each task counts as done. One commit per task, message as given. Tick the checkboxes in this file as you go.
- This checkout may hold other sessions' uncommitted edits (`docs/decisions.md`, `AGENTS.md`, `docs/roadmap.md`, `src/core/copy/ar-TN.ts`). Stage only the files your task names (`git add <paths>`, never `git add -A`); if a file you must change already has someone else's hunks, stage your hunks with `git add -p`.

## Spec correction made by this plan

The spec (§2.1 item 1, §4.4) says tapping the 21:00 notification opens «نهارك» directly. The iOS evening notification is posted by the Screen Time extension through `react-native-device-activity`'s `sendNotification` action, whose payload is `{ title, body }` only; Android posts it from `GuardService` with the launcher intent. Neither carries a route today. This plan instead shows a prominent «نهارك حاضر» card at the top of home from 21:00 to midnight, so the notification tap lands one tap away. A direct route is left to the device spike (Task 8 step 5). Task 7 updates the spec in the same commit.

## File map

| File | Status | Responsibility |
|---|---|---|
| `src/core/copy/ar-TN.ts`, `fr.ts`, `en.ts` | modify | `share` block, evening share-hint lines |
| `src/core/types.ts` | modify | `Settings.shareHideMinutes` |
| `src/core/history/repo.ts` | modify | default + parse `shareHideMinutes` |
| `src/core/share/card.ts` | create | `buildStoryCard` (pure) |
| `assets/share/scene-{day,tired,night,yogurt}.png` | create | 1080×1920 scenes (Codex) |
| `src/ui/share/scenes.ts` | create | scene → `require()` + top/bottom colors |
| `src/platform/StoryShare.ts` | create | interface |
| `src/platform/share/NativeStoryShare.ts` | create | `react-native-share` impl |
| `src/platform/share/MockStoryShare.ts` | create | test/dev impl |
| (in `src/platform/StoryShare.ts`) | | `getStoryShare()` singleton; a separate `storyShare.ts` collides with it on macOS (case-insensitive) |
| `src/ui/mascot/Mascot.tsx` | modify | `still` prop (no breathing) for capture |
| `src/ui/share/StorySticker.tsx`, `StoryBackground.tsx`, `StoryStars.tsx` | create | the two story layers |
| `app/share-day.tsx` | create | «نهارك» screen |
| `app/(tabs)/index.tsx` | modify | share button + evening card |
| `src/ui/stats/DayView.tsx` | modify | share button |
| `app.json`, `package.json`, `jest.setup.ts` | modify | deps, plugin, Meta App ID, mocks |
| `docs/qa/story-share-checklist.md` | create | simulator + device checks |

---

### Task 1: Copy and the hide-minutes setting

**Files:**
- Modify: `src/core/copy/ar-TN.ts` (add `share` block after `stats`; append one line to each `messages.evening` tone)
- Modify: `src/core/copy/fr.ts`, `src/core/copy/en.ts` (same keys)
- Modify: `src/core/types.ts:30-42` (`Settings`)
- Modify: `src/core/history/repo.ts:17-30` (`defaultSettings`), `:57-82` (`getSettings`)
- Test: `__tests__/core/repo.test.ts`, `__tests__/core/copyParity.test.ts` (existing, must still pass)

**Interfaces:**
- Produces: `copy.share` with the keys below; `Settings.shareHideMinutes: boolean` (default `false`).

- [x] **Step 1: Write the failing repo test**

Add to `__tests__/core/repo.test.ts`:

```ts
test('shareHideMinutes defaults to false and round-trips', () => {
  const repo = new HistoryRepo(createMemoryStore());
  expect(repo.getSettings().shareHideMinutes).toBe(false);
  repo.saveSettings({ ...defaultSettings(), shareHideMinutes: true });
  expect(repo.getSettings().shareHideMinutes).toBe(true);
});

test('a broken shareHideMinutes falls back to false', () => {
  const store = createMemoryStore();
  store.set('settings', JSON.stringify({ ...defaultSettings(), shareHideMinutes: 'yes' }));
  expect(new HistoryRepo(store).getSettings().shareHideMinutes).toBe(false);
});
```

(Check the settings key name at the top of `repo.ts` — `SETTINGS_KEY` — and use that string; import `createMemoryStore`, `defaultSettings`, `HistoryRepo` as the file already does.)

- [x] **Step 2: Run it to see it fail**

Run: `npx jest __tests__/core/repo.test.ts -t shareHideMinutes`
Expected: FAIL (`shareHideMinutes` is `undefined`; typecheck error on the spread).

- [x] **Step 3: Add the setting**

`src/core/types.ts`, inside `Settings` after `roastOn: boolean;`:

```ts
  /** «خبّي الدقايق» on the «نهارك» story (D-068). */
  shareHideMinutes: boolean;
```

`src/core/history/repo.ts`, in `defaultSettings()` after `roastOn: true,`:

```ts
    shareHideMinutes: false,
```

and in `getSettings()` after the `roastOn:` line:

```ts
      shareHideMinutes: typeof value.shareHideMinutes === 'boolean' ? value.shareHideMinutes : defaults.shareHideMinutes,
```

- [x] **Step 4: Add the copy (darija)**

In `src/core/copy/ar-TN.ts`, add a top-level `share` block (place it right after the `stats` block):

```ts
  share: {
    title: 'نهارك',
    titleEarly: 'نهارك لتوّا',
    toStory: 'حطّها في الستوري',
    send: 'ابعثها',
    hideMinutes: 'خبّي الدقايق',
    homeButton: 'شارك نهارك',
    eveningTitle: 'نهارك حاضر',
    eveningBody: 'مخيّخ حضّرلك ستوري. انزل و حطّها.',
    ask: 'و إنتي، قدّاش HP متاعك اليوم؟',
    minutes: '{n} دقيقة سكرول',
    streak: '{n} أيّام تحت الحدّ',
    puzzle: 'مخاخ الحومة #{n}',
    stores: 'في App Store و Play',
    shareText: 'و إنتي، قدّاش HP متاعك اليوم؟ {link}',
    captureFailed: 'ما نجّمتش نحضّر الصورة، عاود',
    previewA11y: 'ستوري: {mood}، {hp} HP. «{line}»',
    lines: {
      happy: ['اليوم أنا اللي غلبت السكرول', 'مخّي يلمع اليوم، و السكرول خسر', 'نهار كامل و مخّي فرحان', 'السكرول حاول، أما ما نجّمش عليّا'],
      ok: ['مخّي باقي يخدم، الحمد لله', 'نهار عادي و مخّي متماسك', 'شويّة سكرول، أما مخّي واقف', 'نهار متوسّط، و مخّي باقي معايا'],
      tired: ['الريلز كلاو من مخّي شويّة', 'مخّي تاعب، يلزمو كاس تاي', 'برشا سكرول اليوم، و مخّي يتثاوب', 'مخّي قاعد يطلب في الراحة'],
      rotting: ['مخّي يتعفّن، و الذبّان بدا يدور', 'السكرول عمل في مخّي العجب', 'مخّي قاعد يتعفّن على مهلو', 'حتّى الذبّان ملّ من مخّي'],
      yogurt: ['حطّوني في الفريجيدار خير', 'مخّي ولّى ياغورت بالفراولة', 'مخّي ذاب، لمّوه بالمغرفة', 'اليوم ما ثمّاش مخّ، ثمّا ياغورت'],
    } satisfies Record<Mood, Variants>,
    linesGentle: ['نهار ثقيل، غدوة خير', 'مخّي يحبّ يرتاح شويّة', 'غدوة نرجع خير', 'نهار تعدّى، و غدوة نهار جديد'],
  },
```

Append one share-hint line to each tone of `messages.evening`:
- praise: `'نهار باهي! مخيّخ حاضر للستوري متاعك'`
- neutral: `'ملخّص اليوم حاضر، ايجا حطّ مخيّخ في الستوري'`
- roast: `'مخيّخ حالتو تضحّك اليوم، ايجا حطّو في الستوري'`

- [x] **Step 5: Add French and English with identical keys and lengths**

`src/core/copy/fr.ts`:

```ts
  share: {
    title: 'Ta journée',
    titleEarly: 'Ta journée pour l’instant',
    toStory: 'Mettre en story',
    send: 'Envoyer',
    hideMinutes: 'Cacher les minutes',
    homeButton: 'Partager ta journée',
    eveningTitle: 'Ta journée est prête',
    eveningBody: 'Mkhayakh t’a préparé une story. Touche pour la poster.',
    ask: 'Et toi, combien de HP aujourd’hui ?',
    minutes: '{n} min de scroll',
    streak: '{n} jours sous la limite',
    puzzle: 'Cerveaux du quartier #{n}',
    stores: 'sur l’App Store et Play',
    shareText: 'Et toi, combien de HP aujourd’hui ? {link}',
    captureFailed: 'Impossible de préparer l’image. Réessaie.',
    previewA11y: 'Story : {mood}, {hp} HP. « {line} »',
    lines: {
      happy: ['Aujourd’hui, c’est moi qui ai battu le scroll', 'Mon cerveau brille, le scroll a perdu', 'Journée entière, cerveau content', 'Le scroll a essayé, raté'],
      ok: ['Mon cerveau tourne encore', 'Journée normale, cerveau solide', 'Un peu de scroll, mais je tiens', 'Journée moyenne, cerveau toujours là'],
      tired: ['Les reels m’ont grignoté le cerveau', 'Cerveau fatigué, il lui faut un thé', 'Beaucoup de scroll, mon cerveau bâille', 'Mon cerveau réclame une pause'],
      rotting: ['Mon cerveau pourrit, les mouches arrivent', 'Le scroll a fait des ravages', 'Mon cerveau pourrit tranquillement', 'Même les mouches s’ennuient'],
      yogurt: ['Mettez-moi au frigo', 'Mon cerveau est devenu un yaourt à la fraise', 'Cerveau fondu, sortez la louche', 'Aujourd’hui pas de cerveau, juste un yaourt'],
    } satisfies Record<Mood, Variants>,
    linesGentle: ['Journée lourde, demain ira mieux', 'Mon cerveau veut se reposer', 'Demain, je reviens en forme', 'Journée finie, demain est neuf'],
  },
```

Evening additions (fr): praise `'Belle journée ! Mkhayakh est prêt pour ta story'`, neutral `'Ton résumé est prêt, mets Mkhayakh en story'`, roast `'Mkhayakh fait peine à voir, mets-le en story'`.

`src/core/copy/en.ts`:

```ts
  share: {
    title: 'Your day',
    titleEarly: 'Your day so far',
    toStory: 'Add to story',
    send: 'Send',
    hideMinutes: 'Hide minutes',
    homeButton: 'Share your day',
    eveningTitle: 'Your day is ready',
    eveningBody: 'Mkhayakh made you a story. Tap to post it.',
    ask: 'And you, how much HP today?',
    minutes: '{n} min of scrolling',
    streak: '{n} days under the limit',
    puzzle: 'Neighborhood Brains #{n}',
    stores: 'on the App Store and Play',
    shareText: 'And you, how much HP today? {link}',
    captureFailed: 'Couldn’t make the picture. Try again.',
    previewA11y: 'Story: {mood}, {hp} HP. “{line}”',
    lines: {
      happy: ['Today I beat the scroll', 'My brain shines, the scroll lost', 'A whole day, a happy brain', 'The scroll tried. It failed.'],
      ok: ['My brain still works', 'Normal day, solid brain', 'A bit of scrolling, still standing', 'Average day, brain still here'],
      tired: ['The reels nibbled my brain', 'Tired brain, needs a tea', 'Lots of scrolling, my brain is yawning', 'My brain is asking for a break'],
      rotting: ['My brain is rotting, the flies are coming', 'The scroll did a number on me', 'My brain is slowly rotting', 'Even the flies are bored'],
      yogurt: ['Put me in the fridge', 'My brain turned into strawberry yogurt', 'Brain melted, grab a ladle', 'No brain today, just yogurt'],
    } satisfies Record<Mood, Variants>,
    linesGentle: ['Heavy day, tomorrow will be better', 'My brain wants some rest', 'Back in shape tomorrow', 'Day done, tomorrow is new'],
  },
```

Evening additions (en): praise `'Great day! Mkhayakh is ready for your story'`, neutral `'Your summary is ready, put Mkhayakh in your story'`, roast `'Mkhayakh looks rough today, put it in your story'`.

If `fr.ts`/`en.ts` type themselves as `Copy`, the `satisfies` lines are optional there; keep the shape identical.

- [x] **Step 6: Run the tests**

Run: `npx jest __tests__/core/repo.test.ts __tests__/core/copyParity.test.ts __tests__/core/copy.test.ts && npm run typecheck`
Expected: PASS. If a test asserts the evening list length, update that expectation (3 → 4) and say so in the commit.

- [x] **Step 7: Commit**

```bash
git add src/core/types.ts src/core/history/repo.ts __tests__/core/repo.test.ts
git add -p src/core/copy/ar-TN.ts src/core/copy/fr.ts src/core/copy/en.ts
git commit -m "feat(share): story copy in three languages and the hide-minutes setting (D-068)"
```

---

### Task 2: `buildStoryCard` (pure core)

**Files:**
- Create: `src/core/share/card.ts`
- Test: `__tests__/core/shareCard.test.ts`

**Interfaces:**
- Consumes: `copy.share` (Task 1), `moodFor` from `src/core/score/score.ts`, `pickVariant`, `fill` from `src/core/copy/copy.ts`, `Copy` type from `src/core/copy`.
- Produces:

```ts
export type SceneName = 'day' | 'tired' | 'night' | 'yogurt';
export type StoryChip =
  | { kind: 'minutes'; text: string }
  | { kind: 'streak'; text: string }
  | { kind: 'puzzle'; text: string; stars: 1 | 2 | 3 };
export interface StoryCard { mood: Mood; hp: number; scene: SceneName; moodName: string; line: string; chips: StoryChip[]; ask: string; stores: string }
export interface StoryInput {
  date: DateKey; hp: number; minutes: number; streak: number;
  puzzle: { number: number; stars: 1 | 2 | 3 } | null;
  hideMinutes: boolean; roastOn: boolean;
}
export function sceneFor(mood: Mood): SceneName;
export function buildStoryCard(input: StoryInput, c: Copy): StoryCard;
```

- [x] **Step 1: Write the failing tests**

`__tests__/core/shareCard.test.ts`:

```ts
import { ar } from '@/src/core/copy/ar-TN';
import { en } from '@/src/core/copy/en';
import { buildStoryCard, sceneFor } from '@/src/core/share/card';

const base = { date: '2026-11-27', hp: 92, minutes: 18, streak: 6, puzzle: { number: 7, stars: 3 as const }, hideMinutes: false, roastOn: true };

test('scene follows the mood band', () => {
  expect(sceneFor('happy')).toBe('day');
  expect(sceneFor('ok')).toBe('day');
  expect(sceneFor('tired')).toBe('tired');
  expect(sceneFor('rotting')).toBe('night');
  expect(sceneFor('yogurt')).toBe('yogurt');
  expect(buildStoryCard({ ...base, hp: 47 }, ar).scene).toBe('tired');
});

test('good day: mood, line from the mood list, all three chips in order', () => {
  const card = buildStoryCard(base, ar);
  expect(card.mood).toBe('happy');
  expect(card.moodName).toBe(ar.moods.happy);
  expect(ar.share.lines.happy).toContain(card.line);
  expect(card.chips.map((x) => x.kind)).toEqual(['minutes', 'streak', 'puzzle']);
  expect(card.chips[0].text).toBe('18 دقيقة سكرول');
  expect(card.chips[2]).toEqual({ kind: 'puzzle', text: 'مخاخ الحومة #7', stars: 3 });
  expect(card.ask).toBe(ar.share.ask);
});

test('hide minutes, zero streak and no puzzle drop those chips', () => {
  const card = buildStoryCard({ ...base, hideMinutes: true, streak: 0, puzzle: null }, ar);
  expect(card.chips).toEqual([]);
});

test('roast off: bad days use the gentle list, good days keep theirs', () => {
  expect(ar.share.linesGentle).toContain(buildStoryCard({ ...base, hp: 9, roastOn: false }, ar).line);
  expect(ar.share.lines.yogurt).toContain(buildStoryCard({ ...base, hp: 9, roastOn: true }, ar).line);
  expect(ar.share.lines.happy).toContain(buildStoryCard({ ...base, roastOn: false }, ar).line);
});

test('same line all day, different seed on another date', () => {
  const a = buildStoryCard(base, ar).line;
  expect(buildStoryCard(base, ar).line).toBe(a);
  const lines = new Set(['2026-11-27', '2026-11-28', '2026-11-29', '2026-11-30', '2026-12-01'].map((date) => buildStoryCard({ ...base, date }, ar).line));
  expect(lines.size).toBeGreaterThan(1);
});

test('works in English', () => {
  const card = buildStoryCard(base, en);
  expect(card.chips[0].text).toBe('18 min of scrolling');
  expect(en.share.lines.happy).toContain(card.line);
});
```

- [x] **Step 2: Run it to see it fail**

Run: `npx jest __tests__/core/shareCard.test.ts`
Expected: FAIL, cannot find module `@/src/core/share/card`.

- [x] **Step 3: Implement**

`src/core/share/card.ts`:

```ts
// card.ts — what the «نهارك» story says (D-068, spec §2.3). Pure: no React, no platform.
import type { Copy } from '../copy';
import { fill, pickVariant } from '../copy/copy';
import { moodFor } from '../score/score';
import type { DateKey, Mood } from '../types';

export type SceneName = 'day' | 'tired' | 'night' | 'yogurt';
export type StoryChip =
  | { kind: 'minutes'; text: string }
  | { kind: 'streak'; text: string }
  | { kind: 'puzzle'; text: string; stars: 1 | 2 | 3 };
export interface StoryCard { mood: Mood; hp: number; scene: SceneName; moodName: string; line: string; chips: StoryChip[]; ask: string; stores: string }
export interface StoryInput {
  date: DateKey; hp: number; minutes: number; streak: number;
  puzzle: { number: number; stars: 1 | 2 | 3 } | null;
  hideMinutes: boolean; roastOn: boolean;
}

const SCENES: Record<Mood, SceneName> = { happy: 'day', ok: 'day', tired: 'tired', rotting: 'night', yogurt: 'yogurt' };
const ROAST_MOODS: readonly Mood[] = ['tired', 'rotting', 'yogurt'];

export function sceneFor(mood: Mood): SceneName {
  return SCENES[mood];
}

export function buildStoryCard(input: StoryInput, c: Copy): StoryCard {
  const mood = moodFor(input.hp);
  const gentle = !input.roastOn && ROAST_MOODS.includes(mood);
  const line = pickVariant(gentle ? c.share.linesGentle : c.share.lines[mood], `${input.date}:story`);
  const chips: StoryChip[] = [];
  if (!input.hideMinutes) chips.push({ kind: 'minutes', text: fill(c.share.minutes, { n: input.minutes }) });
  if (input.streak >= 1) chips.push({ kind: 'streak', text: fill(c.share.streak, { n: input.streak }) });
  if (input.puzzle) chips.push({ kind: 'puzzle', text: fill(c.share.puzzle, { n: input.puzzle.number }), stars: input.puzzle.stars });
  return { mood, hp: input.hp, scene: sceneFor(mood), moodName: c.moods[mood], line, chips, ask: c.share.ask, stores: c.share.stores };
}
```

(Check the `Copy` export path: `src/core/copy/index.ts` exports `type Copy = typeof ar`. If `en`/`fr` are typed as `Copy`, passing them works.)

- [x] **Step 4: Run the tests**

Run: `npx jest __tests__/core/shareCard.test.ts && npm run typecheck`
Expected: PASS. If `pickVariant` happens to give the same line for all five dates, use more dates in the test, not a different seed format.

- [x] **Step 5: Commit**

```bash
git add src/core/share/card.ts __tests__/core/shareCard.test.ts
git commit -m "feat(share): buildStoryCard picks scene, line and chips for the story (D-068)"
```

---

### Task 3: 9:16 scene art (Codex) and the scene table

**Files:**
- Create: `assets/share/scene-day.png`, `scene-tired.png`, `scene-night.png`, `scene-yogurt.png` (1080×1920)
- Create: `design/mockups/story/prompt-scenes.md` (the Codex prompt, for the record)
- Create: `src/ui/share/scenes.ts`
- Test: `__tests__/ui/shareScenes.test.ts`

**Interfaces:**
- Consumes: `SceneName` (Task 2).
- Produces: `export const SCENES: Record<SceneName, { image: number; top: string; bottom: string }>` (`image` is a `require()` id).

- [x] **Step 1: Make the four 9:16 scenes with Codex**

Codex is bundled in ChatGPT.app (not on PATH; see owner memory). Sources: `design/mockups/v3/art/scene-{day,tired,night,yogurt}.png` (1024×1536). Prompt to save in `design/mockups/story/prompt-scenes.md` and give Codex once per scene:

> Extend this illustration to a 9:16 portrait canvas, 1080×1920. Keep the existing artwork exactly as drawn (same style, line weight, colors, every object in place); only add more of the same sky at the top and more of the same terrace floor at the bottom. No new objects, no text, no characters. Output PNG.

Then check size and resave exactly:

```bash
for s in day tired night yogurt; do sips -z 1920 1080 assets/share/scene-$s.png >/dev/null; sips -g pixelWidth -g pixelHeight assets/share/scene-$s.png; done
```

Expected: every file 1080×1920. Show the four to the owner and wait for approval before committing (spec §7 step 3).

- [x] **Step 2: Write the failing test**

`__tests__/ui/shareScenes.test.ts`:

```ts
import { SCENES } from '@/src/ui/share/scenes';

test('every scene has an image and two hex colors', () => {
  for (const name of ['day', 'tired', 'night', 'yogurt'] as const) {
    expect(SCENES[name].image).toBeTruthy();
    expect(SCENES[name].top).toMatch(/^#[0-9A-F]{6}$/i);
    expect(SCENES[name].bottom).toMatch(/^#[0-9A-F]{6}$/i);
  }
});
```

- [x] **Step 3: Run it to see it fail**

Run: `npx jest __tests__/ui/shareScenes.test.ts`
Expected: FAIL, module not found.

- [x] **Step 4: Implement**

`src/ui/share/scenes.ts` (colors from `src/ui/theme` `colors`: daySky, duskSky, nightSky, terrace tones — sample the actual top sky and bottom terrace of each new PNG with `sips`/a color picker and use those if they differ):

```ts
// scenes.ts — story backgrounds per mood (D-068). top/bottom = Instagram's colors while the image loads.
import type { SceneName } from '../../core/share/card';

export const SCENES: Record<SceneName, { image: number; top: string; bottom: string }> = {
  day: { image: require('../../../assets/share/scene-day.png'), top: '#CFE3F5', bottom: '#F3EDE4' },
  tired: { image: require('../../../assets/share/scene-tired.png'), top: '#EAD8C3', bottom: '#E7DDD2' },
  night: { image: require('../../../assets/share/scene-night.png'), top: '#1C2440', bottom: '#3B4466' },
  yogurt: { image: require('../../../assets/share/scene-yogurt.png'), top: '#121829', bottom: '#3B4466' },
};
```

- [x] **Step 5: Run the tests and commit**

Run: `npx jest __tests__/ui/shareScenes.test.ts && npm run typecheck && npm run lint`
Expected: PASS.

```bash
git add assets/share design/mockups/story/prompt-scenes.md src/ui/share/scenes.ts __tests__/ui/shareScenes.test.ts
git commit -m "feat(share): 9:16 Sidi Bou scenes for the story background (D-068)"
```

---

### Task 4: `StoryShare` platform interface, native and mock implementations

**Files:**
- Modify: `package.json`, `package-lock.json` (deps), `app.json` (plugin + `extra.metaAppId`), `jest.setup.ts` (mocks)
- Create: `src/platform/StoryShare.ts`, `src/platform/share/NativeStoryShare.ts`, `src/platform/share/MockStoryShare.ts` (the `getStoryShare()` singleton lives in `StoryShare.ts`: a separate `storyShare.ts` would collide on macOS)
- Test: `__tests__/platform/storyShare.test.ts`

**Interfaces:**
- Produces:

```ts
export interface StoryShare {
  canShareToInstagram(): Promise<boolean>;
  /** Paths are local file paths or file:// URIs. Resolves false if the user backs out. */
  shareToInstagramStory(o: { backgroundUri: string; stickerUri: string; topColor: string; bottomColor: string }): Promise<boolean>;
  shareImage(o: { uri: string; message: string }): Promise<boolean>;
}
export function getStoryShare(): StoryShare;   // src/platform/StoryShare.ts
export class MockStoryShare implements StoryShare { instagram: boolean; calls: { method: string; args: unknown }[] }
```

- [x] **Step 1: Install the libraries**

```bash
npx expo install react-native-view-shot
npm install react-native-share@12.3.1
```

- [x] **Step 2: Native config**

In `app.json` `expo.plugins`, add:

```json
["react-native-share", { "ios": ["instagram", "instagram-stories"], "android": ["com.instagram.android"] }]
```

and in `expo.extra` add `"metaAppId": ""` (the owner fills it; empty string means Instagram Stories is unavailable and the screen falls back to the share sheet). Do not edit `ios/` or `android/`.

- [x] **Step 3: Write the failing tests**

`__tests__/platform/storyShare.test.ts`:

```ts
import Share from 'react-native-share';
import { Linking, Platform } from 'react-native';
import { NativeStoryShare } from '@/src/platform/share/NativeStoryShare';
import { MockStoryShare } from '@/src/platform/share/MockStoryShare';

jest.mock('react-native-share', () => ({
  __esModule: true,
  default: { shareSingle: jest.fn(async () => ({ success: true })), open: jest.fn(async () => ({ success: true })), isPackageInstalled: jest.fn(async () => ({ isInstalled: true })) },
  Social: { InstagramStories: 'instagramstories' },
}));

beforeEach(() => jest.clearAllMocks());

test('no Meta App ID means no Instagram Stories', async () => {
  expect(await new NativeStoryShare('').canShareToInstagram()).toBe(false);
});

test('iOS checks the instagram-stories scheme', async () => {
  Platform.OS = 'ios';
  jest.spyOn(Linking, 'canOpenURL').mockResolvedValueOnce(true);
  expect(await new NativeStoryShare('123').canShareToInstagram()).toBe(true);
  expect(Linking.canOpenURL).toHaveBeenCalledWith('instagram-stories://share');
});

test('Android checks the Instagram package', async () => {
  Platform.OS = 'android';
  expect(await new NativeStoryShare('123').canShareToInstagram()).toBe(true);
  expect(Share.isPackageInstalled).toHaveBeenCalledWith('com.instagram.android');
});

test('story share passes the App ID, both layers as file URIs and the colors', async () => {
  const ok = await new NativeStoryShare('123').shareToInstagramStory({ backgroundUri: '/tmp/bg.png', stickerUri: 'file:///tmp/st.png', topColor: '#CFE3F5', bottomColor: '#F3EDE4' });
  expect(ok).toBe(true);
  expect(Share.shareSingle).toHaveBeenCalledWith({
    social: 'instagramstories', appId: '123', backgroundImage: 'file:///tmp/bg.png', stickerImage: 'file:///tmp/st.png',
    backgroundTopColor: '#CFE3F5', backgroundBottomColor: '#F3EDE4',
  });
});

test('a cancelled share sheet is not an error', async () => {
  (Share.open as jest.Mock).mockRejectedValueOnce(new Error('User did not share'));
  expect(await new NativeStoryShare('123').shareImage({ uri: '/tmp/x.png', message: 'hi' })).toBe(false);
});

test('mock records calls', async () => {
  const m = new MockStoryShare({ instagram: false });
  expect(await m.canShareToInstagram()).toBe(false);
  await m.shareImage({ uri: 'a', message: 'b' });
  expect(m.calls).toEqual([{ method: 'shareImage', args: { uri: 'a', message: 'b' } }]);
});
```

- [x] **Step 4: Run them to see them fail**

Run: `npx jest __tests__/platform/storyShare.test.ts`
Expected: FAIL, modules not found.

- [x] **Step 5: Implement**

`src/platform/StoryShare.ts`:

```ts
// StoryShare.ts — opens Instagram Stories or the share sheet with the «نهارك» pictures (D-068, spec §4.1).
export interface StoryShare {
  canShareToInstagram(): Promise<boolean>;
  /** Resolves false when the user backs out. Paths may be plain paths or file:// URIs. */
  shareToInstagramStory(o: { backgroundUri: string; stickerUri: string; topColor: string; bottomColor: string }): Promise<boolean>;
  shareImage(o: { uri: string; message: string }): Promise<boolean>;
}
```

`src/platform/share/NativeStoryShare.ts`:

```ts
// NativeStoryShare.ts — StoryShare on react-native-share (Meta "Sharing to Stories" API). No Facebook SDK.
import { Linking, Platform } from 'react-native';
import Share, { Social } from 'react-native-share';
import type { StoryShare } from '../StoryShare';

const fileUri = (p: string) => (p.startsWith('file://') || p.startsWith('content://') || p.startsWith('http') ? p : `file://${p}`);

export class NativeStoryShare implements StoryShare {
  constructor(private readonly appId: string) {}

  async canShareToInstagram(): Promise<boolean> {
    if (!this.appId) return false;
    try {
      if (Platform.OS === 'ios') return await Linking.canOpenURL('instagram-stories://share');
      return (await Share.isPackageInstalled('com.instagram.android')).isInstalled;
    } catch { return false; }
  }

  async shareToInstagramStory(o: { backgroundUri: string; stickerUri: string; topColor: string; bottomColor: string }): Promise<boolean> {
    try {
      await Share.shareSingle({
        social: Social.InstagramStories, appId: this.appId,
        backgroundImage: fileUri(o.backgroundUri), stickerImage: fileUri(o.stickerUri),
        backgroundTopColor: o.topColor, backgroundBottomColor: o.bottomColor,
      });
      return true;
    } catch { return false; }
  }

  async shareImage(o: { uri: string; message: string }): Promise<boolean> {
    try {
      await Share.open({ url: fileUri(o.uri), type: 'image/png', message: o.message, failOnCancel: true });
      return true;
    } catch { return false; }
  }
}
```

(If `react-native-share`'s TypeScript types reject a key, check its `ShareSingleOptions` type and match it; do not cast to `any`. If `Social.InstagramStories` is named `Social.INSTAGRAM_STORIES` in 12.3.1, use that and update the test mock.)

`src/platform/share/MockStoryShare.ts`:

```ts
import type { StoryShare } from '../StoryShare';

export class MockStoryShare implements StoryShare {
  instagram: boolean;
  calls: { method: string; args: unknown }[] = [];
  constructor(o: { instagram?: boolean } = {}) { this.instagram = o.instagram ?? true; }
  async canShareToInstagram() { return this.instagram; }
  async shareToInstagramStory(args: { backgroundUri: string; stickerUri: string; topColor: string; bottomColor: string }) { this.calls.push({ method: 'shareToInstagramStory', args }); return true; }
  async shareImage(args: { uri: string; message: string }) { this.calls.push({ method: 'shareImage', args }); return true; }
}
```

`getStoryShare()` goes into `src/platform/StoryShare.ts` (same file as the interface):

```ts
// storyShare.ts — the app's StoryShare. Tests replace this module with jest.mock.
import Constants from 'expo-constants';
import type { StoryShare } from './StoryShare';
import { NativeStoryShare } from './share/NativeStoryShare';

let instance: StoryShare | null = null;
export function getStoryShare(): StoryShare {
  if (!instance) instance = new NativeStoryShare(String(Constants.expoConfig?.extra?.metaAppId ?? ''));
  return instance;
}
```

In `jest.setup.ts` add (so screens that import these never hit native code):

```ts
jest.mock('react-native-view-shot', () => ({ captureRef: jest.fn(async () => '/tmp/capture.png') }));
jest.mock('react-native-share', () => ({ __esModule: true, default: { shareSingle: jest.fn(), open: jest.fn(), isPackageInstalled: jest.fn(async () => ({ isInstalled: false })) }, Social: { InstagramStories: 'instagramstories' } }));
```

- [x] **Step 6: Run the tests**

Run: `npx jest __tests__/platform/storyShare.test.ts && npm run typecheck && npm run lint`
Expected: PASS. Also run `npx expo prebuild --no-install --clean` into a temp copy only if you need to confirm the plugin writes `LSApplicationQueriesSchemes`; do not commit `ios/`/`android/`.

- [x] **Step 7: Commit**

```bash
git add package.json package-lock.json app.json jest.setup.ts src/platform/StoryShare.ts src/platform/share __tests__/platform/storyShare.test.ts
git commit -m "feat(share): StoryShare interface on react-native-share with Instagram Stories and share sheet (D-068)"
```

---

### Task 5: Story layers — `StorySticker` and `StoryBackground`

**Files:**
- Modify: `src/ui/mascot/Mascot.tsx` (add `still?: boolean`)
- Create: `src/ui/share/StoryStars.tsx`, `src/ui/share/StorySticker.tsx`, `src/ui/share/StoryBackground.tsx`
- Test: `__tests__/ui/storyCard.test.tsx`, `__tests__/ui/mascot.test.tsx` (add one test)

**Interfaces:**
- Consumes: `StoryCard`, `StoryChip` (Task 2); `SCENES` (Task 3); `Mascot`, `colors`, `moodColors`, `fonts`, `radius` from `src/ui/theme`.
- Produces:

```ts
export const STICKER_WIDTH = 264;       // points; captured at 800 px wide
export const STORY_SIZE = { width: 360, height: 640 }; // points; captured at 1080×1920
export function StorySticker(props: { card: StoryCard; rtl: boolean }): JSX.Element;
export function StoryBackground(props: { card: StoryCard; children?: ReactNode }): JSX.Element;
```

- [x] **Step 1: Write the failing tests**

`__tests__/ui/storyCard.test.tsx`:

```tsx
import { render, screen } from '@testing-library/react-native';
import { ar } from '@/src/core/copy/ar-TN';
import { buildStoryCard } from '@/src/core/share/card';
import { StorySticker } from '@/src/ui/share/StorySticker';
import { StoryBackground } from '@/src/ui/share/StoryBackground';

const input = { date: '2026-11-27', hp: 92, minutes: 18, streak: 6, puzzle: { number: 7, stars: 2 as const }, hideMinutes: false, roastOn: true };

test('sticker shows mascot, mood, HP, line, chips, ask and footer', async () => {
  const card = buildStoryCard(input, ar);
  await render(<StorySticker card={card} rtl />);
  expect(screen.getByTestId('mascot-happy')).toBeTruthy();
  expect(screen.getByText(ar.moods.happy)).toBeTruthy();
  expect(screen.getByText('92 HP')).toBeTruthy();
  expect(screen.getByText(`«${card.line}»`)).toBeTruthy();
  expect(screen.getByText('18 دقيقة سكرول')).toBeTruthy();
  expect(screen.getByText('6 أيّام تحت الحدّ')).toBeTruthy();
  expect(screen.getByText('مخاخ الحومة #7')).toBeTruthy();
  expect(screen.getAllByTestId('star-on')).toHaveLength(2);
  expect(screen.getAllByTestId('star-off')).toHaveLength(1);
  expect(screen.getByText(ar.share.ask)).toBeTruthy();
  expect(screen.getByText('Mkhayakh')).toBeTruthy();
  expect(screen.getByText(ar.share.stores)).toBeTruthy();
});

test('yogurt sticker with no chips still renders', async () => {
  await render(<StorySticker card={buildStoryCard({ ...input, hp: 5, hideMinutes: true, streak: 0, puzzle: null }, ar)} rtl />);
  expect(screen.getByTestId('mascot-yogurt')).toBeTruthy();
  expect(screen.queryByText(/دقيقة سكرول/)).toBeNull();
});

test('background uses the scene of the mood', async () => {
  await render(<StoryBackground card={buildStoryCard({ ...input, hp: 28 }, ar)} />);
  expect(screen.getByTestId('story-bg-night')).toBeTruthy();
});
```

Add to `__tests__/ui/mascot.test.tsx`:

```tsx
test('still mascot renders without the breathing animation', async () => {
  await render(<Mascot mood="happy" size={120} accessibilityLabel="x" still />);
  expect(screen.getByTestId('mascot-happy')).toBeTruthy();
});
```

- [x] **Step 2: Run them to see them fail**

Run: `npx jest __tests__/ui/storyCard.test.tsx __tests__/ui/mascot.test.tsx`
Expected: FAIL (modules missing; `still` is not a prop).

- [x] **Step 3: Add `still` to `Mascot`**

In `src/ui/mascot/Mascot.tsx`, add `still?: boolean` to the props type and treat it like reduced motion: in the breathing `useEffect`, change the guard to `if (still || reduced || (mood !== 'happy' && mood !== 'ok')) return;` and add `still` to its dependency list; pass `blink={!still && !reduced && blink}` to `Face`. Nothing else changes.

- [x] **Step 4: Implement the stars**

`src/ui/share/StoryStars.tsx`:

```tsx
import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { colors } from '../theme';

const STAR = 'M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4 6.1 20.5l1.2-6.5L2.5 9.4l6.6-.9z';

export function StoryStars({ stars, size = 12 }: { stars: 1 | 2 | 3; size?: number }) {
  return (
    <View style={{ flexDirection: 'row', gap: 2 }}>
      {[0, 1, 2].map((i) => (
        <Svg key={i} width={size} height={size} viewBox="0 0 24 24" testID={i < stars ? 'star-on' : 'star-off'}>
          <Path d={STAR} fill={i < stars ? colors.blue : 'none'} stroke={colors.blue} strokeWidth={2} strokeLinejoin="round" />
        </Svg>
      ))}
    </View>
  );
}
```

- [x] **Step 5: Implement the sticker**

`src/ui/share/StorySticker.tsx` (values from `design/mockups/story/index.html`, drawn at 1/3 scale there; here in points at 264 wide):

```tsx
// StorySticker.tsx — the movable card of the «نهارك» story (D-068, spec §2.3). Transparent around the card.
import { Image, Text, View } from 'react-native';
import type { StoryCard, StoryChip } from '../../core/share/card';
import { Mascot } from '../mascot/Mascot';
import { colors, fonts, moodColors } from '../theme';
import { StoryStars } from './StoryStars';

export const STICKER_WIDTH = 264;
const MASCOT = 168;
const OVERLAP = 92;

function Chip({ chip, fill }: { chip: StoryChip; fill: string }) {
  const bg = chip.kind === 'minutes' ? fill : chip.kind === 'streak' ? colors.sun : colors.blueSoft;
  const fg = chip.kind === 'puzzle' ? colors.blue : colors.ink;
  return (
    <View style={{ backgroundColor: bg, borderRadius: 10, paddingHorizontal: 9, paddingVertical: 4, flexDirection: 'row', alignItems: 'center', gap: 4 }}>
      <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 12, lineHeight: 16, color: fg }}>{chip.text}</Text>
      {chip.kind === 'puzzle' && <StoryStars stars={chip.stars} size={11} />}
    </View>
  );
}

export function StorySticker({ card, rtl }: { card: StoryCard; rtl: boolean }) {
  const mc = moodColors[card.mood];
  const dir = rtl ? 'rtl' : 'ltr';
  return (
    <View collapsable={false} style={{ width: STICKER_WIDTH, paddingTop: OVERLAP, backgroundColor: 'transparent' }}>
      <View style={{ backgroundColor: colors.bg, borderRadius: 28, paddingTop: MASCOT - OVERLAP + 8, paddingHorizontal: 18, paddingBottom: 12, alignItems: 'center' }}>
        <View style={{ flexDirection: rtl ? 'row-reverse' : 'row', alignItems: 'baseline', gap: 10 }}>
          <Text style={{ fontFamily: fonts.display, fontSize: 22, lineHeight: 28, color: mc.stroke, writingDirection: dir }}>{card.moodName}</Text>
          <Text style={{ fontFamily: fonts.display, fontSize: 22, lineHeight: 28, color: colors.ink, backgroundColor: mc.fill, borderRadius: 12, paddingHorizontal: 10, overflow: 'hidden' }}>{`${card.hp} HP`}</Text>
        </View>
        <Text style={{ fontFamily: fonts.bodySemi, fontSize: 18, lineHeight: 28, color: colors.ink, textAlign: 'center', marginTop: 6, marginBottom: 12, writingDirection: dir }}>{`«${card.line}»`}</Text>
        {card.chips.length > 0 && (
          <View style={{ flexDirection: rtl ? 'row-reverse' : 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 6 }}>
            {card.chips.map((chip) => <Chip key={chip.kind} chip={chip} fill={mc.fill} />)}
          </View>
        )}
        <Text style={{ fontFamily: fonts.bodySemi, fontSize: 13, lineHeight: 20, color: colors.blue, marginTop: 10, writingDirection: dir }}>{card.ask}</Text>
        <View style={{ alignSelf: 'stretch', borderTopWidth: 1, borderTopColor: colors.border, marginTop: 10, paddingTop: 9, flexDirection: rtl ? 'row-reverse' : 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
          <Image source={require('../../../store/logo/png/app-icon-128.png')} style={{ width: 26, height: 26, borderRadius: 7 }} />
          <Text style={{ fontFamily: fonts.display, fontSize: 16, lineHeight: 18, color: colors.blue }}>Mkhayakh</Text>
          <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 11, lineHeight: 14, color: colors.ink2, writingDirection: dir }}>{card.stores}</Text>
        </View>
      </View>
      <View style={{ position: 'absolute', top: 0, alignSelf: 'center', zIndex: 1 }} pointerEvents="none">
        <Mascot mood={card.mood} size={MASCOT} accessibilityLabel="" still />
      </View>
    </View>
  );
}
```

"Mkhayakh" is the app name (D-055), not translatable copy; if lint or a test forbids string literals in UI, use `copy.appName` instead.

If `store/logo/png/app-icon-128.png` cannot be `require`d from outside `assets/` with Metro, copy it to `assets/share/app-icon.png` and require that.

- [x] **Step 6: Implement the background**

`src/ui/share/StoryBackground.tsx`:

```tsx
// StoryBackground.tsx — the 9:16 story frame: mood scene + optional sticker in the lower half (D-068).
import type { ReactNode } from 'react';
import { ImageBackground, View } from 'react-native';
import type { StoryCard } from '../../core/share/card';
import { SCENES } from './scenes';

export const STORY_SIZE = { width: 360, height: 640 } as const;

export function StoryBackground({ card, children }: { card: StoryCard; children?: ReactNode }) {
  return (
    <View collapsable={false} style={{ width: STORY_SIZE.width, height: STORY_SIZE.height, overflow: 'hidden' }}>
      <ImageBackground testID={`story-bg-${card.scene}`} source={SCENES[card.scene].image} resizeMode="cover"
        style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 150 }}>
        {children}
      </ImageBackground>
    </View>
  );
}
```

- [x] **Step 7: Run the tests, look at it, commit** (simulator look deferred to Task 8 by controller ruling)

Run: `npx jest __tests__/ui/storyCard.test.tsx __tests__/ui/mascot.test.tsx && npm run typecheck && npm run lint`
Expected: PASS.

Visual check: temporarily render `<StoryBackground card={...}><StorySticker .../></StoryBackground>` for each mood in `app/dev/` (dev-only route already exists there) on the iOS simulator and compare with `design/mockups/story/index.html`. Fix spacing that drifts. Remove nothing from `app/dev/` that you did not add.

```bash
git add src/ui/mascot/Mascot.tsx src/ui/share/StoryStars.tsx src/ui/share/StorySticker.tsx src/ui/share/StoryBackground.tsx __tests__/ui/storyCard.test.tsx __tests__/ui/mascot.test.tsx
git commit -m "feat(share): story sticker and background views from the approved mockup (D-068)"
```

---

### Task 6: «نهارك» screen

**Files:**
- Create: `app/share-day.tsx`
- Test: `__tests__/screens/shareDay.test.tsx`

**Interfaces:**
- Consumes: `useApp()` (`todayRecord`, `today`, `settings`, `history`, `hood`, `updateSettings`); `streaks` from `src/core/insights/insights.ts`; `dailyNumber` from `src/core/games/hoodDaily.ts`; `buildStoryCard`; `StorySticker`, `StoryBackground`, `STICKER_WIDTH`, `STORY_SIZE`; `SCENES`; `getStoryShare()`; `captureRef` from `react-native-view-shot`; `Asset` from `expo-asset`; `LINKS.site` from `src/core/links.ts`; `copy`, `getLanguage`, `isRtl` from `src/core/copy`; `Button`, `CloseButton`, `Screen` from `src/ui/components`.
- Produces: route `/share-day`; `now(): Date` on `useApp()` (the provider's clock, so tests control the hour).

- [x] **Step 1: Write the failing tests**

`__tests__/screens/shareDay.test.tsx`:

```tsx
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { ar } from '@/src/core/copy/ar-TN';
import { createMemoryStore } from '@/src/core/history/store';
import { defaultSettings, HistoryRepo } from '@/src/core/history/repo';
import { MockUsageSource } from '@/src/platform/mock/MockUsageSource';
import { MockStoryShare } from '@/src/platform/share/MockStoryShare';
import { AppProvider } from '@/src/state/AppProvider';
import ShareDay from '@/app/share-day';

const mockShare = new MockStoryShare({ instagram: true });
jest.mock('@/src/platform/StoryShare', () => ({ getStoryShare: () => mockShare }));
jest.mock('expo-router', () => ({ useRouter: () => ({ back: jest.fn(), push: jest.fn() }) }));
jest.mock('expo-asset', () => ({ Asset: { fromModule: jest.fn(() => ({ downloadAsync: jest.fn(async () => undefined), localUri: '/tmp/scene.png', uri: '' })) } }));

async function setup(o: { minutes?: number; auth?: 'granted' | 'denied'; hour?: number } = {}) {
  mockShare.calls = []; mockShare.instagram = true;
  const store = createMemoryStore();
  new HistoryRepo(store).saveSettings({ ...defaultSettings(), onboardedAt: '2026-11-01', baselineEndsOn: '2026-11-08', limitMinutes: 60, limitSetOn: '2026-11-08' });
  const source = new MockUsageSource(o.auth ? { auth: o.auth } : {});
  source.setUsage({ date: '2026-11-27', totalMinutes: o.minutes ?? 18, nightMinutes: 0 });
  await render(<AppProvider source={source} store={store} now={() => new Date(2026, 10, 27, o.hour ?? 22)}><ShareDay /></AppProvider>);
  return store;
}

test('evening: title, preview and both buttons', async () => {
  await setup();
  await waitFor(() => expect(screen.getByText(ar.share.title)).toBeTruthy());
  expect(screen.getByText(ar.share.toStory)).toBeTruthy();
  expect(screen.getByText(ar.share.send)).toBeTruthy();
  expect(screen.getAllByTestId('mascot-happy').length).toBeGreaterThan(0);
});

test('before 21:00 the title says so far', async () => {
  await setup({ hour: 15 });
  await waitFor(() => expect(screen.getByText(ar.share.titleEarly)).toBeTruthy());
});

test('story button sends scene and captured sticker to Instagram', async () => {
  await setup();
  await waitFor(() => expect(screen.getByText(ar.share.toStory)).toBeTruthy());
  await act(async () => { await fireEvent.press(screen.getByText(ar.share.toStory)); });
  expect(mockShare.calls[0]).toEqual({ method: 'shareToInstagramStory', args: { backgroundUri: '/tmp/scene.png', stickerUri: '/tmp/capture.png', topColor: expect.any(String), bottomColor: expect.any(String) } });
});

test('send button shares the flattened picture with the ask and site link', async () => {
  await setup();
  await waitFor(() => expect(screen.getByText(ar.share.send)).toBeTruthy());
  await act(async () => { await fireEvent.press(screen.getByText(ar.share.send)); });
  expect(mockShare.calls[0]).toEqual({ method: 'shareImage', args: { uri: '/tmp/capture.png', message: expect.stringContaining('https://') } });
});

test('without Instagram only the send button shows', async () => {
  mockShare.instagram = false;
  const store = createMemoryStore();
  new HistoryRepo(store).saveSettings({ ...defaultSettings(), onboardedAt: '2026-11-01', baselineEndsOn: '2026-11-08', limitMinutes: 60, limitSetOn: '2026-11-08' });
  const source = new MockUsageSource(); source.setUsage({ date: '2026-11-27', totalMinutes: 18, nightMinutes: 0 });
  mockShare.instagram = false;
  await render(<AppProvider source={source} store={store} now={() => new Date(2026, 10, 27, 22)}><ShareDay /></AppProvider>);
  await waitFor(() => expect(screen.getByText(ar.share.send)).toBeTruthy());
  expect(screen.queryByText(ar.share.toStory)).toBeNull();
});

test('hide minutes removes the chip and is remembered', async () => {
  const store = await setup();
  await waitFor(() => expect(screen.getAllByText('18 دقيقة سكرول').length).toBeGreaterThan(0));
  await act(async () => { await fireEvent(screen.getByLabelText(ar.share.hideMinutes), 'valueChange', true); });
  await waitFor(() => expect(screen.queryByText('18 دقيقة سكرول')).toBeNull());
  expect(new HistoryRepo(store).getSettings().shareHideMinutes).toBe(true);
});

test('unknown usage shows no card and no share buttons', async () => {
  await setup({ auth: 'denied' });
  await waitFor(() => expect(screen.queryByText(ar.share.send)).toBeNull());
  expect(screen.queryByText(ar.share.toStory)).toBeNull();
});
```

- [x] **Step 2: Run them to see them fail**

Run: `npx jest __tests__/screens/shareDay.test.tsx`
Expected: FAIL, cannot find `@/app/share-day`.

- [x] **Step 3: Implement the screen**

`app/share-day.tsx`:

```tsx
// share-day.tsx — «نهارك»: preview today's story, open Instagram Stories or the share sheet (D-068).
import { Asset } from 'expo-asset';
import { useRouter } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Switch, Text, View } from 'react-native';
import { captureRef } from 'react-native-view-shot';
import { copy, getLanguage, isRtl } from '@/src/core/copy';
import { fill } from '@/src/core/copy/copy';
import { dailyNumber } from '@/src/core/games/hoodDaily';
import { streaks } from '@/src/core/insights/insights';
import { LINKS } from '@/src/core/links';
import { buildStoryCard } from '@/src/core/share/card';
import { getStoryShare } from '@/src/platform/StoryShare';
import { useApp } from '@/src/state/AppProvider';
import { Button } from '@/src/ui/components/Button';
import { CloseButton } from '@/src/ui/components/CloseButton';
import { Screen } from '@/src/ui/components/Screen';
import { SCENES } from '@/src/ui/share/scenes';
import { STORY_SIZE, StoryBackground } from '@/src/ui/share/StoryBackground';
import { STICKER_WIDTH, StorySticker } from '@/src/ui/share/StorySticker';
import { colors, type } from '@/src/ui/theme';

const PREVIEW_SCALE = 0.62;
const EVENING_HOUR = 21;

export default function ShareDay() {
  const app = useApp();
  const router = useRouter();
  const share = getStoryShare();
  const rtl = isRtl(getLanguage());
  const stickerRef = useRef<View>(null);
  const flatRef = useRef<View>(null);
  const [instagram, setInstagram] = useState(false);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => { void share.canShareToInstagram().then(setInstagram); }, [share]);

  const r = app.todayRecord;
  const card = useMemo(() => {
    if (!r) return null;
    const solve = app.hood.day.date === app.today ? app.hood.day.daily : null;
    return buildStoryCard({
      date: app.today, hp: r.hp, minutes: r.usage.totalMinutes,
      streak: streaks(app.history, app.today)?.current ?? 0,
      puzzle: solve ? { number: dailyNumber(app.today), stars: solve.stars } : null,
      hideMinutes: app.settings.shareHideMinutes, roastOn: app.settings.roastOn,
    }, copy);
  }, [r, app.today, app.history, app.hood, app.settings.shareHideMinutes, app.settings.roastOn]);

  const capture = async (ref: React.RefObject<View | null>, width: number, height?: number): Promise<string | null> => {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        return await captureRef(ref, { format: 'png', result: 'tmpfile', width, ...(height ? { height } : {}) });
      } catch { await new Promise((res) => setTimeout(res, 300)); }
    }
    return null;
  };

  const toStory = async () => {
    if (!card || busy) return;
    setBusy(true); setFailed(false);
    try {
      const sticker = await capture(stickerRef, STICKER_WIDTH * 3);
      const scene = Asset.fromModule(SCENES[card.scene].image);
      await scene.downloadAsync();
      if (!sticker || !scene.localUri) { setFailed(true); return; }
      await share.shareToInstagramStory({ backgroundUri: scene.localUri, stickerUri: sticker, topColor: SCENES[card.scene].top, bottomColor: SCENES[card.scene].bottom });
    } finally { setBusy(false); }
  };

  const send = async () => {
    if (!card || busy) return;
    setBusy(true); setFailed(false);
    try {
      const flat = await capture(flatRef, 1080, 1920);
      if (!flat) { setFailed(true); return; }
      await share.shareImage({ uri: flat, message: fill(copy.share.shareText, { link: LINKS.site }) });
    } finally { setBusy(false); }
  };

  const title = app.now().getHours() >= EVENING_HOUR ? copy.share.title : copy.share.titleEarly;

  return (
    <Screen>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Text style={type.display}>{title}</Text>
        <CloseButton onPress={() => router.back()} />
      </View>
      {card && (
        <>
          {/* Full-size capture views, behind the preview (view-shot needs them laid out and on screen). */}
          <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, zIndex: -1 }}>
            <View ref={flatRef} collapsable={false}><StoryBackground card={card}><StorySticker card={card} rtl={rtl} /></StoryBackground></View>
            <View ref={stickerRef} collapsable={false} style={{ alignSelf: 'flex-start' }}><StorySticker card={card} rtl={rtl} /></View>
          </View>
          <View accessible accessibilityLabel={fill(copy.share.previewA11y, { mood: card.moodName, hp: card.hp, line: card.line })}
            style={{ alignSelf: 'center', width: STORY_SIZE.width * PREVIEW_SCALE, height: STORY_SIZE.height * PREVIEW_SCALE, borderRadius: 18, overflow: 'hidden', backgroundColor: colors.bg }}>
            <View style={{ transform: [{ scale: PREVIEW_SCALE }], transformOrigin: 'top left' }}>
              <StoryBackground card={card}><StorySticker card={card} rtl={rtl} /></StoryBackground>
            </View>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Text style={type.body}>{copy.share.hideMinutes}</Text>
            <Switch accessibilityLabel={copy.share.hideMinutes} value={app.settings.shareHideMinutes}
              onValueChange={(v) => void app.updateSettings({ shareHideMinutes: v })} />
          </View>
          {failed && (
            <View style={{ gap: 8 }}>
              <Text style={[type.body, { color: colors.pinkDeep }]}>{copy.share.captureFailed}</Text>
            </View>
          )}
          {instagram && <Button label={copy.share.toStory} onPress={() => void toStory()} disabled={busy} />}
          <Button label={copy.share.send} variant={instagram ? 'ghost' : 'primary'} onPress={() => void send()} disabled={busy} />
        </>
      )}
    </Screen>
  );
}
```

Notes for the implementer:
- `transformOrigin` is supported in RN 0.88; if the preview is offset, wrap in a container and translate instead.
- The capture-failed message plus pressing the same button again is the retry (spec §5); there is no separate retry button.
- `Screen` may scroll; if the preview plus buttons overflow on iPhone SE, reduce `PREVIEW_SCALE` to 0.55 there via `useWindowDimensions`.
- If `type.display` does not exist, use the heading style the other screens use (`ScreenHeading`).

- [x] **Step 3b: Expose the provider clock**

In `src/state/AppProvider.tsx` add `now(): Date;` to `AppActions`, define `const nowFn = useCallback(() => nowRef.current(), []);` and add `now: nowFn` to the `useMemo` value (and its dependency list). Tests already pass `now` to `AppProvider`.

- [x] **Step 4: Register the route**

If `app/_layout.tsx` lists stack screens explicitly, add `share-day` as a modal like `break`/`heal` (`presentation: 'modal'`). Otherwise expo-router picks it up.

- [x] **Step 5: Run the tests**

Run: `npx jest __tests__/screens/shareDay.test.tsx && npm test && npm run typecheck && npm run lint`
Expected: PASS.

- [x] **Step 6: Commit**

```bash
git add app/share-day.tsx src/state/AppProvider.tsx __tests__/screens/shareDay.test.tsx
git add -p app/_layout.tsx
git commit -m "feat(share): «نهارك» screen with Instagram Stories, share sheet and hide-minutes (D-068)"
```

---

### Task 7: Entry points — home (button + evening card) and stats «اليوم»

**Files:**
- Modify: `app/(tabs)/index.tsx` (button under the score; evening card from 21:00)
- Modify: `src/ui/stats/DayView.tsx` (button at the top)
- Modify: `docs/specs/2026-11-27-story-share-design.md` §2.1 item 1 and §4.4 (spec correction, see top of this plan)
- Test: `__tests__/screens/home.test.tsx`, `__tests__/ui/statsDay.test.tsx`

**Interfaces:**
- Consumes: route `/share-day` and `app.now()` (Task 6), `copy.share.homeButton`, `copy.share.eveningTitle`, `copy.share.eveningBody`.

- [x] **Step 1: Write the failing tests**

Add to `__tests__/screens/home.test.tsx` (it already mocks `expo-router` with `push: jest.fn()`; change that mock to a shared `const mockPush = jest.fn();` and `useRouter: () => ({ push: mockPush })`):

```tsx
test('share button opens «نهارك»; evening card shows from 21:00', async () => {
  const store = createMemoryStore();
  new HistoryRepo(store).saveSettings({ ...defaultSettings(), onboardedAt: '2026-10-28', baselineEndsOn: '2026-11-04', limitMinutes: 60, limitSetOn: '2026-10-28' });
  const source = new MockUsageSource();
  source.setUsage({ date: '2026-10-28', totalMinutes: 10, nightMinutes: 0 });
  await render(<AppProvider source={source} store={store} now={() => new Date(2026, 9, 28, 21, 5)}><Home /></AppProvider>);
  await waitFor(() => expect(screen.getByText(ar.share.eveningTitle)).toBeTruthy());
  await act(async () => { await fireEvent.press(screen.getByText(ar.share.homeButton)); });
  expect(mockPush).toHaveBeenCalledWith('/share-day');
});

test('no evening card before 21:00 and no share button with unknown usage', async () => {
  const store = createMemoryStore();
  new HistoryRepo(store).saveSettings({ ...defaultSettings(), onboardedAt: '2026-10-28', baselineEndsOn: '2026-11-04', limitMinutes: 60, limitSetOn: '2026-10-28' });
  await render(<AppProvider source={new MockUsageSource({ auth: 'denied' })} store={store} now={() => new Date(2026, 9, 28, 22)}><Home /></AppProvider>);
  await waitFor(() => expect(screen.getByText(ar.home.accessLost)).toBeTruthy());
  expect(screen.queryByText(ar.share.homeButton)).toBeNull();
  expect(screen.queryByText(ar.share.eveningTitle)).toBeNull();
});
```

Add to `__tests__/ui/statsDay.test.tsx` a test that renders `DayView` with a day record (follow the file's existing setup) and asserts `screen.getByText(ar.share.homeButton)` exists and pressing it calls `push('/share-day')`.

- [x] **Step 2: Run them to see them fail**

Run: `npx jest __tests__/screens/home.test.tsx __tests__/ui/statsDay.test.tsx`
Expected: FAIL, share texts not found.

- [x] **Step 3: Implement home**

In `app/(tabs)/index.tsx`, `showScore` already means usage is known. Use the provider clock added in Task 6: `const evening = app.now().getHours() >= 21;`. Then, right below the `Scene` block:

```tsx
{showScore && evening && (
  <Card>
    <Text style={type.title}>{copy.share.eveningTitle}</Text>
    <Text style={[type.body, { color: palette.ink2 }]}>{copy.share.eveningBody}</Text>
    <Button label={copy.share.homeButton} onPress={() => router.push('/share-day')} />
  </Card>
)}
{showScore && !evening && <Button label={copy.share.homeButton} variant="ghost" size="compact" onPress={() => router.push('/share-day')} />}
```

Use the `Card` component from `src/ui/components/Card.tsx` with its real props (read it first). Keep the healing card above the share card when HP is low: if the home screen orders cards, put the evening card after the healing card.

- [x] **Step 4: Implement stats**

In `src/ui/stats/DayView.tsx`, import `useRouter` from `expo-router` and `Button`, and add as the first child of the returned `View`:

```tsx
<Button label={copy.share.homeButton} variant="ghost" size="compact" onPress={() => router.push('/share-day')} />
```

(`DayView` already returns `null` when `todayRecord` is missing, so unknown usage has no button.)

- [x] **Step 5: Correct the spec**

In `docs/specs/2026-11-27-story-share-design.md`:
- §2.1 item 1 → "**21:00 evening notification** (D-017 item 7). Its lines gain a share hint. Tapping it opens the app; from 21:00 to midnight home shows a «نهارك حاضر» card with the share button at the top. (A direct route from the notification needs a payload the iOS extension action does not carry; see the device spike.)"
- §4.4 → "The notification text stays static (D-017 item 7). Home shows the evening card from 21:00 until midnight (`app.now()`). A direct `/share-day` route from the notification is checked in the device spike and added only if both platforms support it."

- [x] **Step 6: Run everything**

Run: `npm test && npm run typecheck && npm run lint`
Expected: PASS.

- [x] **Step 7: Commit**

```bash
git add 'app/(tabs)/index.tsx' src/ui/stats/DayView.tsx __tests__/screens/home.test.tsx __tests__/ui/statsDay.test.tsx docs/specs/2026-11-27-story-share-design.md
git commit -m "feat(share): share button on home and stats, evening «نهارك» card from 21:00 (D-068)

Spec corrected: the 21:00 notification can't carry a route from the iOS
extension, so home shows the evening card instead (§2.1, §4.4)."
```

---

### Task 8: Simulator QA, darija review page, device spike checklist

**Files:**
- Create: `docs/qa/story-share-checklist.md`
- Modify: `docs/decisions.md` (D-068 "Validation" line), this plan (tick boxes)

- [x] **Step 1: Simulator check (iOS, darija)** (save to Photos: «Save Image» needed a Photos usage string, added; see checklist)

Build the dev client and open «نهارك» for each mood (use the dev mock source in `app/dev/` to set minutes: 10 → happy, 120 → ok-ish, 200 → tired, 280 → rotting, 400 → yogurt). For each: screenshot the screen, press «ابعثها», save the picture to Photos from the share sheet, and open it: 1080×1920, fonts are Baloo/Plex (not a fallback), Arabic joins correctly, nothing clipped, mascot sits on the card edge. Save screenshots in `docs/qa/story-share/`.

- [x] **Step 2: French and English**

Switch language in settings, repeat for one good and one bad mood; the sticker reads left-to-right.

- [x] **Step 3: Android emulator** (capture views not blank; no on-screen fallback needed)

Same as step 1 for two moods. Confirm the off-screen capture views are not blank on Android (the known view-shot risk). If blank, move them on-screen under the preview with `opacity: 0.01` and re-check.

- [x] **Step 4: Darija review page** (controller ruling: a table in `docs/qa/story-share-copy-review.md`, not a published page; owner review pending)

Publish a copy review page (as in D-025 / D-041) with every new darija line from Task 1: `share.*`, the 20 mood lines, the 4 gentle lines and the 3 evening hints. Owner approves or edits; apply edits in all three languages' structure (darija text only changes in `ar-TN.ts`).

- [ ] **Step 5: Device spike (needs the owner's Meta App ID)** — pending, owner (recorded in the checklist)

Put the App ID in `app.json` `extra.metaAppId`. On a real iPhone with Instagram and on an Android phone with Instagram:
- «حطّها في الستوري» opens the story editor with the scene behind and the sticker movable.
- The sticker PNG is transparent around the card.
- iOS 16.4 device or simulator: no crash (react-native-share #1506 was about base64 backgrounds; we pass files).
- Does tapping the 21:00 notification offer any way to route to `/share-day`? Note the finding; do not build it here.

- [x] **Step 6: Write the checklist and validation line**

`docs/qa/story-share-checklist.md`: one table row per check above with result and screenshot path. Append to D-068 in `docs/decisions.md`:

```
- Validation: unit, view and screen tests, typecheck and lint pass; iOS simulator check in darija, French and English and Android emulator check with screenshots in `docs/qa/story-share-checklist.md`. Not checked yet: <list what the device spike did not cover>.
```

- [x] **Step 7: Commit** (two commits: `fix(share): …` for the code found in the checks, then this docs commit)

```bash
git add docs/qa/story-share-checklist.md docs/qa/story-share docs/plans/2026-11-27-story-share.md
git add -p docs/decisions.md src/core/copy/ar-TN.ts app.json
git commit -m "docs(qa): «نهارك» story share checks and darija review (D-068)"
```
