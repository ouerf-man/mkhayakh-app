import { useState, type ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import { ar } from '../../core/copy/ar-TN';
import { fill } from '../../core/copy/copy';
import type { GameId } from '../../core/types';
import { Screen } from '../components/Screen';
import { colors, fonts, radius, type } from '../theme';

export function GameFrame({ game, score, left, total, onQuit, children }: {
  game: GameId; score: number; left: number; total: number; onQuit(): void; children: ReactNode;
}) {
  const [confirm, setConfirm] = useState(false);
  const pct = Math.round((left / total) * 100);
  return (
    <Screen>
      <View style={{ flex: 1, paddingHorizontal: 20, paddingTop: 12, paddingBottom: 28, gap: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Pressable accessibilityRole="button" accessibilityLabel={ar.games.quit} onPress={() => setConfirm(true)}
            style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={[type.title, { color: colors.ink2 }]}>×</Text>
          </Pressable>
          <Text style={[type.display, { fontSize: 26, lineHeight: 32 }]}>{ar.games.names[game]}</Text>
          <View style={{ minWidth: 64, paddingVertical: 6, paddingHorizontal: 12, borderRadius: radius.pill, backgroundColor: colors.blueSoft, alignItems: 'center' }}>
            <Text style={{ fontFamily: fonts.bodySemi, fontSize: 16, color: colors.blue }}>{fill(ar.games.score[game], { n: score })}</Text>
          </View>
        </View>
        <View style={{ height: 10, borderRadius: 5, backgroundColor: colors.border, flexDirection: 'row', overflow: 'hidden' }}>
          <View style={{ width: `${pct}%`, height: 10, borderRadius: 5, backgroundColor: left <= 10 ? colors.pinkDeep : colors.blue }} />
        </View>
        <Text style={[type.caption, { textAlign: 'center', color: colors.ink2 }]}>
          {`${ar.games.rules[game]} · ${fill(ar.games.secondsLeft, { n: left })}`}
        </Text>
        {confirm && (
          <View style={{ padding: 14, borderRadius: radius.md, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, gap: 10 }}>
            <Text style={[type.bodyStrong, { textAlign: 'center' }]}>{ar.games.quitConfirm}</Text>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Pressable accessibilityRole="button" accessibilityLabel={ar.games.quitYes} onPress={onQuit} style={{ flex: 1, height: 44, borderRadius: radius.pill, backgroundColor: colors.blueSoft, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ fontFamily: fonts.bodySemi, color: colors.blue }}>{ar.games.quitYes}</Text>
              </Pressable>
              <Pressable accessibilityRole="button" accessibilityLabel={ar.games.quitNo} onPress={() => setConfirm(false)} style={{ flex: 1, height: 44, borderRadius: radius.pill, backgroundColor: colors.blue, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ fontFamily: fonts.bodySemi, color: colors.card }}>{ar.games.quitNo}</Text>
              </Pressable>
            </View>
          </View>
        )}
        <View style={{ flex: 1 }}>{children}</View>
      </View>
    </Screen>
  );
}
