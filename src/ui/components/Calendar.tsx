import { useWindowDimensions, Text, View, ScrollView } from 'react-native';
import { fill } from '../../core/copy/copy';
import { fromDateKey } from '../../core/dates';
import type { Mood } from '../../core/types';
import { copy } from '../../core/copy';
import type { CalendarCell } from '../../core/trend/calendar';
import { colors, moodColors, type } from '../theme';

export function Calendar({ cells }: { cells: CalendarCell[] }) {
  const { width, fontScale } = useWindowDimensions();
  const gridWidth = Math.max(width - 72, 7 * Math.ceil(24 * fontScale));
  const rows: CalendarCell[][] = [];
  for (let i = 0; i < cells.length; i += 7) rows.push(cells.slice(i, i + 7));
  const last = rows[rows.length - 1] ?? [];
  while (last.length < 7) last.push({ kind: 'blank' });
  return (
    <View style={{ gap: 5 }}>
      <ScrollView horizontal><View style={{ width: gridWidth, gap: 5 }}>
      <View style={{ flexDirection: 'row', gap: 5 }}>
        {copy.stats.weekdays.map((w, i) => <Text key={i} accessibilityLabel={copy.weekdaysLong[(i + 1) % 7]} style={[type.micro, { flex: 1, textAlign: 'center', color: colors.ink2 }]}>{w}</Text>)}
      </View>
      {rows.map((row, r) => (
        <View key={r} style={{ flexDirection: 'row', gap: 5 }}>
          {row.map((c, i) => c.kind === 'blank' ? <View key={i} style={{ flex: 1, minHeight: 40 }} /> : (
            <View
              key={c.date}
              accessible accessibilityRole="text" accessibilityLabel={c.hp === null ? `${c.day} ${copy.months[fromDateKey(c.date).getMonth()]}, ${copy.stats.noData}` : fill(copy.stats.dayAndHp, { day: c.day, month: copy.months[fromDateKey(c.date).getMonth()]!, hp: c.hp })}
              testID={`cal-day-${c.day}`}
              style={{
                flex: 1, minHeight: 40, paddingVertical: 4, borderRadius: 10, alignItems: 'center', justifyContent: 'center',
                backgroundColor: c.mood ? moodColors[c.mood].fill : colors.bg,
                borderWidth: c.isToday ? 2 : c.mood ? 0 : 1,
                borderColor: c.isToday ? colors.blue : colors.border,
                borderStyle: c.isFuture ? 'dashed' : 'solid',
              }}
            >
              <Text style={[type.micro, { lineHeight: 14 }]}>{c.day}</Text>
              {c.hp !== null && <Text style={[type.micro, { fontSize: 12, lineHeight: 16 }]}>{c.hp}</Text>}
            </View>
          ))}
        </View>
      ))}
      </View></ScrollView>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, paddingTop: 4 }}>
        {(Object.keys(copy.moods) as Mood[]).map((mood) => (
          <View key={mood} style={{ flexDirection: 'row', alignItems: 'center', gap: 3, maxWidth: '100%' }}>
            <View style={{ width: 8, height: 8, borderRadius: 3, backgroundColor: moodColors[mood].fill }} />
            <Text style={[type.micro, { color: colors.ink2, flexShrink: 1 }]}>{copy.moods[mood]}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}
