import { Pressable, Text, View } from 'react-native';
import { ar } from '../../core/copy/ar-TN';
import { fill } from '../../core/copy/copy';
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
      style={{ flex: 1, height: 44, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: primary ? colors.blue : colors.blueSoft }}
    >
      <Text style={{ fontFamily: fonts.bodySemi, fontSize: 16, color: primary ? colors.card : colors.blue }}>{label}</Text>
    </Pressable>
  );
  return (
    <View
      testID="heal-card"
      style={{ marginHorizontal: 20, marginTop: 10, padding: 14, gap: 10, backgroundColor: colors.card, borderRadius: radius.lg, borderWidth: low ? 2 : 1, borderColor: low ? colors.blue : colors.border }}
    >
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
        <Text style={type.title}>{ar.heal.title}</Text>
        <Text style={[type.caption, { color: colors.ink2 }]}>{fill(ar.heal.progress, { n: st.pointsToday })}</Text>
      </View>
      {st.done ? (
        <Text style={[type.caption, { fontSize: 15, color: colors.blue, paddingVertical: 12 }]}>{ar.heal.done}</Text>
      ) : (
        <View style={{ flexDirection: 'row', gap: 10 }}>
          {btn(ar.heal.play, onPlay, true)}
          {btn(ar.heal.rest, onRest, false)}
        </View>
      )}
    </View>
  );
}
