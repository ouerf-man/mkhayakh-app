import { useWindowDimensions, Text, View } from 'react-native';
import { colors, type } from '../theme';
import { Card } from './Card';

export function UsageBar({ title, line, pct, over, breakdown }: {
  title: string; line: string; pct: number; over: boolean; breakdown?: string[];
}) {
  const large = useWindowDimensions().fontScale > 1.3;
  return (
    <Card style={{ marginHorizontal: 20, marginTop: 14, gap: 10 }}>
      <View style={{ flexDirection: large ? 'column' : 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
        <Text style={type.title}>{title}</Text>
        <Text style={[type.caption, { fontSize: 15, color: over ? colors.pinkDeep : colors.ink2 }]}>{line}</Text>
      </View>
      <View style={{ height: 12, borderRadius: 6, backgroundColor: colors.border, flexDirection: 'row', overflow: 'hidden' }}>
        <View style={{ width: `${pct}%`, height: 12, borderRadius: 6, backgroundColor: over ? colors.pinkDeep : colors.blue }} />
      </View>
      {breakdown && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 16 }}>
          {breakdown.map((b) => <Text key={b} style={[type.caption, { color: colors.ink2, maxWidth: '100%' }]}>{b}</Text>)}
        </View>
      )}
    </Card>
  );
}
