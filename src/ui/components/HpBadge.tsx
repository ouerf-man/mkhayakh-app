import { Text, View } from 'react-native';
import { ar } from '../../core/copy/ar-TN';
import type { Mood } from '../../core/types';
import { colors, moodColors, radius, type } from '../theme';

export function HpBadge({ hp, mood }: { hp: number; mood: Mood }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', paddingHorizontal: 24, paddingTop: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
        <Text style={type.hp} testID="hp-value">{hp}</Text>
        <Text style={[type.bodyStrong, { color: colors.ink2 }]}>{ar.hp}</Text>
      </View>
      <View style={{ paddingVertical: 6, paddingHorizontal: 14, borderRadius: radius.pill, backgroundColor: moodColors[mood].fill }}>
        <Text style={[type.bodyStrong, { fontSize: 15, lineHeight: 22 }]}>{ar.moods[mood]}</Text>
      </View>
    </View>
  );
}
