import { useMemo, useRef, useState } from 'react';
import { useWindowDimensions, Pressable, Text, View } from 'react-native';
import { mathRound } from '../../core/games/math';
import { createRng } from '../../core/games/rng';
import { GAME_SECONDS, type GameResult } from '../../core/games/rules';
import { tapBad, tapGood } from '../haptics';
import { colors, fonts, radius } from '../theme';
import { GameFrame } from './GameFrame';
import { useCountdown } from './useCountdown';

export function MathGame({ seed, seconds = GAME_SECONDS, onEnd }: { seed: number; seconds?: number; onEnd(r: GameResult): void }) {
  const large = useWindowDimensions().fontScale > 1.3;
  const rng = useMemo(() => createRng(seed), [seed]);
  const scoreRef = useRef(0);
  const [score, setScore] = useState(0);
  const [round, setRound] = useState(() => mathRound(rng, 0));
  const [wrong, setWrong] = useState(false);
  const done = useRef(false);
  const finish = (finished: boolean) => {
    if (done.current) return;
    done.current = true;
    onEnd({ game: 'math', score: scoreRef.current, finished });
  };
  const { left } = useCountdown(seconds, { onEnd: () => finish(true) });

  const pick = (n: number) => {
    if (left === 0 || done.current) return;
    const ok = n === round.answer;
    if (ok) { scoreRef.current += 1; setScore(scoreRef.current); tapGood(); } else tapBad();
    setWrong(!ok);
    setRound(mathRound(rng, scoreRef.current));
  };

  return (
    <GameFrame game="math" score={score} left={left} total={seconds} onQuit={() => finish(false)}>
      <View style={{ flexGrow: 1, justifyContent: 'center', gap: 28 }}>
        <View style={{ minHeight: 220, padding: 12, borderRadius: radius.xl, backgroundColor: colors.card, borderWidth: wrong ? 2 : 1, borderColor: wrong ? colors.pinkDeep : colors.border, alignItems: 'center', justifyContent: 'center' }}>
          <Text adjustsFontSizeToFit numberOfLines={1} maxFontSizeMultiplier={2}
            style={{ alignSelf: 'stretch', writingDirection: 'ltr', fontFamily: fonts.display, fontSize: 64, textAlign: 'center', color: colors.ink }}>
            {`${round.a} ${round.op === '+' ? '+' : '−'} ${round.b} = ?`}
          </Text>
        </View>
        <View style={{ flexDirection: large ? 'column' : 'row', gap: 12 }}>
          {round.options.map((n) => (
            <Pressable key={n} accessibilityRole="button" accessibilityLabel={String(n)} onPress={() => pick(n)}
              style={{ flex: 1, minHeight: 72, paddingVertical: 10, borderRadius: radius.md, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ fontFamily: fonts.display, fontSize: 30, color: colors.ink }}>{n}</Text>
            </Pressable>
          ))}
        </View>
      </View>
    </GameFrame>
  );
}
