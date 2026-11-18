import { useWindowDimensions, Pressable, Text, View } from 'react-native';
import { copy } from '../../core/copy';
import { formatHp } from '../../core/copy/copy';
import { healState } from '../../core/heal/heal';
import type { HealLog } from '../../core/types';
import { colors, fonts, radius, type } from '../theme';

export function HealCard({ log, low, onPlay, onRest }: { log: HealLog; low: boolean; onPlay(): void; onRest(): void }) {
  const st = healState(log);
  const btn = (label: string, onPress: () => void, primary: boolean) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={{ flex: 1, minHeight: 44, paddingVertical: 10, paddingHorizontal: 12, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: primary ? colors.blue : colors.blueSoft }}
    >
      <Text style={{ fontFamily: fonts.bodySemi, fontSize: 16, textAlign: 'center', color: primary ? colors.card : colors.blue }}>{label}</Text>
    </Pressable>
  );
  const large = useWindowDimensions().fontScale > 1.3;
  return (
    <View
      testID="heal-card"
      style={{ marginHorizontal: 20, marginTop: 10, padding: 14, gap: 10, backgroundColor: colors.card, borderRadius: radius.lg, borderWidth: low ? 2 : 1, borderColor: low ? colors.blue : colors.border }}
    >
      <View style={{ flexDirection: large ? 'column' : 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
        <Text style={type.title}>{copy.heal.title}</Text>
        <Text style={[type.caption, { color: colors.ink2 }]}>{formatHp(copy.heal.progress, { n: st.pointsToday })}</Text>
      </View>
      {st.done ? (
        <Text style={[type.caption, { fontSize: 15, color: colors.blue, paddingVertical: 12 }]}>{copy.heal.done}</Text>
      ) : (
        <View style={{ flexDirection: large ? 'column' : 'row', gap: 10 }}>
          {btn(copy.heal.play, onPlay, true)}
          {btn(copy.heal.rest, onRest, false)}
        </View>
      )}
    </View>
  );
}
