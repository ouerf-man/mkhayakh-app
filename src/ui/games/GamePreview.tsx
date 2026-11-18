import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { copy } from '../../core/copy';
import { MEMORY_TILES } from '../../core/games/memory';
import type { GameId } from '../../core/types';
import { colors, radius, type } from '../theme';
import { MiniFace } from './MiniFace';

const highlighted = [1, 3, 8];
const operands = [7, 5];
const answer = operands[0]! + operands[1]!;

function MemoryPreview() {
  const reduced = useReducedMotion();
  const [step, setStep] = useState(0);
  useEffect(() => {
    if (reduced) return;
    const timer = setInterval(() => setStep((i) => (i + 1) % highlighted.length), 780);
    return () => clearInterval(timer);
  }, [reduced]);
  return (
    <View style={{ gap: 4 }}>
      {[0, 1, 2].map((row) => (
        <View key={row} style={{ flexDirection: 'row', gap: 4 }}>
          {Array.from({ length: MEMORY_TILES / 3 }, (_, col) => {
            const tile = row * 3 + col;
            return <View key={tile} style={{ width: 17, height: 17, borderRadius: 9,
              backgroundColor: (reduced ? highlighted.includes(tile) : tile === highlighted[step]) ? colors.blue : colors.border }} />;
          })}
        </View>
      ))}
    </View>
  );
}

export function GamePreview({ game, side }: { game: GameId; side: boolean }) {
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
      style={{ width: side ? 116 : undefined, minHeight: side ? 96 : 80, padding: 5, borderRadius: radius.md,
        alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg }}>
      {game === 'focus' && (
        <Text maxFontSizeMultiplier={1} style={[type.tip, { color: colors.focusRed }]}>{copy.games.colors.blue}</Text>
      )}
      {game === 'math' && (
        <View style={{ direction: 'ltr', alignItems: 'center', gap: 2 }}>
          <Text maxFontSizeMultiplier={1} style={[type.title, { writingDirection: 'ltr' }]}>{operands.join(' + ')}</Text>
          <View style={{ flexDirection: 'row', gap: 3 }}>
            {[answer + 1, answer, answer - 1].map((value) => (
              <Text key={value} maxFontSizeMultiplier={1} style={[type.micro, { minWidth: 23, textAlign: 'center', borderRadius: radius.pill,
                overflow: 'hidden', color: value === answer ? colors.card : colors.ink, backgroundColor: value === answer ? colors.blue : colors.card }]}>
                {value}
              </Text>
            ))}
          </View>
        </View>
      )}
      {game === 'memory' && <MemoryPreview />}
      {game === 'odd' && (
        <View>
          {[0, 1].map((row) => (
            <View key={row} style={{ flexDirection: 'row' }}>
              {[0, 1, 2].map((col) => <MiniFace key={col} size={27} odd={row === 1 && col === 1 ? 'eyes' : undefined} />)}
            </View>
          ))}
        </View>
      )}
    </View>
  );
}
