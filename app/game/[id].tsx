import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Share } from 'react-native';
import { copy } from '@/src/core/copy';
import { fill } from '@/src/core/copy/copy';
import { formatClock, HOOD_EXTRAS_PER_DAY, nextHood, untilMidnight, type HoodProgress, type HoodSpec } from '@/src/core/games/hoodDaily';
import { earnsHeal, GAME_IDS, type GameResult } from '@/src/core/games/rules';
import { healState } from '@/src/core/heal/heal';
import { LINKS } from '@/src/core/links';
import type { GameId } from '@/src/core/types';
import { useApp } from '@/src/state/AppProvider';
import { FocusGame } from '@/src/ui/games/FocusGame';
import { GameResultView } from '@/src/ui/games/GameResultView';
import { HoodGame } from '@/src/ui/games/HoodGame';
import { MemoryGame } from '@/src/ui/games/MemoryGame';
import { OddGame } from '@/src/ui/games/OddGame';
import { starText } from '@/src/ui/games/Stars';

const TIMED = { focus: FocusGame, memory: MemoryGame, odd: OddGame } as const;

/** Spoiler-free share text: puzzle, size, stars, time, help and the public site (D-048). */
function shareMessage(result: GameResult): string {
  const { spec, solve } = result.hood!;
  const name = copy.games.names.hood;
  const title = spec.kind === 'daily' ? `${name} \u2066#${spec.number}\u2069` : `${name} · ${spec.kind === 'extra' ? copy.hood.extra : copy.hood.starter}`;
  return fill(copy.hood.shareText, {
    title, size: fill(copy.hood.size, { n: spec.size }), stars: starText(solve.stars), time: formatClock(solve.seconds),
    help: solve.hints === 0 ? copy.hood.noHint : fill(copy.hood.withHints, { n: solve.hints }), link: LINKS.site,
  });
}

/** What the result's "again" button offers: today's daily puzzle, a bonus one, or nothing (D-048). */
function againLabel(p: HoodProgress, today: string): string | null {
  const next = nextHood(p, today);
  if (!next) return null;
  if (next.kind === 'daily') return fill(copy.hood.daily, { n: next.number });
  return fill(copy.hood.again, { n: HOOD_EXTRAS_PER_DAY - (p.day.date === today ? p.day.extras : 0) });
}

export default function GameRoute() {
  const router = useRouter();
  const app = useApp();
  const { id } = useLocalSearchParams<{ id: string }>();
  const game: GameId = (GAME_IDS as string[]).includes(id ?? '') ? (id as GameId) : 'focus';
  const [seed, setSeed] = useState(() => Date.now() % 2147483647);
  // The puzzle is fixed when the screen opens, so a save mid-game never swaps it.
  const [spec, setSpec] = useState<HoodSpec | null>(() => (game === 'hood' ? nextHood(app.hood, app.today) : null));
  const [end, setEnd] = useState<{ result: GameResult; gained: number; capped: boolean; isNewBest: boolean; hood?: HoodProgress } | null>(null);

  useEffect(() => { if (game === 'hood' && !spec && !end) router.back(); }, [game, spec, end, router]);

  const handled = useRef(false);
  const onEnd = async (result: GameResult) => {
    if (handled.current) return;
    handled.current = true;
    if (!result.finished) { router.back(); return; }
    // Save the solve before healing: healing refreshes app state from storage.
    const hood = result.hood ? app.saveHood(result.hood.spec, result.hood.solve) : undefined;
    const capped = healState(app.healToday).gamesLeft === 0;
    const gained = earnsHeal(result) && !capped ? await app.heal('game') : 0;
    const isNewBest = result.hood ? false : app.saveBest(game, result.score);
    setEnd({ result, gained, capped, isNewBest, hood });
  };

  const again = () => {
    handled.current = false;
    if (game === 'hood') setSpec(nextHood(end?.hood ?? app.hood, app.today));
    setEnd(null);
    setSeed((s) => (s * 48271) % 2147483647);
  };

  const wait = untilMidnight(new Date());
  const Timed = game === 'hood' ? null : TIMED[game];
  return (
    <SafeAreaProvider>
      <Stack.Screen options={{ gestureEnabled: false }} />
      {end ? (
        <GameResultView
          result={end.result} gained={end.gained} capped={end.capped}
          best={game === 'hood' ? null : app.best[game]} isNewBest={end.isNewBest} healedToday={healState(app.healToday).pointsToday}
          onHome={() => router.dismissTo('/(tabs)')}
          onAgain={again}
          hood={end.result.hood && end.hood ? {
            againLabel: againLabel(end.hood, app.today),
            nextIn: fill(copy.hood.inTime, wait),
            onShare: () => { void Share.share({ message: shareMessage(end.result) }).catch(() => undefined); },
          } : undefined}
        />
      ) : Timed ? (
        <Timed key={seed} seed={seed} onEnd={onEnd} />
      ) : spec ? (
        <HoodGame key={`${spec.kind}:${spec.seed}`} spec={spec} showTip={app.hood.solved < 3} onEnd={onEnd} />
      ) : null}
    </SafeAreaProvider>
  );
}
