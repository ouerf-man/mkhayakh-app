import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Share } from 'react-native';
import { copy } from '@/src/core/copy';
import { fill } from '@/src/core/copy/copy';
import { HOOD_EXTRAS_PER_DAY, nextHood } from '@/src/core/games/hoodDaily';
import { formatClock, untilMidnight, type PuzzleProgress, type PuzzleSpec } from '@/src/core/games/puzzleDaily';
import { earnsHeal, GAME_IDS, isPuzzle, type GameResult } from '@/src/core/games/rules';
import { TEA_EXTRAS_PER_DAY, nextTea } from '@/src/core/games/teaDaily';
import { healState, isFullHp } from '@/src/core/heal/heal';
import { LINKS } from '@/src/core/links';
import type { GameId } from '@/src/core/types';
import { useApp } from '@/src/state/AppProvider';
import { FocusGame } from '@/src/ui/games/FocusGame';
import { GameResultView } from '@/src/ui/games/GameResultView';
import { HoodGame, hoodTitle } from '@/src/ui/games/HoodGame';
import { MemoryGame } from '@/src/ui/games/MemoryGame';
import { OddGame } from '@/src/ui/games/OddGame';
import { starText } from '@/src/ui/games/Stars';
import { TeaGame, teaTitle } from '@/src/ui/games/TeaGame';

const TIMED = { focus: FocusGame, memory: MemoryGame, odd: OddGame } as const;

const PUZZLES = {
  hood: { next: nextHood, extras: HOOD_EXTRAS_PER_DAY, title: hoodTitle },
  tea: { next: nextTea, extras: TEA_EXTRAS_PER_DAY, title: teaTitle },
} as const;

const solved = (result: GameResult) => result.hood ?? result.tea;

/** Spoiler-free share text: puzzle, size, stars, time, help and the public site (D-048, D-067). */
function shareMessage(result: GameResult): string {
  const { spec, solve } = solved(result)!;
  const game = result.game as 'hood' | 'tea';
  const name = copy.games.names[game];
  const title = spec.kind === 'daily' ? `${name} \u2066#${spec.number}\u2069` : `${name} · ${PUZZLES[game].title(spec)}`;
  return fill(copy.hood.shareText, {
    title, size: fill(copy.hood.size, { n: spec.size }), stars: starText(solve.stars), time: formatClock(solve.seconds),
    help: solve.hints === 0 ? copy.hood.noHint : fill(copy.hood.withHints, { n: solve.hints }), link: LINKS.site,
  });
}

/** What the result's "again" button offers: the next learning puzzle (D-051), today's daily one, a bonus one, or nothing (D-048). */
function againLabel(game: 'hood' | 'tea', p: PuzzleProgress, today: string): string | null {
  const next = PUZZLES[game].next(p, today);
  if (!next) return null;
  if (next.kind !== 'extra') return PUZZLES[game].title(next);
  return fill(copy.hood.again, { n: PUZZLES[game].extras - (p.day.date === today ? p.day.extras : 0) });
}

export default function GameRoute() {
  const router = useRouter();
  const app = useApp();
  const { id } = useLocalSearchParams<{ id: string }>();
  const game: GameId = (GAME_IDS as string[]).includes(id ?? '') ? (id as GameId) : 'focus';
  const [seed, setSeed] = useState(() => Date.now() % 2147483647);
  // The puzzle is fixed when the screen opens, so a save mid-game never swaps it.
  const puzzle = isPuzzle(game) ? game : null;
  const progressOf = (g: 'hood' | 'tea') => (g === 'hood' ? app.hood : app.tea);
  const [spec, setSpec] = useState<PuzzleSpec | null>(() => (puzzle ? PUZZLES[puzzle].next(progressOf(puzzle), app.today) : null));
  const [end, setEnd] = useState<{ result: GameResult; gained: number; capped: boolean; full: boolean; isNewBest: boolean; progress?: PuzzleProgress } | null>(null);

  useEffect(() => { if (puzzle && !spec && !end) router.back(); }, [puzzle, spec, end, router]);

  const handled = useRef(false);
  const onEnd = async (result: GameResult) => {
    if (handled.current) return;
    handled.current = true;
    if (!result.finished) { router.back(); return; }
    // Save the solve before healing: healing refreshes app state from storage.
    const progress = result.hood ? app.saveHood(result.hood.spec, result.hood.solve)
      : result.tea ? app.saveTea(result.tea.spec, result.tea.solve) : undefined;
    const capped = healState(app.healToday).gamesLeft === 0;
    // At 100 HP the game still counts (best score, puzzle stars) but heals nothing (D-061).
    const full = isFullHp(app.todayRecord?.hp);
    const gained = earnsHeal(result) && !capped && !full ? await app.heal('game') : 0;
    const isNewBest = puzzle ? false : app.saveBest(game, result.score);
    setEnd({ result, gained, capped, full, isNewBest, progress });
  };

  const again = () => {
    handled.current = false;
    if (puzzle) setSpec(PUZZLES[puzzle].next(end?.progress ?? progressOf(puzzle), app.today));
    setEnd(null);
    setSeed((s) => (s * 48271) % 2147483647);
  };

  const wait = untilMidnight(new Date());
  const Timed = puzzle ? null : TIMED[game as keyof typeof TIMED];
  return (
    <SafeAreaProvider>
      <Stack.Screen options={{ gestureEnabled: false }} />
      {end ? (
        <GameResultView
          result={end.result} gained={end.gained} capped={end.capped} full={end.full}
          best={puzzle ? null : app.best[game]} isNewBest={end.isNewBest} healedToday={healState(app.healToday).pointsToday}
          onHome={() => router.dismissTo('/(tabs)')}
          onAgain={again}
          hood={puzzle && solved(end.result) && end.progress ? {
            againLabel: againLabel(puzzle, end.progress, app.today),
            nextIn: fill(copy.hood.inTime, wait),
            onShare: () => { void Share.share({ message: shareMessage(end.result) }).catch(() => undefined); },
          } : undefined}
        />
      ) : Timed ? (
        <Timed key={seed} seed={seed} onEnd={onEnd} />
      ) : spec && puzzle === 'hood' ? (
        <HoodGame key={`${spec.kind}:${spec.seed}`} spec={spec} showTip={app.hood.solved < 3} onEnd={onEnd} />
      ) : spec && puzzle === 'tea' ? (
        <TeaGame key={`${spec.kind}:${spec.seed}`} spec={spec} showTip={app.tea.solved < 3} onEnd={onEnd} />
      ) : null}
    </SafeAreaProvider>
  );
}
