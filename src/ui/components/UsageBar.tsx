import { StyleSheet, useWindowDimensions, Text, View } from 'react-native';
import { Sticker } from '../art';
import { colors, night, radius, type } from '../theme';

export function UsageBar({ title, line, pct, limitMark, limitLabel, measuringDay, breakdown, dark = false }: {
  title: string; line: string; pct: number; limitMark: number | null; limitLabel?: string; measuringDay?: string;
  breakdown?: string[]; dark?: boolean;
}) {
  const large = useWindowDimensions().fontScale > 1.3;
  const palette = dark ? night : colors;
  return (
    <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center', padding: 12, borderRadius: radius.lg, backgroundColor: palette.card }}>
      <Sticker name="phone" size={46} />
      <View style={{ flex: 1, gap: 5 }}>
        <View style={{ flexDirection: large ? 'column' : 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'baseline', gap: 4 }}>
          <Text style={[type.cardTitle, { color: palette.ink }]}>{title}</Text>
          <Text style={[type.label, { flexShrink: 1, color: limitMark === null ? palette.ink2 : palette.pinkDeep }]}>{line}</Text>
        </View>
        <View style={{ height: 10 }}>
          <View style={[StyleSheet.absoluteFill, { borderRadius: 5, backgroundColor: palette.border, flexDirection: 'row', overflow: 'hidden' }]}>
            <View style={{ width: `${limitMark ?? pct}%`, backgroundColor: palette.blue }} />
            {limitMark !== null && <View style={{ flex: 1, backgroundColor: palette.pinkDeep }} />}
          </View>
          {limitMark !== null && (
            <View testID="usage-limit" style={{ position: 'absolute', width: 3, start: `${limitMark}%`, borderRadius: 2, top: -3, bottom: -3, backgroundColor: palette.ink }} />
          )}
        </View>
        {(measuringDay || limitLabel) && (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
            {measuringDay && (
              <Text style={[type.label, { color: palette.ink2, backgroundColor: palette.border, borderRadius: radius.sm,
                overflow: 'hidden', paddingHorizontal: 7, paddingVertical: 2 }]}>{measuringDay}</Text>
            )}
            {limitLabel && <Text style={[type.label, { color: palette.ink2 }]}>{limitLabel}</Text>}
          </View>
        )}
        {breakdown && (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 12 }}>
            {breakdown.map((item) => <Text key={item} style={[type.label, { color: palette.ink2 }]}>{item}</Text>)}
          </View>
        )}
      </View>
    </View>
  );
}
