import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { copy } from '../../core/copy';
import { MEMORY_TILES } from '../../core/games/memory';
import type { GameId } from '../../core/types';
import { colors, houseFills, radius, type } from '../theme';
import { MiniFace } from './MiniFace';
import { Fenjen, TeaGlass } from './TeaIcons';

const highlighted = [1, 3, 8];
const PREVIEW_HOUSES = [0, 0, 1, 1, 0, 2, 2, 1, 3, 2, 2, 1, 3, 3, 2, 1];
const PREVIEW_BRAINS = [1, 7, 8, 14];

function HoodPreview() {
  return (
    <View style={{ direction: 'ltr', borderRadius: 8, overflow: 'hidden', borderWidth: 2, borderColor: colors.card }}>
      {[0, 1, 2, 3].map((row) => (
        <View key={row} style={{ flexDirection: 'row' }}>
          {[0, 1, 2, 3].map((col) => {
            const i = row * 4 + col;
            return (
              <View key={col} style={{ width: 20, height: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: houseFills[PREVIEW_HOUSES[i]!] }}>
                {PREVIEW_BRAINS.includes(i) && <MiniFace size={18} />}
              </View>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const PREVIEW_TEA = [1, 2, 2, 1, 2, 1, 0, 2, 0, 2, 1, 0, 2, 0, 2, 1]; // 1 tea, 2 coffee, 0 empty

function TeaPreview() {
  return (
    <View style={{ direction: 'ltr', borderRadius: 8, overflow: 'hidden', borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card }}>
      {[0, 1, 2, 3].map((row) => (
        <View key={row} style={{ flexDirection: 'row' }}>
          {[0, 1, 2, 3].map((col) => {
            const v = PREVIEW_TEA[row * 4 + col];
            return (
              <View key={col} style={{ width: 22, height: 22, alignItems: 'center', justifyContent: 'center', borderRightWidth: col < 3 ? 1 : 0, borderBottomWidth: row < 3 ? 1 : 0, borderColor: colors.border }}>
                {v === 1 ? <TeaGlass size={18} /> : v === 2 ? <Fenjen size={18} /> : null}
              </View>
            );
          })}
        </View>
      ))}
    </View>
  );
}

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
      {game === 'hood' && <HoodPreview />}
      {game === 'tea' && <TeaPreview />}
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
