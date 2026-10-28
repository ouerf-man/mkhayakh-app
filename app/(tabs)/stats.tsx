import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { ar } from '@/src/core/copy/ar-TN';
import { fill } from '@/src/core/copy/copy';
import { fromDateKey, monthOf } from '@/src/core/dates';
import { moodFor } from '@/src/core/score/score';
import { buildMonthCells } from '@/src/core/trend/calendar';
import { bestDay, monthAverage, overall } from '@/src/core/trend/trend';
import { useApp } from '@/src/state/AppProvider';
import { Calendar } from '@/src/ui/components/Calendar';
import { Card } from '@/src/ui/components/Card';
import { Screen } from '@/src/ui/components/Screen';
import { Mascot } from '@/src/ui/mascot/Mascot';
import { colors, type } from '@/src/ui/theme';

type Tab = 'day' | 'month' | 'all';

export default function Stats() {
  const app = useApp();
  const [tab, setTab] = useState<Tab>('month');
  const month = monthOf(app.today);
  const monthName = ar.months[fromDateKey(app.today).getMonth()]!;
  const avg = monthAverage(app.history, month);
  const best = bestDay(app.history, month);
  const all = overall(app.history);

  const big = (hp: number | null, label: string) => (
    <Card style={{ marginHorizontal: 20, marginTop: 14, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <Mascot mood={moodFor(hp ?? 100)} size={72} accessibilityLabel={ar.appName} />
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={[type.caption, { color: colors.ink2 }]}>{label}</Text>
        <Text style={[type.display, { fontSize: 28, lineHeight: 34 }]}>
          {hp === null ? ar.stats.noData : fill(ar.stats.hpAndMood, { hp, mood: ar.moods[moodFor(hp)] })}
        </Text>
      </View>
    </Card>
  );

  return (
    <Screen scroll>
      <View style={{ paddingHorizontal: 20, paddingTop: 12, gap: 14 }}>
        <Text style={[type.display, { fontSize: 30, lineHeight: 38 }]}>{ar.stats.title}</Text>
        <View style={{ flexDirection: 'row', gap: 4, backgroundColor: colors.border, borderRadius: 14, padding: 4 }}>
          {(['day', 'month', 'all'] as const).map((k) => (
            <Pressable
              key={k}
              accessibilityRole="button"
              accessibilityState={{ selected: tab === k }}
              onPress={() => setTab(k)}
              style={{ flex: 1, height: 40, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: tab === k ? colors.card : 'transparent' }}
            >
              <Text style={[type.caption, { fontSize: 15, color: tab === k ? colors.ink : colors.ink2 }]}>{ar.stats.tabs[k]}</Text>
            </Pressable>
          ))}
        </View>
      </View>

      {tab === 'day' && (
        <>
          {big(app.todayRecord?.hp ?? null, ar.stats.tabs.day)}
          <Text style={[type.body, { paddingHorizontal: 24, paddingTop: 12 }]}>
            {fill(ar.stats.todayMinutes, { used: app.todayRecord?.usage.totalMinutes ?? 0 })}
          </Text>
        </>
      )}

      {tab === 'month' && (
        <>
          {big(avg, fill(ar.stats.monthAverage, { month: monthName }))}
          <Card style={{ marginHorizontal: 20, marginTop: 12 }}>
            <Calendar cells={buildMonthCells(month, app.history, app.today)} />
          </Card>
          <View style={{ flexDirection: 'row', gap: 10, marginHorizontal: 20, marginTop: 12 }}>
            <Card style={{ flex: 1, gap: 2 }}>
              <Text style={[type.caption, { color: colors.ink2 }]}>{ar.stats.bestDay}</Text>
              <Text style={type.bodyStrong}>
                {best ? fill(ar.stats.dayAndHp, { day: fromDateKey(best.date).getDate(), month: monthName, hp: best.hp }) : ar.stats.noData}
              </Text>
            </Card>
            <Card style={{ flex: 1, gap: 2 }}>
              <Text style={[type.caption, { color: colors.ink2 }]}>{ar.stats.sinceStart}</Text>
              <Text style={type.bodyStrong}>{fill(ar.stats.daysAndHp, { days: all.days, hp: all.averageHp ?? 0 })}</Text>
            </Card>
          </View>
        </>
      )}

      {tab === 'all' && (
        <>
          {big(all.averageHp, ar.stats.sinceStart)}
          <Text style={[type.bodyStrong, { paddingHorizontal: 24, paddingTop: 12 }]}>
            {fill(ar.stats.daysAndHp, { days: all.days, hp: all.averageHp ?? 0 })}
          </Text>
        </>
      )}
    </Screen>
  );
}
