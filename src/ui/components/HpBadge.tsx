import { useWindowDimensions, Text, View } from 'react-native';
import { copy } from '../../core/copy';
import type { Mood } from '../../core/types';
import { colors, moodColors, radius, type } from '../theme';

export function HpBadge({ hp, mood }: { hp: number; mood: Mood }) {
  const large = useWindowDimensions().fontScale > 1.3;
  return (
    <View style={{ flexDirection: large ? 'column' : 'row', alignItems: large ? 'flex-start' : 'flex-end', justifyContent: 'space-between', paddingHorizontal: 24, paddingTop: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
        <Text style={type.hp} maxFontSizeMultiplier={1.25} testID="hp-value">{hp}</Text>
        <Text style={[type.bodyStrong, { color: colors.ink2 }]}>{copy.hp}</Text>
      </View>
      <View style={{ paddingVertical: 6, paddingHorizontal: 14, borderRadius: radius.pill, backgroundColor: moodColors[mood].fill }}>
        <Text style={[type.bodyStrong, { fontSize: 15, lineHeight: 22 }]}>{copy.moods[mood]}</Text>
      </View>
    </View>
  );
}
