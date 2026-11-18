import { useMemo, useRef, useState } from 'react';
import { useWindowDimensions, Pressable, Text, View } from 'react-native';
import { copy } from '../../core/copy';
import { FOCUS_COLORS, focusRound, type FocusColor } from '../../core/games/focus';
import { createRng } from '../../core/games/rng';
import { GAME_SECONDS, type GameResult } from '../../core/games/rules';
import { tapBad, tapGood } from '../haptics';
import { colors, fonts, radius } from '../theme';
import { GameFrame } from './GameFrame';
import { useCountdown } from './useCountdown';

export const FOCUS_HEX: Record<FocusColor, string> = { red: colors.focusRed, blue: colors.blue, black: colors.ink, purple: colors.focusPurple };

export function FocusGame({ seed, seconds = GAME_SECONDS, onEnd }: { seed: number; seconds?: number; onEnd(r: GameResult): void }) {
  const large = useWindowDimensions().fontScale > 1.3;
  const rng = useMemo(() => createRng(seed), [seed]);
  const [round, setRound] = useState(() => focusRound(rng));
  const [score, setScore] = useState(0);
  const [wrong, setWrong] = useState(false);
  const scoreRef = useRef(0);
  const done = useRef(false);
  const finish = (finished: boolean) => {
    if (done.current) return;
    done.current = true;
    onEnd({ game: 'focus', score: scoreRef.current, finished });
  };
  const { left } = useCountdown(seconds, { onEnd: () => finish(true) });

  const pick = (c: FocusColor) => {
    if (left === 0 || done.current) return;
    const ok = c === round.ink;
    if (ok) { scoreRef.current += 1; setScore(scoreRef.current); tapGood(); } else tapBad();
    setWrong(!ok);
    setRound(focusRound(rng));
  };

  return (
    <GameFrame game="focus" score={score} left={left} total={seconds} onQuit={() => finish(false)}>
      <View style={{ flexGrow: 1, justifyContent: 'center', gap: 28 }}>
        <View style={{ minHeight: 220, padding: 12, borderRadius: radius.xl, backgroundColor: colors.card, borderWidth: wrong ? 2 : 1, borderColor: wrong ? colors.pinkDeep : colors.border, alignItems: 'center', justifyContent: 'center' }}>
          <Text adjustsFontSizeToFit numberOfLines={1} maxFontSizeMultiplier={2}
            style={{ alignSelf: 'stretch', fontFamily: fonts.display, fontSize: 72, textAlign: 'center', color: FOCUS_HEX[round.ink] }}>
            {copy.games.colors[round.word]}
          </Text>
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
          {FOCUS_COLORS.map((c) => (
            <Pressable key={c} accessibilityRole="button" accessibilityLabel={copy.games.colors[c]} onPress={() => pick(c)}
              style={{ width: large ? '100%' : '47%', minHeight: 64, paddingVertical: 12, paddingHorizontal: 8, borderRadius: radius.md, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
              <View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: FOCUS_HEX[c] }} />
              <Text style={{ fontFamily: fonts.bodySemi, fontSize: 18, flexShrink: 1, color: colors.ink }}>{copy.games.colors[c]}</Text>
            </Pressable>
          ))}
        </View>
      </View>
    </GameFrame>
  );
}
