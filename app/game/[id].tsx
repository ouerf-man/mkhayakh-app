import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { earnsHeal, GAME_IDS, type GameResult } from '@/src/core/games/rules';
import { healState } from '@/src/core/heal/heal';
import type { GameId } from '@/src/core/types';
import { useApp } from '@/src/state/AppProvider';
import { FocusGame } from '@/src/ui/games/FocusGame';
import { GameResultView } from '@/src/ui/games/GameResultView';
import { MathGame } from '@/src/ui/games/MathGame';
import { MemoryGame } from '@/src/ui/games/MemoryGame';
import { OddGame } from '@/src/ui/games/OddGame';

const GAMES = { focus: FocusGame, math: MathGame, memory: MemoryGame, odd: OddGame } as const;

export default function GameRoute() {
  const router = useRouter();
  const app = useApp();
  const { id } = useLocalSearchParams<{ id: string }>();
  const game: GameId = (GAME_IDS as string[]).includes(id ?? '') ? (id as GameId) : 'focus';
  const [seed, setSeed] = useState(() => Date.now() % 2147483647);
  const [end, setEnd] = useState<{ result: GameResult; gained: number; capped: boolean; isNewBest: boolean } | null>(null);

  const handled = useRef(false);
  const onEnd = async (result: GameResult) => {
    if (handled.current) return;
    handled.current = true;
    if (!result.finished) { router.back(); return; }
    const capped = healState(app.healToday).gamesLeft === 0;
    const gained = earnsHeal(result) && !capped ? await app.heal('game') : 0;
    const isNewBest = app.saveBest(game, result.score);
    setEnd({ result, gained, capped, isNewBest });
  };

  const Game = GAMES[game];
  return (
    <SafeAreaProvider>
      <Stack.Screen options={{ gestureEnabled: false }} />
      {end ? (
        <GameResultView
          result={end.result} gained={end.gained} capped={end.capped}
          best={app.best[game]} isNewBest={end.isNewBest} healedToday={healState(app.healToday).pointsToday}
          onHome={() => router.dismissTo('/(tabs)')}
          onAgain={() => { handled.current = false; setEnd(null); setSeed((s) => (s * 48271) % 2147483647); }}
        />
      ) : (
        <Game key={seed} seed={seed} onEnd={onEnd} />
      )}
    </SafeAreaProvider>
  );
}
