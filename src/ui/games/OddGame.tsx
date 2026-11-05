import { useMemo, useRef, useState } from 'react';
import { Pressable, View, useWindowDimensions } from 'react-native';
import { copy } from '../../core/copy';
import { fill } from '../../core/copy/copy';
import { ODD_WRONG_PENALTY_S, oddRound } from '../../core/games/odd';
import { createRng } from '../../core/games/rng';
import { GAME_SECONDS, type GameResult } from '../../core/games/rules';
import { tapBad, tapGood } from '../haptics';
import { colors, radius } from '../theme';
import { GameFrame } from './GameFrame';
import { MiniFace } from './MiniFace';
import { useCountdown } from './useCountdown';

export function OddGame({ seed, seconds = GAME_SECONDS, onEnd }: { seed: number; seconds?: number; onEnd(r: GameResult): void }) {
  const rng = useMemo(() => createRng(seed), [seed]);
  const found = useRef(0);
  const [score, setScore] = useState(0);
  const [round, setRound] = useState(() => oddRound(rng, 0));
  const done = useRef(false);
  const finish = (finished: boolean) => {
    if (done.current) return;
    done.current = true;
    onEnd({ game: 'odd', score: found.current, finished });
  };
  const { left, add } = useCountdown(seconds, { onEnd: () => finish(true) });
  const cols = round.size === 16 ? 4 : 5;
  const { width } = useWindowDimensions();
  const gridWidth = Math.min(352, width - 40);
  const cell = (gridWidth - (cols - 1) * 8) / cols;

  const press = (i: number) => {
    if (left === 0 || done.current) return;
    if (i === round.oddIndex) {
      found.current += 1; setScore(found.current); tapGood();
      setRound(oddRound(rng, found.current));
    } else { tapBad(); add(-ODD_WRONG_PENALTY_S); }
  };

  return (
    <GameFrame game="odd" score={score} left={left} total={seconds} onQuit={() => finish(false)}>
      <View style={{ flexGrow: 1, justifyContent: 'center', alignItems: 'center' }}>
        <View style={{ width: gridWidth, flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {Array.from({ length: round.size }, (_, i) => (
            <Pressable key={i} accessibilityRole="button" accessibilityLabel={fill(copy.games.face, { n: i + 1 })} onPress={() => press(i)}
              style={{ width: cell, height: cell, borderRadius: radius.md, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' }}>
              <MiniFace size={cell - 16} odd={i === round.oddIndex ? round.variant : undefined} />
            </Pressable>
          ))}
        </View>
      </View>
    </GameFrame>
  );
}
