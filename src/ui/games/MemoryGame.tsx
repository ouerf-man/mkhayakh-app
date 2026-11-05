import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { copy } from '../../core/copy';
import { fill } from '../../core/copy/copy';
import { checkInput, MEMORY_TILES, memorySequence, stepsForRound } from '../../core/games/memory';
import { createRng } from '../../core/games/rng';
import { GAME_SECONDS, type GameResult } from '../../core/games/rules';
import { tapBad, tapGood } from '../haptics';
import { colors, radius, type } from '../theme';
import { GameFrame } from './GameFrame';
import { useCountdown } from './useCountdown';

const STEP_MS = 600;

export function MemoryGame({ seed, seconds = GAME_SECONDS, onEnd }: { seed: number; seconds?: number; onEnd(r: GameResult): void }) {
  const rng = useMemo(() => createRng(seed), [seed]);
  const [round, setRound] = useState(1);
  const [seq, setSeq] = useState(() => memorySequence(rng, stepsForRound(1)));
  const [step, setStep] = useState(0);
  const [lit, setLit] = useState<number | null>(null);
  const [showing, setShowing] = useState(true);
  const [input, setInput] = useState<number[]>([]);
  const done = useRef(false);
  const completed = useRef(0);
  const finish = (finished: boolean) => {
    if (done.current) return;
    done.current = true;
    onEnd({ game: 'memory', score: completed.current, finished });
  };
  const { left } = useCountdown(seconds, { onEnd: () => finish(true) });

  useEffect(() => {
    const timers = seq.map((t, i) => setTimeout(() => { setLit(t); setStep(i); }, i * STEP_MS));
    timers.push(setTimeout(() => { setLit(null); setShowing(false); }, seq.length * STEP_MS));
    return () => timers.forEach(clearTimeout);
  }, [seq]);

  const press = (tile: number) => {
    if (showing || done.current) return;
    const next = [...input, tile];
    const verdict = checkInput(seq, next);
    if (verdict === 'wrong') { tapBad(); finish(true); return; }
    tapGood();
    if (verdict === 'roundDone') {
      setShowing(true);
      completed.current += 1;
      setRound(round + 1);
      setInput([]);
      setSeq(memorySequence(rng, stepsForRound(round + 1)));
    } else setInput(next);
  };

  return (
    <GameFrame game="memory" score={round} left={left} total={seconds} onQuit={() => finish(false)}>
      <View style={{ flexGrow: 1, justifyContent: 'center', alignItems: 'center', gap: 20 }}>
        <Text style={[type.caption, { color: colors.ink2 }]}>{showing ? copy.games.watch : `${copy.games.yourTurn}: ${input.length} / ${seq.length}`}</Text>
        <View style={{ flexDirection: 'row', gap: 8 }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {seq.map((_, i) => <View key={i} style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: (showing ? i <= step : i < input.length) ? colors.blue : colors.border }} />)}
        </View>
        <View style={{ width: 330, flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
          {Array.from({ length: MEMORY_TILES }, (_, i) => (
            <Pressable key={i} accessibilityRole="button" accessibilityLabel={fill(copy.games.tile, { n: i + 1 })} onPress={() => press(i)}
              style={{ width: 102, height: 100, borderRadius: radius.lg, backgroundColor: lit === i ? colors.blue : colors.blueSoft }} />
          ))}
        </View>
      </View>
    </GameFrame>
  );
}
