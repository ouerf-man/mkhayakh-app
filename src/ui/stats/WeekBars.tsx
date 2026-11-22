import { Text, View } from 'react-native';
import { copy } from '../../core/copy';
import { fill } from '../../core/copy/copy';
import { colors, radius, type } from '../theme';

const HEIGHT = 72;

/** Average HP of the last 4 weeks, this week first in reading order (D-052). A week without enough days has no bar. */
export function WeekBars({ bars }: { bars: (number | null)[] }) {
  const labels = copy.stats.weeks.labels;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8 }}>
      {bars.map((hp, i) => (
        <View key={labels[i]} accessible accessibilityLabel={hp === null ? labels[i] : `${labels[i]}: ${fill(copy.stats.receipt.totalValue, { hp })}`}
          style={{ flex: 1, alignItems: 'center', gap: 4 }}>
          {hp !== null && <Text style={[type.label, { color: i === 0 ? colors.blueDark : colors.ink2 }]}>{hp}</Text>}
          <View style={{ alignSelf: 'stretch', height: HEIGHT, justifyContent: 'flex-end' }}>
            {hp !== null && (
              <View style={{ height: Math.max(4, Math.round((hp / 100) * HEIGHT)), borderRadius: radius.sm, backgroundColor: i === 0 ? colors.blue : colors.blueSoft }} />
            )}
          </View>
          <Text style={[type.micro, { color: colors.ink2, textAlign: 'center' }]}>{labels[i]}</Text>
        </View>
      ))}
    </View>
  );
}
