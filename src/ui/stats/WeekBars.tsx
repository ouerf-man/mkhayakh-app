import { Text, View } from 'react-native';
import { copy } from '../../core/copy';
import { fill } from '../../core/copy/copy';
import { colors, radius, type } from '../theme';
import { isolateHp } from './hpText';

const HEIGHT = 72;

/**
 * Average HP of the last 4 weeks, this week first in reading order (D-052). A week without enough days has no bar.
 * With large text the columns become rows, so the week labels never break inside a word.
 */
export function WeekBars({ bars, large = false }: { bars: (number | null)[]; large?: boolean }) {
  const labels = copy.stats.weeks.labels;
  const a11y = (hp: number | null, i: number) => (hp === null ? labels[i]! : `${labels[i]}: ${isolateHp(fill(copy.stats.receipt.totalValue, { hp }))}`);
  const fillColor = (i: number) => (i === 0 ? colors.blue : colors.blueSoft);
  if (large) {
    return (
      <View style={{ gap: 10 }}>
        {bars.map((hp, i) => (
          <View key={labels[i]} accessible accessibilityLabel={a11y(hp, i)} style={{ gap: 4 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
              <Text style={[type.caption, { color: colors.ink2, flexShrink: 1 }]}>{labels[i]}</Text>
              {hp !== null && <Text style={[type.caption, { color: i === 0 ? colors.blueDark : colors.ink2 }]}>{hp}</Text>}
            </View>
            <View style={{ height: 12, borderRadius: radius.pill, backgroundColor: colors.border }}>
              {hp !== null && <View style={{ height: 12, width: `${Math.max(4, hp)}%`, borderRadius: radius.pill, backgroundColor: fillColor(i) }} />}
            </View>
          </View>
        ))}
      </View>
    );
  }
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8 }}>
      {bars.map((hp, i) => (
        <View key={labels[i]} accessible accessibilityLabel={a11y(hp, i)} style={{ flex: 1, alignItems: 'center', gap: 4 }}>
          {hp !== null && <Text style={[type.label, { color: i === 0 ? colors.blueDark : colors.ink2 }]}>{hp}</Text>}
          <View style={{ alignSelf: 'stretch', height: HEIGHT, justifyContent: 'flex-end' }}>
            {hp !== null && <View style={{ height: Math.max(4, Math.round((hp / 100) * HEIGHT)), borderRadius: radius.sm, backgroundColor: fillColor(i) }} />}
          </View>
          <Text style={[type.micro, { color: colors.ink2, textAlign: 'center' }]}>{labels[i]}</Text>
        </View>
      ))}
    </View>
  );
}
