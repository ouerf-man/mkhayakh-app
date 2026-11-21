import { useState, type ReactNode } from 'react';
import { useWindowDimensions, Pressable, Text, View } from 'react-native';
import { copy } from '../../core/copy';
import { formatClock } from '../../core/games/hoodDaily';
import { fill } from '../../core/copy/copy';
import type { GameId } from '../../core/types';
import { Screen, ScreenHeading } from '../components/Screen';
import { colors, fonts, radius, type } from '../theme';

/** Timed games pass `left`/`total`; «مخاخ الحومة» passes `elapsed` for a calm count-up clock (D-048). */
export function GameFrame({ game, score = 0, left = 0, total = 1, elapsed, scrollEnabled, onQuit, children }: {
  game: GameId; score?: number; left?: number; total?: number; elapsed?: number; scrollEnabled?: boolean; onQuit(): void; children: ReactNode;
}) {
  const large = useWindowDimensions().fontScale > 1.3;
  const [confirm, setConfirm] = useState(false);
  const pct = Math.round((left / total) * 100);
  return (
    <Screen scrollEnabled={scrollEnabled}>
      <View style={{ flexGrow: 1, paddingHorizontal: 20, paddingTop: 12, paddingBottom: 28, gap: 14 }}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, alignItems: 'center', justifyContent: 'space-between' }}>
          <Pressable accessibilityRole="button" accessibilityLabel={copy.games.quit} onPress={() => setConfirm(true)}
            style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' }}>
            <Text allowFontScaling={false} style={[type.title, { color: colors.ink2 }]}>×</Text>
          </Pressable>
          <ScreenHeading style={[type.display, { fontSize: 26, flex: 1, flexBasis: large ? '60%' : 'auto' }]}>{copy.games.names[game]}</ScreenHeading>
          <View style={{ minWidth: 64, paddingVertical: 6, paddingHorizontal: 12, borderRadius: radius.pill, backgroundColor: colors.blueSoft, alignItems: 'center' }}>
            <Text style={{ fontFamily: fonts.bodySemi, fontSize: 16, color: colors.blue, writingDirection: 'ltr' }}>
              {elapsed === undefined ? fill(copy.games.score[game], { n: score }) : formatClock(elapsed)}
            </Text>
          </View>
        </View>
        {elapsed === undefined && (
          <View style={{ height: 10, borderRadius: 5, backgroundColor: colors.border, flexDirection: 'row', overflow: 'hidden' }}>
            <View style={{ width: `${pct}%`, height: 10, borderRadius: 5, backgroundColor: left <= 10 ? colors.pinkDeep : colors.blue }} />
          </View>
        )}
        <Text style={[type.caption, { textAlign: 'center', color: colors.ink2 }]}>
          {elapsed === undefined ? `${copy.games.rules[game]} · ${fill(copy.games.secondsLeft, { n: left })}` : copy.games.rules[game]}
        </Text>
        {confirm && (
          <View style={{ padding: 14, borderRadius: radius.md, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, gap: 10 }}>
            <Text style={[type.bodyStrong, { textAlign: 'center' }]}>{copy.games.quitConfirm}</Text>
            <View style={{ flexDirection: large ? 'column' : 'row', gap: 10 }}>
              <Pressable accessibilityRole="button" accessibilityLabel={copy.games.quitYes} onPress={onQuit} style={{ flex: 1, minHeight: 44, paddingVertical: 10, paddingHorizontal: 12, borderRadius: radius.pill, backgroundColor: colors.blueSoft, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ fontFamily: fonts.bodySemi, color: colors.blue }}>{copy.games.quitYes}</Text>
              </Pressable>
              <Pressable accessibilityRole="button" accessibilityLabel={copy.games.quitNo} onPress={() => setConfirm(false)} style={{ flex: 1, minHeight: 44, paddingVertical: 10, paddingHorizontal: 12, borderRadius: radius.pill, backgroundColor: colors.blue, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ fontFamily: fonts.bodySemi, color: colors.card }}>{copy.games.quitNo}</Text>
              </Pressable>
            </View>
          </View>
        )}
        <View style={{ flexGrow: 1 }}>{children}</View>
      </View>
    </Screen>
  );
}
