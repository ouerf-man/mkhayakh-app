import { useState } from 'react';
import { useWindowDimensions, Text, View, ScrollView } from 'react-native';
import { fill } from '../../core/copy/copy';
import { fromDateKey } from '../../core/dates';
import type { Mood } from '../../core/types';
import { copy } from '../../core/copy';
import type { CalendarCell } from '../../core/trend/calendar';
import { colors, moodColors, type } from '../theme';

export function Calendar({ cells }: { cells: CalendarCell[] }) {
  const { fontScale, width } = useWindowDimensions();
  const [viewportWidth, setViewportWidth] = useState(width);
  const gridWidth = Math.max(viewportWidth, 7 * Math.ceil(36 * fontScale) + 6 * 4);
  const rows: CalendarCell[][] = [];
  for (let i = 0; i < cells.length; i += 7) rows.push(cells.slice(i, i + 7));
  const last = rows.at(-1);
  while (last && last.length < 7) last.push({ kind: 'blank' });
  return (
    <View style={{ gap: 4 }} onLayout={({ nativeEvent }) => setViewportWidth(nativeEvent.layout.width)}>
      <ScrollView horizontal contentContainerStyle={{ width: gridWidth }}>
        <View style={{ width: gridWidth, gap: 4 }}>
          <View style={{ flexDirection: 'row', gap: 4 }}>
            {copy.stats.weekdays.map((day, i) => (
              <Text key={i} accessibilityLabel={copy.weekdaysLong[(i + 1) % 7]} style={[type.micro, { flex: 1, textAlign: 'center', color: colors.ink2 }]}>{day}</Text>
            ))}
          </View>
          {rows.map((row, r) => (
            <View key={r} style={{ flexDirection: 'row', gap: 4 }}>
              {row.map((cell, i) => {
                if (cell.kind === 'blank') return <View key={i} style={{ flex: 1, minHeight: 42 }} />;
                const month = copy.months[fromDateKey(cell.date).getMonth()]!;
                const label = cell.hp === null ? `${cell.day} ${month}, ${copy.stats.noData}`
                  : fill(copy.stats.dayAndHp, { day: cell.day, month, hp: cell.hp });
                return (
                  <View key={cell.date} accessible accessibilityRole="text" accessibilityLabel={label} testID={`cal-day-${cell.day}`}
                    style={{ flex: 1, minHeight: 42, paddingHorizontal: 4, paddingTop: 2, paddingBottom: 1, borderRadius: 10,
                      backgroundColor: cell.mood ? moodColors[cell.mood].fill : colors.card,
                      borderWidth: cell.isToday ? 2 : 1, borderColor: cell.isToday ? colors.blue : cell.mood ? moodColors[cell.mood].fill : colors.border,
                      borderStyle: cell.isFuture ? 'dashed' : 'solid' }}>
                    <Text style={[type.micro, { alignSelf: 'flex-start', color: colors.ink2 }]}>{cell.day}</Text>
                    {cell.hp !== null && <Text style={[type.calendarHp, { textAlign: 'center' }]}>{cell.hp}</Text>}
                  </View>
                );
              })}
            </View>
          ))}
        </View>
      </ScrollView>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, paddingTop: 3 }}>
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
