import { useRouter } from 'expo-router';
import { useWindowDimensions, Pressable, Text, View } from 'react-native';
import { copy } from '@/src/core/copy';
import { fill, formatHp } from '@/src/core/copy/copy';
import { GAME_IDS, suggestedGame } from '@/src/core/games/rules';
import { healState } from '@/src/core/heal/heal';
import { useApp } from '@/src/state/AppProvider';
import { Screen } from '@/src/ui/components/Screen';
import { GameIcon } from '@/src/ui/games/GameIcon';
import { colors, fonts, radius, type } from '@/src/ui/theme';

export default function HealPicker() {
  const large = useWindowDimensions().fontScale > 1.3;
  const router = useRouter();
  const app = useApp();
  const st = healState(app.healToday);
  const suggested = suggestedGame(app.today);
  return (
    <Screen scroll>
      <View style={{ paddingHorizontal: 20, paddingTop: 16, gap: 14 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={[type.display, { fontSize: 28, lineHeight: 36, flex: 1 }]}>{copy.games.pickerTitle}</Text>
          <Pressable accessibilityRole="button" accessibilityLabel={copy.games.close} onPress={() => router.back()}
            style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' }}>
            <Text allowFontScaling={false} style={[type.title, { color: colors.ink2 }]}>×</Text>
          </Pressable>
        </View>
        <Text style={[type.caption, { fontSize: 15, color: colors.ink2 }]}>
          {st.gamesLeft > 0 ? formatHp(copy.games.pickerLine, { n: st.gamesLeft }) : copy.games.pickerFun}
        </Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
          {GAME_IDS.map((g) => {
            const best = app.best[g];
            const isSuggested = g === suggested;
            return (
              <Pressable key={g} accessibilityRole="button" accessibilityLabel={copy.games.names[g]} onPress={() => router.push(`/game/${g}`)}
                style={{ width: large ? '100%' : '47%', minHeight: 180, padding: 14, gap: 6, borderRadius: radius.lg, backgroundColor: colors.card, borderWidth: isSuggested ? 2 : 1, borderColor: isSuggested ? colors.blue : colors.border }}>
                {isSuggested && (
                  <View style={{ position: large ? 'relative' : 'absolute', top: large ? 0 : -11, end: large ? 0 : 12, alignSelf: 'flex-start', maxWidth: '100%', paddingHorizontal: 10, paddingVertical: 3, borderRadius: radius.pill, backgroundColor: colors.sun }}>
                    <Text style={{ fontFamily: fonts.bodySemi, fontSize: 12, color: colors.ink }}>{copy.games.suggested}</Text>
                  </View>
                )}
                <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ alignSelf: 'flex-start', width: 42, height: 42, borderRadius: 21, backgroundColor: colors.blueSoft, alignItems: 'center', justifyContent: 'center' }}><GameIcon game={g} /></View>
                <Text style={[type.title, { fontSize: 21 }]}>{copy.games.names[g]}</Text>
                <Text style={[type.micro, { fontSize: 13, lineHeight: 19, color: colors.ink2 }]}>{copy.games.blurbs[g]}</Text>
                <View style={{ flex: 1 }} />
                <Text style={[type.micro, { color: colors.ink2 }]}>{best === null ? copy.games.neverPlayed : fill(copy.games.best, { n: best })}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </Screen>
  );
}
